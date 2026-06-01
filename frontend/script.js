// ============================================================
// script.js - Lógica do front-end do FinanceFlow
// ============================================================
// Este arquivo controla toda a interação do usuário:
// - Login e cadastro
// - Upload do extrato
// - Exibição dos dados financeiros
// - Metas financeiras
//
// Para chamar o back-end, usamos "fetch" — uma função
// nativa do navegador que faz requisições HTTP.
// ============================================================

// URL base do servidor back-end (Node.js Express rodando na porta 3000)
// Ajuste esta URL se o seu servidor rodar em outra porta
const URL_API = 'http://localhost:3000/api';

// Variável global que guarda os dados do usuário logado
let usuarioLogado = null;

// Guarda os gastos carregados (para usar no filtro)
let gastosCarregados = [];

// Referência ao objeto do gráfico (para destruir antes de recriar)
let graficoCategorias = null;

// ============================================================
// INICIALIZAÇÃO
// Roda assim que a página carrega
// ============================================================
window.addEventListener('load', function () {
    // Apenas para testes/desenvolvimento: se não houver usuário logado, cria um usuário mock no localStorage
    if (!localStorage.getItem('usuario')) {
        localStorage.setItem('usuario', JSON.stringify({
            id: 1,
            nome: 'Usuário Teste',
            email: 'teste@financeflow.com'
        }));
    }

    const usuarioSalvo = localStorage.getItem('usuario');
    if (usuarioSalvo) {
        usuarioLogado = JSON.parse(usuarioSalvo);
        mostrarApp();
    }
});

// ============================================================
// FUNÇÕES DE NAVEGAÇÃO (mostrar/esconder seções)
// ============================================================

// Alterna entre as abas Login e Cadastro
function mostrarAba(aba) {
    // Esconde todos os formulários
    document.getElementById('form-login').style.display = 'none';
    document.getElementById('form-cadastro').style.display = 'none';

    // Remove classe "ativo" de todos os botões de aba
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('ativo'));

    // Mostra o formulário escolhido
    document.getElementById('form-' + aba).style.display = 'block';

    // Marca o botão como ativo
    event.target.classList.add('ativo');
}

// Mostra a seção do dashboard escolhida (painel, upload, gastos, metas)
function mostrarSecao(secao) {
    // Esconde todas as seções
    document.querySelectorAll('.secao').forEach(s => s.style.display = 'none');

    // Mostra a seção escolhida
    document.getElementById('secao-' + secao).style.display = 'block';

    // Atualiza o menu lateral (marca o item como ativo)
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('ativo'));
    event.currentTarget.classList.add('ativo');

    // Se for a seção de metas, carrega as metas do banco
    if (secao === 'metas') carregarMetas();

    // Se for gastos, carrega a tabela
    if (secao === 'gastos') carregarGastos();
}

// ============================================================
// AUTENTICAÇÃO (Login e Cadastro)
// ============================================================

// Faz o cadastro do usuário
async function fazerCadastro() {
    const nome  = document.getElementById('cad-nome').value.trim();
    const email = document.getElementById('cad-email').value.trim();
    const senha = document.getElementById('cad-senha').value;

    // Validação simples no front-end
    if (!nome || !email || !senha) {
        mostrarErro('erro-cadastro', 'Preencha todos os campos.');
        return;
    }

    if (senha.length < 6) {
        mostrarErro('erro-cadastro', 'A senha deve ter pelo menos 6 caracteres.');
        return;
    }

    try {
        // Chama a rota POST /api/cadastro no back-end do Node/Express
        const resposta = await fetch(URL_API + '/cadastro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, senha })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mostrarErro('erro-cadastro', dados.erro);
            return;
        }

        // Cadastro feito! Muda para a aba de login
        alert('✅ Cadastro realizado! Agora faça o login.');
        mostrarAba('login');
        document.getElementById('login-email').value = email;

    } catch (erro) {
        mostrarErro('erro-cadastro', 'Erro de conexão. Verifique se o servidor está rodando.');
    }
}

// Faz o login do usuário
async function fazerLogin() {
    const email = document.getElementById('login-email').value.trim();
    const senha = document.getElementById('login-senha').value;

    if (!email || !senha) {
        mostrarErro('erro-login', 'Preencha email e senha.');
        return;
    }

    try {
        // Chama a rota POST /api/login no back-end do Node/Express
        const resposta = await fetch(URL_API + '/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mostrarErro('erro-login', dados.erro);
            return;
        }

        // Salva o usuário no localStorage (persiste entre recarregamentos)
        usuarioLogado = dados.usuario;
        localStorage.setItem('usuario', JSON.stringify(usuarioLogado));

        // Mostra o app principal
        mostrarApp();

    } catch (erro) {
        mostrarErro('erro-login', 'Erro de conexão. Verifique se o servidor está rodando.');
    }
}

