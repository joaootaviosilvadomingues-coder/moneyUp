<?php
// ============================================================
// login.php - Rota de login do usuário (POST)
// ============================================================
// Este arquivo recebe email e senha do formulário de login
// e verifica se estão corretos no banco de dados.
//
// O que ele faz:
//   1. Recebe email e senha do front-end (via fetch/JSON)
//   2. Busca o usuário no banco pelo email
//   3. Compara a senha digitada com o hash salvo no banco
//      usando password_verify() (comparação segura do bcrypt)
//   4. Se tudo bater, retorna os dados do usuário (SEM a senha!)
//
// SEGURANÇA:
// - Nunca dizemos se foi o email ou a senha que está errado.
//   Mensagem genérica: "Email ou senha incorretos."
//   Isso evita que um atacante descubra quais emails existem.
// - password_verify() compara hashes de forma segura (timing-safe).
// ============================================================


// ============================================================
// HEADERS (CORS + JSON)
// ============================================================
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Trata preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Verifica se é POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['erro' => 'Use o método POST para fazer login.']);
    exit;
}


// ============================================================
// CONEXÃO COM O BANCO
// ============================================================
require_once __DIR__ . '/database/conexao.php';


// ============================================================
// RECEBE OS DADOS DO FRONT-END
// ============================================================
$dadosRecebidos = json_decode(file_get_contents('php://input'));

$email = isset($dadosRecebidos->email) ? trim($dadosRecebidos->email) : '';
$senha = isset($dadosRecebidos->senha) ? $dadosRecebidos->senha       : '';


// ============================================================
// VALIDAÇÃO DOS CAMPOS
// ============================================================
if (empty($email) || empty($senha)) {
    http_response_code(400);
    echo json_encode(['erro' => 'Informe email e senha.']);
    exit;
}


// ============================================================
// BUSCA O USUÁRIO NO BANCO PELO EMAIL
// ============================================================
// SELECT * pega todas as colunas (id, nome, email, senha)
// Precisamos da senha (hash) para comparar com password_verify()
//
// Usamos Prepared Statement (?) para segurança contra SQL Injection.
// ============================================================
try {
    $stmt = $conexao->prepare('SELECT * FROM usuarios WHERE email = ?');
    $stmt->execute([$email]);

    // fetch() retorna a primeira linha encontrada ou false se não encontrar
    $usuario = $stmt->fetch();

    // Se não encontrou nenhum usuário com esse email
    if (!$usuario) {
        http_response_code(401); // 401 = Não autorizado
        echo json_encode(['erro' => 'Email ou senha incorretos.']);
        exit;
    }


    // ============================================================
    // COMPARA A SENHA DIGITADA COM O HASH DO BANCO
    // ============================================================
    // password_verify() faz a comparação segura:
    //   - Pega a senha que o usuário digitou ("123456")
    //   - Pega o hash que está no banco ("$2y$10$xN5p...")
    //   - Aplica o mesmo algoritmo bcrypt na senha digitada
    //   - Compara os dois hashes
    //   - Retorna true se baterem, false se não
    //
    // IMPORTANTE: Nunca compare senhas com == ou ===!
    // Sempre use password_verify() pois ele é "timing-safe"
    // (protege contra ataques de timing).
    // ============================================================
    $senhaCorreta = password_verify($senha, $usuario['senha']);

    if (!$senhaCorreta) {
        http_response_code(401);
        // Mesma mensagem genérica (não revela se foi email ou senha)
        echo json_encode(['erro' => 'Email ou senha incorretos.']);
        exit;
    }


    // ============================================================
    // LOGIN BEM-SUCEDIDO!
    // ============================================================
    // Retorna os dados do usuário para o front-end.
    //
    // ATENÇÃO: Retornamos apenas id, nome e email.
    // NUNCA retorne a senha (hash) para o front-end!
    // Mesmo sendo um hash, é informação sensível.
    // ============================================================
    http_response_code(200);
    echo json_encode([
        'mensagem' => 'Login realizado!',
        'usuario'  => [
            'id'    => $usuario['id'],
            'nome'  => $usuario['nome'],
            'email' => $usuario['email']
        ]
    ]);

} catch (PDOException $erro) {
    http_response_code(500);
    echo json_encode(['erro' => 'Erro interno no servidor: ' . $erro->getMessage()]);
}
