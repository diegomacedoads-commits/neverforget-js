const html = document.documentElement;

const botoesContexto = document.querySelectorAll('.app__card-button');
const imagemBanner = document.querySelector('.app__image');
const tituloPrincipal = document.querySelector('.app__title');
const timerNaTela = document.querySelector('#timer');
const botaoStartPause = document.querySelector('#start-pause');
const textoStartPause = botaoStartPause.querySelector('span');
const iconeStartPause = botaoStartPause.querySelector('img');
const inputMusica = document.querySelector('#alternar-musica');

const listaTarefas = document.querySelector('.app__section-task-list');
const textoTarefaAtiva = document.querySelector('.app__section-active-task-description');
const botaoAdicionarTarefa = document.querySelector('.app__button--add-task');
const formularioTarefa = document.querySelector('.app__form-add-task');
const textareaTarefa = document.querySelector('.app__form-textarea');
const botaoCancelar = document.querySelector('.app__form-footer__button--cancel');
const botaoDeletarFormulario = document.querySelector('.app__form-footer__button--delete');
const botaoRemoverConcluidas = document.querySelector('#btn-remover-concluidas');
const botaoRemoverTodas = document.querySelector('#btn-remover-todas');

const audioMusica = new Audio('./sons/luna-rise-part-one.mp3');
const audioPlay = new Audio('./sons/play.wav');
const audioPause = new Audio('./sons/pause.mp3');
const audioBeep = new Audio('./sons/beep.mp3');

audioMusica.loop = true;

const STORAGE_KEY = 'neverforget-js-tarefas';

const contextos = {
    foco: {
        tempo: 25 * 60,
        contextoCss: 'foco',
        imagem: './imagens/foco.png',
        titulo: 'Aprimore sua eficiência ao se concentrar,<br><strong class="app__title-strong">integralmente nas tarefas essenciais.</strong>'
    },
    short: {
        tempo: 5 * 60,
        contextoCss: 'descanso-curto',
        imagem: './imagens/descanso-curto.png',
        titulo: 'Que tal dar uma respirada?<br><strong class="app__title-strong">Faça uma pausa curta!</strong>'
    },
    long: {
        tempo: 15 * 60,
        contextoCss: 'descanso-longo',
        imagem: './imagens/descanso-longo.png',
        titulo: 'Hora de voltar com energia.<br><strong class="app__title-strong">Faça uma pausa longa!</strong>'
    }
};

let contextoAtual = 'foco';
let tempoRestante = contextos[contextoAtual].tempo;
let intervaloId = null;
let timerRodando = false;
let tarefas = carregarTarefas();
let tarefaSelecionadaId = null;
let tarefaEmEdicaoId = null;

const taskIconSvg = `
<svg class="app__section-task-icon-status" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" fill="#FFF" />
    <path d="M9 16.1719 L11.5938 5.57812 L21 6.98438 L18.9844 13.4062 L13.4219 12 L4.82812 19 L9 16.1719" fill="#01080E"/>
</svg>`;

function carregarTarefas() {
    const tarefasSalvas = localStorage.getItem(STORAGE_KEY);

    if (!tarefasSalvas) {
        return [];
    }

    try {
        return JSON.parse(tarefasSalvas);
    } catch (erro) {
        console.error('Erro ao carregar tarefas:', erro);
        return [];
    }
}

function salvarTarefas() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tarefas));
}

function formatarTempo(segundos) {
    const minutos = Math.floor(segundos / 60).toString().padStart(2, '0');
    const segundosRestantes = (segundos % 60).toString().padStart(2, '0');

    return `${minutos}:${segundosRestantes}`;
}

function atualizarTimerNaTela() {
    timerNaTela.textContent = formatarTempo(tempoRestante);
}

