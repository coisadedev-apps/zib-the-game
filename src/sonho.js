// Fase bônus: terminou um nível com todos os inimigos, moedas e gemas, o Zib cochila e sonha que está voando para casa.
// Um voo de 40 s da esquerda para a direita. Perder os 3 corações só acorda mais cedo: as moedas ficam.
const SONHO = { dura: 40000, vel: 340, cada: [1500, 1150, 900, 700], rapidez: [1, 1.2, 1.4, 1.6], tiros: [0, 0.35, 0.6, 0.8] }; // cada, rapidez e tiros: um valor por dificuldade
class Sonho extends Phaser.Scene {
  constructor() { super('Sonho'); }
  init(d) { this.nivel = (d && d.nivel) || 0; }
  im(x, y, i, tint, e = 3) { return this.add.image(x, y, 't', i).setTint(tint).setScale(e); }

  create() {
    Som.zona = 8; this.vida = 3; this.moedas = 0; this.invul = 0; this.recarga = 0; this.t = 0; this.proxMoeda = 1200; this.proxBicho = 3000; this.fim = false; this.lista = []; // lista: moedas, bichos e tiros, cada um com seu tipo
    this.rnd = new Phaser.Math.RandomDataGenerator([Date.now()]); this.input.setDefaultCursor('none');
    const cam = this.cameras.main; cam.setBackgroundColor(0x1b1040); if (cam.postFX) { cam.postFX.addBloom(0xffffff, 1, 1, 1, 1, 4); cam.postFX.addColorMatrix().brightness(1.45); cam.postFX.addVignette(0.5, 0.5, 0.85, 0.45); }
    // fundo de sonho: estrelas, luas de cor estranha e um robô gigante que passa devagar
    this.fundo = Array.from({ length: 90 }, (_, i) => { const p = 1 + i % 3; return Object.assign(this.add.image(Math.random() * W, Math.random() * H, 't', 'px').setScale(p).setAlpha(0.2 + p * 0.2), { v: p * 45 }); });
    for (const [x, y, i, c, e, v] of [[300, 130, 14, 0x3a2470, 12, 14], [860, 400, 14, 0x502a6e, 20, 22], [1500, 250, 360, 0x36225f, 22, 30]]) this.fundo.push(Object.assign(this.im(x, y, i, c, e), { v, larga: e * 16 }));
    this.casa = this.im(W + 420, H / 2, 14, 0x9273ea, 34).setDepth(1);
    this.nave = criarNave(this, -120, H / 2, PECAS.map(p => p.id), 1.5).setDepth(5); this.nave.addAt(this.add.image(Parceiro.modo ? -9 : 0, -27, 't', S.parado), 0); if (Parceiro.modo) this.nave.addAt(this.add.image(11, -27, 't', 360).setTint(OURO).setFlipX(true), 0);
    const p = (tint, v, e) => this.add.particles(0, 0, 't', { frame: 'px', emitting: false, speed: { min: v / 4, max: v }, lifespan: { min: 200, max: 600 }, scale: { start: e, end: 0 }, tint }).setDepth(6);
    this.fogo = p([LARANJA, OURO, PERIGO], 90, 4); this.cacos = p(PERIGO, 320, 5); this.brilho = p(OURO, 220, 4);
    // placar: corações, moedas e o caminho até em casa
    this.coracoes = [0, 1, 2].map(i => this.im(40 + i * 48, 40, S.coracao, PERIGO).setDepth(9)); this.im(W - 150, 40, S.moeda[0], OURO).setDepth(9); this.nMoeda = texto(this, W - 118, 29, '0', 24, OURO).setDepth(9);
    this.add.image(W / 2, 40, 't', S.cheio).setTint(VIOLETA).setDisplaySize(400, 4).setAlpha(0.4).setDepth(9); this.im(W / 2 + 212, 40, 14, VIOLETA, 2).setDepth(9); this.marca = this.im(W / 2 - 200, 38, S.parado, BRANCO, 2).setDepth(10);
    const a = texto(this, W / 2, 150, 'SONHO DO ZIB', 40, VIOLETA).setOrigin(0.5).setDepth(9), b = texto(this, W / 2, 195, 'VOE COM AS SETAS OU O MOUSE   X OU CLIQUE: ATIRAR', 16, 0xffffff).setOrigin(0.5).setDepth(9);
    this.tweens.add({ targets: [a, b], alpha: 0, delay: 2600, duration: 500 });
    this.teclas = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,W,A,S,D,X,J,SPACE'); this.input.keyboard.on('keydown-ESC', () => this.acordar()); this.input.keyboard.on('keydown-M', () => Som.alternar());
    this.mx = this.input.activePointer.x; this.my = this.input.activePointer.y; this.mouse = false; this.vx = this.vy = 0;
    transicao(this, true);
  }

