# Odobot

Protótipo de assistente para consultórios odontológicos. O dentista entra no painel para consultar pacientes e agendamentos e conversar com o Odobot. O chat mantém uma sessão por dentista e usa o histórico salvo no MySQL.

## Componentes

- **Frontend web:** React, TypeScript e Vite (`frontend/`).
- **Aplicativo mobile:** React Native com Expo (`mobile/`).
- **API:** NestJS e TypeORM (`backend/`).
- **Agente:** FastAPI, LangGraph e Ollama (`ai/`).
- **Banco:** MySQL compartilhado pelo backend e pelo agente.

## Preparação para acesso público

O código aceita os endereços dos serviços por variáveis de ambiente. Copie os arquivos `.env.example` correspondentes e configure os valores no ambiente de execução, sem enviar segredos ao Git:

- `backend/.env`: `AI_AGENT_URL` aponta para a URL privada do agente; `CORS_ORIGINS` lista, separados por vírgula, os domínios HTTPS do frontend web e Expo Web permitidos; `DB_*` e `JWT_SECRET` configuram o banco e a assinatura dos tokens.
- `frontend/.env`: `VITE_API_URL` aponta para a URL HTTPS pública da API e é incorporada ao bundle durante a compilação.
- `ai/app/.env`: `OLLAMA_BASE_URL` aponta para o serviço Ollama na rede privada do ambiente; `DB_*` conecta o agente ao mesmo MySQL usado pela API.
- Mobile: defina `EXPO_PUBLIC_API_URL` no ambiente EAS de build para a URL HTTPS pública da API.

Hospede frontend, API, agente, Ollama e MySQL na mesma implantação ou em serviços conectados por uma rede privada. Somente o frontend e a API devem ser acessíveis pela internet; restrinja MySQL e Ollama à rede interna e use HTTPS na entrada pública. Ao iniciar o agente em uma rede de containers, faça-o escutar na interface de rede com `uvicorn ai.app:api --host 0.0.0.0 --port 8000`, mas permita conexões à porta 8000 somente da API. O build web deve ser gerado com `VITE_API_URL` já definido. Não use endereços `localhost` ou IPs privados da rede doméstica no APK ou no bundle público.

Isso prepara as URLs e a política de origens no código, mas não publica o sistema. O schema inicial do MySQL está em `deploy/mysql/init/001-initial-schema.sql` e é aplicado automaticamente pelo container MySQL quando ele inicializa um volume de dados vazio. O TypeORM mantém `synchronize: false`; alterações futuras do schema devem ser registradas como novas migrações. Em um volume que já contém dados, o script de inicialização não é executado automaticamente. Valide a persistência do agente e o fluxo de chat no ambiente escolhido antes de inserir dados reais de pacientes.

### Preparação de uma VPS Linux

Os arquivos `deploy/compose.yaml`, `deploy/Caddyfile` e os Dockerfiles dos três serviços preparam uma implantação em uma VPS Linux com Docker Compose. O Caddy recebe o tráfego público nas portas 80/443, solicita e renova o certificado HTTPS, e encaminha `/api/*` à API removendo o prefixo `/api`. MySQL, Ollama e o agente não publicam portas no host.

Antes de iniciar:

- Use uma VPS com Docker Engine e o plugin Docker Compose instalados, endereço IPv4 público e recursos suficientes para executar o modelo Ollama. O desempenho do modelo depende da CPU/RAM disponíveis; verifique os requisitos do provedor antes de contratar.
- Configure o DNS do domínio para apontar para o IPv4 da VPS e permita tráfego TCP nas portas 80 e 443. Não exponha as portas do MySQL, Ollama ou agente.
- Copie `deploy/.env.example` para `deploy/.env`, substitua o domínio, e-mail e todos os valores de senha/segredo por valores exclusivos e fortes. Não envie `deploy/.env` ao Git.
- O primeiro `docker compose up` cria as tabelas do Odobot e do histórico do agente se o volume MySQL estiver vazio. Se o volume já tiver sido inicializado, faça backup e aplique a migração manualmente antes de iniciar a nova versão. Não use dados reais de pacientes até validar backups, privacidade e persistência do chat.

No diretório raiz do repositório na VPS, inicie os serviços:

```sh
docker compose --env-file deploy/.env -f deploy/compose.yaml build
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d
docker compose --env-file deploy/.env -f deploy/compose.yaml exec ollama ollama pull llama3.2
```

Se mudar `OLLAMA_MODEL`, baixe esse mesmo modelo no último comando. Para gerar o APK, configure `EXPO_PUBLIC_API_URL` no ambiente EAS como `https://<PUBLIC_HOSTNAME>/api` antes do build. O frontend web já é compilado com o caminho relativo `/api`.

## Requisitos

- Node.js e npm.
- Python 3 e o ambiente virtual em `ai/.venv`.
- MySQL em execução, com o schema do Odobot criado.
- Ollama em execução com o modelo `llama3.2` disponível.

