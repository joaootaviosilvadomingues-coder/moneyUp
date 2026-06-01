// ============================================================
// metasController.js - Lógica das metas financeiras
// ============================================================

const conexao = require('../database/conexao');

// ============================================================
// LISTAR METAS DO USUÁRIO
// Rota: GET /metas?usuario_id=1
// ============================================================
async function listarMetas(req, res) {
    const usuario_id = req.query.usuario_id;

    if (!usuario_id) {
        return res.status(400).json({ erro: 'Usuário não identificado.' });
    }

    try {
        const [metas] = await conexao.promise().query(
            'SELECT * FROM metas WHERE usuario_id = ? ORDER BY criado_em DESC',
            [usuario_id]
        );

        // Calcula a porcentagem de progresso de cada meta
        const metasComProgresso = metas.map(meta => ({
            ...meta,
            // Ex: se precisa de R$1000 e já tem R$250, está 25% concluído
            progresso: Math.round((meta.valor_atual / meta.valor_necessario) * 100)
        }));

        res.json(metasComProgresso);

    } catch (erro) {
        console.error('Erro ao listar metas:', erro);
        res.status(500).json({ erro: 'Erro ao buscar metas.' });
    }
}

// ============================================================
// CRIAR NOVA META
// Rota: POST /metas
// ============================================================
async function criarMeta(req, res) {
    const { usuario_id, titulo, valor_necessario, prazo } = req.body;

    // Verifica os campos obrigatórios
    if (!usuario_id || !titulo || !valor_necessario) {
        return res.status(400).json({ erro: 'Preencha título e valor da meta.' });
    }

    try {
        await conexao.promise().query(
            'INSERT INTO metas (usuario_id, titulo, valor_necessario, prazo) VALUES (?, ?, ?, ?)',
            [usuario_id, titulo, valor_necessario, prazo || null]
        );

        res.status(201).json({ mensagem: 'Meta criada com sucesso!' });

    } catch (erro) {
        console.error('Erro ao criar meta:', erro);
        res.status(500).json({ erro: 'Erro ao criar meta.' });
    }
}

// ============================================================
// ATUALIZAR VALOR ATUAL DE UMA META
// Rota: PUT /metas/:id
// ============================================================
async function atualizarMeta(req, res) {
    const { id } = req.params;
    const { valor_atual } = req.body;

    try {
        await conexao.promise().query(
            'UPDATE metas SET valor_atual = ? WHERE id = ?',
            [valor_atual, id]
        );

        res.json({ mensagem: 'Meta atualizada!' });

    } catch (erro) {
        console.error('Erro ao atualizar meta:', erro);
        res.status(500).json({ erro: 'Erro ao atualizar meta.' });
    }
}

// ============================================================
// DELETAR META
// Rota: DELETE /metas/:id
// ============================================================
async function deletarMeta(req, res) {
    const { id } = req.params;

    try {
        await conexao.promise().query('DELETE FROM metas WHERE id = ?', [id]);
        res.json({ mensagem: 'Meta removida!' });
    } catch (erro) {
        console.error('Erro ao deletar meta:', erro);
        res.status(500).json({ erro: 'Erro ao deletar meta.' });
    }
}

module.exports = { listarMetas, criarMeta, atualizarMeta, deletarMeta };
