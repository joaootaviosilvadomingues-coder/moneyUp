// ============================================================
// conexao.js - Conexão com o banco de dados MySQL
// ============================================================
// Este arquivo cria a "ponte" entre o Node.js e o MySQL.
// Sempre que precisarmos usar o banco, importamos este arquivo.
//
// IMPORTANTE: Usamos mysql2/promise para trabalhar com Promises
// em vez de callbacks. Isso facilita o uso de async/await
// no controller, deixando o código mais limpo e moderno.
//
// Também usamos um "Pool" de conexões em vez de uma conexão
// simples. O Pool abre várias conexões e reutiliza elas,
// o que é mais eficiente (não precisa abrir/fechar toda hora).
// ============================================================

// Importa a versão do mysql2 que já suporta Promises nativamente
// Assim podemos usar async/await sem precisar de .promise()
const mysql = require('mysql2/promise');

// Importa o dotenv para ler as variáveis de ambiente do .env
// Isso garante que dados sensíveis (senha, host) não ficam
// expostos diretamente no código-fonte — exigência do professor!
require('dotenv').config();

// Cria um Pool de conexões usando as variáveis do arquivo .env
// Se alguma variável não existir, usa um valor padrão
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',       // Endereço do servidor MySQL
    user: process.env.DB_USER || 'root',            // Usuário do MySQL
    password: process.env.DB_PASSWORD || '',        // Senha do MySQL (vem do .env!)
    database: process.env.DB_NAME || 'financeflow', // Nome do banco de dados
    waitForConnections: true,  // Espera se todas as conexões estiverem ocupadas
    connectionLimit: 10,       // Máximo de 10 conexões simultâneas
    queueLimit: 0              // Sem limite na fila de espera
});

// CRÍTICO PARA COMPATIBILIDADE:
// Como outros controllers do projeto ainda usam "conexao.promise().query(...)",
// nós adicionamos uma função "promise()" no pool que retorna o próprio pool.
// Assim, tanto o novo código (conexao.query) quanto o antigo (conexao.promise().query)
// funcionam perfeitamente sem quebrar o projeto!
pool.promise = () => pool;

// Testa a conexão ao iniciar o servidor
// Isso é opcional, mas ajuda a saber se o MySQL tá rodando
(async () => {
    try {
        // pool.getConnection() tenta pegar uma conexão do pool
        const conexao = await pool.getConnection();
        console.log('✅ Conectado ao MySQL com sucesso! (Pool de conexões com Promises)');
        // Libera a conexão de volta pro pool após o teste
        conexao.release();
    } catch (erro) {
        // Se der erro, mostra no console (ex: MySQL não tá rodando)
        console.error('❌ Erro ao conectar no MySQL:', erro.message);
        console.error('   Verifique se o MySQL está rodando e se o .env está configurado.');
    }
})();

// Exporta o pool para usar em outros arquivos (controllers)
module.exports = pool;