// Faz o logout
function fazerLogout() {
    usuarioLogado = null;
    localStorage.removeItem('usuario');

    // Esconde o app e mostra a tela de login
    document.getElementById('app').style.display = 'none';
    document.getElementById('tela-auth').style.display = 'flex';
}

// Mostra o dashboard após o login
function mostrarApp() {
    document.getElementById('tela-auth').style.display = 'none';
    document.getElementById('app').style.display = 'flex';

    // Preenche o nome do usuário na sidebar e na saudação
    document.getElementById('nome-usuario-sidebar').textContent = usuarioLogado.nome;
    document.getElementById('nome-saudacao').textContent = usuarioLogado.nome.split(' ')[0];

    // Carrega os dados do painel
    carregarGastos();
}

// ============================================================
// UPLOAD DO EXTRATO
// ============================================================
let arquivoSelecionado = null;

// Chamado quando o usuário seleciona um arquivo
function selecionarArquivo(evento) {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;

    arquivoSelecionado = arquivo;

    // Mostra o nome do arquivo selecionado
    document.getElementById('nome-arquivo').textContent = arquivo.name;
    document.getElementById('arquivo-selecionado').style.display = 'flex';
    document.getElementById('btn-analisar').style.display = 'block';
}

// Remove o arquivo selecionado
function removerArquivo() {
    arquivoSelecionado = null;
    document.getElementById('input-pdf').value = '';
    document.getElementById('arquivo-selecionado').style.display = 'none';
    document.getElementById('btn-analisar').style.display = 'none';
}

// Envia o extrato para análise
async function enviarExtrato() {
    if (!arquivoSelecionado) return;

    // Mostra a barra de progresso
    document.getElementById('btn-analisar').style.display = 'none';
    document.getElementById('progresso').style.display = 'block';

    // Animação de progresso (simulada)
    animarProgresso();

    // Cria um FormData para enviar o arquivo
    // FormData é a forma correta de enviar arquivos pelo JavaScript
    const formData = new FormData();
    formData.append('extrato', arquivoSelecionado);   // Nome do campo = 'extrato'
    formData.append('usuario_id', usuarioLogado.id);  // ID do usuário

    try {
        // Chama a rota POST /api/upload
        const resposta = await fetch(URL_API + '/upload', {
            method: 'POST',
            body: formData  // Não define Content-Type! O navegador faz isso automaticamente para FormData
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.erro);
        }

        // Upload feito! Processa os dados retornados
        processarDadosFinanceiros(dados.dados);

        // Vai para o painel
        mostrarSecao('painel');

        // Reseta o upload
        removerArquivo();
        document.getElementById('progresso').style.display = 'none';

        alert('✅ Extrato analisado com sucesso!');

    } catch (erro) {
        document.getElementById('progresso').style.display = 'none';
        document.getElementById('btn-analisar').style.display = 'block';
        alert('❌ Erro ao analisar extrato: ' + erro.message);
    }
}

// Animação fake da barra de progresso (para feedback visual)
function animarProgresso() {
    let progresso = 0;
    const mensagens = [
        'Enviando arquivo...',
        'IA lendo o extrato...',
        'Categorizando gastos...',
        'Gerando análise...'
    ];
    let idx = 0;

    const intervalo = setInterval(() => {
        progresso += Math.random() * 15;
        if (progresso > 90) progresso = 90; // Trava em 90% até a resposta chegar

        document.getElementById('progresso-fill').style.width = progresso + '%';

        // Muda a mensagem a cada 25%
        const novoIdx = Math.floor((progresso / 100) * mensagens.length);
        if (novoIdx !== idx && novoIdx < mensagens.length) {
            idx = novoIdx;
            document.getElementById('progresso-texto').textContent = mensagens[idx];
        }
    }, 600);

    // Salva o intervalo para poder limpar depois
    window._progressoIntervalo = intervalo;
}

// ============================================================
// EXIBIÇÃO DOS DADOS FINANCEIROS
// ============================================================

// Processa e exibe os dados retornados pela API Gemini
function processarDadosFinanceiros(dados) {
    // Salva os dados no localStorage para persistir entre navegações
    localStorage.setItem('dadosFinanceiros', JSON.stringify(dados));

    // Atualiza os cards de resumo
    atualizarCards(dados.resumo);

    // Mostra a análise da IA
    if (dados.analise_geral) {
        document.getElementById('texto-analise').textContent = dados.analise_geral;
        document.getElementById('card-analise').style.display = 'block';
    }

    // Mostra as sugestões de economia
    if (dados.sugestoes_economia && dados.sugestoes_economia.length > 0) {
        const lista = document.getElementById('lista-sugestoes');
        lista.innerHTML = dados.sugestoes_economia.map(s =>
            `<div class="sugestao-item">${s}</div>`
        ).join('');
        document.getElementById('secao-sugestoes').style.display = 'block';
    }

    // Esconde mensagem de "sem dados"
    document.getElementById('mensagem-sem-dados').style.display = 'none';

    // Cria o gráfico de categorias
    criarGraficoCategorias(dados.gastos_por_categoria);
}

