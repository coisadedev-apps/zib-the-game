// Todo o som é sintetizado na hora: nenhum arquivo de áudio.
const Som = {
  ctx: null, mudo: (() => { try { return localStorage.getItem('zib:mudo') === '1'; } catch (e) { return false; } })(),
  ligar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.saida = c.createGain(); this.saida.gain.value = this.mudo ? 0 : 0.5; this.saida.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ruidoBuf = n;
    this.passo = 0; this.prox = c.currentTime + 0.1; this.zona = 0;
    setInterval(() => this.musica(), 60);
    document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume()); // janela minimizada: silêncio
  },
  alternar() { this.mudo = !this.mudo; try { localStorage.setItem('zib:mudo', this.mudo ? '1' : '0'); } catch (e) { /* segue sem salvar */ } if (this.ctx) this.saida.gain.value = this.mudo ? 0 : 0.5; return this.mudo; },
  nota(tipo, f0, f1, dur, vol, t) {
    const c = this.ctx; if (!c) return; t = t || c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.saida); o.start(t); o.stop(t + dur);
  },
  ruido(dur, vol, corte, t) {
    const c = this.ctx; if (!c) return; t = t || c.currentTime;
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.ruidoBuf; f.type = 'lowpass'; f.frequency.value = corte;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.saida); s.start(t, Math.random() * 0.5, dur);
  },
  seq(notas, passo, vol) { if (this.ctx) notas.forEach((f, i) => this.nota('square', f, f, passo * 1.6, vol, this.ctx.currentTime + i * passo)); },
  pulo() { this.nota('square', 220, 520, 0.14, 0.12); },
  pouso() { this.ruido(0.08, 0.18, 500); },
  moeda(n) { const k = Math.pow(2, Math.min(n, 12) / 12); this.seq([988 * k, 1319 * k], 0.06, 0.1); },
  pisao() { this.nota('square', 400, 90, 0.15, 0.2); this.ruido(0.12, 0.25, 1800); },
  dano() { this.nota('sawtooth', 320, 60, 0.35, 0.22); this.ruido(0.25, 0.3, 1200); },
  tiro() { this.nota('square', 1100, 240, 0.11, 0.09); this.ruido(0.05, 0.08, 4000); },
  derrapa() { this.ruido(0.05, 0.07, 1500); },
  jato() { this.nota('sawtooth', 160, 420, 0.18, 0.09); this.ruido(0.2, 0.16, 2600); },
  letra() { this.nota('square', 520, 480, 0.02, 0.025); },
  passar() { this.nota('square', 440, 520, 0.05, 0.06); },
  ricochete() { this.nota('triangle', 1400, 700, 0.12, 0.2); this.nota('square', 2100, 1800, 0.06, 0.05); },
  bolha(liga) { if (liga) this.nota('triangle', 260, 780, 0.2, 0.22); else this.nota('triangle', 600, 200, 0.16, 0.16); },
  prensa(perto = 1) { // pancada de ferro: o grave sozinho sumia em caixa de som pequena
    this.nota('sine', 150, 45, 0.28, 0.5 * perto); this.nota('square', 210, 70, 0.16, 0.2 * perto); this.ruido(0.18, 0.5 * perto, 2600);
    this.nota('triangle', 523, 505, 0.45, 0.13 * perto); this.nota('triangle', 831, 815, 0.3, 0.09 * perto);
  },
  luz(liga) { if (liga) this.nota('sawtooth', 60, 240, 0.4, 0.1); else { this.nota('sawtooth', 260, 40, 0.7, 0.14); this.ruido(0.1, 0.2, 5000); } },
  derrota() { this.seq([523, 494, 440, 392, 330, 262], 0.17, 0.11); },
  laser() { this.nota('sawtooth', 90, 130, 0.35, 0.07); },
  torreta() { this.nota('sawtooth', 700, 180, 0.14, 0.09); },
  guincho() { this.nota('square', 1500, 2300, 0.09, 0.05); if (this.ctx) this.nota('square', 1900, 1300, 0.12, 0.05, this.ctx.currentTime + 0.1); },
  mola() { this.nota('triangle', 160, 900, 0.25, 0.3); },
  bloco() { this.nota('triangle', 180, 110, 0.1, 0.35); },
  chave() { this.seq([659, 784, 988, 1319], 0.08, 0.11); },
  ponto() { this.seq([523, 659, 784], 0.09, 0.1); },
  trinca() { // três gemas: acorde subindo, com um sininho no fim
    this.seq([523, 659, 784, 1047, 1319, 1568, 2093], 0.075, 0.1); if (!this.ctx) return; const t = this.ctx.currentTime + 0.55;
    [1047, 1319, 1568, 2093].forEach((f, i) => { this.nota('triangle', f, f, 1.1, 0.13, t); this.nota('sine', f * 2, f * 2, 0.5, 0.05, t + 0.1 + i * 0.09); });
  },
  vitoria() { this.seq([523, 659, 784, 1047, 784, 1047, 1319], 0.12, 0.12); },
  // Toca o tema da zona atual. Zona sem tema (-1) é silêncio.
  musica() {
    const c = this.ctx, m = TEMAS[this.zona];
    if (this.tema !== m) { this.tema = m; this.passo = 0; } // tema novo começa do começo
    if (c.currentTime - this.prox > 1) this.prox = c.currentTime + 0.05; // aba ficou em segundo plano
    if (!m) { this.prox = c.currentTime + 0.05; return; }
    while (this.prox < c.currentTime + 0.2) {
      const t = this.prox, d = m.d, p = this.passo % 16, comp = this.passo >> 4, [raiz, terca] = m.acordes[comp % m.acordes.length], f = s => 220 * Math.pow(2, s / 12), tem = s => s && s[p] !== '.';
      const b = m.baixo[p]; if (b !== '.') this.nota(m.tipoBaixo || 'triangle', f(raiz - 24 + { r: 0, q: 7, o: 12 }[b]), f(raiz - 24 + { r: 0, q: 7, o: 12 }[b]), d * (m.curto ? 1 : 2.4), m.tipoBaixo ? 0.09 : 0.28, t);
      const a = m.arp[p]; if (a !== '.') { const s = raiz + [0, terca, 7, 12, 12 + terca, 19][a]; this.nota('square', f(s), f(s), d * 1.6, 0.026, t); }
      const n = m.mel[this.passo % m.mel.length];
      if (n && this.passo >= (m.espera || 0)) { this.nota(m.voz || 'square', n, n, d * (m.longo || 2.6), m.voz ? 0.13 : 0.042, t); if (m.eco) for (const k of [1, 2]) this.nota(m.voz || 'square', n, n, d * 2, 0.05 / k, t + d * 3 * k); }
      if (tem(m.bumbo)) this.nota('sine', 130, 40, 0.12, 0.35, t);
      if (tem(m.caixa)) this.ruido(0.08, 0.11, 3200, t);
      if (tem(m.prato)) this.ruido(0.025, 0.04, 9000, t);
      if (tem(m.metal)) { this.nota('square', 1244, 1210, 0.07, 0.022, t); this.nota('triangle', 1865, 1800, 0.12, 0.05, t); }
      if (m.gotas && Math.random() < 0.05) { const g = 900 + Math.random() * 900; this.nota('sine', g, g * 1.6, 0.07, 0.07, t); }
      this.passo++; this.prox += d;
    }
  }
};

