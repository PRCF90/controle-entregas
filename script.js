const STORAGE_KEY = 'controle_entregas_lancamentos_v1';
const KM_KEY = 'controle_entregas_km_v1';
const APPS = ['99 Food', 'Keeta', 'iFood', 'Uber'];

const fmtBRL = (v) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);

const carregarLancamentos = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
const salvarLancamentos = (lista) => localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));

const carregarKm = () => JSON.parse(localStorage.getItem(KM_KEY) || '{}');
const salvarKmStorage = (obj) => localStorage.setItem(KM_KEY, JSON.stringify(obj));

const el = (id) => document.getElementById(id);

function init() {
    const hoje = new Date().toISOString().slice(0, 10);
    el('data').value = hoje;
    el('km-data').value = hoje;
    el('filtro-mes').value = hoje.slice(0, 7);

    document.querySelectorAll('.tab').forEach((btn) => {
        btn.addEventListener('click', () => mudarAba(Number(btn.dataset.aba)));
    });

    el('filtro-mes').addEventListener('change', atualizarTela);
    el('tipo').addEventListener('change', verificarTipo);
    el('form-lancamento').addEventListener('submit', aoSalvarLancamento);
    el('btn-cancelar-edicao').addEventListener('click', resetarFormulario);

    el('km-data').addEventListener('change', carregarCamposKmDoDia);
    el('km-inicial').addEventListener('input', atualizarResumoKm);
    el('km-final').addEventListener('input', atualizarResumoKm);
    el('custo-km').addEventListener('input', atualizarResumoKm);
    el('btn-salvar-km').addEventListener('click', salvarKmDoDia);

    el('btn-exportar-mes').addEventListener('click', exportarExcelMes);
    el('btn-exportar-anual').addEventListener('click', exportarExcelAnual);

    verificarTipo();
    carregarCamposKmDoDia();
    atualizarTela();
}

function mudarAba(indice) {
    document.querySelectorAll('.tab').forEach((b, i) => b.classList.toggle('active', i === indice));
    document.querySelectorAll('.content').forEach((c, i) => c.classList.toggle('active', i === indice));
}

function verificarTipo() {
    const isSaida = el('tipo').value === 'saida';
    el('bloco-app').hidden = isSaida;
    el('bloco-categoria').hidden = !isSaida;
}

function aoSalvarLancamento(e) {
    e.preventDefault();
    const lista = carregarLancamentos();
    const editId = el('edit-id').value;

    const registro = {
        id: editId || crypto.randomUUID(),
        tipo: el('tipo').value,
        app: el('tipo').value === 'entrada' ? el('app-origem').value : '',
        categoria: el('tipo').value === 'saida' ? (el('categoria').value.trim() || 'Outros') : '',
        data: el('data').value,
        descricao: el('descricao').value.trim(),
        valor: Number(el('valor').value)
    };

    if (!registro.data || registro.valor <= 0) return;

    const idx = lista.findIndex((item) => item.id === editId);
    if (idx >= 0) lista[idx] = registro;
    else lista.push(registro);

    salvarLancamentos(lista);
    resetarFormulario();
    atualizarTela();
}

function editarLancamento(id) {
    const item = carregarLancamentos().find((x) => x.id === id);
    if (!item) return;

    el('edit-id').value = item.id;
    el('titulo-form').textContent = 'Editar Lançamento';
    el('btn-salvar').textContent = 'Atualizar Lançamento';
    el('btn-cancelar-edicao').hidden = false;

    el('tipo').value = item.tipo;
    verificarTipo();
    el('app-origem').value = item.app || '99 Food';
    el('categoria').value = item.categoria || '';
    el('data').value = item.data;
    el('descricao').value = item.descricao || '';
    el('valor').value = item.valor;

    mudarAba(0);
}

function excluirLancamento(id) {
    if (!confirm('Deseja realmente excluir este lançamento?')) return;
    const lista = carregarLancamentos().filter((x) => x.id !== id);
    salvarLancamentos(lista);
    atualizarTela();
}

function resetarFormulario() {
    el('edit-id').value = '';
    el('titulo-form').textContent = 'Novo Lançamento';
    el('btn-salvar').textContent = 'Salvar Lançamento';
    el('btn-cancelar-edicao').hidden = true;
    el('form-lancamento').reset();
    el('data').value = el('km-data').value || new Date().toISOString().slice(0, 10);
    verificarTipo();
}

