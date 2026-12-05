import './style.css'

const $ = (s) => document.querySelector(s)
const KEY = { donors: 'bdt_doadores', donations: 'bdt_doacoes', auth: 'bdt_sessao' }
const DEMO = { email: 'voluntario@brasildetodos.org', senha: 'brasil123' }

const load = (k, d = []) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d }
}
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const fmtDate = (d) => d.split('-').reverse().join('/')

let state = { tab: 'doadores', editing: null, msg: '', err: '' }

/* ---------- Telas ---------- */

const loginView = () => `
<div class="login">
  <aside><h1>Brasil de Todos</h1><p>Controle de doadores e doações da ONG.</p></aside>
  <form data-form="login">
    <h2>Entrar</h2>
    ${state.err ? `<p class="msg erro" role="alert">${esc(state.err)}</p>` : ''}
    <label>E-mail<input name="email" type="email" required autocomplete="username"></label>
    <label>Senha<input name="senha" type="password" required autocomplete="current-password"></label>
    <button class="primary">Entrar</button>
    <p class="dica">Usuário de demonstração:<br><strong>${DEMO.email}</strong><br>senha <strong>${DEMO.senha}</strong></p>
  </form>
</div>`

const shell = () => `
<header class="top">
  <strong>Brasil de Todos</strong>
  <nav>
    <button data-act="tab" data-tab="doadores" class="${state.tab === 'doadores' ? 'on' : ''}">Doadores</button>
    <button data-act="tab" data-tab="doacoes" class="${state.tab === 'doacoes' ? 'on' : ''}">Doações</button>
  </nav>
  <button class="ghost" data-act="sair">Sair</button>
</header>
<main>
  ${state.msg ? `<p class="msg ${state.err ? 'erro' : ''}" role="status">${esc(state.msg)}</p>` : ''}
  ${state.tab === 'doadores' ? donorsView() : donationsView()}
</main>`

function donorsView() {
  const list = load(KEY.donors)
  const e = list.find((d) => d.id === state.editing) || {}
  return `
<section class="panel">
  <h2>${e.id ? 'Editar doador' : 'Novo doador'}</h2>
  <form data-form="doador">
    <input type="hidden" name="id" value="${esc(e.id || '')}">
    <label>Nome completo<input name="nome" required value="${esc(e.nome || '')}"></label>
    <label>Telefone<input name="telefone" value="${esc(e.telefone || '')}"></label>
    <label>E-mail<input name="email" type="email" value="${esc(e.email || '')}"></label>
    <div class="row">
      <button class="primary">${e.id ? 'Salvar alterações' : 'Cadastrar doador'}</button>
      ${e.id ? '<button type="button" class="ghost" data-act="cancelar">Cancelar</button>' : ''}
    </div>
  </form>
</section>
<section>
  <h2>Doadores cadastrados (${list.length})</h2>
  ${list.length ? `<ul class="list">${list.map((d) => `
    <li>
      <div><strong>${esc(d.nome)}</strong><span>${esc([d.telefone, d.email].filter(Boolean).join(', '))}</span></div>
      <div class="row">
        <button class="ghost" data-act="editar" data-id="${d.id}">Editar</button>
        <button class="danger" data-act="excluir-doador" data-id="${d.id}">Excluir</button>
      </div>
    </li>`).join('')}</ul>` : '<p class="empty">Nenhum doador ainda. Cadastre o primeiro no formulário acima.</p>'}
</section>`
}

const itemRow = () => `
<div class="item">
  <input name="desc" placeholder="Item (ex.: arroz 5 kg)" required aria-label="Descrição do item">
  <input name="qtd" type="number" min="1" value="1" required aria-label="Quantidade">
  <button type="button" class="ghost" data-act="rm-item">Remover</button>
</div>`

