export async function enviar_email({
    destinatario,
    nomeDestinatario,
    assunto,
    html,
    texto,
}){
    const apiKey = process.env.BREVO_API_KEY
    const remetenteEmail = process.env.BREVO_SENDER_EMAIL
    const remententeNome = process.env.BREVO_SENDER_NAME

    if(!apiKey || !remententeNome || !remetenteEmail){
        throw new Error("Configurações do Brevo incompletas");
    }

    if(!destinatario || !assunto || (!html && !texto)){
        throw new Error("Dados obrigatórios para envio do e-mail ausentes")
    }

    const payload = {
        sender:{
            name:remententeNome,
            email:remetenteEmail,
        },
        to:[
            {
                email:destinatario,
                ...(nomeDestinatario ? {name:nomeDestinatario}:{}), 
            },
        ],
        subject: assunto,
        ...(html ? {htmlContent:html}:{}),
        ...(texto ? {textContent:texto}:{}),
    };
    let resposta; 

    try{
        resposta = await fetch("https://api.brevo.com/v3/smtp/email",{
            method:"POST",
            headers:{
                "accept":"application/json",
                "api-key":apiKey,
                "Content-Type":"application/json", 
            },
            body:JSON.stringify(payload),
            signal:AbortSignal.timeout(10000),
        });
    }catch(error){
        if(error.name === "TimeoutError"){
            throw new Error("Tempo limite excedido ao enviar e-mail pelo Brevo."); 
        }
        throw new Error(`Falha na comunicação com o Brevo: ${error.message}`);
    }

    const respostaTexto = await resposta.text(); 
    let resultado = {}; 

    try{
        resultado = respostaTexto ? JSON.parse(respostaTexto) : {}
    }catch{
        resultado = {}
    }
    if(!resposta.ok){
        console.error("Erro retornado pelo Brevo:",{
            status:resposta.status,
            resposta:respostaTexto
        }); 
        throw new Error(`Falha ao enviar e-mail pelo Brevo: HTTP ${resposta.status}`); 
    }
    return {
        messageId: resultado.messageId ?? null,
    }
}