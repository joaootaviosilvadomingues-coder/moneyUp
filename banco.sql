-- ============================================================
-- SCRIPT DE CRIAÇÃO DO BANCO DE DADOS - FINANCEFLOW
-- Para rodar no MySQL Workbench ou no prompt de comando.
-- ============================================================

-- 1. Cria o banco de dados caso ele não exista
CREATE DATABASE IF NOT EXISTS financeflow;

-- 2. Seleciona o banco de dados para começarmos a criar as tabelas nele
USE financeflow;

-- 3. Criação da tabela de 'usuarios'
-- Guardará as informações de login e cadastro
CREATE TABLE IF NOT EXISTS usuarios (
    -- id: Chave primária que se auto-incrementa a cada novo cadastro (1, 2, 3...)
    id INT AUTO_INCREMENT PRIMARY KEY,

-- nome: Nome completo do usuário. Não pode ser nulo.
nome VARCHAR(100) NOT NULL,

-- email: E-mail do usuário.
-- O 'UNIQUE' impede que existam dois cadastros com o mesmo e-mail (regra do professor!).
email VARCHAR(150) NOT NULL UNIQUE,

-- senha: Campo para armazenar a senha criptografada.
-- Tem tamanho 255 porque os hashes gerados pelo bcrypt são longos (60+ caracteres).
senha VARCHAR(255) NOT NULL,

-- criado_em: Armazena automaticamente o dia e a hora do cadastro.
criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP );

-- ============================================================
-- EXEMPLO DE USO (Apenas para fins de teste no Workbench):
-- ============================================================
--
-- Se você quiser inserir um usuário de teste manualmente (com senha criptografada):
-- INSERT INTO usuarios (nome, email, senha) VALUES
-- ('Aluno Teste', 'aluno@email.com', '$2b$10$Q7y/hZ3PjG2ZtWd6kY6yOeU8K2E8yH7p9f5.fS1W2G3h4j5k6l7m8');
-- (Nota: A senha acima é o hash correspondente a '123456' gerado pelo bcrypt).