function donationsView() {
  const donors = load(KEY.donors)
  const list = load(KEY.donations).sort((a, b) => b.data.localeCompare(a.data))
  const today = new Date().toISOString().slice(0, 10)
  const nome = (id) => donors.find((d) => d.id === id)?.nome || 'Doador removido'
  return `
<section class="panel">
  <h2>Nova doação</h2>
  ${donors.length ? `
  <form data-form="doacao">
    <label>Doador<select name="doador" required>${donors.map((d) => `<option value="${d.id}">${esc(d.nome)}</option>`).join('')}</select></label>
    <label>Data<input type="date" name="data" value="${today}" required></label>
    <fieldset><legend>Itens doados</legend>
      <div id="itens">${itemRow()}</div>
      <button type="button" class="ghost" data-act="add-item">Adicionar outro item</button>
    </fieldset>
    <button class="primary">Registrar doação</button>
  </form>` : '<p class="empty">Cadastre ao menos um doador na aba Doadores para registrar uma doação.</p>'}
</section>
<section>
  <h2>Doações registradas (${list.length})</h2>
  ${list.length ? `<ul class="list">${list.map((x) => `
    <li>
      <div><strong>${esc(nome(x.doador))}</strong><span>${fmtDate(x.data)}</span>
        <span>${x.itens.map((i) => `${i.qtd}x ${esc(i.desc)}`).join('; ')}</span></div>
      <button class="danger" data-act="excluir-doacao" data-id="${x.id}">Excluir</button>
    </li>`).join('')}</ul>` : '<p class="empty">Nenhuma doação registrada ainda.</p>'}
</section>`
}

function render() {
  $('#app').innerHTML = load(KEY.auth, null) ? shell() : loginView()
  state.msg = ''
  state.err = ''
}

const flash = (msg, erro = false) => { state.msg = msg; if (erro) state.err = msg }

/* ---------- Eventos ---------- */

$('#app').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  const { act, id, tab } = b.dataset
  if (act === 'tab') { state.tab = tab; state.editing = null; render() }
  else if (act === 'sair') { localStorage.removeItem(KEY.auth); render() }
  else if (act === 'editar') { state.editing = id; render(); window.scrollTo(0, 0) }
  else if (act === 'cancelar') { state.editing = null; render() }
  else if (act === 'excluir-doador') {
    if (load(KEY.donations).some((x) => x.doador === id)) {
      flash('Este doador tem doações registradas. Exclua as doações dele antes.', true)
    } else if (confirm('Excluir este doador?')) {
      save(KEY.donors, load(KEY.donors).filter((d) => d.id !== id))
      flash('Doador excluído.')
    }
    render()
  } else if (act === 'excluir-doacao') {
    if (confirm('Excluir esta doação?')) {
      save(KEY.donations, load(KEY.donations).filter((x) => x.id !== id))
      flash('Doação excluída.')
    }
    render()
  } else if (act === 'add-item') $('#itens').insertAdjacentHTML('beforeend', itemRow())
  else if (act === 'rm-item') {
    if (document.querySelectorAll('.item').length > 1) b.closest('.item').remove()
  }
})

$('#app').addEventListener('submit', (e) => {
  e.preventDefault()
  const f = e.target
  const kind = f.dataset.form
  const d = new FormData(f)

  if (kind === 'login') {
    if (d.get('email').trim().toLowerCase() === DEMO.email && d.get('senha') === DEMO.senha) {
      save(KEY.auth, { email: DEMO.email })
      state.tab = 'doadores'
    } else {
      state.err = 'E-mail ou senha incorretos. Use o usuário de demonstração indicado abaixo do formulário.'
    }
    const erro = state.err
    render()
    if (erro) { state.err = erro; $('#app').innerHTML = loginView(); state.err = '' }
    return
  }

  if (kind === 'doador') {
    const list = load(KEY.donors)
    const dados = { nome: d.get('nome').trim(), telefone: d.get('telefone').trim(), email: d.get('email').trim() }
    const id = d.get('id')
    if (id) {
      save(KEY.donors, list.map((x) => (x.id === id ? { ...x, ...dados } : x)))
      flash('Doador atualizado.')
    } else {
      save(KEY.donors, [...list, { id: uid(), ...dados }])
      flash('Doador cadastrado.')
    }
    state.editing = null
  }

  if (kind === 'doacao') {
    const itens = [...f.querySelectorAll('.item')]
      .map((r) => ({ desc: r.querySelector('[name=desc]').value.trim(), qtd: Number(r.querySelector('[name=qtd]').value) }))
      .filter((i) => i.desc && i.qtd > 0)
    if (!itens.length) {
      flash('Informe pelo menos um item com quantidade.', true)
    } else {
      save(KEY.donations, [...load(KEY.donations), { id: uid(), doador: d.get('doador'), data: d.get('data'), itens }])
      flash('Doação registrada.')
    }
  }
  render()
})

render()
