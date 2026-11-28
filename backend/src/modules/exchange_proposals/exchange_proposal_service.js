import AppError from "../../utils/AppError.js";
import {
  criar,
  buscar_offered_service,
  buscar_wanted_service,
  verify_pending,
  buscar_proposta_porId,
  alterar_status_repository,
  exchange_criar,
  listarPropostasEnviadas_repository,
  listaPropostasRecebidas_repository,
  buscar_dados_notificacao
} from "./exchange_proposal_repository.js";
import {notificar_proposta_recebida} from "../../integrations/n8n.js"
import { pool } from "../../config/database.js";

export async function criar_service(
  proposer_id,
  receiver_id,
  offered_service_id,
  wanted_service_id,
  mensagem,
) {
  if (Number(proposer_id) === Number(receiver_id)) {
    throw new AppError(
      "Você não pode enviar uma proposta para você mesmo",
      403,
    );
  }
  if (mensagem !== null && mensagem !== undefined) {
    if (mensagem.trim().length == 0 || mensagem.trim().length > 200) {
      throw new AppError(
        "Mensagem inválida ou excede o limite de caracteres",
        400,
      );
    }
  }

  wanted_service_id = wanted_service_id || null;

  const busca_offered = await buscar_offered_service(offered_service_id);

  if (!busca_offered) {
    throw new AppError("Um dos serviços selecionados não existe", 404);
  }
  if (Number(busca_offered.user_id) !== Number(proposer_id)) {
    throw new AppError("O serviço oferecido não pertence ao proponente", 409);
  }
  if(wanted_service_id!==null){
  const busca_wanted = await buscar_wanted_service(wanted_service_id);
  if(!busca_wanted){
    throw new AppError("O serviço desejado não existe",404);
  }
  if(Number(busca_wanted.user_id)!== Number(receiver_id)){
    throw new AppError("O serviço desejado não pertence ao destinatario",409)
  }
  }

  if (Number(busca_wanted.user_id) !== Number(receiver_id)) {
    throw new AppError("O serviço desejado não pertence ao destinatário", 409);
  }

  const offered_pending = await verify_pending(
    offered_service_id,
    wanted_service_id,
  );
  if (offered_pending) {
    throw new AppError(
      "Já existe uma proposta pendente para esses serviços",
      409,
    );
  }

  const idCriado = await criar(
    proposer_id,
    receiver_id,
    offered_service_id,
    wanted_service_id,
    mensagem,
  );

  const dados_notificacao = await buscar_dados_notificacao(idCriado);

  if(dados_notificacao){
    try{
      await notificar_proposta_recebida(dados_notificacao); 
      console.log("Notificação enviada com sucesso para o n8n"); 
    }catch(error){
      console.error("Falha ao enviar notificação para o n8n:",error.message); 
    }
  }

  return {
    id: idCriado,
    proposer_id,
    receiver_id,
    offered_service_id,
    wanted_service_id,
    mensagem,
    status: "pending",
  };
}

export async function mudar_status(id, usuarioId, statusProposta) {
  const proposal = await buscar_proposta_porId(id);

  if (!proposal) {
    throw new AppError("Não foi possivel localizar essa proposta", 404);
  }

  if (Number(proposal.receiver_id) !== Number(usuarioId)) {
    throw new AppError("Você não pode alterar essa proposta", 403);
  }

  if (statusProposta !== "accepted" && statusProposta !== "rejected") {
    throw new AppError("Esse status não é válido", 403);
  }

  if (proposal.status !== "pending") {
    throw new AppError("Essa proposta já foi aceita ou recusada", 409);
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const retorno_banco = await alterar_status_repository(
      id,
      statusProposta,
      connection,
    );

    if (retorno_banco === 0) {
      throw new AppError("Essa proposta já foi processada por outra requisição.", 409);
    }

    if (statusProposta === "accepted") {
      await exchange_criar(proposal.id, connection);
    }
    await connection.commit();
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    if(error instanceof AppError){
      throw error;
    }

    console.error("Erro na transação:",error);
    throw new AppError("Erro ao atualizar o status da proposta", 500);
  } finally {
    if (connection) {
      connection.release();
    }
  }
  return { id, statusProposta };
}

export async function listarPropostasEnviadas_service(usuarioId) {
  if (!usuarioId) {
    throw new AppError("Nenhum usuário está vinculado a essa proposta!");
  }

  const resposta = await listarPropostasEnviadas_repository(usuarioId);
  return resposta;
}

export async function listaPropostasRecebidas_service(usuarioId) {
  if (!usuarioId) {
    throw new AppError("Nenhum usuário está vinculado a essa proposta!");
  }
  const resposta = await listaPropostasRecebidas_repository(usuarioId);
  return resposta;
}
