import cron from 'node-cron'; 
import {pool} from '../../../config/database.js';
import { enviar_email } from '../workflow1/email.service.js'; 

let isRunning = false;

export function iniciarJobAlertaBaixaAvaliacao(){
    cron.schedule('*/30 * * * *',async()=>{
        if(isRunning) return; 
        isRunning = true;

        console.log("[CRON] verificando avaliações de baixa nota..."); 

        try{
            const [rows] = await pool.query(`
            SELECT 
            r.id,
            r.rating,
            r.comment,
            r.created_at,
            avaliado.nome AS nome_avaliado,
            avaliado.email AS email_avaliado,
            avaliador.nome AS nome_avaliador
            FROM reviews r
            INNER JOIN users avaliado ON r.reviewed_id = avaliado.id
            INNER JOIN users avaliador ON r.reviewer_id = avaliador.id
            WHERE r.rating <= 3 AND r.alerta_enviado = 0
            `);
            
            const avaliacoes = rows as any[];

            if(avaliacoes.length === 0){
                return console.log("[CRON] Nenhuma nova avaliação baixa encontrada.");
            }

             let html = `<h2>Alerta de Baixa Avaliação</h2>`;
             html += `<p>Foram registradas <strong>${avaliacoes.length}</strong> novas avaliações com nota baixa na plataforma:</p><ul>`

             avaliacoes.forEach(aval =>{
                html += `
                <li style="margin-bottom:15px;">
                <strong>${aval.nome_avaliado}</strong> recebeu nota <strong style="color:red;">
                ${aval.rating}</strong> de ${aval.nome_avaliador}. <br/>
                <em>"${aval.comment || 'Sem comentário'}"</em>
                </li>
                `;
             });
             html+=`</ul><p>Acesse o painel para verificar o histórico desses usuários.</p>`
             await enviar_email({
                destinatario:'cezarfilipe01@gmail.com',
                nomeDestinatario:'Administrador ServiMatch',
                assunto:`[ServiMatch] Alerta: ${avaliacoes.length} novas avaliações baixas`,
                html:html,
                texto:`Alerta: ${avaliacoes.length} novas avaliações com nota baixa foram registradas.`
             });
             console.log(`[Cron] E-mail de alerta enviado. Total de avaliações: ${avaliacoes.length}`); 

             const idsAvaliados = avaliacoes.map(a=>a.id).join(',');
             await pool.query(`UPDATE reviews SET alerta_enviado = 1 WHERE id IN (${idsAvaliados})`);
        }catch(error:any){
             console.error('[CRON] Erro no alerta de baixa avaliação:',error.message);
        }finally{
            isRunning = false;
        }
    })
}