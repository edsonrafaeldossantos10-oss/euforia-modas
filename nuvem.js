/* =========================================================
   Euforia Modas — sincronização com o banco (Supabase)
   O sistema continua gravando no aparelho (funciona sem internet).
   A cada mudança, este módulo compara com a última cópia sincronizada,
   envia só a diferença e traz o que mudou nos outros aparelhos.
   Depende de: comum.js (S, FOTOS, FotoDB, NUVEM) e app.html (ACC, papel, render, modal).
   ========================================================= */
const Nuvem = (() => {
  const SES = 'euforia_nuvem_sessao', BASE = 'euforia_nuvem_base', ANTES = 'euforia_antes_nuvem';
  const LISTAS = ['prefixos', 'pecas', 'clientes', 'vendas', 'conds', 'pagtos', 'despesas', 'pedidos'];
  const VEND = ['pecas', 'clientes', 'vendas', 'conds', 'pedidos', 'fotos'];
  const chaveDe = (t, d) => t === 'prefixos' ? d.p : t === 'pecas' ? d.cod : d.id;
  const ler = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (e) { return v; } };
  const por = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let ses = ler(SES, null), base = ler(BASE, null) || { cursor: 0, r: {}, fotos: {} };
  let estado = ses ? 'aguardando' : 'desligada', detalhe = '', quando = 0, pendentes = 0, rodando = null, timer = 0, redesenhar = false, liberaExclusao = false;
  const semFoto = new Set();

  class Erro extends Error { constructor(m, st) { super(m); this.st = st; } }

  /* JSON com chaves em ordem fixa: o banco não guarda a ordem original */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }

  /* ---------- conversa com o servidor ---------- */
  async function http(cam, { metodo = 'POST', corpo, auth = true, tipo } = {}) {
    const h = { apikey: NUVEM.chave };
    if (auth) h.Authorization = 'Bearer ' + await token();
    if (corpo !== undefined) h['Content-Type'] = tipo || 'application/json';
    let r;
    try { r = await fetch(NUVEM.url + cam, { method: metodo, headers: h, body: corpo === undefined ? undefined : tipo ? corpo : JSON.stringify(corpo) }); }
    catch (e) { throw new Erro('sem_internet', 0); }
    const tx = await r.text(); let j = null; try { j = tx ? JSON.parse(tx) : null; } catch (e) { }
    if (!r.ok) throw new Erro((j && (j.error_code || j.message || j.msg || j.error)) || 'erro ' + r.status, r.status);
    return j;
  }
  function guardarSessao(j, email) {
    ses = Object.assign({}, ses, { at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user ? j.user.id : ses && ses.uid, email: email || (ses && ses.email) });
    por(SES, ses);
  }
  let renovando = null;
  async function token() {
    if (!ses) throw new Erro('sem_sessao', 401);
    if (Date.now() < ses.exp - 60000) return ses.at;
    if (!renovando) renovando = (async () => {
      const atual = ler(SES, null); if (atual && atual.exp > Date.now() + 60000) { ses = atual; return; } // outra aba já renovou
      try { guardarSessao(await http('/auth/v1/token?grant_type=refresh_token', { corpo: { refresh_token: ses.rt }, auth: false })); }
      catch (e) { if (e.st >= 400 && e.st < 500 && e.st !== 429) throw new Erro('sessao_vencida', 401); throw e; }
    })().finally(() => { renovando = null; });
    await renovando; return ses.at;
  }
  const rpc = (f, corpo) => http('/rest/v1/rpc/' + f, { corpo });
  async function meuPapel() {
    const l = await http(`/rest/v1/membros?select=papel&loja=eq.${NUVEM.loja}&usuario=eq.${ses.uid}`, { metodo: 'GET' });
    return l[0] ? l[0].papel : null;
  }

  /* ---------- do sistema para registros, e de volta ---------- */
  function mapa() {
    const m = new Map(), dona = ses.papel === 'dona', add = (t, id, d) => m.set(t + '\n' + id, d);
    if (dona) add('config', 'c', S.config);
    LISTAS.forEach(t => {
      if (!dona && !VEND.includes(t)) return;
      S[t].forEach(d => {
        if (t === 'pecas') { const { custo, ...resto } = d; add(t, d.cod, resto); if (dona && custo) add('custos', d.cod, { v: custo }); }
        else add(t, chaveDe(t, d), d);
      });
    });
    Object.entries(base.fotos).forEach(([k, f]) => { if (!semFoto.has(k)) add('fotos', k, { url: f.url }); });
    return m;
  }
  const cfgPadrao = () => ({ loja: 'Minha loja', dona: '', estoqueMin: 2, whats: '', instagram: '', cidade: '', entrega: '', parcelas: 6 });
  /* Altera o objeto existente em vez de trocar: uma janela aberta continua apontando para a peça certa */
  function trocar(o, d) { Object.keys(o).forEach(k => { if (!(k in d)) delete o[k]; }); Object.assign(o, d); }
  function aplicar(t, id, d) {
    if (t === 'config') { if (d) trocar(S.config, Object.assign(cfgPadrao(), d)); return; }
    if (t === 'custos') { const p = S.pecas.find(x => x.cod === id); if (p) p.custo = d ? d.v : 0; else if (d) base.custoSolto = Object.assign(base.custoSolto || {}, { [id]: d.v }); return; }
    if (t === 'fotos') {
      if (d) { if (!base.fotos[id] || base.fotos[id].url !== d.url) { base.fotos[id] = { url: d.url, sig: sig(d.url) }; semFoto.delete(id); guardarFoto(id, d.url); } }
      else { delete base.fotos[id]; semFoto.delete(id); apagarFoto(id); }
      return;
    }
    const l = S[t], i = l.findIndex(x => chaveDe(t, x) === id);
    if (!d) { if (i > -1) l.splice(i, 1); return; }
    if (t === 'pecas') { const solto = base.custoSolto && base.custoSolto[id]; d = Object.assign({ custo: i > -1 ? l[i].custo || 0 : solto || 0 }, d); if (solto) delete base.custoSolto[id]; }
    if (i > -1) trocar(l[i], d); else l.push(d);
  }

  /* ---------- fotos ---------- */
  const sig = v => v.length + ':' + v.slice(-48);
  const guardarFoto = FotoDB.salvar.bind(FotoDB), apagarFoto = FotoDB.apagar.bind(FotoDB);
  FotoDB.salvar = (k, v) => { semFoto.delete(k); guardarFoto(k, v); agendar(); };
  FotoDB.apagar = k => { semFoto.add(k); apagarFoto(k); agendar(); };
  async function enviarFotos() {
    for (const [k, v] of Object.entries(FOTOS)) {
      const f = base.fotos[k];
      if (f && f.sig === sig(v)) continue;
      if (!v.startsWith('data:image/')) { if (v.startsWith(NUVEM.url + '/storage/')) base.fotos[k] = { url: v, sig: sig(v) }; continue; }
      const bin = atob(v.split(',')[1]), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      const cam = `${NUVEM.loja}/${uid()}${uid()}.jpg`;
      await http('/storage/v1/object/fotos/' + cam, { corpo: new Blob([b], { type: 'image/jpeg' }), tipo: 'image/jpeg' });
      base.fotos[k] = { url: `${NUVEM.url}/storage/v1/object/public/fotos/${cam}`, sig: sig(v) };
      por(BASE, base);
    }
    // foto que sumiu só deste aparelho (limpeza do navegador) volta pelo endereço, não é apagada do banco
    Object.entries(base.fotos).forEach(([k, f]) => { if (!FOTOS[k] && !semFoto.has(k)) { guardarFoto(k, f.url); f.sig = sig(f.url); redesenhar = true; } });
  }

  /* ---------- sincronizar ---------- */
  const avisos = [];
  function receber(t, id, v, d, x, local) {
    const ch = t + '\n' + id, b = base.r[ch];
    if (b && b.v >= v) return;
    const remoto = x ? null : d, rj = remoto ? canon(remoto) : null;
    const loc = local.has(ch) ? local.get(ch) : null, lj = loc ? canon(loc) : null, bj = b ? b.j : null;
    const mudouAqui = lj !== bj && lj !== rj;
    if (mudouAqui && t === 'pecas' && !b && remoto && loc) { renumerar(loc, remoto); local.delete(ch); }
    else if (mudouAqui && loc) {
      if (t === 'pecas' && loc.status === 'vend' && remoto && remoto.status === 'vend' && loc.vendaId !== remoto.vendaId) {
        const vd = S.vendas.find(y => y.id === loc.vendaId);
        avisos.push(`A peça <b>${esc(id)}</b> já tinha sido vendida em outro aparelho. A venda daqui${vd ? ' (' + esc(vd.hora) + ', ' + brl(vd.total) + ')' : ''} também ficou registrada: confira qual das duas vale.`);
      } else if (t !== 'fotos' && t !== 'custos') avisos.push(`${{ pecas: 'A peça', clientes: 'O cadastro de', pedidos: 'Um pedido', conds: 'Um condicional', config: 'Os ajustes da loja' }[t] || 'Um registro'} ${t === 'pecas' ? '<b>' + esc(id) + '</b>' : t === 'clientes' ? '<b>' + esc(loc.nome) + '</b>' : ''} foi alterado ao mesmo tempo em outro aparelho. Ficou valendo a versão do outro.`);
    }
    aplicar(t, id, remoto ? JSON.parse(JSON.stringify(remoto)) : null);
    base.r[ch] = { v, j: rj }; redesenhar = true;
  }
  /* Dois aparelhos sem internet criaram o mesmo código: a peça daqui ganha o próximo número */
  function renumerar(loc, remoto) {
    const i = S.pecas.findIndex(p => p.cod === loc.cod); if (i < 0) return;
    const p = S.pecas[i], antigo = p.cod;
    const n = Math.max(remoto.num || 0, ...S.pecas.filter(x => x.pref === p.pref).map(x => x.num)) + 1;
    S.pecas.splice(i, 1);
    p.num = n; p.cod = p.pref + String(n).padStart(2, '0');
    S.vendas.filter(v => v.id === p.vendaId).forEach(v => v.itens.forEach(t => { if (t.cod === antigo) t.cod = p.cod; }));
    S.conds.filter(c => c.id === p.condId).forEach(c => c.itens.forEach(t => { if (t.cod === antigo) t.cod = p.cod; }));
    S.pecas.push(p);
    avisos.push(`O código <b>${esc(antigo)}</b> foi usado em dois aparelhos. A peça “${esc(p.desc)}” daqui passou a ser <b>${esc(p.cod)}</b>: troque a etiqueta dela.`);
  }
  async function baixar() {
    for (; ;) {
      const l = await http(`/rest/v1/registros?select=tipo,id,dados,apagado,versao&loja=eq.${NUVEM.loja}&versao=gt.${base.cursor}&order=versao.asc&limit=1000`, { metodo: 'GET' });
      if (!l.length) return;
      const local = mapa();
      // peças antes dos custos, para o custo achar a peça
      l.filter(r => r.tipo !== 'custos').concat(l.filter(r => r.tipo === 'custos')).forEach(r => receber(r.tipo, r.id, r.versao, r.dados, r.apagado, local));
      base.cursor = l[l.length - 1].versao; guardarLocal();
      if (l.length < 1000) return;
    }
  }
  function diferenca() {
    const m = mapa(), it = []; let apaga = 0;
    m.forEach((d, ch) => { const b = base.r[ch], j = canon(d); if (!b || b.j !== j) { const [t, id] = ch.split('\n'); it.push({ t, id, v: b ? b.v : null, d: JSON.parse(j), _j: j }); } });
    Object.entries(base.r).forEach(([ch, b]) => {
      if (b.j === null || m.has(ch)) return; const [t, id] = ch.split('\n');
      if (ses.papel !== 'dona' && t !== 'pecas') return;
      apaga++; it.push({ t, id, v: b.v, d: null, _j: null });
    });
    return { it, apaga, total: Object.values(base.r).filter(b => b.j !== null).length };
  }
  async function subir() {
    await enviarFotos();
    const { it, apaga, total } = diferenca(); pendentes = it.length;
    if (apaga > 20 && apaga > total * .3 && !liberaExclusao) throw new Erro('exclusao_grande', 0);
    const local = mapa();
    for (let i = 0; i < it.length; i += 200) {
      const lote = it.slice(i, i + 200);
      const r = await rpc('gravar', { p_loja: NUVEM.loja, p_itens: lote.map(({ _j, ...x }) => x) });
      const j = Object.fromEntries(lote.map(x => [x.t + '\n' + x.id, x._j]));
      r.ok.forEach(o => { const ch = o.t + '\n' + o.id; base.r[ch] = { v: o.v, j: j[ch] }; if (o.t === 'fotos' && j[ch] === null) { delete base.fotos[o.id]; semFoto.delete(o.id); } });
      r.negados.forEach(o => { const ch = o.t + '\n' + o.id; base.r[ch] = { v: base.r[ch] ? base.r[ch].v : 0, j: j[ch] }; });
      r.conflitos.forEach(c => receber(c.t, c.id, c.v, c.d, c.x, local));
      pendentes -= lote.length; guardarLocal();
      if (r.conflitos.length) agendar(300);
    }
    liberaExclusao = false;
  }
  function guardarLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } por(BASE, base); }

  function sincronizar() {
    if (!ses || !ses.pronta) return Promise.resolve(false);
    if (rodando) return rodando.then(() => sincronizar2());
    return sincronizar2();
  }
  function sincronizar2() {
    if (rodando) return rodando;
    return rodando = (async () => {
      estado = 'enviando';
      try {
        const p = await meuPapel();
        if (!p) { acessoRemovido(); return false; }
        if (p !== ses.papel) { ses.papel = p; por(SES, ses); }
        await baixar(); await subir();
        estado = 'ok'; detalhe = ''; quando = Date.now(); pendentes = 0; return true;
      } catch (e) {
        const m = e.message || '';
        estado = m === 'sem_internet' ? 'offline' : m === 'exclusao_grande' ? 'exclusao' : e.st === 401 ? 'vencida' : 'erro'; detalhe = m;
        try { pendentes = diferenca().it.length; } catch (x) { } return false;
      }
    })().finally(() => { rodando = null; pintar(); });
  }
  function agendar(ms = 1200) { if (!ses || !ses.pronta) return; clearTimeout(timer); timer = setTimeout(sincronizar, ms); }
  const _save = save; save = function () { _save(); agendar(); };

  /* Redesenha só quando ninguém está digitando nem com janela aberta */
  function pintar() {
    chip();
    if (typeof papel === 'undefined' || !papel) return;
    const ov = document.getElementById('ov').classList.contains('on'), a = document.activeElement;
    if (ov || (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.value)) return;
    if (avisos.length) { const l = avisos.splice(0); modal(`<h2>Confira</h2>${l.slice(0, 8).map(x => `<p>${x}</p>`).join('')}${l.length > 8 ? `<p>E mais ${l.length - 8}.</p>` : ''}<div class="acts"><button class="btn" onclick="closeModal()">Entendi</button></div>`); redesenhar = false; const y = scrollY; render(); scrollTo(0, y); return; }
    if (redesenhar || view === 'config') { redesenhar = false; const y = scrollY, id = a && a.id; render(); scrollTo(0, y); if (id) document.getElementById(id)?.focus({ preventScroll: true }); }
  }
  function chip() {
    let c = document.getElementById('nvChip');
    const tx = !ses || !ses.pronta || typeof papel === 'undefined' || !papel ? '' : estado === 'offline' && pendentes ? `Sem internet · ${pendentes} para enviar` : estado === 'vencida' ? 'Entre de novo na nuvem' : estado === 'exclusao' ? 'Confirme as exclusões' : estado === 'erro' ? 'A nuvem não respondeu' : '';
    if (!tx) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('button'); c.id = 'nvChip'; c.onclick = () => ehDona() ? nav('config') : toast('Avise a responsável pela loja'); document.body.appendChild(c); }
    c.textContent = tx;
  }

  /* ---------- entrar, criar conta, ativar ---------- */
  const MSG = {
    invalid_credentials: 'E-mail ou senha incorretos', email_not_confirmed: 'Falta confirmar o e-mail: abra a mensagem que chegou e toque no link', sem_internet: 'Sem internet. Tente de novo quando voltar.',
    email_address_not_authorized: 'O envio de e-mail desta loja ainda não está ligado. Fale com o Edson.',
    weak_password: 'Escolha uma senha mais forte', over_email_send_rate_limit: 'Muitos e-mails enviados agora. Espere uma hora e tente de novo.', email_address_invalid: 'Confira o e-mail digitado', validation_failed: 'Confira o e-mail digitado',
    codigo_invalido: 'Código incorreto ou vencido', muitas_tentativas: 'Muitas tentativas. Espere uma hora.', sem_codigo: 'Digite o código para ligar esta conta à loja', user_already_exists: 'E-mail ou senha incorretos', same_password: 'A senha nova precisa ser diferente'
  };
  const msg = e => MSG[e.message] || 'Não deu certo agora. Tente de novo em alguns minutos.';
  async function login(email, senha) { guardarSessao(await http('/auth/v1/token?grant_type=password', { corpo: { email, password: senha }, auth: false }), email); }
  /* Devolve 'ok' ou 'confirmar' (conta nova esperando o clique no e-mail) */
  async function conta(email, senha, criar) {
    ses = null; base = { cursor: 0, r: {}, fotos: {} };
    try { await login(email, senha); return 'ok'; }
    catch (e) { if (!criar || e.message !== 'invalid_credentials') throw e; }
    const j = await http('/auth/v1/signup?redirect_to=' + encodeURIComponent(linkLoja() + 'app.html'), { corpo: { email, password: senha }, auth: false });
    if (j.access_token) { guardarSessao(j, email); return 'ok'; }
    if (j.identities && !j.identities.length) throw new Erro('invalid_credentials', 400); // e-mail já cadastrado com outra senha
    return 'confirmar';
  }
  async function vincular(codigo) {
    let p = await meuPapel();
    if (!p) {
      if (!codigo) throw new Erro('sem_codigo', 0);
      const r = await rpc('usar_convite', { p_codigo: codigo, p_nome: ses.email });
      if (r.erro) throw new Erro(r.erro, 0); p = r.papel;
    }
    ses.papel = p; por(SES, ses); return p;
  }
  async function temDados() { const l = await http(`/rest/v1/registros?select=id&loja=eq.${NUVEM.loja}&tipo=eq.config&limit=1`, { metodo: 'GET' }); return l.length > 0; }
  /* modo: 'baixar' (o banco manda), 'enviar' (este aparelho manda), 'vazio' (loja sem peças) */
  async function primeiraVez(modo) {
    por(ANTES, { em: hoje(), S }); // cópia de garantia do que havia no aparelho
    base = { cursor: 0, r: {}, fotos: {} };
    if (modo !== 'enviar') {
      S = { config: modo === 'baixar' ? cfgPadrao() : S.config, prefixos: modo === 'baixar' ? [] : S.prefixos, pecas: [], clientes: [], vendas: [], conds: [], pagtos: [], despesas: [], pedidos: [] };
      Object.keys(FOTOS).forEach(k => apagarFoto(k)); semFoto.clear(); guardarLocal();
    }
    ses.pronta = true; por(SES, ses);
    return sincronizar();
  }
  function desligar() { ses = null; base = { cursor: 0, r: {}, fotos: {} }; estado = 'desligada'; try { localStorage.removeItem(SES); localStorage.removeItem(BASE); } catch (e) { } chip(); }
  /* Vendedora que perdeu o acesso: apaga os dados da loja do aparelho dela */
  function acessoRemovido() {
    const eraVend = ses.papel !== 'dona'; desligar();
    if (!eraVend) return;
    try { [KEY, ANTES, 'euforia_acesso_v1'].forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) { }
    Object.keys(FOTOS).forEach(k => apagarFoto(k)); location.reload();
  }
  async function sairDaNuvem() { try { await http('/auth/v1/logout?scope=local', { corpo: {} }); } catch (e) { } const v = ses && ses.papel !== 'dona'; if (v) acessoRemovido(); else desligar(); }

  setInterval(() => { if (!document.hidden) sincronizar(); }, 30000);
  setInterval(() => { if (redesenhar || avisos.length) pintar(); }, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) agendar(200); });
  addEventListener('online', () => agendar(200)); addEventListener('offline', () => { if (ses) { estado = 'offline'; try { pendentes = diferenca().it.length; } catch (e) { } chip(); } });

  return {
    async reentrar(senha) { await login(ses.email, senha); return sincronizar(); },
    iniciar: () => sincronizar(), sincronizar, conta, vincular, temDados, primeiraVez, msg, desligar, sairDaNuvem, chip,
    get ligada() { return !!(ses && ses.pronta); }, get papel() { return ses && ses.papel; }, get email() { return ses && ses.email; },
    get info() { return { estado, detalhe, quando, pendentes }; },
    permitirExclusao() { liberaExclusao = true; return sincronizar(); },
    async desfazerExclusao() { base = { cursor: 0, r: {}, fotos: {} }; return primeiraVez('baixar'); },
    marcarExclusao() { liberaExclusao = true; },
    convite: () => rpc('criar_convite', { p_loja: NUVEM.loja }),
    equipe: () => http(`/rest/v1/membros?select=usuario,nome,papel&loja=eq.${NUVEM.loja}&papel=eq.vend`, { metodo: 'GET' }),
    remover: u => rpc('remover_vendedora', { p_loja: NUVEM.loja, p_usuario: u }),
    trocarSenha: s => http('/auth/v1/user', { metodo: 'PUT', corpo: { password: s } }),
    esqueci: email => http('/auth/v1/recover?redirect_to=' + encodeURIComponent(linkLoja() + 'app.html'), { corpo: { email }, auth: false }),
    async sessaoDoLink(at, rt) { ses = { at, rt, exp: Date.now() + 3000000 }; const u = await http('/auth/v1/user', { metodo: 'GET' }); ses.uid = u.id; ses.email = u.email; por(SES, ses); }
  };
})();