// Atualiza os 3 cards de resumo (entradas, saídas, saldo)
function atualizarCards(resumo) {
    document.getElementById('card-entradas').textContent = formatarDinheiro(resumo.total_entradas);
    document.getElementById('card-saidas').textContent   = formatarDinheiro(resumo.total_saidas);
    document.getElementById('card-saldo').textContent    = formatarDinheiro(resumo.saldo);
}

// Cria o gráfico de pizza com Chart.js
function criarGraficoCategorias(categorias) {
    // Filtra apenas categorias com gasto > 0
    const categoriasFiltradas = categorias.filter(c => c.total > 0);

    if (categoriasFiltradas.length === 0) return;

    // Destrói o gráfico anterior (se existir)
    if (graficoCategorias) graficoCategorias.destroy();

    const canvas = document.getElementById('grafico-categorias');
    const ctx = canvas.getContext('2d');

    // Cores para cada fatia do gráfico
    const cores = [
        '#f0c040', '#5b9cf6', '#3ddc84', '#ff5c5c',
        '#a78bfa', '#f97316', '#06b6d4', '#ec4899', '#84cc16'
    ];

    graficoCategorias = new Chart(ctx, {
        type: 'doughnut', // Tipo: rosca (igual pizza mas com buraco no meio)
        data: {
            labels: categoriasFiltradas.map(c => c.categoria),
            datasets: [{
                data: categoriasFiltradas.map(c => c.total),
                backgroundColor: cores.slice(0, categoriasFiltradas.length),
                borderWidth: 2,
                borderColor: '#161a23'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#e4e8f0',
                        padding: 16,
                        font: { family: 'DM Sans', size: 13 }
                    }
                },
                tooltip: {
                    callbacks: {
                        // Formata o valor no tooltip
                        label: function (ctx) {
                            return ' ' + formatarDinheiro(ctx.raw);
                        }
                    }
                }
            }
        }
    });

    document.getElementById('container-grafico').style.display = 'block';
}

// ============================================================
// CARREGAR GASTOS DO BANCO
// ============================================================
async function carregarGastos() {
    try {
        const resposta = await fetch(`${URL_API}/gastos?usuario_id=${usuarioLogado.id}`);
        const dados = await resposta.json();

        gastosCarregados = dados.gastos || [];

        // Verifica se há dados salvo da última análise
        const dadosSalvos = localStorage.getItem('dadosFinanceiros');
        if (dadosSalvos && gastosCarregados.length > 0) {
            const dados = JSON.parse(dadosSalvos);
            atualizarCards(dados.resumo);

            if (dados.analise_geral) {
                document.getElementById('texto-analise').textContent = dados.analise_geral;
                document.getElementById('card-analise').style.display = 'block';
            }

            if (dados.sugestoes_economia) {
                const lista = document.getElementById('lista-sugestoes');
                lista.innerHTML = dados.sugestoes_economia.map(s =>
                    `<div class="sugestao-item">${s}</div>`
                ).join('');
                document.getElementById('secao-sugestoes').style.display = 'block';
            }

            criarGraficoCategorias(dados.gastos_por_categoria);
            document.getElementById('mensagem-sem-dados').style.display = 'none';
        }

        // Renderiza a tabela
        renderizarTabela(gastosCarregados);

    } catch (erro) {
        console.error('Erro ao carregar gastos:', erro);
    }
}

// Preenche a tabela com os gastos
function renderizarTabela(gastos) {
    const tbody = document.getElementById('corpo-tabela');
    const semDados = document.getElementById('tabela-vazia');

    if (gastos.length === 0) {
        tbody.innerHTML = '';
        semDados.style.display = 'block';
        return;
    }

    semDados.style.display = 'none';

    // Cria uma linha da tabela para cada gasto
    tbody.innerHTML = gastos.map(gasto => `
        <tr>
            <td>${formatarData(gasto.data_gasto)}</td>
            <td>${gasto.descricao || '—'}</td>
            <td><span class="badge-categoria">${gasto.categoria || 'outros'}</span></td>
            <td>
                <span class="${gasto.tipo === 'entrada' ? 'badge-entrada' : 'badge-saida'}">
                    ${gasto.tipo === 'entrada' ? '↑ Entrada' : '↓ Saída'}
                </span>
            </td>
            <td class="${gasto.tipo === 'entrada' ? 'valor-entrada' : 'valor-saida'}">
                ${formatarDinheiro(gasto.valor)}
            </td>
        </tr>
    `).join('');
}

