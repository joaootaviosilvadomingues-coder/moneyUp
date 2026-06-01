<?php
// ============================================================
// conexao.php - Conexão com o banco de dados MySQL usando PHP
// ============================================================
// Este arquivo cria a "ponte" entre o PHP e o MySQL.
// Sempre que precisarmos usar o banco, incluímos este arquivo
// com: require_once 'database/conexao.php';
//
// CONCEITOS IMPORTANTES:
// - PDO (PHP Data Objects): é a forma mais moderna e segura
//   de acessar banco de dados no PHP. Ele protege contra
//   SQL Injection usando "prepared statements".
// - .env: arquivo que guarda dados sensíveis (senhas etc.)
//   fora do código-fonte. Assim, se alguém ver nosso código,
//   não vai ter acesso às nossas senhas.
// ============================================================


// ============================================================
// FUNÇÃO: carregarEnv()
// ============================================================
// Lê o arquivo .env e transforma cada linha em uma variável
// de ambiente acessível via getenv('NOME_DA_VARIAVEL').
//
// Isso faz o mesmo papel do "dotenv" no Node.js, mas sem
// precisar instalar nada (nenhuma biblioteca externa).
//
// Exemplo de linha do .env:  DB_HOST=localhost
// Depois de carregar:        getenv('DB_HOST') retorna 'localhost'
// ============================================================
function carregarEnv($caminho) {
    // Verifica se o arquivo .env existe
    if (!file_exists($caminho)) {
        die("❌ Arquivo .env não encontrado em: $caminho\n" .
            "Copie o .env.example para .env e preencha seus dados.");
    }

    // Lê todas as linhas do arquivo
    // FILE_IGNORE_NEW_LINES = remove o "\n" do final de cada linha
    // FILE_SKIP_EMPTY_LINES = pula linhas em branco
    $linhas = file($caminho, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

    foreach ($linhas as $linha) {
        // Pula linhas de comentário (que começam com #)
        if (strpos(trim($linha), '#') === 0) {
            continue;
        }

        // Pula linhas sem o sinal de "=" (não são variáveis)
        if (strpos($linha, '=') === false) {
            continue;
        }

        // Separa a chave do valor pelo primeiro "="
        // Exemplo: DB_HOST=localhost → chave='DB_HOST', valor='localhost'
        list($chave, $valor) = explode('=', $linha, 2);

        // Remove espaços extras ao redor
        $chave = trim($chave);
        $valor = trim($valor);

        // Registra como variável de ambiente do PHP
        // Assim podemos usar getenv('DB_HOST') em qualquer lugar
        putenv("$chave=$valor");
        $_ENV[$chave] = $valor;
    }
}


// ============================================================
// CARREGA AS VARIÁVEIS DO .env
// ============================================================
// O __DIR__ é uma constante do PHP que retorna o caminho da
// pasta onde ESTE arquivo está. Como o .env fica na pasta "backend/"
// (uma pasta acima de "database/"), usamos "/../" para subir um nível.
// ============================================================
carregarEnv(__DIR__ . '/../.env');


// ============================================================
// CRIA A CONEXÃO COM O BANCO USANDO PDO
// ============================================================
// DSN (Data Source Name) = string que diz ao PDO qual banco usar.
// Formato: "mysql:host=SERVIDOR;dbname=NOME_DO_BANCO;charset=utf8mb4"
//
// O charset utf8mb4 garante que acentos e emojis funcionem direitinho.
// ============================================================
try {
    // Monta a string de conexão (DSN)
    $host   = getenv('DB_HOST') ?: 'localhost';     // Servidor do MySQL
    $dbname = getenv('DB_NAME') ?: 'financeflow';   // Nome do banco
    $user   = getenv('DB_USER') ?: 'root';          // Usuário do MySQL
    $pass   = getenv('DB_PASSWORD') ?: '';           // Senha do MySQL

    $dsn = "mysql:host=$host;dbname=$dbname;charset=utf8mb4";

    // Cria o objeto PDO (a conexão em si)
    $conexao = new PDO($dsn, $user, $pass, [
        // Se der erro, lança uma exceção (facilita o debug)
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,

        // Retorna os resultados como array associativo (ex: $row['nome'])
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,

        // Usa prepared statements reais (mais seguro contra SQL Injection)
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

} catch (PDOException $erro) {
    // Se não conseguir conectar, mostra o erro e encerra
    die("❌ Erro ao conectar no MySQL: " . $erro->getMessage());
}

// ============================================================
// PRONTO! A variável $conexao está disponível para uso.
// Em outros arquivos, basta fazer:
//   require_once 'database/conexao.php';
//   $stmt = $conexao->prepare("SELECT * FROM usuarios");
// ============================================================
