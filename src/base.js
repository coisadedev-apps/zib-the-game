// Coisas usadas por todas as cenas: progresso salvo, nave, transição e menu.
const VIOLETA = 0xb99aff, LARANJA = 0xffa04a, CINZA = 0x8a94b8;

// Dificuldades. ritmo: velocidade dos inimigos. pausa: tempo entre os tiros deles. tiro: velocidade do tiro. chefe: vida do guardião.
const DIFS = [
  { nome: 'INICIANTE', cor: '#9df0b0', faz: 'PARA CONHECER A HISTÓRIA SEM PRESSA', ritmo: 1, pausa: 1, tiro: 1, chefe: 70 },
  { nome: 'MÉDIO', cor: '#ffd84a', faz: 'MAIS INIMIGOS, E ELES PERSEGUEM VOCÊ', ritmo: 1.2, pausa: 0.8, tiro: 1.1, chefe: 85, caca: true },
  { nome: 'DIFÍCIL', cor: '#ffa04a', faz: 'AINDA MAIS INIMIGOS, E TODOS ATIRAM', ritmo: 1.3, pausa: 0.7, tiro: 1.2, chefe: 100, caca: true, todos: true },
  { nome: 'HARDCORE', cor: '#ff5577', faz: 'MENOS MOEDAS E GEMAS EM PASSAGENS SECRETAS', ritmo: 1.4, pausa: 0.65, tiro: 1.25, chefe: 120, caca: true, todos: true },
];
const dif = () => DIFS[Salvo.dif];

// Pontos: os inimigos mais difíceis valem mais, e derrotar em sequência multiplica. O resto entra na conta do fim da fase.
const PONTOS = { W: 100, H: 150, F: 200, X: 200, M: 200, T: 200, V: 300, R: 400, Z: 5000, moeda: 10, gema: 500, todas: 1000, semQueda: 1000, segundo: 10, tempo: 240, janela: 2500, maximo: 5, premio: 5000 };
const VIDAS = 6;
// Apagão da fábrica, em ms: claro, pisca, escuro, pisca de volta. Recomeça a cada volta.
const APAGAO = { claro: 15000, pisca: 1000, escuro: 7000 };
Idioma.ler();
const milhar = n => n.toLocaleString(Idioma.atual.local, { useGrouping: 'always' });

// Progresso no navegador, um para cada dificuldade. Se o armazenamento falhar, o jogo segue sem salvar.
const Salvo = {
  dif: 0,
  get CHAVE() { return 'zib:v1' + (this.dif ? ':' + this.dif : ''); }, // sem número é o Iniciante, de antes de existirem dificuldades
  mudarDif(n) { this.dif = n; try { localStorage.setItem('zib:dif', n); } catch (e) { /* segue sem salvar */ } this.ler(); },
  novo: () => ({ banco: 0, gemas: [], gastas: 0, pecas: [], comecou: false, nivel: 0, arma: false, vidas: VIDAS, sonhos: [], recordes: NIVEIS.map(() => 0) }), // recordes: a melhor pontuação em cada nível
  teste: false, infinito: false, // códigos do título. Em teste, nada é salvo; os dois somem ao recarregar a página
  ler() {
    this.teste = false; let d = {}; try { d = JSON.parse(localStorage.getItem(this.CHAVE)) || {}; } catch (e) { /* sem progresso salvo */ }
    const n = v => Number.isInteger(v) && v >= 0 ? v : 0, l = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
    this.d = { banco: n(d.banco), gemas: l(d.gemas), gastas: n(d.gastas), pecas: l(d.pecas), comecou: d.comecou === true, nivel: n(d.nivel), arma: d.arma === true, vidas: Math.min(n(d.vidas), VIDAS) || VIDAS, sonhos: Array.isArray(d.sonhos) ? d.sonhos.filter(Number.isInteger) : [], recordes: NIVEIS.map((_, i) => n((d.recordes || [])[i])) };
    // progresso de antes de existirem níveis: quem já tinha terminado a fase começa com o nível 1 vencido
    if (d.nivel === undefined && (this.d.banco || this.d.pecas.length || this.d.gemas.length)) { this.d.nivel = 1; this.d.arma = true; }
  },
  gravar() { if (this.teste) return; try { localStorage.setItem(this.CHAVE, JSON.stringify(this.d)); } catch (e) { /* segue sem salvar */ } },
  zerar() { this.d = { ...this.novo(), recordes: this.d.recordes }; this.gravar(); }, // a pontuação fica
  tem(p) { return this.d.pecas.includes(p); },
  pontos() { return this.d.recordes.reduce((a, b) => a + b, 0); },
  gemasLivres() { return this.d.gemas.length - this.d.gastas; },
};
try { Salvo.dif = DIFS[localStorage.getItem('zib:dif')] ? +localStorage.getItem('zib:dif') : 0; } catch (e) { /* sem armazenamento */ }
Salvo.ler(); abrirNivel(0);