  por(tipo, x, y, i, tint, mais) { const o = Object.assign(this.im(x, y, i, tint).setDepth(tipo === 'moeda' ? 3 : 4), { tipo, x0: x, y0: y, vx: 0, vy: 0, nasceu: this.t }, mais); this.lista.push(o); return o; }
  // Um grupo de 6 moedas em onda, em arco ou em linha inclinada
  moedasEm() {
    const f = this.rnd.between(0, 2), y = this.rnd.between(150, 390), s = this.rnd.pick([-1, 1]);
    for (let i = 0; i < 6; i++) this.por('moeda', W + 40 + i * 52, y + [Math.sin(i * 1.1) * 60, -Math.sin(i / 5 * Math.PI) * 90, (i - 2.5) * 22][f] * s, S.moeda[0], OURO, { vx: -250 });
  }
  bichoEm() {
    const d = Salvo.dif, q = this.t / SONHO.dura, r = SONHO.rapidez[d], y = this.rnd.between(110, 460), sorte = this.rnd.frac(), atira = this.rnd.frac() < SONHO.tiros[d] ? this.t + 900 : Infinity;
    if (sorte < 0.45) this.por('bicho', W + 40, y, 380, PERIGO, { q: [380, 381], ms: 70, vx: -230 * r, onda: this.rnd.between(20, 70), vidas: 1, atira });
    else if (sorte < 0.8 || q < 0.3) this.por('bicho', W + 40, y, 384, PERIGO, { q: [384, 383], ms: 90, vx: -290 * r, segue: 70 * r, vidas: 1, atira: Infinity });
    else this.por('bicho', W + 40, y, 366, PERIGO, { q: [366], ms: 90, vx: -130 * r, onda: 30, vidas: 3, atira: this.t + 1000 }).setScale(4);
  }