function alterarBotaoTimer(rodando) {
    if (rodando) {
        textoStartPause.textContent = 'Pausar';
        iconeStartPause.src = './imagens/pause.png';
        iconeStartPause.alt = 'Ícone de pausar';
        return;
    }

    textoStartPause.textContent = 'Começar';
    iconeStartPause.src = './imagens/play_arrow.png';
    iconeStartPause.alt = 'Ícone de começar';
}

function iniciarTimer() {
    if (timerRodando) {
        return;
    }

    audioPlay.play();
    timerRodando = true;
    alterarBotaoTimer(true);

    intervaloId = setInterval(() => {
        if (tempoRestante <= 0) {
            finalizarTimer();
            return;
        }

        tempoRestante--;
        atualizarTimerNaTela();
    }, 1000);
}

function pausarTimer() {
    audioPause.play();
    clearInterval(intervaloId);
    intervaloId = null;
    timerRodando = false;
    alterarBotaoTimer(false);
}

function resetarTimer() {
    clearInterval(intervaloId);
    intervaloId = null;
    timerRodando = false;
    tempoRestante = contextos[contextoAtual].tempo;
    alterarBotaoTimer(false);
    atualizarTimerNaTela();
}

function finalizarTimer() {
    audioBeep.play();
    clearInterval(intervaloId);
    intervaloId = null;
    timerRodando = false;
    alterarBotaoTimer(false);

    if (contextoAtual === 'foco' && tarefaSelecionadaId !== null) {
        const tarefaSelecionada = tarefas.find((tarefa) => tarefa.id === tarefaSelecionadaId);

        if (tarefaSelecionada) {
            tarefaSelecionada.concluida = true;
            tarefaSelecionadaId = null;
            salvarTarefas();
            renderizarTarefas();
            atualizarTarefaAtiva();
        }
    }

    tempoRestante = contextos[contextoAtual].tempo;
    atualizarTimerNaTela();
}

function alternarTimer() {
    if (timerRodando) {
        pausarTimer();
        return;
    }

    iniciarTimer();
}

function trocarContexto(novoContexto) {
    contextoAtual = novoContexto;
    html.setAttribute('data-contexto', contextos[novoContexto].contextoCss);
    imagemBanner.src = contextos[novoContexto].imagem;
    tituloPrincipal.innerHTML = contextos[novoContexto].titulo;

    botoesContexto.forEach((botao) => {
        botao.classList.toggle('active', botao.dataset.contexto === novoContexto);
    });

    resetarTimer();
}

function alternarMusica() {
    if (inputMusica.checked) {
        audioMusica.play();
        return;
    }

    audioMusica.pause();
}

function abrirFormulario() {
    formularioTarefa.classList.remove('hidden');
    formularioTarefa.setAttribute('aria-hidden', 'false');
    botaoAdicionarTarefa.classList.add('hidden');
    textareaTarefa.focus();
}

function fecharFormulario() {
    formularioTarefa.classList.add('hidden');
    formularioTarefa.setAttribute('aria-hidden', 'true');
    botaoAdicionarTarefa.classList.remove('hidden');
    textareaTarefa.value = '';
    tarefaEmEdicaoId = null;
}

function atualizarTarefaAtiva() {
    const tarefaSelecionada = tarefas.find((tarefa) => tarefa.id === tarefaSelecionadaId);
    textoTarefaAtiva.textContent = tarefaSelecionada ? tarefaSelecionada.descricao : '';
}

function selecionarTarefa(id) {
    const tarefa = tarefas.find((item) => item.id === id);

    if (!tarefa || tarefa.concluida) {
        return;
    }

    tarefaSelecionadaId = tarefaSelecionadaId === id ? null : id;
    atualizarTarefaAtiva();
    renderizarTarefas();
}

function editarTarefa(id) {
    const tarefa = tarefas.find((item) => item.id === id);

    if (!tarefa || tarefa.concluida) {
        return;
    }

    tarefaEmEdicaoId = id;
    textareaTarefa.value = tarefa.descricao;
    abrirFormulario();
}

