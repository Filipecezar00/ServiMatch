# ServiMatch

![Status](https://img.shields.io/badge/status-MVP-green)
![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?logo=node.js&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-Expo-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![TiDB](https://img.shields.io/badge/TiDB-MySQL-4479A1?logo=mysql&logoColor=white)

> Plataforma de troca de serviços onde pessoas conectam suas habilidades às necessidades de outras — sem dinheiro, apenas troca de conhecimento.

O **ServiMatch** é uma aplicação full-stack de economia colaborativa que permite que usuários ofereçam e procurem serviços em um modelo de troca direta (barter). Em vez de pagar por um serviço, você troca o que sabe fazer pelo que precisa aprender.

**Problema resolvido:** O software resolve a dupla coincidência de vontades nas trocas, aproximando pessoas que possuem uma habilidade específica daquelas que precisam dela. Sem a necessidade de dinheiro, o ServiMatch permite negociar trocas justas.

### Diferenciais técnicos:
* Chat em tempo real com WebSocket (Socket.IO)
* Automações de e-mail (lembretes, alertas, notificações)
* Um único código rodando em iOS, Android e Web (React Native + Expo)
* Endurecimento de segurança (CORS, Rate Limit, Helmet, JWT)
* Suporte a tema claro/escuro automático

---

##  Funcionalidades (Core Loop Completo)

O ciclo de vida completo de uma troca foi implementado e validado:

1. **Descobrir** — Home com busca por texto e filtro por categoria, mostrando serviços oferecidos e procurados.
2. **Propor** — Envio de proposta vinculando um serviço oferecido a um serviço desejado, com mensagem de detalhes.
3. **Aceitar/Rejeitar** — O destinatário pode aprovar (gerando uma troca) ou recusar a proposta.
4. **Agendar** — Definição de local e data/hora do encontro presencial.
5. **Concluir** — Ambos os participantes confirmam a realização do serviço.
6. **Avaliar** — Sistema de estrelas (1 a 5) e comentário, construindo a reputação do usuário.

**Funcionalidades Complementares:**
* Chat em tempo real com indicador de "visualizado"
* Notificações por e-mail quando o usuário está offline
* Perfil com foto, bio, histórico de trocas e avaliações recebidas
* Tema claro, escuro e automático (segue o sistema)
* Upload de imagens para os serviços (Cloudinary)
* Sistema de lembretes: 24h antes da troca, avaliação pendente, alertas para o admin

---

##  Decisões de Arquitetura

* **Monorepo (Front + Back no mesmo repositório):** Escolhido para facilitar o versionamento e a Integração Contínua (CI), permitindo que alterações no contrato da API e no consumo fossem feitas em um único Pull Request.
* **Camada de Serviços e Repositórios (Backend):** O padrão `Controller -> Service -> Repository` foi adotado para isolar as regras de negócio das queries SQL, tornando o código testável com Jest e fácil de escalar.
* **Enhancement (aprimoramento progressivo) via `Platform.OS`:** Adição de features exclusivas do navegador (como `hover`, `cursor: pointer` e grids dinâmicos) sem quebrar a experiência mobile, preservando a usabilidade na web.
* **Cron Jobs no Backend em vez de Fila (Redis/BullMQ):** Para o MVP, utilizei o `node-cron` acoplado ao Node.js para automações de buscas no banco de dados (lembretes de 24h, cobrança de avaliação, alertas de admin) que rodam em background sem a necessidade de manter um serviço extra de filas rodando.
* **Status de Idempotência no Banco:** Para evitar envio duplicado de e-mails (spam) nos serviços de automação, criei colunas como `notificado_admin` e `alerta_enviado`. Assim, mesmo que o cron rode a cada minuto, ele só processa registros que ainda não foram notificados.

###  Diagrama Arquitetural do Projeto
<img width="599" height="403" alt="arquitetura_servimatch" src="https://github.com/user-attachments/assets/c00cb9ad-1a36-403a-aa06-052d85bd73e7" />

---

## Principais Desafios Técnicos e Como Foram Superados

### O Erro 403 no Socket.IO (CORS)
**Desafio:** Requisições de WebSocket bloqueadas no frontend com a URL de produção da Vercel.
**Solução:** 
* No backend, alterei o `allowRequest` do Socket.IO e o `corsOptions` para aceitar origens dinâmicas via Expressão Regular (`/^https:\/\/servimatch.*\.vercel\.app$/`).
* No frontend, adicionei `withCredentials: true` e forcei `transports: ["websocket", "polling"]`.
* **Lição aprendida:** CORS para WebSockets é muito mais rigoroso que para requisições HTTP tradicionais, e o cache do navegador pode mascarar correções no servidor.

### CI/CD e o ESM (ECMAScript Modules)
**Desafio:** O pipeline de CI (GitHub Actions) falhava porque os testes em Jest utilizavam ES Modules, e uma dependência recém-criada (`buscar_dados_notificacao`) não estava mapeada no mock do teste.
**Solução:** Ajustei o `jest.unstable_mockModule` para incluir a nova função. Configurei o `package.json` com `"type": "module"` e o Jest com a flag `--experimental-vm-modules`, garantindo que o CI ficasse verde e bloqueasse PRs com erros.

### Inicialização do Servidor Render e o Timeout do Axios
**Desafio:** O plano gratuito do Render desliga o backend após 15 minutos de inatividade. O Axios do frontend (timeout de 10s) abortava a requisição antes do servidor acordar (que demorava ~50s).
**Solução:** Aumentei o timeout do Axios para 30s, implementei o UptimeRobot para fazer um "ping" no endpoint `/health` a cada 5 minutos e tratei o erro de timeout exibindo uma mensagem intuitiva no Toast.

### A Migração dos Workflows do n8n para o Backend
**Desafio:** Havia 6 workflows rodando no n8n. A dependência externa tornava o debug lento e o custo futuro imprevisível.
**Solução:** 
* **Eventos em Tempo Real (Chat):** A lógica saiu do Webhook e foi para dentro do evento `socket.on("send_message")`. Se o destinatário estiver offline, o backend dispara o e-mail pelo Brevo imediatamente.
* **Eventos Agendados (Cron):** Utilizei `node-cron` para consultar as tabelas específicas e disparar e-mails.
* **Isolamento de Falhas:** O envio de e-mail foi envolto em `try/catch`, garantindo que se o Brevo cair, o chat continue funcionando.

---

## Workflow de Desenvolvimento Assistido por IA

Este projeto foi construído utilizando práticas modernas de desenvolvimento assistido por Inteligência Artificial. Ferramentas de IA (LLMs voltados à programação) foram utilizadas para otimizar o desenvolvimento, enquanto as decisões finais de engenharia, arquitetura e segurança permaneceram sob minha responsabilidade como desenvolvedor.

**Como a IA foi utilizada:**
* **Geração de Boilerplate:** Aceleração na criação de estruturas repetitivas (controllers, models, estilizações React Native).
* **Refatoração e Tipagem:** Auxílio na tipagem em TypeScript do código de Socket.IO e investigação de erros complexos.
* **Escrita de Testes:** Apoio na estruturação inicial de testes unitários com Jest e mocks de ESM.
* **Debugging Avançado:** Apoio na investigação de problemas de CORS (HTTP 403).

**Minhas decisões e responsabilidades como desenvolvedor:**
* **Arquitetura do Banco de Dados:** Modelagem relacional e estratégias de idempotência.
* **Regras de Negócio:** Definição e implementação do *core loop* (propostas, trocas, avaliações).
* **Estratégia de Segurança:** CORS, Rate Limiting, Helmet, JWT no Socket.IO.
* **UI/UX (Mobile-First):** Definição dos fluxos de navegação, tema e adaptação para a Web.

---

##  Stack Técnica

### Backend
* **Node.js + Express** (API REST)
* **TypeScript** (tipagem estática)
* **TiDB** (MySQL serverless)
* **JWT** (autenticação)
* **Socket.IO** (WebSocket para chat)
* **Brevo** (envio de e-mails)
* **Cloudinary** (upload de imagens)
* **node-cron** (agendamento de tarefas)
* **Jest + Supertest** (testes)
* **Swagger** (documentação)

### Frontend
* **React Native + Expo** (iOS, Android e Web)
* **TypeScript**
* **React Navigation** (Drawer, Stack)
* **React Query** (cache de estado)
* **Zustand** (estado global)
* **Socket.IO Client** (chat)
* **Expo Image Picker**

### DevOps & Infra
* **Render** (backend)
* **Vercel** (frontend web)
* **GitHub Actions** (CI)
* **TiDB Cloud** (banco de dados)
* **UptimeRobot** (monitoramento de cold start)

### Segurança Implementada (Hardening)
* **Rate Limit:** Limite de tentativas de login e limite global na API.
* **Trust Proxy:** Configurado no Render para identificar o IP real do cliente.
* **Helmet:** Headers HTTP de segurança.
* **CORS:** Whitelist de origens + Regex para previews dinâmicos.
* **Autenticação JWT:** Validação em todas as rotas protegidas.
* **Socket Authentication:** Handshake com JWT.
* **Validação de Payload:** Limite de 500 caracteres e frequência de 1 msg/s no chat.
* **Segredos:** Credenciais em variáveis de ambiente.

---

## Como Rodar Localmente

### Pré-requisitos
* **Node.js 20+**
* **Banco de Dados MySQL** (TiDB Cloud gratuito ou local)
* **Conta no Brevo** (envio de e-mails)
* **Conta no Cloudinary** (upload de imagens)

### 1. Clone o repositório
git clone https://github.com/Filipecezar00/ServiMatch.git
cd ServiMatch

### 2. Backend
```
bash
cd backend
npm install

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env com suas credenciais

# Inicie o servidor em modo de desenvolvimento
npm run dev
O backend estará disponível em http://localhost:4000.
Documentação Swagger: http://localhost:4000/api-docs.

Nota sobre Build de Produção:
Para rodar em modo de produção (simulando o Render), execute:
npm run build
npm start

```
### 3. Frontend
```bash
cd frontend/servimatch
npm install

# Configure o .env apontando para o backend local
echo "EXPO_PUBLIC_API_URL=http://localhost:4000/api" > .env

# Rode a versão Web
npx expo start --web

# Ou rode no celular (via Expo Go)
npx expo start --tunnel

```
## Testes

O backend possui testes automatizados cobrindo as regras de negócio críticas.

```bash
cd backend
npm test
Cobertura atual:

    Autenticação (cadastro, login)

    Criação de serviços (oferecidos e procurados)

    Criação e mudança de status de propostas (transações)

    Sistema de avaliações

O pipeline de CI no GitHub Actions executa automaticamente: npm ci, npm test e npm run build.
```
## Deploy

| Serviço | Plataforma | URL |
| :--- | :--- | :--- |
| Backend API | Render | [https://servimatch-zs3n.onrender.com](https://servimatch-zs3n.onrender.com) |
| Frontend Web | Vercel | [https://servimatch-servimatch.vercel.app](https://servimatch-servimatch.vercel.app) |
| Documentação | Swagger | [https://servimatch-zs3n.onrender.com/api-docs](https://servimatch-zs3n.onrender.com/api-docs) |
| Banco de Dados | TiDB Cloud | Gerenciado |

## Imagens do Sistema

## TELA DE LOGIN
<img width="799" height="632" alt="image" src="https://github.com/user-attachments/assets/7ada287a-4fec-4877-b214-a9470e25bf80" />

## TELA HOME
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/2ed89915-cb9e-4ab2-b30b-7a4205f41074" />

## TELA DE MINHAS TROCAS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/a8ada989-34ec-4e24-b8fe-ba6e6798b848" />

## TELA DE MINHAS PROPOSTAS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/dd828d05-afa1-4daf-94cd-825d4b180468" />

## TELA DE CHAT DE CONVERSAS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/91f08ed4-8a5d-43d6-8563-dfa2aad8e895" />

## TELA DE LISTA DE CONVERSAS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/7087338d-3bdc-4fac-b633-6e51ad63b36f" />

## TELA DE SERVIÇOS OFERECIDOS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/5feeb5cb-078d-4fd4-a3c2-e8f6c4455b41" />

## TELA DE SERVIÇOS DESEJADOS
<img width="1357" height="643" alt="image" src="https://github.com/user-attachments/assets/c8790e85-e150-4af3-a68e-901039c3bd3f" />


## Autor

**Filipe Cezar**
* GitHub: [@Filipecezar00](https://github.com/Filipecezar00)
* LinkedIn: [Filipe Cezar](https://www.linkedin.com/in/filipe-cezar-746954349/)
