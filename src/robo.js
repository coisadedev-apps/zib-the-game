// O robô parceiro: liberado ao vencer o Hardcore. Anda sozinho ou é controlado pelo jogador 2.
const PARCEIROS = [
  { nome: 'SOZINHO', faz: 'O ROBÔ FICA NA OFICINA' },
  { nome: 'COM O ROBÔ', faz: 'ELE SEGUE VOCÊ, ATIRA E PROTEGE' },
  { nome: '2 JOGADORES', faz: 'UM JOYSTICK CADA, OU UM NO JOYSTICK E OUTRO NO TECLADO' },
];
const Parceiro = {
  livre: false, modo: 0,
  ler() { try { this.livre = localStorage.getItem('zib:robo') === '1'; this.modo = this.livre && PARCEIROS[localStorage.getItem('zib:parceiro')] ? +localStorage.getItem('zib:parceiro') : 0; } catch (e) { /* sem armazenamento */ } },
  mudar(n) { this.modo = n; try { localStorage.setItem('zib:parceiro', n); } catch (e) { /* segue sem salvar */ } },
  liberar() { if (this.livre) return; this.livre = true; try { localStorage.setItem('zib:robo', '1'); } catch (e) { /* segue sem salvar */ } this.mudar(1); },
};
Parceiro.ler();

