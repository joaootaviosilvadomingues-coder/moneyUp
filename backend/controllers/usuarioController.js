// ============================================================
// usuarioController.js - Lógica de cadastro e login
// ============================================================
// O controller é onde fica a lógica de cada rota.
// Ele recebe o pedido (req), processa, e devolve a resposta (res).
// ============================================================

const conexao = require('../database/conexao');
const bcrypt = require('bcryptjs'); // Para criptografar a senha

// ============================================================
// CADASTRAR USUÁRIO
// Rota: POST /cadastro
// ============================================================
async function cadastrar(req, res) {
    // Pega os dados enviados pelo formulário
    const { nome, email, senha } = req.body;

    // Verifica se todos os campos foram preenchidos
    if (!nome || !email || !senha) {
        return res.status(400).json({ erro: 'Preencha todos os campos.' });
    }

    try {
        // Verifica se o email já existe no banco
        const [usuarios] = await conexao.promise().query(
            'SELECT id FROM usuarios WHERE email = ?', [email]
        );

        if (usuarios.length > 0) {
            return res.status(400).json({ erro: 'Email já cadastrado.' });
        }

        // Criptografa a senha antes de salvar (NUNCA salve senha pura!)
        // O número 10 é o "custo" da criptografia (mais alto = mais seguro, porém mais lento)
        const senhaCriptografada = await bcrypt.hash(senha, 10);

        // Salva o usuário no banco de dados
        await conexao.promise().query(
            'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
            [nome, email, senhaCriptografada]
        );

        // Retorna sucesso
        res.status(201).json({ mensagem: 'Cadastro realizado com sucesso!' });

    } catch (erro) {
        console.error('Erro no cadastro:', erro);
        res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
}

// ============================================================
// FAZER LOGIN
// Rota: POST /login
// ============================================================
async function login(req, res) {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ erro: 'Informe email e senha.' });
    }

    try {
        // Busca o usuário pelo email
        const [usuarios] = await conexao.promise().query(
            'SELECT * FROM usuarios WHERE email = ?', [email]
        );

        // Se não encontrou nenhum usuário com esse email
        if (usuarios.length === 0) {
            return res.status(401).json({ erro: 'Email ou senha incorretos.' });
        }

        const usuario = usuarios[0]; // Pega o primeiro (e único) resultado

        // Compara a senha digitada com a senha criptografada no banco
        const senhaCorreta = await bcrypt.compare(senha, usuario.senha);

        if (!senhaCorreta) {
            return res.status(401).json({ erro: 'Email ou senha incorretos.' });
        }

        // Login bem-sucedido! Retorna os dados do usuário (sem a senha)
        res.json({
            mensagem: 'Login realizado!',
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email
            }
        });

    } catch (erro) {
        console.error('Erro no login:', erro);
        res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
}

// Exporta as funções para usar nas rotas
module.exports = { cadastrar, login };