// Um tema por lugar. Cada compasso tem 16 passos. Acordes: [semitons a partir de lá, terça (3 menor, 4 maior)].
// Baixo: r raiz, q quinta, o oitava. Arpejo: 0 a 5, notas do acorde. '.' é pausa.
const melodia = s => s.trim().split(/\s+/).map(n => { if (n === '.') return 0; const [, l, a, o] = n.match(/([A-G])([#b]?)(\d)/); return 440 * Math.pow(2, ({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0)) / 12 + (o - 4)); });
const TEMAS = [
  { // floresta: passeio alegre
    d: 0.138, acordes: [[3, 4], [-2, 4], [0, 3], [-4, 4], [-4, 4], [3, 4], [-2, 4], [3, 4]], baixo: 'r...q...r...q.o.', arp: '..2...3...2...4.', bumbo: 'x.......x.......', caixa: '....x.......x...', prato: 'x.x.x.x.x.x.x.x.',
    mel: melodia(`E5 . G5 . E5 . C5 . D5 . E5 . C5 . . .  D5 . . B4 . . D5 . G5 . . . D5 . . .  C5 . E5 . A5 . E5 . C5 . B4 . A4 . . .  A4 . C5 . F5 . E5 . D5 . C5 . D5 . . .
      F5 . E5 . F5 . A5 . . . F5 . C5 . . .  E5 . D5 . E5 . G5 . . . E5 . C5 . . .  D5 . E5 . F5 . D5 . B4 . D5 . G4 . . .  C5 . . E5 . . G5 . C6 . . . . . . .`) },
  { // caverna: devagar, com eco e gotas
    d: 0.175, acordes: [[0, 3], [1, 4], [0, 3], [-5, 4]], baixo: 'r.......r.....q.', arp: '0...2...4...2...', prato: '........x.......', voz: 'triangle', longo: 5, eco: true, gotas: true,
    mel: melodia(`A4 . . . E5 . . . . . F5 . E5 . . .  Bb4 . . . F5 . . . . . D5 . . . . .  A4 . . . C5 . . . E5 . . . D#5 . . .  E5 . . . . . . . G#4 . . . . . . .`) },
  { // fábrica: máquina batendo
    d: 0.125, acordes: [[0, 3], [0, 3], [3, 4], [-2, 4]], baixo: 'r.rro.r.r.rro.q.', tipoBaixo: 'sawtooth', curto: true, arp: '0.3.0.3.0.3.0.3.', bumbo: 'x...x...x...x...', caixa: '....x.......x...', metal: '..x...x...x..xx.',
    mel: melodia(`A4 . A4 C5 . A4 . D5 . C5 . A4 G4 . A4 .  A4 . A4 C5 . A4 . E5 . D5 . C5 D5 . . .  C5 . C5 E5 . C5 . G5 . E5 . C5 B4 . C5 .  B4 . B4 D5 . B4 . G5 . F#5 . D5 E5 . . .
      . . . . . . . . . . . . . . . .  A5 . . . G5 . . . E5 . . . D5 . . .  . . . . . . . . . . . . . . . .  B4 . D5 . G5 . . . F#5 . D5 . B4 . . .`) },
  { // história: espaço
    d: 0.15, acordes: [[0, 3], [-4, 4], [5, 3], [3, 4]], baixo: 'r.......r.......', arp: '0.2.3.4.2.3.4.5.', prato: 'x...x...x...x...',
    mel: melodia(`A4 . . C5 . . E5 . D5 . C5 . A4 . . .  C5 . . A4 . . F4 . G4 . A4 . . . . .  A4 . . D5 . . F5 . E5 . D5 . A4 . . .  G5 . . E5 . . C5 . D5 . E5 . . . . .`) },
  { // oficina: tranquila, de quem trabalha assobiando
    d: 0.15, acordes: [[3, 4], [0, 3], [-4, 4], [-2, 4]], baixo: 'r.....q.r...q...', arp: '....2..3....2..3', bumbo: 'x.......x.......', caixa: '....x.......x...', prato: 'x..xx..xx..xx..x',
    mel: melodia(`E5 . . C5 . . G4 . A4 . C5 . . . . .  C5 . . A4 . . E4 . G4 . A4 . . . . .  A4 . . C5 . . F5 . E5 . C5 . . . . .  D5 . . B4 . . G4 . B4 . D5 . . . . .`) },
  { // base de lançamento: tensa, coração batendo e notas que se apertam
    d: 0.132, acordes: [[0, 3], [1, 4], [0, 3], [-1, 3]], baixo: 'r.r.r.r.r.r.r.r.', curto: true, arp: '0..1..0..1..0.1.', bumbo: 'x..x............', prato: 'x.x.x.x.x.x.x.xx', voz: 'sawtooth', longo: 7,
    mel: melodia(`A4 . . . . . . . Bb4 . . . . . A4 .  D5 . . . . . . . C#5 . . . Bb4 . . .  A4 . . . E5 . . . . . . . Eb5 . . .  D5 . . . B4 . . . G#4 . . . . . . .`).map(f => f / 2) },
  { // guardião: frenética
    d: 0.094, acordes: [[0, 3], [1, 4], [0, 3], [-5, 4]], baixo: 'rrorrrorrrorrror', tipoBaixo: 'sawtooth', curto: true, arp: '0123012301230123', bumbo: 'x..xx..xx..xx.xx', caixa: '....x.......x..x', prato: 'xxxxxxxxxxxxxxxx',
    mel: melodia(`A5 G#5 A5 E5 C5 E5 A5 . B5 A5 G#5 A5 E5 . C5 .  Bb5 A5 Bb5 F5 D5 F5 Bb5 . C6 Bb5 A5 Bb5 F5 . D5 .  A5 E5 C5 A4 C5 E5 A5 C6 B5 G#5 E5 B4 G#4 B4 E5 .  G#5 . G#5 . B5 . B5 . D6 D6 D6 D6 C6 B5 G#5 .`) },
  { // guardião vencido: festa
    d: 0.12, acordes: [[3, 4], [-4, 4], [-2, 4], [3, 4]], baixo: 'r..rq...r..ro.q.', arp: '0.2.3.2.4.3.2.3.', bumbo: 'x...x...x...x...', caixa: '....x.......x.x.', prato: 'x.xxx.xxx.xxx.xx',
    mel: melodia(`G4 . C5 . E5 . G5 . . E5 G5 . . . . .  A5 . . F5 . . C5 . F5 . A5 . G5 . F5 .  G5 . . D5 . . B4 . D5 . G5 . F5 . D5 .  E5 . G5 . C6 . . . G5 . E5 . C5 . . .`) },
  { // sonho: caixinha de música
    d: 0.13, acordes: [[3, 4], [0, 3], [-4, 4], [-2, 4]], baixo: 'r.......q.......', arp: '0.2.3.4.5.4.3.2.', prato: '....x.......x...', voz: 'triangle', longo: 4, eco: true,
    mel: melodia(`G5 . . E5 . . C6 . . . B5 . G5 . . .  A5 . . E5 . . C5 . . . D5 . E5 . . .  F5 . . A5 . . C6 . . . A5 . F5 . . .  G5 . . D5 . . B4 . . . D5 . G5 . . .
      E5 . G5 . C6 . E6 . . . D6 . C6 . . .  C6 . B5 . A5 . E5 . . . . . . . . .  F5 . A5 . C6 . F6 . . . E6 . C6 . . .  D6 . . B5 . . G5 . . . . . . . . .`) },
];
