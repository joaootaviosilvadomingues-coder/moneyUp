// ============================================================
// server.js - Arquivo principal do servidor
// ============================================================
// Este é o "coração" do back-end.
// Ele inicia o servidor Express e conecta tudo.
//
// Para rodar: node server.js
// ============================================================

// Carrega as variáveis de ambiente do arquivo .env
require('dotenv').config();

// Importa o Express (framework web para Node.js)
const express = require('express');

// Importa o CORS - permite que o front-end se comunique com o back-end
// Sem CORS, o navegador bloquearia as requisições
const cors = require('cors');

// Importa as rotas que criamos
const rotas = require('./routes/rotas');

// Cria a aplicação Express
const app = express();

// ============================================================
// CONFIGURAÇÕES DO SERVIDOR
// ============================================================

// Permite que o servidor aceite JSON no corpo das requisições
app.use(express.json());

// Permite requisições do front-end (CORS liberado para desenvolvimento)
app.use(cors());

// Define a porta do servidor (usa a variável .env ou 3000 como padrão)
const PORTA = process.env.PORT || 3000;

// ============================================================
// ROTA DE TESTE
// Acesse: http://localhost:3000/
// Se funcionar, o servidor está rodando!
// ============================================================
app.get('/', (req, res) => {
    res.json({ mensagem: '✅ Servidor FinanceFlow rodando!' });
});

// Registra todas as rotas com o prefixo /api
// Ex: POST /api/login, GET /api/gastos
app.use('/api', rotas);

// ============================================================
// INICIA O SERVIDOR
// ============================================================
app.listen(PORTA, () => {
    console.log(`\n🚀 Servidor rodando em: http://localhost:${PORTA}`);
    console.log(`📋 Rotas disponíveis:`);
    console.log(`   POST   /api/cadastro`);
    console.log(`   POST   /api/login`);
    console.log(`   POST   /api/upload`);
    console.log(`   GET    /api/gastos`);
    console.log(`   GET    /api/metas`);
    console.log(`   POST   /api/metas`);
    console.log(`   PUT    /api/metas/:id`);
    console.log(`   DELETE /api/metas/:id\n`);
});
