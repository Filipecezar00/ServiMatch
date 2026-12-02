import { timingSafeEqual } from "node:crypto";
import { processar_lembretes } from "./reminders.service.js";

export async function executar_lembretes_controller(req, res) {
  const segredoConfigurado = process.env.REMINDERS_CRON_SECRET;

  const autorizacao = req.get("authorization") || "";

  const segredoRecebido = autorizacao.startsWith("Bearer ")
    ? autorizacao.slice(7)
    : "";

  if (!segredoConfigurado) {
    console.error("REMINDERS_CRON_SECRET não configurado.");

    return res.status(503).json({
      message: "Serviço de lembretes temporariamente indisponível.",
    });
  }

  const segredoEsperadoBuffer = Buffer.from(segredoConfigurado);
  const segredoRecebidoBuffer = Buffer.from(segredoRecebido);

  const segredoValido =
    segredoEsperadoBuffer.length === segredoRecebidoBuffer.length &&
    timingSafeEqual(segredoEsperadoBuffer, segredoRecebidoBuffer);

  if (!segredoValido) {
    return res.status(401).json({
      message: "Não autorizado.",
    });
  }

  try {
    const resultado = await processar_lembretes();

    return res.status(200).json({
      message: "Processamento dos lembretes concluído.",
      resultado,
    });
  } catch (error) {
    console.error("Erro ao executar workflow de lembretes:", {
      erro: error.message,
    });

    return res.status(500).json({
      message: "Erro interno ao processar os lembretes.",
    });
  }
}