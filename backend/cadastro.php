<?php
// ============================================================
// cadastro.php - Rota de cadastro de usuário (POST)
// ============================================================
// Este arquivo recebe os dados do formulário de cadastro
// (nome, email e senha) via requisição POST em formato JSON.
//
// O que ele faz:
//   1. Recebe os dados do front-end (fetch)
//   2. Valida se todos os campos foram preenchidos
//   3. Verifica se o email já está cadastrado no banco
//   4. Criptografa a senha com password_hash (bcrypt)
//   5. Salva o usuário no banco de dados
//   6. Retorna uma resposta em JSON (sucesso ou erro)
//
// SEGURANÇA:
// - Senha NUNCA é salva em texto puro no banco!
//   Usamos password_hash() que gera um hash bcrypt.
// - Usamos Prepared Statements (PDO) para evitar SQL Injection.
// - O email tem constraint UNIQUE no banco para não duplicar.
// ============================================================


// ============================================================
// CONFIGURAÇÃO DE CABEÇALHOS (Headers)
// ============================================================
// Estes headers são essenciais para que o front-end consiga
// se comunicar com o back-end sem erros de CORS.
//
// CORS (Cross-Origin Resource Sharing):
// Quando o front-end e o back-end estão em endereços diferentes
// (ex: front no Live Server porta 5500, back na porta 80),
// o navegador bloqueia a requisição por segurança.
// Esses headers liberam o acesso.
// ============================================================
header('Content-Type: application/json; charset=utf-8');   // Resposta em JSON
header('Access-Control-Allow-Origin: *');                  // Permite qualquer origem
header('Access-Control-Allow-Methods: POST, OPTIONS');     // Métodos permitidos
header('Access-Control-Allow-Headers: Content-Type');      // Headers permitidos

// Trata requisição OPTIONS (preflight do CORS)
// O navegador envia isso automaticamente antes do POST real
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Verifica se a requisição é POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405); // 405 = Método não permitido
    echo json_encode(['erro' => 'Use o método POST para cadastrar.']);
    exit;
}


// ============================================================
// CONEXÃO COM O BANCO
// ============================================================
// Inclui o arquivo de conexão. O require_once garante que o
// arquivo seja incluído apenas uma vez (evita conflitos).
// Após isso, a variável $conexao (PDO) estará disponível.
// ============================================================
require_once __DIR__ . '/database/conexao.php';


// ============================================================
// RECEBE OS DADOS DO FRONT-END
// ============================================================
// O front-end envia os dados como JSON no corpo da requisição.
// Para ler esse JSON no PHP, usamos:
//   1. file_get_contents('php://input') → pega o corpo "cru"
//   2. json_decode() → converte o JSON em um objeto PHP
// ============================================================
$dadosRecebidos = json_decode(file_get_contents('php://input'));

// Extrai os campos do objeto recebido
$nome  = isset($dadosRecebidos->nome)  ? trim($dadosRecebidos->nome)  : '';
$email = isset($dadosRecebidos->email) ? trim($dadosRecebidos->email) : '';
$senha = isset($dadosRecebidos->senha) ? $dadosRecebidos->senha       : '';


// ============================================================
// VALIDAÇÃO DOS CAMPOS
// ============================================================
// Verifica se todos os campos foram preenchidos.
// Se algum estiver vazio, retorna erro 400 (Bad Request).
// ============================================================
if (empty($nome) || empty($email) || empty($senha)) {
    http_response_code(400);
    echo json_encode(['erro' => 'Preencha todos os campos (nome, email e senha).']);
    exit;
}

// Validação extra: verifica se o email tem formato válido
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['erro' => 'Formato de email inválido.']);
    exit;
}

// Validação extra: senha deve ter no mínimo 6 caracteres
if (strlen($senha) < 6) {
    http_response_code(400);
    echo json_encode(['erro' => 'A senha deve ter pelo menos 6 caracteres.']);
    exit;
}


// ============================================================
// VERIFICA SE O EMAIL JÁ EXISTE NO BANCO
// ============================================================
// Antes de cadastrar, precisamos checar se já tem alguém
// usando esse email. O banco já tem a constraint UNIQUE,
// mas é melhor verificar antes para retornar uma mensagem
// amigável em vez de um erro genérico do MySQL.
//
// Usamos Prepared Statement (?) para evitar SQL Injection:
// O valor do email NUNCA é colocado direto na query SQL.
// ============================================================
try {
    $stmt = $conexao->prepare('SELECT id FROM usuarios WHERE email = ?');
    $stmt->execute([$email]);

    // Se encontrou algum resultado, o email já está cadastrado
    if ($stmt->rowCount() > 0) {
        http_response_code(400);
        echo json_encode(['erro' => 'Este email já está cadastrado.']);
        exit;
    }
} catch (PDOException $erro) {
    http_response_code(500);
    echo json_encode(['erro' => 'Erro ao verificar email: ' . $erro->getMessage()]);
    exit;
}


// ============================================================
// CRIPTOGRAFA A SENHA COM BCRYPT
// ============================================================
// NUNCA salve a senha em texto puro no banco!
// Se alguém invadir o banco, vai ter acesso a todas as senhas.
//
// password_hash() do PHP:
//   - Usa o algoritmo bcrypt (PASSWORD_BCRYPT) por padrão
//   - Gera automaticamente um "salt" aleatório (fator de aleatoriedade)
//   - O custo padrão é 10 (quanto maior, mais seguro, porém mais lento)
//   - Resultado: uma string de 60 caracteres tipo:
//     "$2y$10$xN5pIq3z7k4Yw9..."
//
// Exemplo:
//   Senha original: "123456"
//   Senha no banco:  "$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi"
//   → Impossível reverter!
// ============================================================
$senhaCriptografada = password_hash($senha, PASSWORD_BCRYPT);


// ============================================================
// SALVA O USUÁRIO NO BANCO DE DADOS
// ============================================================
// INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)
//
// Os "?" são placeholders do Prepared Statement.
// O PDO substitui eles pelos valores de forma segura,
// evitando SQL Injection.
// ============================================================
try {
    $stmt = $conexao->prepare(
        'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)'
    );
    $stmt->execute([$nome, $email, $senhaCriptografada]);

    // Retorna sucesso com status 201 (Created = recurso criado)
    http_response_code(201);
    echo json_encode(['mensagem' => 'Cadastro realizado com sucesso!']);

} catch (PDOException $erro) {
    // Se der erro ao inserir (ex: problema no banco)
    http_response_code(500);
    echo json_encode(['erro' => 'Erro ao cadastrar: ' . $erro->getMessage()]);
}
