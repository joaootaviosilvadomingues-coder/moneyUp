# 💰 FinanceFlow — TCC de Finanças Pessoais

Sistema de análise de extratos bancários com inteligência artificial.
Desenvolvido para TCC de curso técnico.

---

## 📁 Estrutura do Projeto

```
financeflow/
│
├── frontend/
│   ├── index.html      → Página principal (interface do usuário)
│   ├── style.css       → Estilos visuais
│   └── script.js       → Lógica do front-end (JavaScript)
│
└── backend/
    ├── server.js           → Inicia o servidor
    ├── package.json        → Lista de dependências
    ├── .env.example        → Modelo das variáveis de ambiente
    │
    ├── routes/
    │   └── rotas.js        → Define as URLs disponíveis
    │
    ├── controllers/
    │   ├── usuarioController.js    → Login e cadastro
    │   ├── financeiroController.js → Upload e análise do extrato
    │   └── metasController.js      → Metas financeiras
    │
    ├── database/
    │   ├── banco.sql       → Script SQL para criar as tabelas
    │   └── conexao.js      → Conexão com o MySQL
    │
    └── uploads/            → Pasta onde os PDFs são salvos temporariamente
```

---

## 🚀 Como instalar e rodar o projeto

### Pré-requisitos

Você precisa ter instalado:
- **Node.js** → https://nodejs.org (versão 18 ou superior)
- **MySQL** → https://dev.mysql.com/downloads/mysql/
- **MySQL Workbench** (opcional, facilita gerenciar o banco) → https://www.mysql.com/products/workbench/

---

### Passo 1 — Criar o banco de dados

1. Abra o **MySQL Workbench** ou o terminal MySQL
2. Execute o arquivo `backend/database/banco.sql`

**Via terminal:**
```bash
mysql -u root -p < backend/database/banco.sql
```

**Via MySQL Workbench:**
1. Clique em File → Open SQL Script
2. Selecione o arquivo `banco.sql`
3. Clique no raio (⚡) para executar

---

### Passo 2 — Configurar as variáveis de ambiente

1. Vá até a pasta `backend/`
2. Copie o arquivo `.env.example` e renomeie para `.env`
3. Abra o `.env` e preencha suas informações:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha_do_mysql
DB_NAME=financeflow
PORT=3000
GEMINI_API_KEY=sua_chave_aqui
```

**Como obter a chave da API Gemini (é de graça!):**
1. Acesse: https://aistudio.google.com/app/apikey
2. Faça login com sua conta Google
3. Clique em **"Create API Key"**
4. Copie a chave gerada
5. Cole no `.env` no campo `GEMINI_API_KEY`

---

### Passo 3 — Instalar as dependências do Node.js

Abra o terminal na pasta `backend/` e execute:

```bash
npm install
```

Este comando vai baixar todas as bibliotecas listadas no `package.json`:
- express (servidor web)
- mysql2 (conexão com MySQL)
- multer (upload de arquivos)
- axios (requisições HTTP)
- bcrypt (criptografia de senhas)
- cors (permite acesso do front-end)
- dotenv (variáveis de ambiente)

---

### Passo 4 — Iniciar o servidor

```bash
node server.js
```

Ou, se quiser reiniciar automaticamente ao salvar (modo de desenvolvimento):
```bash
npx nodemon server.js
```

Você deve ver no terminal:
```
✅ Conectado ao MySQL com sucesso!
🚀 Servidor rodando em: http://localhost:3000
```

---

### Passo 5 — Abrir o front-end

Abra o arquivo `frontend/index.html` diretamente no navegador.

> **Dica:** Use a extensão **Live Server** no VS Code para abrir com reload automático.

---

## 🔧 Como testar as rotas (API)

Você pode testar as rotas usando o **Postman** (https://www.postman.com) ou o **Insomnia**.

### Exemplos de requisições:

**Cadastrar usuário:**
```
POST http://localhost:3000/api/cadastro
Content-Type: application/json

{
  "nome": "João Silva",
  "email": "joao@email.com",
  "senha": "123456"
}
```

**Fazer login:**
```
POST http://localhost:3000/api/login
Content-Type: application/json