  comandos() {
    const k = this.teclas, m = this.input.activePointer, p = this.input.gamepad && this.input.gamepad.getAll()[0], n = this.nave, eixo = v => Math.abs(v) > 0.2 ? v : 0;
    let x = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0), y = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
    if (p) { x = x || (p.right ? 1 : 0) - (p.left ? 1 : 0) || eixo(p.leftStick.x); y = y || (p.down ? 1 : 0) - (p.up ? 1 : 0) || eixo(p.leftStick.y); }
    if (x || y) this.mouse = false; else if (m.x !== this.mx || m.y !== this.my || m.isDown) this.mouse = true; // quem mexeu por último manda
    this.mx = m.x; this.my = m.y;
    if (this.mouse) { const dx = m.x - n.x, dy = m.y - n.y, d = Math.hypot(dx, dy); if (d > 4) { x = dx / Math.max(d, 60); y = dy / Math.max(d, 60); } }
    const f = Math.max(1, Math.hypot(x, y)); return { x: x / f, y: y / f, tiro: m.isDown || k.X.isDown || k.J.isDown || k.SPACE.isDown || !!(p && (p.A || p.B || p.X || p.R2 > 0.3)) };
  }

  update(_, dt) {
    dt = Math.min(dt, 50); const s = dt / 1000, n = this.nave;
    for (const o of this.fundo) { o.x -= o.v * s; const l = o.larga || 4; if (o.x < -l) { o.x = W + l; if (!o.larga) o.y = Math.random() * H; } }
    this.fogo.explode(1, n.x - 27 - Math.random() * 6, n.y + 48); this.fogo.explode(1, n.x + 27 - Math.random() * 6, n.y + 48);
    if (this.fim) return; this.t += dt; const t = this.t, c = t < 900 ? { x: 1, y: 0 } : this.comandos(), q = 1 - Math.exp(-9 * s);
    this.vx += (c.x * SONHO.vel - this.vx) * q; this.vy += (c.y * SONHO.vel - this.vy) * q;
    n.setPosition(Phaser.Math.Clamp(n.x + this.vx * s, t < 900 ? -200 : 70, W - 90), Phaser.Math.Clamp(n.y + this.vy * s, 90, H - 70)).setAngle(this.vx / SONHO.vel * 8).setAlpha(t < this.invul && Math.floor(t / 70) % 2 ? 0.25 : 1);
    if (c.tiro && t > this.recarga) { this.recarga = t + 210; this.por('tiro', n.x + 72, n.y - 2, S.tiro, AZUL, { vx: 720 }); Som.tiro(); }

    const falta = SONHO.dura - t; this.marca.x = W / 2 - 200 + 400 * Math.min(1, t / SONHO.dura);
    if (falta > 2500) { if (t > this.proxMoeda) { this.proxMoeda = t + 4500; this.moedasEm(); } if (t > this.proxBicho) { this.proxBicho = t + SONHO.cada[Salvo.dif] * (1.25 - 0.5 * t / SONHO.dura); this.bichoEm(); } }
    if (falta < 4000) this.casa.x -= 125 * s; if (falta <= 0) return this.acordar(true);

    const perto = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r, some = o => { o.morto = true; o.destroy(); };
    for (const o of [...this.lista]) {
      if (o.morto) continue; const idade = t - o.nasceu;
      o.x += o.vx * s; o.y += o.vy * s;
      if (o.tipo === 'moeda') { o.setFrame(S.moeda[Math.floor(t / 180 + o.x0) % 4 === 3 ? 1 : 0]); if (Math.hypot(o.x - n.x, o.y - n.y) < 62) { this.pegar(o.x, o.y, 1); some(o); continue; } }
      if (o.tipo === 'bicho') {
        o.setFrame(o.q[Math.floor(t / o.ms) % o.q.length]); if (o.onda) o.y = o.y0 + Math.sin(idade / 420) * o.onda; if (o.segue) o.y += Phaser.Math.Clamp(n.y - o.y, -1, 1) * o.segue * s;
        if (t > o.atira && o.x > n.x + 120) { o.atira = t + 1700 * dif().pausa; const a = Math.atan2(n.y - o.y, n.x - o.x), v = 250 * dif().tiro; this.por('bala', o.x, o.y, S.tiro, PERIGO, { vx: Math.cos(a) * v, vy: Math.sin(a) * v }); Som.torreta(); }
        for (const b of this.lista) if (b.tipo === 'tiro' && !b.morto && perto(b, o, 34)) { some(b); this.cacos.explode(5, b.x, b.y); if (--o.vidas > 0) { Som.ricochete(); o.setTint(BRANCO); this.time.delayedCall(60, () => o.active && o.setTint(PERIGO)); } else { this.cacos.explode(18, o.x, o.y); Som.pisao(); if (o.q[0] === 366) this.pegar(o.x, o.y, 3); some(o); break; } }
        if (!o.morto && Math.abs(o.x - n.x) < 58 && Math.abs(o.y - n.y) < 48) { this.cacos.explode(18, o.x, o.y); some(o); this.bater(); if (this.fim) return; }
      }
      if (!o.morto && o.tipo === 'bala' && Math.abs(o.x - n.x) < 46 && Math.abs(o.y - n.y) < 38) { some(o); this.bater(); if (this.fim) return; }
      if (!o.morto && (o.x < -80 || o.x > W + 420 || o.y < -60 || o.y > H + 60 || (o.tipo === 'tiro' && o.x > W + 20))) some(o);
    }
    this.lista = this.lista.filter(o => !o.morto);
  }
  pegar(x, y, n) { this.moedas += n; Som.moeda(this.moedas % 8); this.brilho.explode(8, x, y); this.nMoeda.setText(this.moedas); }
  bater() {
    if (this.t < this.invul) return; this.invul = this.t + 1500; if (!Salvo.infinito) this.vida--; Som.dano(); this.cameras.main.shake(220, 0.012);
    this.coracoes.forEach((c, i) => c.setFrame(i < this.vida ? S.coracao : S.coracaoVazio).setAlpha(i < this.vida ? 1 : 0.35)); if (this.vida <= 0) this.acordar();
  }
  acordar(chegou) {
    if (this.fim) return; this.fim = true; Som.zona = -1; if (chegou) Som.vitoria(); else Som.derrota();
    for (const o of this.lista) o.destroy(); this.lista = [];
    Salvo.d.banco += this.moedas; if (!Salvo.d.sonhos.includes(this.nivel)) Salvo.d.sonhos.push(this.nivel); Salvo.gravar();
    const fala = (y, s, tam, c) => texto(this, W / 2, y, s, tam, c).setOrigin(0.5).setDepth(12);
    fala(230, chegou ? 'CASA! FINALMENTE...' : 'AAAAAH!', 40, chegou ? OURO : PERIGO); fala(290, '+' + this.moedas + ' MOEDAS', 24, 0xffffff);
    this.time.delayedCall(1900, () => { fala(350, '"ACORDA, ZIB!"', 32, OURO); Som.seq([1175, 784, 1175, 784], 0.09, 0.12); this.cameras.main.shake(700, 0.015); });
    this.time.delayedCall(3000, () => { this.cameras.main.flash(300, 255, 255, 255); transicao(this, false, () => this.scene.start('Oficina', { acordou: this.nivel })); });
  }
}
