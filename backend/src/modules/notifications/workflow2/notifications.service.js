export async function notificar_lembrete_troca(dados) {
  if (
    !dados ||
    !dados.email ||
    !dados.nome ||
    !dados.scheduled_date ||
    !dados.location
  ) {
    throw new Error("Dados do lembrete de troca inválidos.");
  }

  const data = new Date(dados.scheduled_date);

  if (Number.isNaN(data.getTime())) {
    throw new Error("Data da troca inválida.");
  }

  const dataFormatada = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(data);

  const html = `
    <h2>Olá, ${escapar_html(dados.nome)}!</h2>

    <p>Este é um lembrete de que você possui uma troca agendada no ServiMatch.</p>

    <p><strong>Data:</strong> ${escapar_html(dataFormatada)}</p>

    <p><strong>Local:</strong> ${escapar_html(dados.location)}</p>

    <p>Não se esqueça do seu compromisso!</p>

    <p>Equipe ServiMatch</p>
  `;

  const texto = `
Olá, ${dados.nome}!

Este é um lembrete de que você possui uma troca agendada no ServiMatch.

Data: ${dataFormatada}
Local: ${dados.location}

Não se esqueça do seu compromisso!

Equipe ServiMatch
  `;

  return await enviar_email({
    destinatario: dados.email,
    nomeDestinatario: dados.nome,
    assunto: "Lembrete: sua troca está agendada!",
    html,
    texto,
  });
}