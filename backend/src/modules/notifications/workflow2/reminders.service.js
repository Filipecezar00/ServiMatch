import { pool } from "../../../config/database.js";
import { randomUUID } from "node:crypto";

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
    ON e.proposals_id = ep.id 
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
    AND er.status IN ('pending','sent')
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
          status = 'failed',
          VALUES(reservation_token),
          reservation_token
        ),
        error_message = IF(
          status = 'failed',
          NULL,
          error_message
        ),
        sent_at = IF(
          status = 'failed',
          NULL,
          sent_at
        ),
        status = IF(
          status = 'failed',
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