function criarElementoTarefa(tarefa) {
    const itemLista = document.createElement('li');
    itemLista.classList.add('app__section-task-list-item');
    itemLista.dataset.id = tarefa.id;

    if (tarefa.concluida) {
        itemLista.classList.add('app__section-task-list-item-complete');
    }

    if (tarefa.id === tarefaSelecionadaId) {
        itemLista.classList.add('app__section-task-list-item-active');
    }

    itemLista.addEventListener('click', () => selecionarTarefa(tarefa.id));

    const iconeStatus = document.createElement('div');
    iconeStatus.innerHTML = taskIconSvg;

    const descricao = document.createElement('p');
    descricao.classList.add('app__section-task-list-item-description');
    descricao.textContent = tarefa.descricao;

    const botaoEditar = document.createElement('button');
    botaoEditar.classList.add('app_button-edit');
    botaoEditar.type = 'button';
    botaoEditar.title = 'Editar tarefa';
    botaoEditar.disabled = tarefa.concluida;
    botaoEditar.innerHTML = '<img src="./imagens/edit.png" alt="Editar">';

    botaoEditar.addEventListener('click', (evento) => {
        evento.stopPropagation();
        editarTarefa(tarefa.id);
    });

    itemLista.appendChild(iconeStatus);
    itemLista.appendChild(descricao);
    itemLista.appendChild(botaoEditar);

    return itemLista;
}

function renderizarTarefas() {
    listaTarefas.innerHTML = '';

    tarefas.forEach((tarefa) => {
        const item = criarElementoTarefa(tarefa);
        listaTarefas.appendChild(item);
    });
}

function salvarFormulario(evento) {
    evento.preventDefault();

    const descricao = textareaTarefa.value.trim();

    if (!descricao) {
        alert('Digite a descrição da tarefa.');
        return;
    }

    if (tarefaEmEdicaoId !== null) {
        const tarefaEditada = tarefas.find((tarefa) => tarefa.id === tarefaEmEdicaoId);

        if (tarefaEditada) {
            tarefaEditada.descricao = descricao;
        }
    } else {
        tarefas.push({
            id: Date.now(),
            descricao,
            concluida: false
        });
    }

    salvarTarefas();
    renderizarTarefas();
    atualizarTarefaAtiva();
    fecharFormulario();
}

function deletarPeloFormulario() {
    if (tarefaEmEdicaoId !== null) {
        tarefas = tarefas.filter((tarefa) => tarefa.id !== tarefaEmEdicaoId);

        if (tarefaSelecionadaId === tarefaEmEdicaoId) {
            tarefaSelecionadaId = null;
        }

        salvarTarefas();
        renderizarTarefas();
        atualizarTarefaAtiva();
        fecharFormulario();
        return;
    }

    textareaTarefa.value = '';
    textareaTarefa.focus();
}

function removerTarefasConcluidas() {
    tarefas = tarefas.filter((tarefa) => !tarefa.concluida);
    salvarTarefas();
    renderizarTarefas();
}

function removerTodasTarefas() {
    tarefas = [];
    tarefaSelecionadaId = null;
    tarefaEmEdicaoId = null;
    salvarTarefas();
    renderizarTarefas();
    atualizarTarefaAtiva();
    fecharFormulario();
}

botoesContexto.forEach((botao) => {
    botao.addEventListener('click', () => trocarContexto(botao.dataset.contexto));
});

botaoStartPause.addEventListener('click', alternarTimer);
inputMusica.addEventListener('change', alternarMusica);
botaoAdicionarTarefa.addEventListener('click', abrirFormulario);
formularioTarefa.addEventListener('submit', salvarFormulario);
botaoCancelar.addEventListener('click', fecharFormulario);
botaoDeletarFormulario.addEventListener('click', deletarPeloFormulario);
botaoRemoverConcluidas.addEventListener('click', removerTarefasConcluidas);
botaoRemoverTodas.addEventListener('click', removerTodasTarefas);

renderizarTarefas();
atualizarTarefaAtiva();
atualizarTimerNaTela();