// moeda: 'moedas' ou 'gemas'. nivel: onde a peça está; só dá para comprar depois de vencer esse nível.
const PECAS = [
  { id: 'propulsor', nome: 'PROPULSOR', faz: 'Pulo duplo', preco: 15, moeda: 'moedas', nivel: 1, icone: 289 },
  { id: 'turbo', nome: 'TURBO', faz: 'Segure o pulo para planar', preco: 3, moeda: 'gemas', icone: 94, precisa: 'propulsor' },
  { id: 'farol', nome: 'FAROL', faz: 'Lanterna mais forte no escuro', preco: 3, moeda: 'gemas', icone: 12, nivel: 1 },
  { id: 'escudo', nome: 'ESCUDO', faz: 'Coração extra e bolha', preco: 25, moeda: 'moedas', nivel: 2, icone: 228 },
  { id: 'canhao', nome: 'CANHÃO', faz: 'Tiro atravessa inimigos', preco: 35, moeda: 'moedas', nivel: 3, icone: 205 },
  { id: 'navegador', nome: 'NAVEGADOR', faz: 'Aponta o que falta pegar', preco: 40, moeda: 'moedas', nivel: 4, icone: 349 },
];

// A nave é montada com sprites de cano e esteira: [sprite, x, y, ângulo, vira na vertical]
const NAVE = {
  navegador: [CINZA, [204, 11, -27], [349, 11, -40]],
  canhao: [CINZA, [205, 39, -1, -90]],
  cabine: [0x7df0ff, [227, -8, -16], [229, 8, -16]],
  propulsor: [LARANJA, [289, -18, 27, 0, true], [289, 18, 27, 0, true]],
  escudo: [VIOLETA, [267, -24, 12], [228, -8, 12], [228, 8, 12], [269, 24, 12]],
  cinto: [0xffffff, [124, -24, 0], [125, -8, 0], [125, 8, 0], [126, 24, 0]],
};
function criarNave(cena, x, y, pecas, escala, sombra) {
  const c = cena.add.container(x, y).setScale(escala); c.partes = {};
  for (const nome in NAVE) {
    const [tint, ...ts] = NAVE[nome], tem = nome === 'cabine' || nome === 'cinto' || pecas.includes(nome);
    if (!tem && !sombra) continue;
    c.partes[nome] = ts.map(([i, px, py, ang, vira]) => cena.add.image(px, py, 't', i).setTint(tint).setAngle(ang || 0).setFlipY(!!vira).setAlpha(tem ? 1 : 0.13));
    c.add(c.partes[nome]);
  }
  return c;
}

// Opção para quem se incomoda com clarões e tremor de tela.
const Efeitos = {
  calmo: false,
  ler() { try { this.calmo = localStorage.getItem('zib:calmo') === '1'; } catch (e) { /* sem armazenamento */ } },
  mudar(v) { this.calmo = v; try { localStorage.setItem('zib:calmo', v ? '1' : '0'); } catch (e) { /* segue sem salvar */ } },
};
Efeitos.ler();
for (const nome of ['shake', 'flash']) { const p = Phaser.Cameras.Scene2D.Camera.prototype, real = p[nome]; p[nome] = function (...a) { return Efeitos.calmo ? this : real.apply(this, a); }; }

// Tela cheia. O ESC fica com o jogo (abre e fecha a pausa); segurar ESC sai da tela cheia. O navegador recusa o pedido feito pelo joystick.
async function telaCheia() {
  if (document.fullscreenElement) return document.exitFullscreen();
  await document.documentElement.requestFullscreen(); if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
}

// Brilho da imagem. Sem placa de vídeo ele deixa o jogo 5 vezes mais lento: abaixo de 30 quadros por segundo em duas medidas seguidas de 3 s, fica sem ele até fechar o jogo.
const Leve = { ligado: false, desde: 0, antes: 0, quadros: 0, ruins: 0 };
function brilho(cam, forca = 0.9, borda) {
  if (!cam.postFX || Leve.ligado) return;
  cam.postFX.addBloom(0xffffff, 1, 1, 1, forca, 4); cam.postFX.addColorMatrix().brightness(1.45); // o brilho escurece a imagem; o segundo efeito compensa
  if (borda) cam.postFX.addVignette(0.5, 0.5, ...borda);
}
function medeQuadros() {
  if (Leve.ligado || !jogo.loop.running) return;
  const t = performance.now(), parou = t - Leve.antes > 500; Leve.antes = t; // carregando ou janela escondida: não conta
  if (parou) { Leve.desde = t; Leve.quadros = 0; return; }
  Leve.quadros++; if (t - Leve.desde < 3000) return;
  Leve.ruins = Leve.quadros / (t - Leve.desde) < 0.03 ? Leve.ruins + 1 : 0; Leve.desde = t; Leve.quadros = 0;
  if (Leve.ruins < 2) return;
  Leve.ligado = true;
  for (const c of jogo.scene.getScenes(true)) if (c.cameras.main.postFX) c.cameras.main.postFX.clear();
}

