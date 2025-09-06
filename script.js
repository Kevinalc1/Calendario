// Aguarda o conteúdo da página carregar completamente antes de executar o script
document.addEventListener('DOMContentLoaded', () => {
    // --- SEÇÃO AGENDA / TAREFAS ---

    // Seleciona os elementos do HTML com os quais vamos interagir
    const agendaForm = document.getElementById('agenda-form');
    const novaTarefaInput = document.getElementById('nova-tarefa-input');
    const tarefaDataInput = document.getElementById('tarefa-data-input');
    const tarefaClassificacaoInput = document.getElementById('tarefa-classificacao');
    const listaTarefas = document.getElementById('lista-tarefas');

    let tarefas = [];
    let gastos = [];
    let termoDeBusca = '';

    function salvarDados() {
        localStorage.setItem('organizador_tarefas', JSON.stringify(tarefas));
        localStorage.setItem('organizador_gastos', JSON.stringify(gastos));
    }

    function carregarDados() {
        const tarefasSalvas = JSON.parse(localStorage.getItem('organizador_tarefas'));
        const gastosSalvos = JSON.parse(localStorage.getItem('organizador_gastos'));

        if (tarefasSalvas) tarefas = tarefasSalvas;
        if (gastosSalvos) gastos = gastosSalvos;
    }

    // Adiciona um "ouvinte" para o evento de submissão do formulário de agenda
    agendaForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const texto = novaTarefaInput.value.trim();
        const data = tarefaDataInput.value;
        const classificacao = tarefaClassificacaoInput.value;

        if (!texto || !data) return;

        tarefas.push({ id: Date.now(), texto, data, classificacao, concluida: false });
        salvarDados();
        renderizarProximosSeteDias();
        renderizarTarefas();
        renderizarCalendario(); // Atualiza o calendário para mostrar o novo indicador

        agendaForm.reset();
        novaTarefaInput.focus();
    });

    function renderizarTarefas() {
        listaTarefas.innerHTML = ''; // Limpa a lista antes de redesenhar

        const anoAtual = dataAtual.getFullYear();
        const mesAtual = dataAtual.getMonth();

        let tarefasFiltradas = tarefas;

        // Filtra por termo de busca, se houver
        if (termoDeBusca) {
            tarefasFiltradas = tarefasFiltradas.filter(tarefa =>
                tarefa.texto.toLowerCase().includes(termoDeBusca)
            );
        }
        const tarefasDoMes = tarefasFiltradas.filter(tarefa => {
            const dataTarefa = new Date(tarefa.data + 'T00:00:00');
            return dataTarefa.getFullYear() === anoAtual && dataTarefa.getMonth() === mesAtual;
        });

        tarefasDoMes.forEach((tarefa) => {
            const li = document.createElement('li');
            li.setAttribute('draggable', 'true');
            li.dataset.id = tarefa.id;
            if (tarefa.concluida) {
                li.classList.add('concluida');
            }
            const dataFormatada = new Date(tarefa.data + 'T00:00:00').toLocaleDateString('pt-BR');
            li.innerHTML = `
                <input type="checkbox" class="concluir-btn" data-id="${tarefa.id}" ${tarefa.concluida ? 'checked' : ''}>
                <span>${tarefa.texto} <small>(${dataFormatada})</small></span>
                <div class="item-actions">
                    <button class="edit-btn" data-id="${tarefa.id}" data-type="tarefa">Editar</button> <button class="remover-btn" data-id="${tarefa.id}">Remover</button></div>
            `;
            listaTarefas.appendChild(li);
        });

        // Atualiza o resumo de tarefas
        const concluidas = tarefasDoMes.filter(t => t.concluida).length;
        const totalTarefas = tarefasDoMes.length;
        const resumoProgressoEl = document.getElementById('resumo-progresso-tarefas');
        const progressBar = document.getElementById('task-progress-bar');

        if (resumoProgressoEl) {
            resumoProgressoEl.textContent = `${concluidas} / ${totalTarefas}`;
        }
        if (progressBar) {
            const percentual = totalTarefas > 0 ? (concluidas / totalTarefas) * 100 : 0;
            progressBar.style.width = `${percentual}%`;
        }
    }

    function verificarConclusaoTotalDoMes() {
        const anoAtual = dataAtual.getFullYear();
        const mesAtual = dataAtual.getMonth();

        const tarefasDoMes = tarefas.filter(tarefa => {
            const dataTarefa = new Date(tarefa.data + 'T00:00:00');
            return dataTarefa.getFullYear() === anoAtual && dataTarefa.getMonth() === mesAtual;
        });

        // Verifica se há tarefas no mês e se todas estão concluídas
        if (tarefasDoMes.length > 0 && tarefasDoMes.every(t => t.concluida)) {
            // Dispara a animação de confete!
            confetti({
                particleCount: 150,
                spread: 90,
                origin: { y: 0.6 }
            });
        }
    }

    // Delegação de evento para remover tarefas
    listaTarefas.addEventListener('click', (event) => {
        if (event.target.classList.contains('remover-btn')) {
            const id = Number(event.target.dataset.id);
            tarefas = tarefas.filter(t => t.id !== id);

            salvarDados();
            renderizarProximosSeteDias();
            renderizarTarefas();
            renderizarCalendario(); // Atualiza o calendário para remover o indicador
        }

        if (event.target.classList.contains('concluir-btn')) {
            const id = Number(event.target.dataset.id);
            const isCompleting = event.target.checked;
            const tarefa = tarefas.find(t => t.id === id);
            if (tarefa) {
                tarefa.concluida = isCompleting;
                salvarDados();
                renderizarProximosSeteDias();
                renderizarTarefas();
                renderizarCalendario();
                // Se a tarefa está sendo completada, verifica se é a última
                if (isCompleting) {
                    verificarConclusaoTotalDoMes();
                }
            }
        }

        if (event.target.classList.contains('edit-btn')) {
            const id = Number(event.target.dataset.id);
            abrirModalEdicao('tarefa', id);
        }
    });

    function renderizarProximosSeteDias() {
        const listaProximosDias = document.getElementById('lista-proximos-dias');
        listaProximosDias.innerHTML = '';

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const seteDiasDepois = new Date(hoje);
        seteDiasDepois.setDate(hoje.getDate() + 7);

        let tarefasFiltradas = tarefas;

        // Filtra por termo de busca, se houver
        if (termoDeBusca) {
            tarefasFiltradas = tarefasFiltradas.filter(tarefa =>
                tarefa.texto.toLowerCase().includes(termoDeBusca)
            );
        }
        const tarefasProximas = tarefasFiltradas.filter(tarefa => {
            const dataTarefa = new Date(tarefa.data + 'T00:00:00');
            return !tarefa.concluida && dataTarefa >= hoje && dataTarefa < seteDiasDepois;
        });

        tarefasProximas.sort((a, b) => new Date(a.data) - new Date(b.data));

        if (tarefasProximas.length === 0) {
            listaProximosDias.innerHTML = '<li>Nenhuma tarefa para os próximos 7 dias.</li>';
            return;
        }

        tarefasProximas.forEach(tarefa => {
            const li = document.createElement('li');
            const dataFormatada = new Date(tarefa.data + 'T00:00:00').toLocaleDateString('pt-BR');
            li.setAttribute('draggable', 'true');
            li.dataset.id = tarefa.id;
            li.innerHTML = `
                <input type="checkbox" class="concluir-btn" data-id="${tarefa.id}">
                <span>${tarefa.texto} <small>(${dataFormatada})</small></span>
                <div class="item-actions">
                    <button class="edit-btn" data-id="${tarefa.id}" data-type="tarefa">Editar</button>
                    <button class="remover-btn" data-id="${tarefa.id}">Remover</button>
                </div>`;
            listaProximosDias.appendChild(li);
        });
    }

    // --- LÓGICA DE DRAG AND DROP PARA TAREFAS ---
    function handleDragStart(e) {
        if (e.target.matches('li[draggable="true"]')) {
            e.target.classList.add('dragging');
            // Armazena o ID da tarefa que está sendo arrastada
            e.dataTransfer.setData('text/plain', e.target.dataset.id);
            e.dataTransfer.effectAllowed = 'move';
        }
    }

    function handleDragEnd(e) {
        const draggable = e.target.closest('[draggable="true"]');
        if (draggable) {
            draggable.classList.remove('dragging');
        }
    }

    // Adiciona ouvintes de drag and drop para as listas de tarefas
    listaTarefas.addEventListener('dragstart', handleDragStart);
    document.getElementById('lista-proximos-dias').addEventListener('dragstart', handleDragStart);
    listaTarefas.addEventListener('dragend', handleDragEnd);
    document.getElementById('lista-proximos-dias').addEventListener('dragend', handleDragEnd);

    // --- SEÇÃO CONTROLE DE GASTOS ---

    // Seleciona os elementos do HTML
    const gastosForm = document.getElementById('gastos-form');
    const gastoDescricaoInput = document.getElementById('gasto-descricao');
    const gastoValorInput = document.getElementById('gasto-valor');
    const gastoDataInput = document.getElementById('gasto-data');
    const gastoClassificacaoInput = document.getElementById('gasto-classificacao');
    const corpoTabelaGastos = document.getElementById('corpo-tabela-gastos');

    // Adiciona um "ouvinte" para o evento de submissão do formulário
    gastosForm.addEventListener('submit', (event) => {
        event.preventDefault(); // Impede que a página recarregue

        // Pega os valores dos inputs
        const descricao = gastoDescricaoInput.value;
        const valor = parseFloat(gastoValorInput.value);
        const data = gastoDataInput.value;
        const classificacao = gastoClassificacaoInput.value;

        // Adiciona o novo gasto ao array
        gastos.push({ id: Date.now(), descricao, valor, data, classificacao });
        salvarDados();

        // Não é necessário atualizar a lista de próximos dias para gastos
        // Atualiza a tabela e o total
        renderizarGastos();
        renderizarCalendario(); // Atualiza o calendário para mostrar o novo indicador

        // Limpa o formulário
        gastosForm.reset();
        gastoDescricaoInput.focus(); // Coloca o foco de volta no primeiro campo
    });

    // Função para renderizar (desenhar) a tabela de gastos
    function renderizarGastos() {
        corpoTabelaGastos.innerHTML = ''; // Limpa a tabela antes de redesenhar

        const anoAtual = dataAtual.getFullYear();
        const mesAtual = dataAtual.getMonth();

        let gastosFiltrados = gastos;

        // Filtra por termo de busca, se houver
        if (termoDeBusca) {
            gastosFiltrados = gastosFiltrados.filter(gasto =>
                gasto.descricao.toLowerCase().includes(termoDeBusca)
            );
        }
        const gastosDoMes = gastosFiltrados.filter(gasto => {
            const dataGasto = new Date(gasto.data + 'T00:00:00');
            return dataGasto.getFullYear() === anoAtual && dataGasto.getMonth() === mesAtual;
        });

        gastosDoMes.forEach((gasto) => {
            const tr = document.createElement('tr'); // Cria uma nova linha <tr>

            tr.innerHTML = `
                <td>${gasto.descricao}</td>
                <td class="valor-gasto">${gasto.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                <td class="acoes">
                    <button class="edit-btn" data-id="${gasto.id}" data-type="gasto">Editar</button>
                    <button class="remover-btn" data-id="${gasto.id}">X</button>
                </td>
            `;

            corpoTabelaGastos.appendChild(tr);
        });

        renderizarResumoFinanceiro(gastosDoMes);
    }

    function renderizarResumoFinanceiro(gastosDoMes) {
        const resumoTotalEl = document.getElementById('resumo-total');
        const resumoMaiorGastoEl = document.getElementById('resumo-maior-gasto');

        const graficoVerde = document.getElementById('grafico-verde');
        const graficoAmarelo = document.getElementById('grafico-amarelo');
        const graficoVermelho = document.getElementById('grafico-vermelho');

        if (gastosDoMes.length === 0) {
            resumoTotalEl.textContent = 'R$ 0,00';
            resumoMaiorGastoEl.textContent = '-';
            graficoVerde.style.width = '0%';
            graficoAmarelo.style.width = '0%';
            graficoVermelho.style.width = '0%';
            return;
        }

        // Calcula o total
        const total = gastosDoMes.reduce((acc, gasto) => acc + gasto.valor, 0);
        resumoTotalEl.textContent = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        // Calcula totais por classificação
        const totalVerde = gastosDoMes.filter(g => g.classificacao === 'verde').reduce((acc, g) => acc + g.valor, 0);
        const totalAmarelo = gastosDoMes.filter(g => g.classificacao === 'amarelo').reduce((acc, g) => acc + g.valor, 0);
        const totalVermelho = gastosDoMes.filter(g => g.classificacao === 'vermelho').reduce((acc, g) => acc + g.valor, 0);

        // Atualiza a largura das barras do gráfico
        graficoVerde.style.width = `${(totalVerde / total) * 100}%`;
        graficoAmarelo.style.width = `${(totalAmarelo / total) * 100}%`;
        graficoVermelho.style.width = `${(totalVermelho / total) * 100}%`;

        // Encontra o maior gasto
        const maiorGasto = gastosDoMes.reduce((maior, gasto) => {
            return gasto.valor > maior.valor ? gasto : maior;
        });

        const maiorGastoTexto = `${maiorGasto.descricao} (${maiorGasto.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})`;
        resumoMaiorGastoEl.textContent = maiorGastoTexto;
    }

    // Delegação de evento para remover gastos
    corpoTabelaGastos.addEventListener('click', (event) => {
        if (event.target.classList.contains('remover-btn')) {
            const idParaRemover = Number(event.target.dataset.id);
            gastos = gastos.filter(g => g.id !== idParaRemover);
            salvarDados();
            renderizarGastos();
            renderizarCalendario(); // Atualiza o calendário para remover o indicador
        }

        if (event.target.classList.contains('edit-btn')) {
            const id = Number(event.target.dataset.id);
            abrirModalEdicao('gasto', id);
        }
    });

    // --- SEÇÃO CALENDÁRIO ---

    const mesAnoTitulo = document.getElementById('mes-ano-titulo');
    const calendarioGrid = document.getElementById('calendario-grid');
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const hojeBtn = document.getElementById('hoje-btn');
    const printBtn = document.getElementById('print-btn');
    const modalContainer = document.getElementById('modal-container');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const editModalContainer = document.getElementById('edit-modal-container');
    const editModalTitle = document.getElementById('edit-modal-title');
    const editForm = document.getElementById('edit-form');
    const editModalCloseBtn = document.getElementById('edit-modal-close-btn');


    let dataAtual = new Date();

    function renderizarCalendario() {
        calendarioGrid.innerHTML = ''; // Limpa o grid
        const ano = dataAtual.getFullYear();
        const mes = dataAtual.getMonth(); // 0-11

        // Define o título com o nome do mês e o ano
        mesAnoTitulo.textContent = `${dataAtual.toLocaleString('pt-BR', { month: 'long' })} de ${ano}`;

        const primeiroDiaDoMes = new Date(ano, mes, 1).getDay(); // 0=Dom, 1=Seg,...
        const diasNoMes = new Date(ano, mes + 1, 0).getDate();

        // Adiciona os cabeçalhos dos dias da semana
        const diasDaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        diasDaSemana.forEach(dia => {
            const diaEl = document.createElement('div');
            diaEl.classList.add('dia-semana');
            diaEl.textContent = dia;
            calendarioGrid.appendChild(diaEl);
        });

        // Adiciona os espaços em branco para os dias antes do início do mês
        for (let i = 0; i < primeiroDiaDoMes; i++) {
            const diaVazioEl = document.createElement('div');
            diaVazioEl.classList.add('dia-outro-mes');
            calendarioGrid.appendChild(diaVazioEl);
        }

        // Adiciona os dias do mês
        for (let i = 1; i <= diasNoMes; i++) {
            const dataDoDia = new Date(ano, mes, i);
            // Formato 'YYYY-MM-DD' para facilitar a comparação
            const dataString = dataDoDia.toISOString().split('T')[0];

            const diaEl = document.createElement('div');
            diaEl.dataset.date = dataString; // Armazena a data no elemento
            diaEl.innerHTML = `<span class="dia-numero">${i}</span><div class="indicadores"></div>`;

            // Pega todos os eventos (tarefas e gastos) para este dia
            let eventosDoDia = [
                ...tarefas.filter(t => t.data === dataString),
                ...gastos.filter(g => g.data === dataString)
            ];
            
            // Filtra os eventos pelo termo de busca, se houver
            if (termoDeBusca) {
                eventosDoDia = eventosDoDia.filter(evento =>
                    (evento.texto || evento.descricao).toLowerCase().includes(termoDeBusca)
                );
            }

            const indicadoresEl = diaEl.querySelector('.indicadores');
            if (eventosDoDia.length > 0) {
                diaEl.classList.add('dia-com-eventos');
                eventosDoDia.forEach(evento => {
                    const isTask = evento.hasOwnProperty('concluida');
                    const indicador = document.createElement('div');
                    let shapeClass = isTask ? 'indicador' : 'indicador-triangulo';
                    let colorClass;

                    // Se for uma tarefa e estiver concluída, usa o indicador azul.
                    if (isTask && evento.concluida) {
                        colorClass = 'indicador-concluido';
                    } else {
                        colorClass = `indicador-${evento.classificacao}`;
                    }
                    indicador.className = `${shapeClass} ${colorClass}`;
                    indicadoresEl.appendChild(indicador);
                });
            }

            // Marca o dia de hoje
            const hoje = new Date();
            if (i === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear()) {
                diaEl.querySelector('.dia-numero').classList.add('hoje');
            }

            calendarioGrid.appendChild(diaEl);
        }
    }

    prevMonthBtn.addEventListener('click', () => {
        dataAtual.setMonth(dataAtual.getMonth() - 1);
        // Re-renderizar tudo para manter a consistência
        renderizarCalendario();
        renderizarTarefas();
        renderizarGastos();
    });

    nextMonthBtn.addEventListener('click', () => {
        dataAtual.setMonth(dataAtual.getMonth() + 1);
        // Re-renderizar tudo para manter a consistência
        renderizarCalendario();
        renderizarTarefas();
        renderizarGastos();
    });

    hojeBtn.addEventListener('click', () => {
        dataAtual = new Date();
        // Re-renderizar tudo para manter a consistência
        renderizarCalendario();
        renderizarTarefas();
        renderizarGastos();
    });

    printBtn.addEventListener('click', () => {
        window.print();
    });

    // Lógica do Modal
    function abrirModal(dataString) {
        const data = new Date(dataString + 'T00:00:00');
        modalTitle.textContent = `Eventos de ${data.toLocaleDateString('pt-BR')}`;

        const tarefasDoDia = tarefas.filter(t => t.data === dataString);
        const gastosDoDia = gastos.filter(g => g.data === dataString);

        modalBody.innerHTML = ''; // Limpa o conteúdo anterior

        if (tarefasDoDia.length > 0) {
            const h4 = document.createElement('h4');
            h4.textContent = 'Tarefas';
            modalBody.appendChild(h4);
            tarefasDoDia.forEach(t => {
                const p = document.createElement('p');
                p.textContent = t.texto;
                modalBody.appendChild(p);
            });
        }

        if (gastosDoDia.length > 0) {
            const h4 = document.createElement('h4');
            h4.textContent = 'Gastos';
            modalBody.appendChild(h4);
            gastosDoDia.forEach(g => {
                const p = document.createElement('p');
                p.textContent = `${g.descricao}: ${g.valor.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}`;
                modalBody.appendChild(p);
            });
        }

        modalContainer.classList.add('visivel');
    }

    function fecharModal() {
        modalContainer.classList.remove('visivel');
    }

    calendarioGrid.addEventListener('click', (event) => {
        const diaEl = event.target.closest('.dia-com-eventos');
        if (diaEl) {
            abrirModal(diaEl.dataset.date);
        }
    });
    modalCloseBtn.addEventListener('click', fecharModal);
    modalContainer.addEventListener('click', (event) => {
        if (event.target === modalContainer) { // Fecha se clicar fora do conteúdo
            fecharModal();
        }
    });

    // --- LÓGICA DE DRAG AND DROP PARA O CALENDÁRIO ---
    calendarioGrid.addEventListener('dragover', e => {
        e.preventDefault(); // Essencial para permitir o drop
        const targetDay = e.target.closest('[data-date]');
        if (targetDay) {
            targetDay.classList.add('drag-over');
        }
    });

    calendarioGrid.addEventListener('dragleave', e => {
        const targetDay = e.target.closest('[data-date]');
        if (targetDay) {
            targetDay.classList.remove('drag-over');
        }
    });

    calendarioGrid.addEventListener('drop', e => {
        e.preventDefault();
        const targetDay = e.target.closest('[data-date]');
        if (targetDay) {
            targetDay.classList.remove('drag-over');
            const taskId = e.dataTransfer.getData('text/plain');
            const newDate = targetDay.dataset.date;

            // Encontra a tarefa e atualiza sua data
            const tarefa = tarefas.find(t => t.id == taskId);
            if (tarefa) {
                tarefa.data = newDate;
                salvarDados();
                // Re-renderiza tudo para refletir a mudança
                renderizarTarefas();
                renderizarProximosSeteDias();
                renderizarGastos();
                renderizarCalendario();
            }
        }
    });

    // --- LÓGICA DO MODAL DE EDIÇÃO ---

    function abrirModalEdicao(tipo, id) {
        const item = tipo === 'tarefa'
            ? tarefas.find(t => t.id === id)
            : gastos.find(g => g.id === id);

        if (!item) return;

        editModalTitle.textContent = `Editar ${tipo === 'tarefa' ? 'Tarefa' : 'Gasto'}`;

        // Gera o HTML do formulário dinamicamente
        let formHTML = `
            <input type="hidden" name="id" value="${item.id}">
            <input type="hidden" name="tipo" value="${tipo}">
            <input type="text" name="descricao" value="${item.texto || item.descricao}" required>
            ${tipo === 'gasto' ? `<input type="number" name="valor" value="${item.valor}" step="0.01" required>` : ''}
            <input type="date" name="data" value="${item.data}" required>
            <select name="classificacao" required>
                <option value="verde" ${item.classificacao === 'verde' ? 'selected' : ''}>Pouco Importante</option>
                <option value="amarelo" ${item.classificacao === 'amarelo' ? 'selected' : ''}>Importante</option>
                <option value="vermelho" ${item.classificacao === 'vermelho' ? 'selected' : ''}>Urgente</option>
            </select>
            <button type="submit">Salvar Alterações</button>
        `;
        editForm.innerHTML = formHTML;

        editModalContainer.classList.add('visivel');
    }

    function fecharModalEdicao() {
        editModalContainer.classList.remove('visivel');
    }

    editForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const formData = new FormData(editForm);
        const id = Number(formData.get('id'));
        const tipo = formData.get('tipo');

        if (tipo === 'tarefa') {
            const tarefaIndex = tarefas.findIndex(t => t.id === id);
            if (tarefaIndex > -1) {
                // Preserva o estado 'concluida'
                tarefas[tarefaIndex].texto = formData.get('descricao');
                tarefas[tarefaIndex].data = formData.get('data');
                tarefas[tarefaIndex].classificacao = formData.get('classificacao');
            }
        }

        if (tipo === 'gasto') {
            const gastoIndex = gastos.findIndex(g => g.id === id);
            if (gastoIndex > -1) {
                gastos[gastoIndex].descricao = formData.get('descricao');
                gastos[gastoIndex].valor = parseFloat(formData.get('valor'));
                gastos[gastoIndex].data = formData.get('data');
                gastos[gastoIndex].classificacao = formData.get('classificacao');
            }
        }

        salvarDados();
        renderizarProximosSeteDias();
        renderizarTarefas();
        renderizarGastos();
        renderizarCalendario();
        fecharModalEdicao();
    });

    editModalCloseBtn.addEventListener('click', fecharModalEdicao);
    editModalContainer.addEventListener('click', (event) => {
        if (event.target === editModalContainer) {
            fecharModalEdicao();
        }
    });

    // --- LÓGICA DA BARRA LATERAL (SIDEBAR) COLAPSÁVEL ---
    const sidebarHeaders = document.querySelectorAll('.sidebar section > h2');


    sidebarHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const section = header.parentElement;
            section.classList.toggle('ativo');
        });
    });


    // --- LÓGICA DE NOTIFICAÇÕES ---
    function solicitarPermissaoNotificacao() {
        // Verifica se o navegador suporta notificações
        if (!("Notification" in window)) {
            console.log("Este navegador não suporta notificações de desktop.");
        }
        // Pede permissão se ainda não foi concedida ou negada
        else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    console.log("Permissão para notificações concedida.");
                }
            });
        }
    }

    function verificarTarefasUrgentesHoje() {
        if (Notification.permission !== "granted") {
            return; // Não faz nada se não tiver permissão
        }

        const hojeString = new Date().toISOString().split('T')[0];

        const tarefasUrgentesDeHoje = tarefas.filter(tarefa =>
            tarefa.data === hojeString &&
            tarefa.classificacao === 'vermelho' &&
            !tarefa.concluida
        );

        tarefasUrgentesDeHoje.forEach(tarefa => {
            new Notification("Tarefa Urgente Hoje!", {
                body: `Não se esqueça: ${tarefa.texto}`,
                // Você pode adicionar um ícone aqui: icon: 'path/to/icon.png'
            });
        });
    }

    // --- LÓGICA DO TEMA ESCURO (DARK MODE) ---
    const themeToggle = document.getElementById('theme-toggle');

    function setTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-mode');
            themeToggle.checked = true;
        } else {
            document.body.classList.remove('dark-mode');
            themeToggle.checked = false;
        }
        localStorage.setItem('organizador_theme', theme);
    }

    themeToggle.addEventListener('change', () => {
        setTheme(themeToggle.checked ? 'dark' : 'light');
    });

    // --- LÓGICA DE EXPORTAÇÃO CSV ---
    const exportCsvBtn = document.getElementById('export-csv-btn');

    function escapeCsvCell(cell) {
        if (cell === null || cell === undefined) {
            return '';
        }
        const cellString = String(cell);
        // Se a célula contém vírgula, aspas ou quebra de linha, a envolvemos em aspas duplas
        // e escapamos quaisquer aspas duplas existentes dentro dela, duplicando-as.
        if (cellString.search(/("|,|\n)/g) >= 0) {
            return `"${cellString.replace(/"/g, '""')}"`;
        }
        return cellString;
    }

    function exportarDadosCSV() {
        const headers = [
            "Tipo", "Descricao", "Data", "Valor", "Classificacao", "Concluida"
        ];

        const rows = [];
        // Adiciona as tarefas ao array de linhas
        tarefas.forEach(tarefa => {
            rows.push([
                "Tarefa", tarefa.texto, tarefa.data, "", tarefa.classificacao, tarefa.concluida
            ]);
        });

        // Adiciona os gastos ao array de linhas
        gastos.forEach(gasto => {
            rows.push([
                "Gasto", gasto.descricao, gasto.data, gasto.valor, gasto.classificacao, ""
            ]);
        });

        // Converte os dados para o formato CSV
        let csvContent = headers.map(escapeCsvCell).join(',') + '\r\n';
        rows.forEach(rowArray => {
            let row = rowArray.map(escapeCsvCell).join(',');
            csvContent += row + '\r\n';
        });

        // Cria um Blob e o link para download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "organizador_dados.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    exportCsvBtn.addEventListener('click', exportarDadosCSV);

    // --- LÓGICA DE BUSCA ---
    const searchInput = document.getElementById('search-input');

    searchInput.addEventListener('input', (e) => {
        termoDeBusca = e.target.value.trim().toLowerCase();
        renderizarTarefas();
        renderizarGastos();
        renderizarProximosSeteDias();
        renderizarCalendario();
    });

    // Inicialização
    solicitarPermissaoNotificacao();
    carregarDados();
    verificarTarefasUrgentesHoje(); // Verifica as tarefas após carregá-las
    setTheme(localStorage.getItem('organizador_theme') || 'light');
    // Deixa as duas primeiras seções abertas por padrão
    document.getElementById('agenda').classList.add('ativo'); // Deixa a seção de agenda aberta por padrão
    document.getElementById('proximos-dias').classList.add('ativo');
    renderizarCalendario(); // Renderiza o calendário inicial
    renderizarProximosSeteDias(); // Renderiza a nova seção
    renderizarTarefas(); // Renderiza as tarefas carregadas
    renderizarGastos(); // Renderiza os gastos carregados
});