O TypeORM está configurado com `synchronize: false`. Em uma instalação Docker nova, `deploy/mysql/init/001-initial-schema.sql` cria as tabelas quando o MySQL inicializa seu volume vazio.

## Configuração local

Configure os arquivos locais `.env` e não os compartilhe nem os envie ao Git:

- `backend/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `AI_AGENT_URL` e `CORS_ORIGINS`. As chaves `OBSERVE_APP_KEY` e `OBSERVE_APP_SECRET` são opcionais.
- `ai/app/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.
- `frontend/.env`: copie `frontend/.env.example`; em desenvolvimento, a API usa `http://localhost:3000` por padrão.
- `mobile/.env`: copie `mobile/.env.example` e configure `EXPO_PUBLIC_API_URL` com o endereço da API acessível pelo aparelho.

Use os mesmos dados de conexão com o banco nos dois arquivos. Defina um `JWT_SECRET` longo e exclusivo para o ambiente.

Na primeira configuração, instale as dependências:

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..\mobile
npm install
cd ..
py -m venv ai\.venv
.\ai\.venv\Scripts\python.exe -m pip install -r ai\requirements.txt
```

Inicie MySQL e Ollama primeiro. Depois, abra três terminais a partir da pasta raiz do projeto:

```powershell
# Terminal 1: API NestJS
Set-Location backend
npm run start:dev
```

```powershell
# Terminal 2: agente FastAPI (execute a partir da raiz do projeto)
.\ai\.venv\Scripts\python.exe -m uvicorn ai.app:api --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 3: frontend
Set-Location frontend
npm run dev
```

Abra `http://localhost:5173`. O frontend usa a API em `http://localhost:3000`; a API encaminha as mensagens do chat ao agente em `http://127.0.0.1:8000`.

Para iniciar o aplicativo mobile, configure primeiro `mobile/.env` e rode:

```powershell
Set-Location mobile
npx expo start
```

Use o Expo Go para ler o QR code. Emulador Android usa normalmente `http://10.0.2.2:3000`; simulador iOS usa `http://localhost:3000`; em aparelho físico, descubra o IPv4 do computador com `ipconfig`, use `http://<IPv4>:3000` em `EXPO_PUBLIC_API_URL` e mantenha ambos na mesma rede. O `localhost` do aparelho aponta para o próprio aparelho, não para o computador. A porta 3000 também precisa estar acessível pelo firewall.

Para abrir uma prévia no navegador do computador (inclusive no navegador integrado do VS Code), rode `npm run web` em `mobile/` e abra a URL local informada pelo Expo. O backend permite essa prévia local do Expo em `http://localhost:8081`, além do frontend Vite em `http://localhost:5173`. Essa prévia usa armazenamento do navegador apenas para desenvolvimento; no app nativo, a sessão usa armazenamento seguro do dispositivo.

O comando `npm run build` no mobile exporta o bundle Android, não gera um APK/IPA assinado para distribuição. Para gerar o APK beta interno, o projeto inclui o perfil EAS `preview`:

1. Instale/autentique o EAS CLI e vincule o projeto Expo: `npx eas-cli login` e `npx eas-cli init`, executados em `mobile/`.
2. No projeto Expo, configure `EXPO_PUBLIC_API_URL` no ambiente EAS `preview`, apontando para a URL HTTPS pública da API. O endereço local do `.env` não funciona no APK instalado em outro aparelho.
3. Execute `npx eas-cli build --profile preview --platform android` em `mobile/`. Ao terminar, o EAS fornece o link para baixar o APK.

O identificador Android configurado é `com.odobot.mobile`. Há um APK local anterior em `mobile/android/app/build/outputs/apk/release/app-release.apk` (versão 1.0.1, código 2), mas ele contém a URL privada `http://192.168.0.11:3000` e só pode funcionar na rede local correspondente. Não distribua esse artefato. Gere um novo APK depois de publicar a API e definir sua URL HTTPS no ambiente EAS `preview`; o build EAS depende da autenticação da conta Expo vinculada.

## Testes e validação

```powershell
# Backend
Set-Location backend
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run lint
```

```powershell
# Frontend
Set-Location frontend
npm run build
npm run lint
```

```powershell
# Mobile
Set-Location mobile
npm test
npm run typecheck
npm run build
```

```powershell
# Testes do agente
Set-Location ai
.\.venv\Scripts\python.exe -m unittest -v test_core
```

## Escopo atual

- O fluxo do painel e do chat é voltado ao dentista autenticado.
- O aplicativo mobile oferece cadastro/login de dentista, visão geral, pacientes, agendamentos e chat; no app nativo, o JWT é mantido no armazenamento seguro do dispositivo.
- As rotas de pacientes, agendamentos, atendimentos e assistentes limitam o acesso ao dentista autenticado.
- A leitura de especialidades é pública; alterações exigem papel de administrador, para o qual ainda não há fluxo de login.
- O login de paciente ainda não emite token nem habilita uma área autenticada para pacientes.

Use dados fictícios no protótipo. Antes de disponibilizar dados reais de saúde, prepare e revise o ambiente, as permissões, os backups e os controles de privacidade.
