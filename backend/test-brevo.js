import "dotenv/config";

import { enviar_email } from "./src/modules/notifications/workflow1/email.service.js";

async function testarBrevo() {
  try {
    const resultado = await enviar_email({
      destinatario: process.env.BREVO_SENDER_EMAIL,
      nomeDestinatario: "Teste ServiMatch",
      assunto: "Teste de integração - ServiMatch",
      html: `
        <h2>Integração com Brevo funcionando!</h2>
        <p>Este é um e-mail de teste do backend do ServiMatch.</p>
      `,
      texto: "Integração com Brevo funcionando! Este é um e-mail de teste.",
    });

    console.log("E-mail aceito pelo Brevo!");
    console.log("Message ID:", resultado.messageId);
  } catch (error) {
    console.error("Falha no teste:", error.message);
  }
}

await testarBrevo();