import cron from 'node-cron';
import {pool} from '../../../config/database.js';
import { enviar_email } from '../workflow1/email.service.js';

let isRunning = false;

export function iniciarJobNotificacaoAdmin(){
    cron.schedule('*/15 * * * *',async()=>{
        if(isRunning) return;
        isRunning = true;
        console.log('[Cron] Verificando novos serviços para notificar o admin...');
        try{
            const [servicosOffered] = await pool.query(`
                SELECT id,titulo,descricao,created_at
                FROM services_offered
                WHERE notificacao_admin = 0
            `);
            const [servicosWanted] = await pool.query(`
                SELECT id,titulo,descricao,created_at
                FROM services_wanted
                WHERE notificado_admin = 0
            `);

            const offeredArray = servicosOffered as any[]; 
            const wantedArray = servicosWanted as any[];
            const totalNovos = offeredArray.length + wantedArray.length;

            if(totalNovos===0){
                return console.log('[Cron] Nenhum serviço novo encontrado');
            }
            
            let html = `<h2>ServiMatch - Novos Serviços Cadastrados</h2>`;
            html += `<p>Existem <strong>${totalNovos}</strong> novos serviços aguardando acompanhamento.</p>`;

            if(offeredArray.length>0){
            html += `<h3>🟢 Serviços Oferecidos:</h3><ul>`;
            offeredArray.forEach(s => {
            html += `<li><strong>${s.titulo}</strong>: ${s.descricao}</li>`;
            });
            html += `</ul>`;
            }

            if (wantedArray.length > 0){
            html += `<h3>🔵 Serviços Desejados:</h3><ul>`;
            wantedArray.forEach(s => {
            html += `<li><strong>${s.titulo}</strong>: ${s.descricao}</li>`;
            });
            html += `</ul>`;
            }

            await enviar_email({
                destinatario:'cezarfilipe01@gmail.com',
                nomeDestinatario:'Administrador ServiMatch',
                assunto: `[ServiMatch] ${totalNovos} novos serviços cadastrados`,
                html: html,
                texto: `Existem ${totalNovos} novos serviços aguardando sua análise.`
            });

            console.log(`[Cron] E-mail enviado com sucesso. Total: ${totalNovos}`);

            if(offeredArray.length > 0){
            const idsOffered = offeredArray.map(s => s.id).join(',');
            await pool.query(`UPDATE services_offered SET notificado_admin = 1 WHERE id IN (${idsOffered})`);
            }
            if(wantedArray.length > 0){
            const idsWanted = wantedArray.map(s=>s.id).join(',');
            await pool.query(`UPDATE services_wanted SET notificado_admin = 1 WHERE id IN(${idsWanted})`);    
            }
        }catch(error:any){
            console.error("[Cron] Erro na automação do admin:",error.message);
        }finally{
            isRunning = false
        }
    })
}