// Filtra a tabela quando o usuário muda os selects
function filtrarGastos() {
    const filtroCategoria = document.getElementById('filtro-categoria').value;
    const filtroTipo      = document.getElementById('filtro-tipo').value;

    let gastosFiltrados = gastosCarregados;

    // Aplica filtro de categoria (se selecionado)
    if (filtroCategoria) {
        gastosFiltrados = gastosFiltrados.filter(g => g.categoria === filtroCategoria);
    }

    // Aplica filtro de tipo (se selecionado)
    if (filtroTipo) {
        gastosFiltrados = gastosFiltrados.filter(g => g.tipo === filtroTipo);
    }

    renderizarTabela(gastosFiltrados);
}

// ============================================================
// METAS FINANCEIRAS
// ============================================================

// Carrega as metas do banco
async function carregarMetas() {
    try {
        const resposta = await fetch(`${URL_API}/metas?usuario_id=${usuarioLogado.id}`);
        const metas = await resposta.json();
        renderizarMetas(metas);
    } catch (erro) {
        console.error('Erro ao carregar metas:', erro);
    }
}

// Exibe as metas na tela
function renderizarMetas(metas) {
    const lista = document.getElementById('lista-metas');

    if (metas.length === 0) {
        lista.innerHTML = '<p style="color: var(--texto-suave); grid-column: 1/-1;">Nenhuma meta criada ainda. Crie sua primeira meta acima!</p>';
        return;
    }

    lista.innerHTML = metas.map(meta => `
        <div class="meta-card">
            <div class="meta-titulo">🎯 ${meta.titulo}</div>
            <div class="meta-valores">
                <span>Guardado: <span class="meta-valor-atual">${formatarDinheiro(meta.valor_atual)}</span></span>
                <span>Meta: ${formatarDinheiro(meta.valor_necessario)}</span>
            </div>
            <!-- Barra de progresso -->
            <div class="meta-barra-bg">
                <div class="meta-barra-fill" style="width: ${Math.min(meta.progresso, 100)}%"></div>
            </div>
            <div class="meta-porcentagem">
                <span>${meta.progresso}% concluído</span>
                <span>${meta.progresso >= 100 ? '🎉 Meta atingida!' : 'Em progresso'}</span>
            </div>
            ${meta.prazo ? `<div class="meta-prazo">📅 Prazo: ${formatarData(meta.prazo)}</div>` : ''}
            <button class="btn-deletar-meta" onclick="deletarMeta(${meta.id})">
                Remover meta
            </button>
        </div>
    `).join('');
}

// Cria uma nova meta
async function criarMeta() {
    const titulo          = document.getElementById('meta-titulo').value.trim();
    const valor_necessario = document.getElementById('meta-valor').value;
    const prazo           = document.getElementById('meta-prazo').value;

    if (!titulo || !valor_necessario) {
        mostrarErro('erro-meta', 'Preencha o título e o valor da meta.');
        return;
    }

    if (valor_necessario <= 0) {
        mostrarErro('erro-meta', 'O valor deve ser maior que zero.');
        return;
    }

    try {
        const resposta = await fetch(URL_API + '/metas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usuario_id: usuarioLogado.id,
                titulo,
                valor_necessario,
                prazo: prazo || null
            })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mostrarErro('erro-meta', dados.erro);
            return;
        }

        // Limpa o formulário
        document.getElementById('meta-titulo').value = '';
        document.getElementById('meta-valor').value  = '';
        document.getElementById('meta-prazo').value  = '';
        mostrarErro('erro-meta', '');

        // Recarrega a lista de metas
        carregarMetas();

    } catch (erro) {
        mostrarErro('erro-meta', 'Erro ao criar meta. Tente novamente.');
    }
}

// Deleta uma meta
async function deletarMeta(id) {
    if (!confirm('Tem certeza que deseja remover esta meta?')) return;

    try {
        await fetch(`${URL_API}/metas/${id}`, { method: 'DELETE' });
        carregarMetas(); // Recarrega a lista
    } catch (erro) {
        alert('Erro ao deletar meta.');
    }
}

// ============================================================
// FUNÇÕES UTILITÁRIAS (helpers)
// ============================================================

// Formata número para moeda brasileira: 1500 → "R$ 1.500,00"
function formatarDinheiro(valor) {
    if (!valor && valor !== 0) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
}

// Formata data: "2024-11-01" → "01/11/2024"
function formatarData(data) {
    if (!data) return '—';
    const d = new Date(data + 'T00:00:00'); // Força timezone local
    return d.toLocaleDateString('pt-BR');
}

// Mostra uma mensagem de erro em um elemento
function mostrarErro(elementoId, mensagem) {
    document.getElementById(elementoId).textContent = mensagem;
}
