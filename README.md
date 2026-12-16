# Odobot

Protótipo de assistente para consultórios odontológicos. O dentista entra no painel para consultar pacientes e agendamentos e conversar com o Odobot. O chat mantém uma sessão por dentista e usa o histórico salvo no MySQL.

## Componentes

- **Frontend:** React, TypeScript e Vite (`frontend/`).
- **API:** NestJS e TypeORM (`backend/`).
- **Agente:** FastAPI, LangGraph e Ollama (`ai/`).
- **Banco:** MySQL compartilhado pelo backend e pelo agente.

## Requisitos

- Node.js e npm.
- Python 3 e o ambiente virtual em `ai/.venv`.
- MySQL em execução, com o schema do Odobot criado.
- Ollama em execução com o modelo `llama3.2` disponível.

O TypeORM está configurado com `synchronize: false`. O projeto não inclui migrações para criar o schema; configure o banco antes de iniciar os serviços.

## Configuração local

Configure os arquivos locais `.env` e não os compartilhe nem os envie ao Git:

- `backend/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `JWT_SECRET`. As chaves `OBSERVE_APP_KEY` e `OBSERVE_APP_SECRET` são opcionais.
- `ai/app/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.

Use os mesmos dados de conexão com o banco nos dois arquivos. Defina um `JWT_SECRET` longo e exclusivo para o ambiente.

Na primeira configuração, instale as dependências:

```powershell
cd backend
npm install
cd ..\frontend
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
# Testes do agente
Set-Location ai
.\.venv\Scripts\python.exe -m unittest -v test_core
```

## Escopo atual

- O fluxo do painel e do chat é voltado ao dentista autenticado.
- As rotas de pacientes, agendamentos, atendimentos e assistentes limitam o acesso ao dentista autenticado.
- A leitura de especialidades é pública; alterações exigem papel de administrador, para o qual ainda não há fluxo de login.
- O login de paciente ainda não emite token nem habilita uma área autenticada para pacientes.

Use dados fictícios no protótipo. Antes de disponibilizar dados reais de saúde, prepare e revise o ambiente, as permissões, os backups e os controles de privacidade.