// Transição: a tela se desfaz em blocos grandes e volta.
function transicao(cena, abrir, depois) {
  const cam = cena.cameras.main, o = { q: abrir ? 40 : 0 }, fx = cam.postFX && cam.postFX.addPixelate(o.q);
  if (abrir) cam.fadeIn(450); else cam.fadeOut(450);
  cena.tweens.add({ targets: o, q: abrir ? 0 : 40, duration: 450, onUpdate: () => { if (fx) fx.amount = o.q; },
    onComplete: () => { if (fx) cam.postFX.remove(fx); if (depois) depois(); } });
}

// Ventilador de fundo (2x2 sprites). A grade fica parada e só as pás giram, por isso o desenho é separado em dois.
function ventilador(cena, x, y, escala, tint) {
  if (!cena.textures.exists('pas')) for (const [nome, dentro] of [['pas', true], ['grade', false]]) {
    const c = cena.textures.createCanvas(nome, 32, 32), g = c.getContext();
    [287, 288, 307, 308].forEach((i, k) => { const f = cena.textures.getFrame('t', i); g.drawImage(f.source.image, f.cutX, f.cutY, T, T, (k % 2) * T, (k >> 1) * T, T, T); });
    const d = g.getImageData(0, 0, 32, 32); for (let i = 0; i < 1024; i++) if ((Math.hypot(i % 32 - 15.5, (i >> 5) - 15.5) < 10.6) !== dentro) d.data[i * 4 + 3] = 0;
    g.putImageData(d, 0, 0); c.refresh();
  }
  return ['grade', 'pas'].map(k => cena.add.image(x, y, k).setTint(tint).setScale(escala));
}

function texto(cena, x, y, s, tam, c = 0xffffff) { return cena.add.text(x, y, s, { fontFamily: 'Pixel', fontSize: tam + 'px', color: '#' + c.toString(16).padStart(6, '0'), lineSpacing: 10 }); }

// Menu para teclado, mouse, toque e joystick. linhas: [{ x, y, w, h }] em volta do centro. aoMudar(i), aoEscolher(i).
function menu(cena, linhas, aoMudar, aoEscolher, aoLado = () => {}, inicio = 0, letras = true) { // letras: WASD também navega
  let i = inicio, analogico = 0, lado = 0, ligado = true;
  const ir = n => { n = (n + linhas.length) % linhas.length; if (n !== i) { i = n; Som.passar(); } aoMudar(i); };
  const vai = () => { if (ligado) { Som.ligar(); aoEscolher(i); } }, move = d => { if (ligado) ir(i + d); };
  linhas.forEach((l, n) => cena.add.zone(l.x, l.y, l.w, l.h).setInteractive({ useHandCursor: true })
    .on('pointerover', () => ligado && ir(n)).on('pointerdown', (q, dx) => { if (!ligado) return; ir(n); if (l.clique && l.clique(q)) return Som.ligar(); if (l.lados && dx < 60) aoLado(i, -1); else if (l.lados && dx > l.w - 60) aoLado(i, 1); else vai(); }));
  const k = cena.input.keyboard;
  for (const t of letras ? ['UP', 'W'] : ['UP']) k.on('keydown-' + t, () => move(-1));
  for (const t of letras ? ['DOWN', 'S'] : ['DOWN']) k.on('keydown-' + t, () => move(1));
  for (const [t, d] of [['LEFT', -1], ['RIGHT', 1], ...(letras ? [['A', -1], ['D', 1]] : [])]) k.on('keydown-' + t, () => ligado && aoLado(i, d));
  for (const t of ['SPACE', 'ENTER']) k.on('keydown-' + t, ev => { if (!ev || !ev.repeat) vai(); });
  if (cena.input.gamepad) cena.input.gamepad.on('down', (p, b) => { if (b.index === 12) move(-1); else if (b.index === 13) move(1); else if (ligado && b.index === 14) aoLado(i, -1); else if (ligado && b.index === 15) aoLado(i, 1); else if (b.index === 0) vai(); });
  const eixo = () => { const p = cena.input.gamepad && cena.input.gamepad.pad1, v = p ? p.leftStick.y : 0, s = Math.abs(v) > 0.5 ? Math.sign(v) : 0; if (s && s !== analogico) move(s); analogico = s;
    const h = p ? p.leftStick.x : 0, l = Math.abs(h) > 0.5 && !s ? Math.sign(h) : 0; if (l && l !== lado && ligado) aoLado(i, l); lado = l; };
  cena.events.on('update', eixo); cena.events.once('shutdown', () => cena.events.off('update', eixo));
  aoMudar(i);
  return { ir, desligar() { ligado = false; }, ligar() { ligado = true; } };
}