function carregarCamposKmDoDia() {
    const data = el('km-data').value;
    const dados = carregarKm()[data];
    el('km-inicial').value = dados?.kmInicial ?? '';
    el('km-final').value = dados?.kmFinal ?? '';
    el('custo-km').value = dados?.custoKm ?? '';
    atualizarResumoKm();
}

function salvarKmDoDia() {
    const data = el('km-data').value;
    if (!data) return;

    const kmInicial = Number(el('km-inicial').value || 0);
    const kmFinal = Number(el('km-final').value || 0);
    const custoKm = Number(el('custo-km').value || 0);

    if (kmFinal < kmInicial) {
        alert('KM Final não pode ser menor que o KM Inicial.');
        return;
    }

    const mapa = carregarKm();
    mapa[data] = { kmInicial, kmFinal, custoKm };
    salvarKmStorage(mapa);
    atualizarResumoKm();
    alert('KM do dia salvo.');
}

function atualizarResumoKm() {
    const data = el('km-data').value;
    const kmInicial = Number(el('km-inicial').value || 0);
    const kmFinal = Number(el('km-final').value || 0);
    const custoKm = Number(el('custo-km').value || 0);

    const kmRodados = Math.max(0, kmFinal - kmInicial);
    const custoEstimadoKm = kmRodados * custoKm;

    const ganhosDia = carregarLancamentos()
        .filter((x) => x.data === data && x.tipo === 'entrada')
        .reduce((acc, x) => acc + x.valor, 0);

    const lucroEstimadoKm = ganhosDia - custoEstimadoKm;

    el('km-rodados').textContent = `${kmRodados.toFixed(1).replace('.', ',')} km`;
    el('ganhos-dia').textContent = fmtBRL(ganhosDia);
    el('custo-km-total').textContent = fmtBRL(custoEstimadoKm);
    el('lucro-km-dia').textContent = fmtBRL(lucroEstimadoKm);
}

function renderLista(containerId, itens) {
    const box = el(containerId);
    if (!itens.length) {
        box.innerHTML = '<p>Nenhum lançamento neste período.</p>';
        return;
    }
    box.innerHTML = itens
        .sort((a, b) => b.data.localeCompare(a.data))
        .map((item) => {
            const detalhe = item.tipo === 'entrada' ? item.app : `Despesa: ${item.categoria}`;
            const classe = item.tipo === 'entrada' ? 'badge-entrada' : 'badge-saida';
            const sinal = item.tipo === 'entrada' ? '+' : '-';
            return `
                <div class="item-lista">
                    <div>
                        <strong>${item.data}</strong> — ${detalhe}
                        ${item.descricao ? `<div><small>${item.descricao}</small></div>` : ''}
                    </div>
                    <div class="item-acoes">
                        <span class="${classe}">${sinal} ${fmtBRL(item.valor)}</span>
                        <button type="button" class="btn-secundario" data-edit="${item.id}">Editar</button>
                        <button type="button" class="btn-secundario" data-del="${item.id}">Excluir</button>
                    </div>
                </div>
            `;
        })
        .join('');

    box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editarLancamento(b.dataset.edit)));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => excluirLancamento(b.dataset.del)));
}

function atualizarTela() {
    const mes = el('filtro-mes').value;
    const todos = carregarLancamentos();
    const doMes = todos.filter((x) => x.data.startsWith(mes));

    const entradas = doMes.filter((x) => x.tipo === 'entrada').reduce((s, x) => s + x.valor, 0);
    const saidas = doMes.filter((x) => x.tipo === 'saida').reduce((s, x) => s + x.valor, 0);

    el('total-entradas').textContent = fmtBRL(entradas);
    el('total-saidas').textContent = fmtBRL(saidas);
    el('saldo-total').textContent = fmtBRL(entradas - saidas);

    renderLista('lista-geral', doMes);

    const porApp = {
        '99 Food': { totalId: 'total-99', listaId: 'lista-99' },
        'Keeta': { totalId: 'total-keeta', listaId: 'lista-keeta' },
        'iFood': { totalId: 'total-ifood', listaId: 'lista-ifood' },
        'Uber': { totalId: 'total-uber', listaId: 'lista-uber' }
    };

    for (const app of APPS) {
        const itensApp = doMes.filter((x) => x.tipo === 'entrada' && x.app === app);
        const somaApp = itensApp.reduce((s, x) => s + x.valor, 0);
        el(porApp[app].totalId).textContent = fmtBRL(somaApp);
        renderLista(porApp[app].listaId, itensApp);
    }

    renderAnualEIR(mes.slice(0, 4), todos);
}

