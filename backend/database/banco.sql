-- ============================================================
-- FINANCEFLOW - Script do Banco de Dados
-- ============================================================
-- Como usar:
-- 1. Abra o MySQL Workbench ou o terminal MySQL
-- 2. Execute este arquivo inteiro
-- Comando no terminal: mysql -u root -p < banco.sql
-- ============================================================

-- Cria o banco de dados (se não existir)
CREATE DATABASE IF NOT EXISTS financeflow;

-- Seleciona o banco para usar
USE financeflow;

-- ============================================================
-- TABELA DE USUÁRIOS
-- Guarda os dados de quem se cadastrou no sistema
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,       -- ID único de cada usuário
    nome VARCHAR(100) NOT NULL,              -- Nome completo
    email VARCHAR(150) NOT NULL UNIQUE,      -- Email (único, não pode repetir)
    senha VARCHAR(255) NOT NULL,             -- Senha (guardamos o hash, não a senha pura)
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- Data de cadastro
);

-- ============================================================
-- TABELA DE GASTOS
-- Guarda os gastos extraídos do extrato bancário
-- ============================================================
CREATE TABLE IF NOT EXISTS gastos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,                 -- Qual usuário dono desse gasto
    descricao VARCHAR(255),                  -- Ex: "Supermercado Extra"
    valor DECIMAL(10,2) NOT NULL,            -- Valor em reais. Ex: 150.00
    tipo ENUM('entrada','saida') NOT NULL,   -- Se é receita ou despesa
    categoria VARCHAR(100),                  -- Ex: alimentação, moradia, lazer...
    data_gasto DATE,                         -- Data da transação
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Liga o gasto ao usuário
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- ============================================================
-- TABELA DE METAS FINANCEIRAS
-- Guarda os objetivos que o usuário quer alcançar
-- ============================================================
CREATE TABLE IF NOT EXISTS metas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,                 -- Qual usuário criou essa meta
    titulo VARCHAR(150) NOT NULL,            -- Ex: "Viagem para a praia"
    valor_necessario DECIMAL(10,2) NOT NULL, -- Quanto precisa guardar no total
    valor_atual DECIMAL(10,2) DEFAULT 0,     -- Quanto já foi guardado
    prazo DATE,                              -- Data limite para atingir a meta
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- ============================================================
-- Dados de exemplo para testar o sistema
-- (pode apagar depois que testar)
-- ============================================================

-- Usuário de teste (senha: 123456)
INSERT INTO usuarios (nome, email, senha) VALUES
('João Silva', 'joao@email.com', '$2b$10$examplehashhere');

-- Gastos de exemplo
INSERT INTO gastos (usuario_id, descricao, valor, tipo, categoria, data_gasto) VALUES
(1, 'Supermercado', 450.00, 'saida', 'alimentação', '2024-11-01'),
(1, 'Conta de luz', 120.00, 'saida', 'luz', '2024-11-05'),
(1, 'Netflix', 55.90, 'saida', 'lazer', '2024-11-10'),
(1, 'Salário', 3500.00, 'entrada', 'salário', '2024-11-05'),
(1, 'Ônibus', 110.00, 'saida', 'transporte', '2024-11-15');

-- Meta de exemplo
INSERT INTO metas (usuario_id, titulo, valor_necessario, valor_atual, prazo) VALUES
(1, 'Viagem para a praia', 2000.00, 500.00, '2025-06-01');