{
  "email": "joao@email.com",
  "senha": "123456"
}
```

**Buscar gastos:**
```
GET http://localhost:3000/api/gastos?usuario_id=1
```

**Criar meta:**
```
POST http://localhost:3000/api/metas
Content-Type: application/json

{
  "usuario_id": 1,
  "titulo": "Viagem para a praia",
  "valor_necessario": 2000.00,
  "prazo": "2025-06-01"
}
```

---

## 🤖 Como funciona a integração com a API Gemini

1. O usuário seleciona e envia o PDF do extrato bancário
2. O back-end recebe o arquivo via Multer e o converte para **Base64**
3. O Base64 do PDF + um prompt (instrução) são enviados para a API Gemini
4. A Gemini analisa o documento e retorna um **JSON** com:
   - Resumo financeiro (entradas, saídas, saldo)
   - Gastos separados por categoria
   - Lista de todas as transações
   - Sugestões para economizar
   - Análise geral do perfil financeiro
5. O back-end salva as transações no MySQL
6. O front-end exibe os dados com cards, gráfico e tabela

**Exemplo de JSON retornado pela Gemini:**
```json
{
  "resumo": {
    "total_entradas": 3500.00,
    "total_saidas": 2150.90,
    "saldo": 1349.10
  },
  "gastos_por_categoria": [
    { "categoria": "alimentação", "total": 650.00 },
    { "categoria": "transporte", "total": 180.00 },
    { "categoria": "lazer", "total": 320.90 }
  ],
  "transacoes": [
    {
      "descricao": "Supermercado Extra",
      "valor": 234.50,
      "tipo": "saida",
      "categoria": "alimentação",
      "data": "2024-11-03"
    }
  ],
  "sugestoes_economia": [
    "Seus gastos com lazer representam 15% da renda. Considere reduzir para 10%.",
    "Você gasta R$180 com transporte. Avaliar transporte público pode economizar até R$80/mês."
  ],
  "analise_geral": "Seu saldo é positivo, o que é ótimo! Porém, os gastos com alimentação estão acima da média recomendada de 30% da renda."
}
```

---

## 🗄️ Banco de Dados — Explicação das Tabelas

### Tabela `usuarios`
Guarda quem se cadastrou no sistema.
| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INT | Identificador único |
| nome | VARCHAR | Nome do usuário |
| email | VARCHAR | Email (único) |
| senha | VARCHAR | Senha criptografada |

### Tabela `gastos`
Guarda cada transação do extrato.
| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INT | Identificador único |
| usuario_id | INT | Qual usuário |
| descricao | VARCHAR | Nome do estabelecimento |
| valor | DECIMAL | Valor em reais |
| tipo | ENUM | 'entrada' ou 'saida' |
| categoria | VARCHAR | alimentação, lazer, etc. |
| data_gasto | DATE | Data da transação |

### Tabela `metas`
Guarda os objetivos financeiros.
| Coluna | Tipo | Descrição |
|--------|------|-----------|
| id | INT | Identificador único |
| usuario_id | INT | Qual usuário |
| titulo | VARCHAR | Ex: "Viagem para a praia" |
| valor_necessario | DECIMAL | Quanto precisa guardar |
| valor_atual | DECIMAL | Quanto já guardou |
| prazo | DATE | Data limite |

---

## ❗ Problemas comuns

**"Erro ao conectar no MySQL"**
→ Verifique se o MySQL está rodando e se a senha no `.env` está correta.

**"Erro de conexão" no front-end**
→ Verifique se o servidor Node.js está rodando (`node server.js`).

**"API Gemini retornou erro"**
→ Verifique se a chave `GEMINI_API_KEY` no `.env` está correta.

**"Apenas arquivos PDF são aceitos"**
→ O arquivo deve estar no formato .pdf.

---

## 📚 Tecnologias usadas

| Tecnologia | Para que serve |
|------------|---------------|
| HTML/CSS/JS | Interface do usuário |
| Node.js | Servidor back-end |
| Express.js | Framework para rotas |
| MySQL | Banco de dados |
| Multer | Upload de arquivos |
| Axios | Chamadas HTTP |
| bcrypt | Criptografia de senhas |
| Chart.js | Gráfico de categorias |
| API Gemini | Inteligência artificial |
