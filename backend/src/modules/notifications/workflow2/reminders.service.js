import { pool } from "../../../config/database.js";
import { randomUUID } from "node:crypto";
import { notificar_lembrete_troca } from "./notifications.service.js";

export async function buscar_lembretes_pendentes(){
    const [lembretes] = await pool.query(`
    SELECT
    e.id AS exchange_id,
    e.scheduled_date,
    e.location,
    u.id AS user_id,
    u.nome,
    u.email,
    '24_hours' AS reminder_type
    FROM exchanges e 
    INNER JOIN exchange_proposals ep
    ON e.proposal_id = ep.id 
    INNER JOIN users u 
    ON u.id IN (ep.proposer_id,ep.receiver_id)
    WHERE e.status = 'scheduled'
    AND e.scheduled_date BETWEEN
    DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR)
    AND DATE_ADD(DATE_ADD(UTC_TIMESTAMP(),INTERVAL 24 HOUR),INTERVAL 10 MINUTE)
    AND NOT EXISTS (
    SELECT 1
    FROM exchange_reminders er
    WHERE er.exchange_id = e.id
    AND er.user_id = u.id
    AND er.reminder_type = '24_hours'
    AND(er.status= 'sent' OR (
    er.status = 'pending'
    AND er.updated_at >= DATE_SUB(UTC_TIMESTAMP(),INTERVAL 15 MINUTE)
    )
    )
    )
    )
    ORDER BY e.scheduled_date,u.id
    `)
    return lembretes;
}

export async function reservar_lembrete(lembrete) {
  const reservationToken = `${randomUUID()}-${lembrete.exchange_id}-${lembrete.user_id}`;

  await pool.query(
    `
      INSERT INTO exchange_reminders (
        exchange_id,
        user_id,
        reminder_type,
        status,
        reservation_token
      )
      VALUES (?, ?, ?, 'pending', ?)
      ON DUPLICATE KEY UPDATE
      reservation_token = IF(
      status = 'failed'
      OR (
      status = 'pending'
      AND updated_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
      ),
      VALUES(reservation_token),
      reservation_token
      ),
      error_message = IF(
      status = 'failed'
      OR (
      status = 'pending'
      AND updated_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
      ),
      NULL,
      error_message
      ),
      sent_at = IF(
      status = 'failed'
      OR (
      status = 'pending'
      AND updated_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
      ),
      NULL,
      sent_at
      ),
      status = IF(
      status = 'failed'
      OR (
      status = 'pending'
      AND updated_at < DATE_SUB(NOW(), INTERVAL 15 MINUTE)
      ),
     'pending',
      status
     )
    `,
    [
      lembrete.exchange_id,
      lembrete.user_id,
      lembrete.reminder_type,
      reservationToken,
    ],
  );

  const [reservas] = await pool.query(
    `
      SELECT *
      FROM exchange_reminders
      WHERE exchange_id = ?
        AND user_id = ?
        AND reminder_type = ?
        AND reservation_token = ?
        AND status = 'pending'
    `,
    [
      lembrete.exchange_id,
      lembrete.user_id,
      lembrete.reminder_type,
      reservationToken,
    ],
  );

  if (reservas.length === 0) {
    return null;
  }

  return {
    ...lembrete,
    ...reservas[0],
  };
}
export async function processar_lembrete(lembrete) {
  const reserva = await reservar_lembrete(lembrete);

  if (!reserva) {
    return {
      processado: false,
      motivo: "Reserva não pertence a esta execução.",
    };
  }

  try {
    await notificar_lembrete_troca(reserva);
  } catch (error) {
    console.error("Falha no envio do lembrete:", {
      exchange_id: reserva.exchange_id,
      user_id: reserva.user_id,
      erro: error.message,
    });
    try{
      await pool.query(
        `
          UPDATE exchange_reminders
          SET status = 'failed',
          attempts = attempts + 1,
          last_attempt_at = UTC_TIMESTAMP(),
          error_message = ?
          WHERE exchange_id = ?
          AND user_id = ?
          AND reminder_type = ?
          AND reservation_token = ?
          AND status = 'pending'
          `,
          [error.message,
           reserva.exchange_id,
           reserva.user_id,
           reserva.reminder_type,
           reserva.reservation_token
          ],
      )
    }catch(updateError){
      console.error("Falha ao atualizar o status do lembrete:", {
        exchange_id: reserva.exchange_id,
        user_id: reserva.user_id,
        erro: updateError.message,
      });
    }
    return {
      processado: false,
      status: "failed",
      exchange_id: reserva.exchange_id,
      user_id: reserva.user_id,
    }
  }
  try{
    const [resultado] = await pool.query(
      `
        UPDATE exchange_reminders
        SET status = 'sent',
        sent_at = UTC_TIMESTAMP(),
        last_attempt_at = UTC_TIMESTAMP(),
        error_message = NULL
        WHERE exchange_id = ?
        AND user_id = ?
        AND reminder_type = ?
        AND reservation_token = ?
        AND status = 'pending'
      `,
      [reserva.exchange_id, reserva.user_id, reserva.reminder_type, reserva.reservation_token],
  );
  if(resultado.affectedRows !== 1){
    throw new Error("Falha ao atualizar o status do lembrete para 'sent'.");
  }
  return {
    processado: true,
    status: "sent",
    exchange_id: reserva.exchange_id,
    user_id: reserva.user_id,
  }
  }catch(error){
    console.error("Falha ao atualizar o status do lembrete:", {
      exchange_id: reserva.exchange_id,
      user_id: reserva.user_id,
      erro: error.message,
    });
  }
  return{
    processado: false,
    status:"uncertain", 
    exchange_id: reserva.exchange_id,
    user_id: reserva.user_id,
  }
}
export async function processar_lembretes() {
  const lembretes = await buscar_lembretes_pendentes();

  if (lembretes.length === 0) {
    return {
      encontrados: 0,
      enviados: 0,
      falhas: 0,
      ignorados: 0,
      incertos:0,
    };
  }

  let enviados = 0;
  let falhas = 0;
  let ignorados = 0;
  let incertos = 0;

  for (const lembrete of lembretes) {
    try {
      const resultado = await processar_lembrete(lembrete);

      if (resultado.status === "sent") {
        enviados++;
      } else if (resultado.status === "failed") {
        falhas++;
      } else if (resultado.status === "uncertain") {
        incertos++;
      } else{
        ignorados++;
      }
    } catch (error) {
      falhas++;

      console.error("Erro inesperado ao processar lembrete:", {
        exchange_id: lembrete.exchange_id,
        user_id: lembrete.user_id,
        erro: error.message,
      });
    }
  }

  return {
    encontrados: lembretes.length,
    enviados,
    falhas,
    ignorados,
    incertos,
  };
}
