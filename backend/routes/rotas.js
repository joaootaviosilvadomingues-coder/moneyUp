// ============================================================
// rotas.js - Todas as rotas da aplicação
// ============================================================
// As rotas definem qual URL chama qual função (controller).
// Ex: quando o front-end chama POST /login, 
//     o Express executa a função "login" do usuarioController.
// ============================================================

const express = require('express');
const router = express.Router(); // Cria um roteador

// Importa o multer para lidar com upload de arquivos
const multer = require('multer');
const path = require('path');

// Importa os controllers
const usuarioController = require('../controllers/usuarioController');
const financeiroController = require('../controllers/financeiroController');
const metasController = require('../controllers/metasController');

// ============================================================
// CONFIGURAÇÃO DO MULTER (Upload de arquivos)
// ============================================================
const armazenamento = multer.diskStorage({
    // Define onde o arquivo será salvo
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/'));
    },
    // Define o nome do arquivo salvo
    filename: function (req, file, cb) {
        // Adiciona a data no nome para evitar arquivos com nome igual
        const nomeUnico = Date.now() + '-' + file.originalname;
        cb(null, nomeUnico);
    }
});

// Filtro: aceita apenas arquivos PDF
const filtroArquivo = function (req, file, cb) {
    if (file.mimetype === 'application/pdf') {
        cb(null, true); // Aceita o arquivo
    } else {
        cb(new Error('Apenas arquivos PDF são aceitos!'), false); // Rejeita
    }
};

// Cria o middleware de upload com as configurações acima
const upload = multer({
    storage: armazenamento,
    fileFilter: filtroArquivo,
    limits: { fileSize: 10 * 1024 * 1024 } // Limite de 10MB
});

// ============================================================
// ROTAS DE USUÁRIO
// ============================================================

// POST /cadastro → Cadastrar novo usuário
router.post('/cadastro', usuarioController.cadastrar);

// POST /login → Fazer login
router.post('/login', usuarioController.login);

// ============================================================
// ROTAS FINANCEIRAS
// ============================================================

// POST /upload → Enviar extrato PDF para análise
// O 'extrato' é o nome do campo do formulário no front-end
router.post('/upload', upload.single('extrato'), financeiroController.analisarExtrato);

// GET /gastos?usuario_id=1 → Buscar gastos do usuário
router.get('/gastos', financeiroController.buscarGastos);

// ============================================================
// ROTAS DE METAS
// ============================================================

// GET /metas?usuario_id=1 → Listar metas
router.get('/metas', metasController.listarMetas);

// POST /metas → Criar nova meta
router.post('/metas', metasController.criarMeta);

// PUT /metas/:id → Atualizar valor de uma meta
router.put('/metas/:id', metasController.atualizarMeta);

// DELETE /metas/:id → Deletar uma meta
router.delete('/metas/:id', metasController.deletarMeta);

// Exporta o roteador para usar no server.js
module.exports = router;
