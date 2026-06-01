// ============================================================
// financeiroController.js - Análise do extrato com Gemini
// ============================================================
// Este arquivo cuida de:
// 1. Receber o PDF enviado pelo usuário
// 2. Enviar para a API Gemini analisar
// 3. Salvar os gastos no banco de dados
// 4. Retornar o resumo financeiro para o front-end
// ============================================================

const fs = require('fs');               // Módulo para ler arquivos
const axios = require('axios');          // Para fazer requisições HTTP
const conexao = require('../database/conexao');
require('dotenv').config();

// ============================================================
// ANALISAR EXTRATO COM GEMINI
// Rota: POST /upload
// ============================================================
async function analisarExtrato(req, res) {

    // Verifica se um arquivo foi enviado
    if (!req.file) {
        return res.status(400).json({ erro: 'Nenhum arquivo enviado.' });
    }

    // Pega o ID do usuário (enviado no corpo da requisição)
    const usuario_id = req.body.usuario_id;
    if (!usuario_id) {
        return res.status(400).json({ erro: 'Usuário não identificado.' });
    }

    try {
        // Lê o arquivo PDF enviado e converte para Base64
        // Base64 é uma forma de transformar arquivos em texto para enviar pela internet
        const arquivoPDF = fs.readFileSync(req.file.path);
        const pdfEmBase64 = arquivoPDF.toString('base64');

        // ============================================================
        // MONTA O PROMPT PARA A GEMINI
        // O prompt é a instrução que damos para a IA
        // ============================================================
        const prompt = `
Você é um assistente financeiro. Analise este extrato bancário em PDF e retorne APENAS um JSON válido, sem texto adicional.

O JSON deve ter exatamente esta estrutura:
{
  "resumo": {
    "total_entradas": 0.00,
    "total_saidas": 0.00,
    "saldo": 0.00
  },
  "gastos_por_categoria": [
    { "categoria": "alimentação", "total": 0.00 },
    { "categoria": "moradia", "total": 0.00 },
    { "categoria": "água", "total": 0.00 },
    { "categoria": "luz", "total": 0.00 },
    { "categoria": "internet", "total": 0.00 },
    { "categoria": "transporte", "total": 0.00 },
    { "categoria": "lazer", "total": 0.00 },
    { "categoria": "saúde", "total": 0.00 },
    { "categoria": "outros", "total": 0.00 }
  ],
  "transacoes": [
    {
      "descricao": "Nome do estabelecimento ou descrição",
      "valor": 0.00,
      "tipo": "saida",
      "categoria": "alimentação",
      "data": "2024-11-01"
    }
  ],
  "sugestoes_economia": [
    "Sugestão prática de economia 1",
    "Sugestão prática de economia 2",
    "Sugestão prática de economia 3"
  ],
  "analise_geral": "Texto curto com análise financeira geral do usuário"
}

Categorias disponíveis: alimentação, moradia, água, luz, internet, transporte, lazer, saúde, outros.
Para tipo use "entrada" para receitas/salário e "saida" para despesas.
Retorne SOMENTE o JSON, sem markdown, sem explicações.
        `;

        // ============================================================
        // CHAMA A API GEMINI
        // Documentação: https://ai.google.dev/docs
        // ============================================================
        const resposta = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                contents: [
                    {
                        parts: [
                            {
                                // Envia o PDF como documento
                                inline_data: {
                                    mime_type: 'application/pdf',
                                    data: pdfEmBase64
                                }
                            },
                            {
                                // Envia o prompt (instrução) junto com o arquivo
                                text: prompt
                            }
                        ]
                    }
                ]
            }
        );

        // Pega o texto retornado pela Gemini
        const textoGemini = resposta.data.candidates[0].content.parts[0].text;

        // Converte o texto JSON para objeto JavaScript
        // Remove possíveis caracteres extras que a IA pode ter incluído
        const textoLimpo = textoGemini.replace(/```json|```/g, '').trim();
        const dadosFinanceiros = JSON.parse(textoLimpo);

        // ============================================================
        // SALVA AS TRANSAÇÕES NO BANCO DE DADOS
        // ============================================================

        // Primeiro apaga os gastos antigos deste usuário (para não duplicar)
        await conexao.promise().query(
            'DELETE FROM gastos WHERE usuario_id = ?', [usuario_id]
        );

        // Salva cada transação no banco
        for (const transacao of dadosFinanceiros.transacoes) {
            await conexao.promise().query(
                'INSERT INTO gastos (usuario_id, descricao, valor, tipo, categoria, data_gasto) VALUES (?, ?, ?, ?, ?, ?)',
                [
                    usuario_id,
                    transacao.descricao,
                    transacao.valor,
                    transacao.tipo,
                    transacao.categoria,
                    transacao.data || null
                ]
            );
        }

        // Deleta o arquivo PDF após processar (libera espaço no servidor)
        fs.unlinkSync(req.file.path);

        // Retorna os dados analisados para o front-end
        res.json({
            mensagem: 'Extrato analisado com sucesso!',
            dados: dadosFinanceiros
        });

    } catch (erro) {
        console.error('Erro ao analisar extrato:', erro.message);

        // Se for erro da API Gemini, mostra detalhes
        if (erro.response) {
            console.error('Resposta da API:', erro.response.data);
        }

        res.status(500).json({ erro: 'Erro ao analisar o extrato. Tente novamente.' });
    }
}

// ============================================================
// BUSCAR GASTOS DO USUÁRIO
// Rota: GET /gastos?usuario_id=1
// ============================================================
async function buscarGastos(req, res) {
    const usuario_id = req.query.usuario_id;

    if (!usuario_id) {
        return res.status(400).json({ erro: 'Usuário não identificado.' });
    }

    try {
        // Busca todos os gastos do usuário
        const [gastos] = await conexao.promise().query(
            'SELECT * FROM gastos WHERE usuario_id = ? ORDER BY data_gasto DESC',
            [usuario_id]
        );

        // Calcula o total por categoria
        const [porCategoria] = await conexao.promise().query(
            `SELECT categoria, 
             SUM(CASE WHEN tipo = 'saida' THEN valor ELSE 0 END) as total_saida,
             SUM(CASE WHEN tipo = 'entrada' THEN valor ELSE 0 END) as total_entrada
             FROM gastos 
             WHERE usuario_id = ? 
             GROUP BY categoria`,
            [usuario_id]
        );

        res.json({ gastos, porCategoria });

    } catch (erro) {
        console.error('Erro ao buscar gastos:', erro);
        res.status(500).json({ erro: 'Erro ao buscar gastos.' });
    }
}

module.exports = { analisarExtrato, buscarGastos };