function renderAnualEIR(ano, todos) {
    const doAno = todos.filter((x) => x.data.startsWith(ano));

    const totaisApp = {};
    for (const app of APPS) {
        totaisApp[app] = doAno
            .filter((x) => x.tipo === 'entrada' && x.app === app)
            .reduce((s, x) => s + x.valor, 0);
    }

    el('resumo-ir-apps').innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Aplicativo (${ano})</th>
                    <th>Total Recebido</th>
                    <th>10% Tributável (Apoio IR)</th>
                </tr>
            </thead>
            <tbody>
                ${APPS.map((app) => `
                    <tr>
                        <td>${app}</td>
                        <td>${fmtBRL(totaisApp[app])}</td>
                        <td>${fmtBRL(totaisApp[app] * 0.1)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    const meses = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`);
    el('tabela-anual').innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Mês</th>
                    <th>99 Food</th>
                    <th>Keeta</th>
                    <th>iFood</th>
                    <th>Uber</th>
                    <th>Despesas Lançadas</th>
                    <th>Saldo Real</th>
                </tr>
            </thead>
            <tbody>
                ${meses.map((m) => {
                    const itens = doAno.filter((x) => x.data.startsWith(m));
                    const v99 = itens.filter((x) => x.tipo === 'entrada' && x.app === '99 Food').reduce((s, x) => s + x.valor, 0);
                    const vKeeta = itens.filter((x) => x.tipo === 'entrada' && x.app === 'Keeta').reduce((s, x) => s + x.valor, 0);
                    const vIfood = itens.filter((x) => x.tipo === 'entrada' && x.app === 'iFood').reduce((s, x) => s + x.valor, 0);
                    const vUber = itens.filter((x) => x.tipo === 'entrada' && x.app === 'Uber').reduce((s, x) => s + x.valor, 0);
                    const despesas = itens.filter((x) => x.tipo === 'saida').reduce((s, x) => s + x.valor, 0);
                    const saldo = (v99 + vKeeta + vIfood + vUber) - despesas;
                    return `
                        <tr>
                            <td>${m}</td>
                            <td>${fmtBRL(v99)}</td>
                            <td>${fmtBRL(vKeeta)}</td>
                            <td>${fmtBRL(vIfood)}</td>
                            <td>${fmtBRL(vUber)}</td>
                            <td>${fmtBRL(despesas)}</td>
                            <td>${fmtBRL(saldo)}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

function baixarPlanilhaHtml(nomeArquivo, htmlTabela) {
    const blob = new Blob(
        [`\uFEFF<html><head><meta charset="UTF-8"></head><body>${htmlTabela}</body></html>`],
        { type: 'application/vnd.ms-excel;charset=utf-8;' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
}

function exportarExcelMes() {
    const mes = el('filtro-mes').value;
    const itens = carregarLancamentos().filter((x) => x.data.startsWith(mes));
    const linhas = itens.map((x) => `
        <tr>
            <td>${x.data}</td>
            <td>${x.tipo}</td>
            <td>${x.app || '-'}</td>
            <td>${x.categoria || '-'}</td>
            <td>${x.descricao || ''}</td>
            <td>${x.valor.toFixed(2).replace('.', ',')}</td>
        </tr>
    `).join('');

    baixarPlanilhaHtml(
        `relatorio-mes-${mes}.xls`,
        `<h3>Relatório Mensal ${mes}</h3>
         <table border="1">
            <tr><th>Data</th><th>Tipo</th><th>App</th><th>Categoria</th><th>Descrição</th><th>Valor (R$)</th></tr>
            ${linhas}
         </table>`
    );
}

function exportarExcelAnual() {
    const ano = el('filtro-mes').value.slice(0, 4);
    baixarPlanilhaHtml(
        `relatorio-anual-${ano}.xls`,
        `<h3>Relatório Anual e Apoio IR (10%) - ${ano}</h3>
         ${el('resumo-ir-apps').innerHTML}
         ${el('tabela-anual').innerHTML}`
    );
}

init();
