import "dotenv/config";
import express from "express";
import { pool } from "./src/config/database.js";
import errorMiddleware from "./src/middleware/error.js";
import user_router from "./src/modules/users/users.routes.js";
import service_router_wanted from "./src/modules/services_wanted/service_wanted_routes.js";
import service_router_offered from "./src/modules/services_offered/service_offered_routes.js";
import exchange_proposal_router from "./src/modules/exchange_proposals/exchange_proposal_routes.js";
import exchange_router from "./src/modules/exchanges/exchanges.routes.js";
import review_router from "./src/modules/reviews/reviews.routes.js";
import profile_router from "./src/modules/profile/profile.routes.js";
import { setupSwagger } from "./src/config/swagger.js";
import conversas_router from "./src/modules/conversas/conversas.routes.js";
import { createServer } from "node:http";
import { Server } from "socket.io";
import {adicionarConexao,removerConexao,usuarioEstaOnline} from "./src/modules/conversas/presenca.js"; 
import {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from "./src/types/socket.js";
import { enviar_email } from "./src/modules/notifications/workflow1/email.service.js";
import { buscarDadosUsuario_service } from "./src/modules/conversas/conversas.repository.js";
import reminders_router from "./src/modules/notifications/workflow2/reminders.routes.js";
import { buscarParticipantesConversa_service } from "./src/modules/conversas/conversas.service.js";
import { authSocket } from "./src/middleware/authSocket.js";
import {buscaUsuarioId_service,inserirMensagem_service,marcaComoLida_service} from "./src/modules/conversas/conversas.service.js"
import cors from "cors"
import helmet from "helmet";
import { corsOptions,allowedOrigins } from "./src/config/cors.js";
import {iniciarJobNotificacaoAdmin} from "./src/modules/notifications/workflow3/notificarAdminNovoServico.js"
import {iniciarJobAlertaBaixaAvaliacao} from "./src/modules/notifications/workflow5/alertaBaixaAvaliacao.js";
import {iniciarJobLembreteAvaliacao} from "./src/modules/notifications/workflow6/lembreteAvaliacaoPendente.js"

const app = express();
app.set('trust proxy',1);
app.use(helmet());
app.use((req,res,next)=>{
  console.log("ORIGIN RECEBIDA PELO EXPRESS:",req.headers.origin); 
  next(); 
})
app.use(cors(corsOptions));
app.use(express.json({limit:"1mb"})); 

const httpServer = createServer(app);


const io: Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> = new Server(httpServer, {
  cors: corsOptions,
  allowRequest:(req,callback)=>{
  const origin = req.headers.origin;
  console.log("Origem recebida no allowRequest:",JSON.stringify(origin));
  if(!origin){
    return callback(null,true); 
  }
  if(allowedOrigins.includes(origin)){
    return callback(null,true); 
  }
  
  const cleanOrigin = origin.trim().replace(/\/$/,"");

  if(cleanOrigin.includes("servimatch") && cleanOrigin.endsWith(".vercel.app")){
    return callback(null,true);
  }

  console.log(`Socket bloqueado pelo CORS: ${cleanOrigin}`);
  return callback("Origem não autorizada",false);
  }, 
});
io.use(authSocket);


setupSwagger(app);

app.get("/health", async (req, res) => {
  try {
    await pool.query(`SELECT 1`);
    res.status(200).json({ status: "ok", database: "connected" });
  } catch (error:any) {
    console.log("ERRO NA CONEXÃO COM O BANCO:",{
      code:error.code,
      message:error.message,
    });
    return res
      .status(500)
      .json({ status: "error", database: "Erro ao executar servidor" });
  }
});

app.use("/api/users", user_router);
app.use("/api/services-offered", service_router_offered);
app.use("/api/services-wanted", service_router_wanted);
app.use("/api/exchange-proposals", exchange_proposal_router);
app.use("/api/exchange", exchange_router);
app.use("/api/reviews", review_router);
app.use("/api/profile", profile_router);
app.use("/api/conversas",conversas_router);
app.use("/api/notifications/reminders",reminders_router);
app.use(errorMiddleware);

io.on("connection", async (socket) => {
let usuarioId = socket.data.user.id;
let ultimaMensagemTempo = 0;
const MAX_MENSAGEM = 500
const INTERVALO_MINIMO = 1000;

adicionarConexao(usuarioId,socket.id); 
console.log("Conexão registrada:",{
  usuarioId,
  socketId:socket.id,
  online:usuarioEstaOnline(usuarioId)
})
console.log(`Usuário ${usuarioId} conectado`); 
socket.on("join_room", async (payload:{roomId:number}) => {
    try{
    let consulta_banco = await buscaUsuarioId_service(usuarioId,payload.roomId)
  if(consulta_banco){
      socket.join(`conversa:${payload.roomId}`)
}
    }catch(error:any){
      socket.emit("error_message",error.message)
    }
})
socket.on("read_message",async (payload:{conversaId:number,mensagemId:number})=>{
  try{
    const usuarioId = socket.data.user.id; 

    const resultado = await marcaComoLida_service({
      conversaId:payload.conversaId,
      mensagemId:payload.mensagemId, 
      usuarioId
    }); 

    if(!resultado){
      return; 
    }


    io.to(`conversa:${payload.conversaId}`).emit("read_message",resultado,); 
  }catch(error:any){
    socket.emit("error_message",error.message)
  }
})


 socket.on("send_message",async ({roomId,mensagem}:{roomId:number;mensagem:string})=>{
     try{
      const agora = Date.now(); 
      if(agora - ultimaMensagemTempo < INTERVALO_MINIMO){
        return socket.emit("error_message","Você está enviando mensagens muito rápido. Aguarde um segundo.");
      }
      ultimaMensagemTempo = agora;

      if(!mensagem || mensagem.trim().length === 0 ){
        return socket.emit("error_message","A mensagem não pode estar vazia.");
      }

      if(mensagem.length>MAX_MENSAGEM){
        return socket.emit("error_message",`A mensagem excede o limite de ${MAX_MENSAGEM} caracteres.`);
      }

      let usuarioId = socket.data.user.id
      let mensagem_enviada = await inserirMensagem_service(roomId,usuarioId,mensagem);
      const participantes = await buscarParticipantesConversa_service(roomId); 

      if(!participantes){
        throw new Error("Participantes da conversa não encontrados"); 
      }

      const destinatarioId = participantes.proposer_id === usuarioId ? participantes.receiver_id : participantes.proposer_id;

      io.to(`conversa:${roomId}`).emit("receive_message",mensagem_enviada); 

      const destinatarioOnline = usuarioEstaOnline(destinatarioId); 

      if(!destinatarioOnline){
        console.log("Destinatário offline. Enviando notificação para o n8n");
         try{
          const destinatario = await buscarDadosUsuario_service(destinatarioId); 
          const remetente = await buscarDadosUsuario_service(usuarioId);
          if(destinatario && destinatario.email){
            await enviar_email({
              destinatario:destinatario.email,
              nomeDestinatario:destinatario.nome,
              assunto:`
              [ServiMatch] Nova mensagem de ${remetente?.nome || 'um usuário'},
              `,
              html:`
              <div style="font-family:sans-serif;color:#333;">
              <h2>Olá, ${destinatario.nome}!</h2>
              <p>Você recebeu uma nova mensagem de <strong>${remetente?.nome || 'um usuário'}</strong>:</p>
              <blockquote style="border-left:4px solid #ccc; padding-left:10px; color:#555;">
              "${mensagem}"
              </blockquote>
              <p>Acesse a plataforma para responder e continuar a negociação.</p>
              <br/>
              <p>Equipe ServiMatch</p>
              </div>
              `,
              texto:`Olá ${destinatario.nome}, você recebeu uma nova mensagem de ${remetente?.nome}: "${mensagem}". Acesse o ServiMatch para responder.`
            });
            console.log(`E-mail de notificação enviado com sucesso para ${destinatario.email}`)
          }else{
            console.error("Destinatário não possui e-mail cadastrado.");
          }
         }catch(emailError:any){
          console.error("Erro ao enviar notificação para o n8n:",emailError); 
         }
      }
     }catch(error:any){
      socket.emit("error_message",error.message)
     }
    })

  socket.on("disconnect", () => {
    removerConexao(usuarioId,socket.id)
    console.log("Usuário desconectado:", socket.data.user.id);
  });

  if(socket.data.user && socket.data.user.exp){
    const tempoRestante = (socket.data.user.exp * 1000) - Date.now();

    if(tempoRestante>0){
      setTimeout(()=>{
        console.log(`Token do usuário ${socket.data.user.id} expirou. Desconectando....`);
        socket.emit("error_message","Sua sessão expirou. Faça login novamente.");
        socket.disconnect();
      },tempoRestante)
    }else{
      socket.disconnect();
    }
  }

});
const PORT = Number(process.env.PORT) || 3000; 
httpServer.listen(PORT, () => {
  console.log(`Servidor rodando em porta ${PORT}`);
});

iniciarJobNotificacaoAdmin();
iniciarJobAlertaBaixaAvaliacao();
iniciarJobLembreteAvaliacao();