// O robô usa as mesmas peças do Zib: começa sem tiro e sem bolha e melhora junto.
Object.assign(Fase.prototype, {
  criarRobo() {
    const r = this.robo = this.physics.add.sprite(this.volta.x - 18, this.volta.y, 't', 360).setTint(OURO).setDepth(7).setCollideWorldBounds(true);
    r.body.setSize(10, 11).setOffset(3, 5).setMaxVelocity(400, 480);
    const vidas = () => 1 + (Salvo.tem('escudo') ? 1 : 0);
    Object.assign(r, { vidas, vida: vidas(), carga: BOLHA.dura, bolha: false, batida: 0, ligada: 0, invul: 0, anel: this.criarAnel(), coyote: 0, buffer: 0, salto: true, recarga: 0, caido: 0, voa: false, andado: 0, preso: 0 });
    const ativo = f => (_, o) => { if (!r.voa && !r.caido && !this.morto && !this.fim) f(o); };
    this.physics.add.collider(r, this.chao, (_, t) => { if (t.index === S.bloco && r.body.blocked.up) this.bater(t); });
    this.physics.add.collider(r, this.moveis, (_, m) => { if (r.body.touching.down && m.body.touching.up) r.montado = m; });
    this.physics.add.overlap(r, this.itens, ativo(o => this.pegar(o)));
    this.physics.add.overlap(r, this.molas, ativo(() => { if (r.body.velocity.y >= 0) { r.setVelocityY(-465); r.molaAte = this.agora + 80; r.salto = true; r.pulando = false; Som.mola(); } }));
    this.physics.add.overlap(r, this.espinhos, ativo(() => this.ferirRobo()));
    this.physics.add.overlap(r, this.prensas, ativo(() => this.ferirRobo()));
    this.physics.add.overlap(r, this.lasers, ativo(o => { if (o.ligado) this.ferirRobo(); }));
    this.physics.add.overlap(r, this.balas, ativo(t => { if (!t.active) return; if (r.bolha) this.devolver(t); this.ferirRobo(); t.destroy(); }));
    this.physics.add.overlap(r, this.bichos, ativo(b => {
      if (!b.body.enable) return;
      if (r.vyAntes > 20 && r.body.bottom < b.body.center.y + 5) { this.pisar(b); r.setVelocityY(-250); } else if (!(b.fechado > this.agora)) this.ferirRobo();
    }));
  },
  // As bolhas valem para quem está colado: o robô protege o Zib e o Zib protege o robô.
  juntos() { const r = this.robo; return r && Math.hypot(r.x - this.jog.x, r.y - this.jog.y) < 34; },
  coberto() { return this.bolha || !!(this.robo && this.robo.bolha && this.juntos()); },
  chamarRobo() { const r = this.robo; r.body.reset(this.jog.x - 14, this.jog.y); r.voa = false; r.body.checkCollision.none = false; r.body.setAllowGravity(true); r.caido = 0; r.vida = r.vidas(); r.carga = BOLHA.dura; r.invul = this.agora + 1200; },
  ferirRobo() {
    const r = this.robo, agora = this.agora; if (r.bolha || (this.bolha && this.juntos())) { r.batida = agora + 300; return; }
    if (agora < r.invul) return; r.invul = agora + 1200; r.vida--; Som.ricochete(); this.brilho.explode(12, r.x, r.y);
    if (r.vida <= 0) { r.caido = agora + 5000; r.setVelocityX(0); this.aviso(r.x, r.y - 10, 'BZZT', OURO); } // desliga por 5 s, ou até o Zib encostar
  },
  veLivre(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y); for (let i = 8; i < d; i += 8) if (this.solido(Math.floor((a.x + (b.x - a.x) * i / d) / T), Math.floor((a.y + (b.y - a.y) * i / d) / T))) return false; return true; },

  // O robô sozinho: fica perto do Zib, desvia, atira em quem ele enxerga e liga a bolha quando vem tiro.
  pensar(r, agora, dt) {
    const j = this.jog, b = r.body, dx = j.x + (this.arte.flipX ? 16 : -16) - r.x, lado = Math.sign(dx);
    let x = Math.abs(dx) > 10 ? Phaser.Math.Clamp(dx / 28, -1, 1) : 0, pulo = false;
    const fx = Math.floor((r.x + lado * 13) / T), fy = Math.floor((b.bottom + 2) / T), cel = (a, c) => (MAPA[c] || [])[a] || '.';
    const chao = [0, 1, 2].some(i => this.solido(fx, fy + i) || cel(fx, fy + i) === '='), noMovel = !!this.moveis.getChildren().find(m => Math.abs(m.x - r.x) < 30 && Math.abs(m.body.top - b.bottom) < 5);
    if (x && r.noChao) {
      const vem = o => { const d = (o.x - r.x) * lado; return d > 4 && d < 30; };
      if (this.solido(fx, Math.floor(b.center.y / T)) || cel(fx, fy - 1) === '^') pulo = true;
      else if (!chao || noMovel) { if (Math.abs(dx) > 44) r.voa = true; x = 0; }
      if (this.lasers.getChildren().some(o => vem(o) && (agora + o.fase) % 2600 > 1000) || this.prensas.getChildren().some(o => vem(o) && o.t > 700 && o.t < 2500)) { x = 0; pulo = false; }
    }
    r.preso = Math.hypot(j.x - r.x, j.y - r.y) > 60 && this.noChao ? r.preso + dt : 0;
    if (r.preso > 700 || Math.hypot(j.x - r.x, j.y - r.y) > 100) r.voa = true;
    if (r.pulando && b.velocity.y < 0) pulo = true; // segura o pulo até o alto
    let alvo = null, perto = 140;
    if (this.armado) for (const o of this.bichos.getChildren()) {
      if (!o.active || !o.body.enable || (o.fechado > agora && !Salvo.tem('canhao')) || (o.tipo === 'Z' && !this.chefe)) continue;
      const d = Math.hypot(o.x - r.x, o.y - r.y); if (d < perto && this.veLivre(r, o)) { perto = d; alvo = o; }
    }
    const vindo = this.balas.getChildren().some(t => Math.min(Math.hypot(t.x - r.x, t.y - r.y), this.juntos() ? Math.hypot(t.x - j.x, t.y - j.y) : 99) < 36);
    if (vindo) r.guarda = agora + 350;
    return { x, pulo, tiro: !!alvo, alvo, escudo: r.guarda > agora };
  },

  guiarRobo(dt, agora) {
    const r = this.robo, j = this.jog, b = r.body, wv = this.cameras.main.worldView, pads = this.pads(), dois = Parceiro.modo === 2 && pads.length > 0;
    if (r.x < wv.x - 24 || r.x > wv.right + 24 || r.y > ALT * T + 10 || r.y < wv.y - 90) r.voa = true; // saiu da tela ou caiu: volta voando
    r.alpha = agora < r.invul && !r.caido && Math.floor(agora / 70) % 2 ? 0.35 : 1;
    if (r.voa) {
      r.caido = 0; if (r.vida <= 0) r.vida = r.vidas();
      const dx = j.x + (this.arte.flipX ? 16 : -16) - r.x, dy = Math.min(j.y, ALT * T - 40) - 12 - r.y, d = Math.hypot(dx, dy) || 1, v = Phaser.Math.Clamp(d * 5, 70, 330);
      b.checkCollision.none = true; b.setAllowGravity(false); r.setVelocity(dx / d * v, dy / d * v).setFrame(366 - 2).setFlipX(dx > 0);
      if (Math.random() < dt / 25) this.jato.explode(1, r.x, b.bottom);
      const c = Math.floor(r.x / T), l = Math.floor(b.center.y / T), dentro = [b.x, b.right].some(q => [b.y, b.bottom].some(w => this.solido(Math.floor(q / T), Math.floor(w / T))));
      if (d < 24 && !dentro && !this.morto && (this.noChao || [1, 2, 3, 4].some(i => this.solido(c, l + i)))) { r.voa = false; b.checkCollision.none = false; b.setAllowGravity(true); r.setVelocity(j.body.velocity.x, 0); r.preso = 0; r.invul = agora + 500; }
      if (Salvo.tem('escudo')) this.proteger(false, dt, r, r);
      return;
    }
    if (r.caido) {
      r.setVelocityX(b.velocity.x * 0.9).setFrame(365); if (Salvo.tem('escudo')) this.proteger(false, dt, r, r);
      if (agora > r.caido || (agora > r.caido - 4300 && this.juntos() && Math.abs(r.x - j.x) < 12)) { r.caido = 0; r.vida = r.vidas(); r.invul = agora + 1200; Som.seq([784, 1175], 0.06, 0.1); this.aviso(r.x, r.y - 10, 'BIP!', OURO); }
      return;
    }
    const ent = !this.livre || this.morto ? { x: 0 } : dois ? (pads[1] ? this.lerPad(pads[1], r, r.noChao) : this.lerTeclado()) : this.pensar(r, agora, dt);
    const chao = (b.blocked.down || b.touching.down) && agora > (r.molaAte || 0), apertou = ent.pulo && !r.segurando; r.segurando = ent.pulo;
    r.coyote = chao ? 90 : r.coyote - dt; r.buffer = apertou ? 110 : r.buffer - dt; if (chao) r.salto = true;
    // mesmas regras de movimento do Zib
    const v = b.velocity.x, quer = ent.x * MOV.max, contra = v * ent.x < 0, sobra = !ent.x || (!contra && Math.abs(v) > Math.abs(quer));
    const ac = (contra ? (chao ? MOV.derrapa : MOV.viraNoAr) : sobra ? (chao ? MOV.solta : MOV.soltaNoAr) : Math.abs(v) < 35 ? MOV.arranque : MOV.acelera) * dt / 1000;
    b.velocity.x = Math.abs(quer - v) <= ac ? quer : v + Math.sign(quer - v) * ac;
    if (apertou && !chao && r.coyote <= 0 && r.salto && Salvo.tem('propulsor')) { r.salto = false; r.buffer = 0; r.pulando = true; r.setVelocityY(-300); Som.jato(); this.jato.explode(14, r.x, b.bottom); }
    if (r.buffer > 0 && r.coyote > 0) { r.setVelocityY(-MOV.pulo - MOV.puloCorrendo * Math.min(1, Math.abs(b.velocity.x) / MOV.max)); b.velocity.x += r.velPlat || 0; r.buffer = r.coyote = 0; r.pulando = true; if (dois) Som.pulo(); }
    if (r.pulando && !ent.pulo && b.velocity.y < -90) { b.velocity.y *= 0.45; r.pulando = false; }
    if (b.velocity.y >= 0) r.pulando = false;
    b.setGravityY(b.velocity.y > 0 ? 300 : 0);
    if (ent.pulo && b.velocity.y > 55 && Salvo.tem('turbo')) { b.velocity.y = 55; if (Math.random() < dt / 30) this.jato.explode(1, r.x, b.bottom); }
    if (b.velocity.y > 360) b.velocity.y = 360;
    r.noChao = chao; r.vyAntes = b.velocity.y; if (ent.x) r.setFlipX(ent.x > 0);
    r.andado += Math.abs(b.velocity.x) * dt / 1000; r.setFrame(360 + Math.floor(r.andado / 7) % 4);
    if (this.armado && ent.tiro && agora > r.recarga) {
      r.recarga = agora + (dois ? 240 : 650); const a = ent.alvo ? Math.atan2(ent.alvo.y - r.y, ent.alvo.x - r.x) : r.flipX ? 0 : Math.PI;
      if (Math.abs(Math.cos(a)) > 0.1) r.setFlipX(Math.cos(a) > 0); this.disparar(r, a); Som.tiro();
    }
    if (Salvo.tem('escudo')) this.proteger(!!ent.escudo, dt, r, r);
  },
});
