import { enviar_email } from "./email.service.js";

function escapar_html(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function notificar_proposta_recebida(dados) {
  if (!dados || !dados.receiver_email || !dados.receiver_nome) {
    throw new Error("Dados do destinatário da proposta inválidos.");
  }

  const html = `
    <h2>Olá, ${escapar_html(dados.receiver_nome)}!</h2>

    <p>Você recebeu uma nova proposta no ServiMatch.</p>

    <p>
      <strong>Enviada por:</strong>
      ${escapar_html(dados.proposer_nome)}
    </p>

    <p>
      <strong>Serviço oferecido:</strong>
      ${escapar_html(dados.offered_service)}
    </p>

    <p>
      <strong>Serviço desejado:</strong>
      ${escapar_html(dados.wanted_service || "Não especificado")}
    </p>

    <p>
      <strong>Mensagem:</strong>
      ${escapar_html(dados.mensagem)}
    </p>

    <p>Acesse o ServiMatch para visualizar e responder à proposta.</p>
  `;

  const texto = `
Olá, ${dados.receiver_nome}!

Você recebeu uma nova proposta no ServiMatch.

Enviada por: ${dados.proposer_nome}
Serviço oferecido: ${dados.offered_service}
Serviço desejado: ${dados.wanted_service || "Não especificado"}
Mensagem: ${dados.mensagem || ""}

Acesse o ServiMatch para visualizar e responder à proposta.
  `;

  return await enviar_email({
    destinatario: dados.receiver_email,
    nomeDestinatario: dados.receiver_nome,
    assunto: "Você recebeu uma nova proposta no ServiMatch!",
    html,
    texto,
  });
}