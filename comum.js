/* =========================================================
   Euforia Modas — base comum do app (app.html) e da loja (index.html)
   Desenvolvido por Edson Santos
   ========================================================= */
const KEY = 'euforia_sistema_v2';
/* Banco da loja. A chave é a pública: quem protege os dados são as regras do banco (docs/seguranca/ACESSO.md) */
const NUVEM = { url: 'https://gaefdwykvouiucxrfaqk.supabase.co', chave: 'sb_publishable_k5c-y1PeRnKHPQ17y2Csvw_qHqrmqqB', loja: 'euforia' };

const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const brl = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dbr = s => { if (!s) return ''; const [a, m, d] = s.split('-'); return d + '/' + m + '/' + a; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const soDig = s => String(s || '').replace(/\D/g, '');

/* ---------- Ícones (traço fino, estilo Lucide) ---------- */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  store: '<path d="M3 9h18l-1.5-5h-15Z"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C9 3 12 8 12 8s3-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  pix: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12Z"/><path d="m8.5 12 3.5-3.5 3.5 3.5-3.5 3.5Z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M11 8v8M14 8v8M17 8v8"/>',
};
const I = (n, s = 20, cls = '') => `<svg class="i ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

const FORMAS = { D: { n: 'Dinheiro', i: 'cash' }, C: { n: 'Cartão', i: 'card' }, F: { n: 'Ficha', i: 'book' }, P: { n: 'Pix', i: 'pix' } };

/* ---------- Ilustração da peça (enquanto não tem foto) ---------- */
const CORES = {
  azul: '#4C6688', preta: '#2B2829', preto: '#2B2829', branco: '#FBF8F3', branca: '#FBF8F3', bege: '#D8C2A6',
  verde: '#62785D', off: '#EEE6DA', cinza: '#9B9598', caramelo: '#A8723F', nude: '#D9B6A2', rosa: '#D69CA6',
  vinho: '#722F37', vermelho: '#A33A36', vermelha: '#A33A36', marrom: '#6B4A36', amarela: '#D9B45A', amarelo: '#D9B45A'
};
const corHex = c => CORES[norm(c).split(' ')[0]] || '#B98A8A';
const SIL = {
  calca: '<path d="M64 34h72l9 186h-34l-11-120-11 120H55z"/><path d="M64 46h72" class="ln"/>',
  short: '<path d="M58 74h84l11 100h-42l-11-52-11 52H47z"/><path d="M58 86h84" class="ln"/>',
  vestido: '<path d="M84 26q16 12 32 0l10 48q-8 18-3 34l40 112q-63 14-126 0l40-112q5-16-3-34z"/><path d="M80 112q20 8 40 0" class="ln"/>',
  cropped: '<path d="M72 54 52 62 32 102l20 10 13-20v62h70V92l13 20 20-10-20-40-20-8q-28 22-56 0z"/>',
  blusa: '<path d="M72 46 52 54 30 112l20 9 15-28v118h70V93l15 28 20-9-22-58-20-8q-28 22-56 0z"/>',
  conjunto: '<path d="M74 30 56 37 40 70l16 8 10-16v42h68V62l10 16 16-8-16-33-18-7q-26 18-52 0z"/><path d="M64 116h72l22 104H42z"/>',
  bolsa: '<path d="M78 92q0-44 22-44t22 44" class="ln" fill="none"/><rect x="44" y="92" width="112" height="104" rx="14"/><path d="M44 124h112" class="ln"/>',
  lingerie: '<path d="M54 88h92l-10 22q-22 34-36 54-14-20-36-54z"/>',
};
const PREF_SIL = { C: 'calca', PT: 'calca', SH: 'short', V: 'vestido', VJ: 'vestido', CR: 'cropped', B: 'blusa', CJ: 'conjunto', BL: 'bolsa', LG: 'lingerie' };
function arte(pref, cor) {
  const s = SIL[PREF_SIL[pref] || 'blusa'];
  const f = corHex(cor);
  return `<svg class="arte" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="${f}" stroke="rgba(34,34,34,.28)" stroke-width="1.6" stroke-linejoin="round">${s}</g></svg>`;
}

/* ---------- Fotos (IndexedDB: aguenta muito mais que o localStorage) ---------- */
const FOTOS = {};
const FotoDB = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('euforia_fotos', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('f');
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res();
      } catch (e) { res(); }
    });
  },
  async carregar() {
    await this.open(); if (!this.db) return;
    return new Promise(res => {
      const tx = this.db.transaction('f', 'readonly'), st = tx.objectStore('f'), req = st.openCursor();
      req.onsuccess = () => { const c = req.result; if (c) { FOTOS[c.key] = c.value; c.continue(); } else res(); };
      req.onerror = () => res();
    });
  },
  salvar(k, v) { FOTOS[k] = v; if (!this.db) return; try { this.db.transaction('f', 'readwrite').objectStore('f').put(v, k); } catch (e) { } },
  apagar(k) { delete FOTOS[k]; if (!this.db) return; try { this.db.transaction('f', 'readwrite').objectStore('f').delete(k); } catch (e) { } }
};
/* Reduz a foto do iPhone (3–5 MB) para ~100 KB antes de guardar */
function comprimirFoto(file, max = 1000) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(); };
    img.src = url;
  });
}

/* Uma foto vale para o modelo + cor (todos os tamanhos) */
const fotoKey = p => norm(p.desc) + '|' + norm(p.cor);
const modeloKey = p => fotoKey(p) + '|' + (p.preco || 0);
function midia(p, cls = '') {
  const f = FOTOS[fotoKey(p)];
  return f ? `<img class="${cls}" src="${esc(f)}" alt="${esc(p.desc)} ${esc(p.cor)}" loading="lazy" decoding="async">` : arte(p.pref, p.cor);
}

/* Catálogo da loja: agrupa peças por modelo, cor e preço */
const ORDEM_TAM = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'U'];
const ordTam = (a, b) => { const ia = ORDEM_TAM.indexOf(a), ib = ORDEM_TAM.indexOf(b); if (ia > -1 || ib > -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); return String(a).localeCompare(String(b), 'pt', { numeric: true }); };
function catalogo(S) {
  const g = {};
  S.pecas.filter(p => p.site !== false).forEach(p => {
    const k = modeloKey(p);
    if (!g[k]) g[k] = { key: k, desc: p.desc, cor: p.cor, preco: p.preco, pref: p.pref, marca: p.marca, ref: p, tams: {}, disp: 0, entrada: p.entrada };
    const m = g[k]; if (!(p.tam in m.tams)) m.tams[p.tam] = 0;
    if (p.status === 'disp') { m.tams[p.tam]++; m.disp++; }
    if (p.entrada > m.entrada) m.entrada = p.entrada;
  });
  return Object.values(g);
}

/* ---------- Dados ---------- */
function seed() {
  const H = hoje(), y = new Date().getFullYear();
  const prefixos = [
    { p: 'C', nome: 'Calça' }, { p: 'SH', nome: 'Short' }, { p: 'CJ', nome: 'Conjunto' }, { p: 'CR', nome: 'Cropped' },
    { p: 'B', nome: 'Blusa' }, { p: 'V', nome: 'Vestido' }, { p: 'VJ', nome: 'Vestido Jeans' }, { p: 'PT', nome: 'Pantacourt' }, { p: 'BL', nome: 'Bolsa' }, { p: 'LG', nome: 'Lingerie' }
  ];
  const pecas = [];
  const add = (pref, num, o) => pecas.push(Object.assign({ cod: pref + String(num).padStart(2, '0'), pref, num, desc: '', marca: '', tam: '', cor: '', custo: 0, preco: 0, status: 'disp', entrada: y + '-04-01', venda: '', vendaId: '', condId: '', site: true }, o));
  const pc = { 16: 178, 17: 178, 18: 178, 21: 178, 23: 178, 25: 178, 26: 178, 27: 159 };
  const vend = { 1: y + '-04-22', 3: y + '-05-15', 7: y + '-04-16', 8: y + '-04-17', 10: y + '-05-20', 15: y + '-04-18', 25: y + '-06-05', 28: y + '-06-10' };
  const marcas = ['Lorsa', 'Emporio', 'Lemier'];
  const tamsC = ['36', '38', '40', '42'];
  for (let i = 1; i <= 28; i++) {
    const o = { desc: 'Calça Jeans ' + marcas[i % 3], marca: marcas[i % 3], tam: tamsC[i % 4], cor: i % 2 ? 'Azul' : 'Preta', custo: pc[i] ? 75 : 99, preco: pc[i] || 198 };
    if (vend[i]) { o.status = 'vend'; o.venda = vend[i]; }
    add('C', i, o);
  }
  const shortDesc = n => n === 37 ? 'Short Jeans Básico' : (n >= 38 && n <= 41 ? 'Short Jeans Destroyed' : 'Short Jeans Cintura Alta');
  const ps = n => n === 37 ? 59 : (n >= 38 && n <= 41 ? 89 : 159);
  for (let n = 34; n <= 66; n++) add('SH', n, { desc: shortDesc(n), marca: 'Lorsa', tam: ['36', '38', '40', '42'][n % 4], cor: 'Azul', custo: ps(n) > 100 ? 65 : 40, preco: ps(n) });
  add('CR', 1, { desc: 'Cropped Ombro a Ombro', tam: 'U', cor: 'Branco', custo: 50, preco: 126 });
  add('CR', 2, { desc: 'Cropped Ombro a Ombro', tam: 'U', cor: 'Preto', custo: 50, preco: 126 });
  add('CR', 3, { desc: 'Cropped Canelado', tam: 'P', cor: 'Bege', custo: 35, preco: 99.9 });
  add('V', 75, { desc: 'Vestido Midi', tam: 'M', cor: 'Verde', custo: 95, preco: 216 });
  add('V', 76, { desc: 'Vestido Midi', tam: 'G', cor: 'Verde', custo: 95, preco: 216 });
  add('V', 77, { desc: 'Vestido Midi', tam: 'P', cor: 'Vinho', custo: 95, preco: 216 });
  add('CJ', 1, { desc: 'Conjunto Alfaiataria', tam: 'M', cor: 'Off', custo: 85, preco: 184 });
  add('CJ', 2, { desc: 'Conjunto Alfaiataria', tam: 'P', cor: 'Off', custo: 85, preco: 184 });
  add('CJ', 3, { desc: 'Conjunto Moletom', tam: 'M', cor: 'Cinza', custo: 48, preco: 109 });
  add('CJ', 4, { desc: 'Conjunto Básico', tam: 'M', cor: 'Preto', custo: 30, preco: 69 });
  add('CJ', 5, { desc: 'Conjunto Básico', tam: 'G', cor: 'Preto', custo: 30, preco: 69 });
  add('PT', 1, { desc: 'Pantacourt', tam: '40', cor: 'Preta', custo: 65, preco: 149 });
  add('VJ', 1, { desc: 'Vestido Jeans', tam: 'M', cor: 'Azul', custo: 98, preco: 224 });
  add('LG', 1, { desc: 'Calcinha Renda', tam: 'M', cor: 'Nude', custo: 15, preco: 39 });
  add('B', 1, { desc: 'Blusa Tricô', tam: 'U', cor: 'Caramelo', custo: 45, preco: 119 });
  add('B', 2, { desc: 'Blusa Tricô', tam: 'U', cor: 'Preta', custo: 45, preco: 119 });
  add('BL', 1, { desc: 'Bolsa Tiracolo', tam: 'U', cor: 'Caramelo', custo: 80, preco: 164 });
  const mm = String(new Date().getMonth() + 1).padStart(2, '0');
  const clientes = [
    { id: 'c1', nome: 'Ana Paula (exemplo)', tel: '35 90000-0001', nasc: '12/' + mm, obs: 'Já é cliente' },
    { id: 'c2', nome: 'Bruna Lima (exemplo)', tel: '35 90000-0002', nasc: '03/01', obs: 'Instagram' },
    { id: 'c3', nome: 'Carla Souza (exemplo)', tel: '35 90000-0003', nasc: '27/' + mm, obs: 'Indicação' },
    { id: 'c4', nome: 'Daniela Reis (exemplo)', tel: '35 90000-0004', nasc: '15/08', obs: 'Já é cliente' },
    { id: 'c5', nome: 'Elaine Rocha (exemplo)', tel: '35 90000-0005', nasc: '30/05', obs: 'Atendimento' }
  ];
  const st = { config: { loja: 'Euforia Modas', dona: 'Joseane', estoqueMin: 2, whats: '', instagram: '', cidade: '', entrega: 'Retirada na loja ou entrega a combinar', parcelas: 6 }, prefixos, pecas, clientes, vendas: [], conds: [], pagtos: [], despesas: [], pedidos: [] };
  const venda = (cods, forma, cli, parc, data) => {
    const itens = cods.map(c => { const p = st.pecas.find(x => x.cod === c); return { cod: c, desc: p.desc, preco: p.preco }; });
    const total = itens.reduce((a, b) => a + b.preco, 0);
    const v = { id: uid(), data: data || H, hora: '10:00', itens, desconto: 0, total, forma, parcelas: parc || 1, clienteId: cli || '' };
    st.vendas.push(v);
    cods.forEach(c => { const p = st.pecas.find(x => x.cod === c); p.status = 'vend'; p.venda = v.data; p.vendaId = v.id; });
  };
  venda(['CR01'], 'F', 'c1'); venda(['V75'], 'C', '', 3); venda(['CJ03', 'PT01'], 'C', 'c2', 3);
  venda(['VJ01'], 'F', 'c4'); venda(['CJ01'], 'C', '', 3); venda(['LG01'], 'D', 'c5'); venda(['CJ04'], 'D', '');
  st.pagtos.push({ id: uid(), data: H, clienteId: 'c3', valor: 61.5, forma: 'D' });
  st.vendas.push({ id: uid(), data: (() => { const d = new Date(); d.setDate(d.getDate() - 20); return d.toISOString().slice(0, 10); })(), hora: '15:00', itens: [{ cod: 'SALDO', desc: 'Saldo anterior do caderno', preco: 180 }], desconto: 0, total: 180, forma: 'F', parcelas: 1, clienteId: 'c3' });
  const cid = uid();
  st.conds.push({ id: cid, data: H, clienteId: 'c2', fechado: false, itens: [{ cod: 'CR02', st: 'fora' }, { cod: 'CR03', st: 'fora' }] });
  ['CR02', 'CR03'].forEach(c => { const p = st.pecas.find(x => x.cod === c); p.status = 'cond'; p.condId = cid; });
  st.despesas.push({ id: uid(), data: H, desc: 'Sacolas e etiquetas', valor: 85 });
  // pedido de exemplo vindo do site
  const v76 = st.pecas.find(x => x.cod === 'V76'), b1 = st.pecas.find(x => x.cod === 'B01');
  st.pedidos.push({ id: uid(), data: H, hora: '09:12', nome: 'Fernanda (exemplo)', tel: '35 90000-0006', entrega: 'retirar', endereco: '', pag: 'P', status: 'novo',
    itens: [{ key: modeloKey(v76), desc: v76.desc, cor: v76.cor, tam: 'G', preco: v76.preco, qtd: 1 }, { key: modeloKey(b1), desc: b1.desc, cor: b1.cor, tam: 'U', preco: b1.preco, qtd: 1 }], total: v76.preco + b1.preco });
  return st;
}
let S;
function migrar() {
  const d = seed().config;
  S.config = Object.assign({}, d, S.config || {});
  ['pecas', 'clientes', 'vendas', 'conds', 'pagtos', 'despesas', 'pedidos', 'prefixos'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  S.pecas.forEach(p => { if (p.site === undefined) p.site = true; });
}
function load() { try { const r = localStorage.getItem(KEY); if (r) { S = JSON.parse(r); migrar(); return; } } catch (e) { } S = seed(); save(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Não consegui salvar neste aparelho. Baixe uma cópia de segurança em Ajustes.'); } }
/* Pede ao iPhone para não apagar os dados do app */
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
