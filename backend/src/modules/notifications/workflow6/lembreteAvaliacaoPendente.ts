import cron from 'node-cron'; 
import {pool} from "../../../config/database.js";
import { enviar_email } from '../workflow1/email.service.js';

let isRunning = false;

export function iniciarJobLembreteAvaliacao(){
    console.log('[CRON] Job de Lembrete de Avaliação Pendente foi INICIADO no servidor!');
    cron.schedule('* * * * *',async()=>{
        if(isRunning) return;
        isRunning = true;

        console.log('[CRON] Verificando trocas concluídas sem avaliação...');

        try{
            const [trocas] = await pool.query(`
                SELECT
                e.id AS exchange_id,
                ep.proposer_id,
                ep.receiver_id,
                u_proposer.nome AS proposer_nome,
                u_proposer.email AS proposer_email,
                u_receiver.nome AS receiver_nome,
                u_receiver.email AS receiver_email,
                s_off.titulo AS servico_oferecido
                FROM exchanges e 
                INNER JOIN exchange_proposals ep ON e.proposal_id = ep.id
                INNER JOIN users u_proposer ON ep.proposer_id = u_proposer.id
                INNER JOIN users u_receiver ON ep.receiver_id = u_receiver.id
                LEFT JOIN services_offered s_off ON ep.offered_service_id = s_off.id
                WHERE e.status = 'completed'
                AND e.completed_at <= DATE_SUB(UTC_TIMESTAMP(),INTERVAL 2 DAY)
            `);
            const listaTrocas = trocas as any[];
            if(listaTrocas.length===0){
                return console.log('[CRON] Nenhuma troca pendente de avaliação encontrada');
            }
            for(const troca of listaTrocas){
                const [proposerReview] = await pool.query(`
                    SELECT id FROM reviews WHERE exchange_id = ? AND reviewer_id = ?
                `,[troca.exchange_id,troca.proposer_id]
             );
             if((proposerReview as any[]).length===0){
                await verificarEEnviarLembrete(troca,'proposer');
             }
             const [receiverReview] = await pool.query(
                `
                SELECT id FROM reviews WHERE exchange_id = ? AND reviewer_id = ?
                `
                ,[troca.exchange_id,troca.receiver_id]
             );
             if((receiverReview as any[]).length===0){
                await verificarEEnviarLembrete(troca,'receiver');
             }
            }
        }catch(error:any){
            console.error('[CRON] Erro no lembrete de avaliação:',error.message);
        }finally{
            isRunning = false;
        }
    });
}

async function verificarEEnviarLembrete(troca:any,role:'proposer' | 'receiver'){
    const userId = role === 'proposer' ? troca.proposer_id : troca.receiver_id;
    const nome = role === 'proposer' ? troca.proposer_nome : troca.receiver_nome;
    const email = role === 'proposer' ? troca.proposer_email : troca.receiver_email;
    const outroNome = role === 'proposer' ? troca.receiver_nome : troca.proposer_nome;

    const [lembreteExistente] = await pool.query(`
        SELECT id FROM exchange_reminders
        WHERE exchange_id = ? AND user_id = ? AND reminder_type = 'review_pending'
        AND status IN ('sent','pending')
        AND updated_at >= DATE_SUB(UTC_TIMESTAMP(),INTERVAL 7 DAY)
    `,[troca.exchange_id,userId]);
    if((lembreteExistente as any[]).length>0){
        return;
    }

    try{
        await enviar_email({
            destinatario:email,
            nomeDestinatario:nome,
            assunto:`[ServiMatch] Como foi sua troca com ${outroNome} ?`,
            html:`
            <div style="font-family:sans-serif;color:#333;">
            <h2>Olá, ${nome}!</h2>
            <p>Notamos que sua troca com <strong>${outroNome}</strong> foi concluída há alguns dias,
             mas você ainda não deixou uma avaliação.</p>
             <p>Sua opinião é fundamental para mantermos a qualidade da plataforma!</p>
             <p>Acesse o ServiMatch e avalie sua experiência.</p>
             <br/>
             <p>Equipe ServiMatch</p>
            </div>
            `,
            texto:`Olá ${nome}, como foi sua troca com ${outroNome}? Avalie sua experiência no ServiMatch`
        })
        await pool.query(`
            INSERT INTO exchange_reminders (exchange_id,user_id,reminder_type,status,updated_at)
            VALUES (?,?,'review_pending','sent',UTC_TIMESTAMP())
        `,[troca.exchange_id,userId]);
        console.log(`[CRON] Lembrete de avaliação enviado para ${email}`);
    }catch(error:any){
        console.error(`[CRON] Erro ao enviar lembrete para ${email}:`,error.message)
    }
}