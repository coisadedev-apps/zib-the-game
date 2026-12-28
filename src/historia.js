// Abertura e final: quadros curtos. Qualquer botão adianta; ESC pula tudo.
class Historia extends Phaser.Scene {
  constructor() { super('Historia'); }
  init(d) { this.final = !!(d && d.final); this.sonho = d ? d.sonho : undefined; }
  im(x, y, i, tint, e = 4) { const o = this.add.image(x, y, 't', i).setTint(tint).setScale(e); this.palco.add(o); return o; }
  chao(y, base, linha, massa) { for (let x = 0; x < 16; x++) { this.im(x * 64, y + 64, S.cheio, massa).setScale(4, 12); this.im(x * 64, y, base + 1, linha); } }
  estrelas(n, vel) {
    for (let i = 0; i < n; i++) {
      const p = 1 + i % 3, o = this.add.image(Math.random() * W, Math.random() * 420, 't', 'px').setScale(p).setAlpha(0.25 + p * 0.2); this.palco.add(o);
      if (vel) this.tweens.add({ targets: o, x: '-=' + W, duration: vel / p, repeat: -1, onRepeat: () => { o.y = Math.random() * 420; } });
      else this.tweens.add({ targets: o, alpha: 0.1, duration: 600 + i * 37 % 900, yoyo: true, repeat: -1 });
    }
  }
  pulinho(o, alt, ms, espera = 0) { return this.tweens.add({ targets: o, y: o.y - alt, duration: ms, yoyo: true, repeat: -1, ease: 'Quad.out', delay: espera, repeatDelay: espera }); }

  create() {
    Som.zona = 3; this.n = -1; this.saindo = false;
    const cam = this.cameras.main; if (cam.postFX) { cam.postFX.addBloom(0xffffff, 1, 1, 1, 0.9, 4); cam.postFX.addColorMatrix().brightness(1.45); }
    this.palco = this.add.container(0, 0);
    this.add.image(W / 2, H - 45, 't', S.cheio).setTint(0x05070f).setDisplaySize(W, 90).setDepth(5);
    this.fala = texto(this, W / 2, H - 45, '', 16).setOrigin(0.5).setAlign('center').setDepth(6);
    this.pula = texto(this, W - 20, 20, 'ESC: PULAR', 8, CINZA).setOrigin(1, 0).setDepth(6);
    this.fumaca = this.add.particles(0, 0, 't', { frame: 'px', emitting: false, speed: { min: 20, max: 90 }, lifespan: { min: 300, max: 800 }, scale: { start: 5, end: 0 }, tint: [LARANJA, PERIGO, OURO] }).setDepth(4);
    this.input.keyboard.on('keydown-ESC', () => this.sair());
    this.input.keyboard.on('keydown-M', () => Som.alternar());
    const vai = ev => { if (ev && ev.repeat) return; Som.ligar(); this.adiantar(); };
    this.input.keyboard.on('keydown-SPACE', vai); this.input.keyboard.on('keydown-ENTER', vai); this.input.on('pointerdown', () => vai()); if (this.input.gamepad) this.input.gamepad.on('down', () => vai());
    this.quadros = [
      [0x1a0f33, 'Zib achava o seu planeta um tédio.\nTodo dia igual, todo mundo igual.', () => {
        this.estrelas(50); this.im(760, 120, 14, 0x6a4fb0, 10); this.chao(356, 270, VIOLETA, 0x33205a);
        [240, 280, 300, 240, 280, 300, 240].forEach((i, k) => this.pulinho(this.im(120 + k * 90, 292, i, 0x9273ea), 14, 260));
        const z = this.im(800, 292, S.parado, BRANCO).setFlipX(true); this.time.addEvent({ delay: 900, loop: true, callback: () => z.setFrame(z.frame.name === S.parado ? S.agacha : S.parado) });
      }],
      [0x1a0f33, 'Então ele pegou uma nave emprestada.\nSó esqueceu de pedir.', () => {
        this.estrelas(50); this.im(760, 120, 14, 0x6a4fb0, 10); this.chao(356, 270, VIOLETA, 0x33205a);
        const n = this.nave(300, 210, PECAS.map(p => p.id)), z = this.im(700, 292, 262, BRANCO).setFlipX(true);
        this.tweens.add({ targets: z, x: 330, duration: 1300, onUpdate: () => z.setFrame(S.corre[Math.floor(z.x / 30) % 2]), onComplete: () => {
          z.setVisible(false); n.zib.setVisible(true); Som.chave(); this.cameras.main.shake(900, 0.004);
          this.motor = n; this.tweens.add({ targets: n, y: -200, x: 560, duration: 1700, delay: 350, ease: 'Quad.in', onStart: () => Som.mola() });
        } });
      }],
      [0x0a0d1f, 'E de aprender a pilotar.', () => {
        this.estrelas(90, 2600); const n = this.nave(260, 210, PECAS.map(p => p.id)); n.zib.setVisible(true); this.motor = n;
        this.tweens.add({ targets: n, y: 250, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        const m = this.im(1100, 200, 71, 0xc9a27a, 6); this.tweens.add({ targets: m, x: 360, angle: -300, duration: 1700, delay: 700, onComplete: () => {
          m.destroy(); this.fumaca.explode(70, 350, 210); this.cameras.main.shake(400, 0.02); this.cameras.main.flash(200, 255, 255, 255); Som.dano();
          this.tweens.killTweensOf(n); this.tweens.add({ targets: n, angle: 380, y: 620, x: 520, duration: 1700, ease: 'Quad.in' });
        } });
      }],
      [0x0e1c36, 'Caiu em um lugar chamado Terra.\nAs peças voaram para todo lado.', () => {
        this.estrelas(30); this.floresta();
        const n = this.nave(840, -120, PECAS.map(p => p.id)).setAngle(-30); this.motor = n;
        this.tweens.add({ targets: n, x: 430, y: 300, angle: 14, duration: 1100, ease: 'Quad.in', onComplete: () => {
          this.motor = null; Som.dano(); Som.pisao(); this.fumaca.explode(110, 430, 320); this.cameras.main.shake(600, 0.025); this.cameras.main.flash(220, 255, 255, 255);
          ['propulsor', 'escudo', 'canhao', 'navegador'].forEach((p, k) => n.partes[p].forEach((o, j) => this.tweens.add({ targets: o, x: o.x + (k * 2 + j - 4) * 34, y: -130, angle: 400 * (j % 2 ? 1 : -1), duration: 900 + k * 90, ease: 'Quad.out' })));
        } });
      }],
      [0x0e1c36, 'Agora ele quer ir embora daqui.\nSó falta montar a nave de novo.', () => {
        this.estrelas(30); this.floresta(); this.nave(430, 300, []).setAngle(14); this.fumo = this.time.addEvent({ delay: 180, loop: true, callback: () => this.fumaca.explode(2, 440, 260) });
        const z = this.im(560, 292, S.apanha, BRANCO); this.time.delayedCall(900, () => { z.setFrame(S.parado); this.pulinho(z, 40, 240, 200); Som.pulo(); });
      }],
    ];
    if (this.final && Salvo.dif === 3) Parceiro.liberar();
    if (this.final) this.quadros = Salvo.dif === 3 ? this.quadrosHardcore() : this.quadrosFinais();
    if (this.sonho !== undefined) this.quadros = this.quadrosSonho();
    transicao(this, true); this.proximo();
  }
  // Fase perfeita: o Zib dorme no próprio cenário do nível e começa a sonhar.
  quadrosSonho() {
    const zn = ZONAS[NIVEIS[this.sonho].zona], cena = () => {
      this.estrelas(30); this.chao(356, zn.base, zn.linha, zn.massa); [80, 200, 720, 850].forEach((x, i) => this.im(x, 292, [[18, 54, 17, 38], [53, 54, 36, 54], [223, 185, 223, 225], [223, 225, 185, 223]][NIVEIS[this.sonho].zona][i], zn.deco));
      return this.im(480, 292, S.agacha, BRANCO);
    }, ronca = z => this.time.addEvent({ delay: 650, loop: true, callback: () => { const o = texto(this, z.x + 30, z.y - 20, 'Z', 16).setOrigin(0.5); this.palco.add(o); Som.nota('sine', 150, 90, 0.4, 0.12); this.tweens.add({ targets: o, x: o.x + 70, y: o.y - 120, scale: 2.4, alpha: 0, duration: 1900 }); } });
    return [
      [zn.fundo, 'Fase perfeita! Zib limpou tudo.\nSó ia sentar um minutinho...', () => {
        const z = cena().setFrame(S.parado); this.time.delayedCall(1300, () => { z.setFrame(S.agacha); Som.pouso(); }); this.time.delayedCall(2000, () => ronca(z));
      }],
      [zn.fundo, 'Zzz...', () => {
        const z = cena(); ronca(z); // balão de sonho com a nave dentro
        [[530, 250, 1.2], [570, 215, 2]].forEach(([x, y, e]) => this.im(x, y, 14, 0x3a2470, e)); const b = this.im(690, 130, 14, 0x3a2470, 3), n = this.nave(690, 130, PECAS.map(p => p.id)).setScale(0.4); n.zib.setVisible(true);
        this.tweens.add({ targets: b, scale: 14, duration: 900, ease: 'Back.out' }); this.tweens.add({ targets: n, scale: 1.6, duration: 900, ease: 'Back.out' }); this.tweens.add({ targets: n, angle: 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); Som.bolha(true);
      }],
    ];
  }
  // Só no Hardcore: o robô vai junto.
  quadrosHardcore() {
    const todas = PECAS.map(p => p.id), dupla = n => { n.robo = this.add.image(11, -27, 't', 360).setTint(OURO).setFlipX(true); n.addAt(n.robo, 0); n.zib.setX(-9).setVisible(true); return n; };
    const corre = (o, para, ms, espera, quadros, fim) => this.tweens.add({ targets: o, x: para, duration: ms, delay: espera, onUpdate: () => o.setFrame(quadros[Math.floor(o.x / 30) % quadros.length]), onComplete: fim });
    const [, terra, reto, portal, , fim] = this.quadrosFinais(), com = (t, monta) => [reto[0], t, () => { monta(); const n = this.palco.getAll().find(o => o.zib); if (n) dupla(n); }];
    return [
      [0x0a0f2c, 'A nave ficou pronta.\nO robô ficou olhando para o chão.', () => {
        this.estrelas(50); this.chao(356, 270, 0xa9d4ff, 0x22356b); const n = this.nave(300, 210, todas), z = this.im(620, 292, 262, BRANCO).setFlipX(true); this.im(800, 292, 364, OURO).setFlipX(true);
        corre(z, 330, 1300, 700, S.corre, () => { z.setVisible(false); n.zib.setVisible(true); Som.chave(); });
        this.time.delayedCall(3600, () => { n.zib.setVisible(false); z.setVisible(true).setFlipX(false).setFrame(S.parado); this.pulinho(z, 30, 220, 160); Som.pulo(); });
      }],
      [0x0a0f2c, '"Vem logo.\nCabe mais um aqui dentro."', () => {
        this.estrelas(50); this.chao(356, 270, 0xa9d4ff, 0x22356b); const n = this.nave(300, 210, todas), r = this.im(800, 292, 360, OURO).setFlipX(true); n.zib.setVisible(true);
        this.tweens.add({ targets: r, y: 240, duration: 200, yoyo: true, repeat: 2, delay: 500, ease: 'Quad.out', onStart: () => Som.seq([784, 988, 1319], 0.08, 0.1), onComplete: () => corre(r, 330, 1000, 100, [360, 361, 362, 363], () => {
          r.setVisible(false); dupla(n); Som.chave(); this.cameras.main.shake(1500, 0.006); this.motor = n; this.tweens.add({ targets: n, y: -200, duration: 1700, delay: 600, ease: 'Quad.in', onStart: () => Som.mola() });
        }) });
      }],
      com('Tchau, Terra.\nObrigado pelo amigo.', terra[2]),
      com('O robô leu o mapa inteiro.\nZib não leu nenhuma linha.', reto[2]),
      com('Adivinha quem\nestava pilotando.', portal[2]),
      [0x020207, '"Calma. Eu trouxe uma lanterna."', () => {
        // a luz acende e mostra que os olhos no escuro são de um bicho só, gigante
        const g = this.im(480, 215, 386, 0x5a1c3a, 25).setAlpha(0), n = dupla(this.nave(480, 330, todas)).setScale(1.6);
        this.tweens.add({ targets: n, angle: 8, y: 338, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.time.delayedCall(2300, () => { Som.passar(); this.cameras.main.flash(160, 255, 230, 160); g.setAlpha(1); this.tweens.add({ targets: g, scale: 27, duration: 3500 }); Som.nota('sawtooth', 70, 35, 1.6, 0.3); this.cameras.main.shake(1400, 0.006); });
      }],
      fim,
    ];
  }
  quadrosFinais() {
    const todas = PECAS.map(p => p.id), voando = (x, y) => { const n = this.nave(x, y, todas); n.zib.setVisible(true); this.motor = n; return n; };
    return [
      [0x0a0f2c, 'A nave ficou pronta.\nO robô prometeu não chorar.', () => {
        this.estrelas(50); this.chao(356, 270, 0xa9d4ff, 0x22356b);
        const n = this.nave(300, 210, todas), z = this.im(620, 292, 262, BRANCO).setFlipX(true), r = this.im(800, 292, 360, OURO).setFlipX(true); this.pulinho(r, 24, 220, 120);
        this.tweens.add({ targets: z, x: 330, duration: 1300, delay: 900, onUpdate: () => z.setFrame(S.corre[Math.floor(z.x / 30) % 2]), onComplete: () => {
          z.setVisible(false); n.zib.setVisible(true); Som.chave(); this.cameras.main.shake(1500, 0.006); this.motor = n; this.tweens.add({ targets: n, y: -200, duration: 1900, delay: 700, ease: 'Quad.in', onStart: () => Som.mola() });
        } });
      }],
      [0x0a0d1f, 'Tchau, Terra.\nAté que você não era tão chata.', () => {
        this.estrelas(80); const t = this.im(480, 420, 14, 0x5cc79c, 34), n = voando(480, 330).setScale(4);
        this.tweens.add({ targets: t, scale: 5, y: 330, duration: 5200, ease: 'Sine.out' }); this.tweens.add({ targets: n, y: 130, scale: 3, duration: 5200, ease: 'Sine.inOut' });
      }],
      [0x0a0d1f, 'O navegador achou o caminho de casa.\nEra só seguir reto.', () => {
        this.estrelas(90, 2600); const n = voando(260, 215), p = this.im(1040, 190, 14, 0x9273ea, 5);
        this.tweens.add({ targets: n, y: 240, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.tweens.add({ targets: p, x: 780, scale: 9, duration: 5800 });
      }],
      [0x120a2a, 'Só que Zib nunca\nseguiu reto na vida.', () => {
        this.estrelas(90, 1400); const n = voando(260, 215), o = { r: 0, g: 0 };
        const anel = Array.from({ length: 66 }, (_, i) => this.im(0, 0, 'px', [VIOLETA, AZUL, BRANCO][i % 3], 5 - i % 3));
        this.tweens.add({ targets: o, r: 1, g: 9, duration: 5000, onUpdate: () => anel.forEach((e, i) => { const q = (i % 22) / 22, a = q * 5 + o.g + Math.floor(i / 22) * 2.1; e.setPosition(700 + Math.cos(a) * q * 230 * o.r, 215 + Math.sin(a) * q * 190 * o.r); }) });
        Som.guincho(); this.tweens.add({ targets: n, x: 700, y: 215, angle: 900, scale: 0, delay: 1900, duration: 2600, ease: 'Quad.in', onStart: () => { this.motor = null; Som.dano(); }, onComplete: () => { this.cameras.main.flash(400, 255, 255, 255); Som.mola(); } });
      }],
      [0x020207, 'Ei.\nCadê as estrelas?', () => {
        const n = this.nave(480, 200, todas).setScale(2.5); n.zib.setVisible(true); this.tweens.add({ targets: n, angle: 12, y: 215, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        // olhos que se abrem no escuro
        [[130, 110], [820, 90], [230, 330], [740, 340], [880, 250], [90, 230], [600, 70], [360, 60]].forEach(([x, y], i) => { const o = this.im(x, y, i % 2 ? 326 : 346, PERIGO, 3 + i % 3).setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 120, delay: 2200 + i * 330, onStart: () => Som.nota('triangle', 140 - i * 8, 90, 0.2, 0.15) }); });
      }],
      [0x05070f, '', () => {
        this.pula.setText('ESPAÇO: VOLTAR AO INÍCIO'); this.estrelas(40); const t = (y, s, tam, c) => { const o = texto(this, W / 2, y, s, tam, c).setOrigin(0.5).setAlign('center'); this.palco.add(o); return o; };
        t(100, 'FIM', 72); t(180, Salvo.dif === 3 ? 'VOCÊ VENCEU O HARDCORE!' : 'OBRIGADO POR JOGAR!', 16, 0x9df0b0); if (Salvo.dif === 3) t(218, 'O ROBÔ AGORA JOGA COM VOCÊ!\nESCOLHA O PARCEIRO NO TÍTULO', 16, OURO); t(Salvo.dif === 3 ? 262 : 225, Salvo.d.gemas.length + ' DE ' + NIVEIS.length * 3 + ' GEMAS     ' + milhar(Salvo.pontos()) + ' PONTOS', 16, AZUL);
        t(330, 'DE VOLTA PRA CASA 2', 24, OURO); t(370, 'PERDIDO NO ESPAÇO', 24, PERIGO); const e = t(430, 'EM BREVE', 16); this.tweens.add({ targets: e, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 }); Som.vitoria();
      }],
    ];
  }
  nave(x, y, pecas) { const n = criarNave(this, x, y, pecas, 4); n.zib = this.add.image(0, -27, 't', S.parado).setVisible(false); n.addAt(n.zib, 0); this.palco.add(n); return n; }
  floresta() {
    for (let x = 0; x < 16; x++) if (x % 3 !== 1) { const h = (x * 7) % 3; for (let j = 0; j <= h; j++) this.im(x * 64, 292 - j * 64, 35, 0x16294b); this.im(x * 64, 292 - (h + 1) * 64, 15 - x % 2, 0x16294b); }
    this.chao(356, 115, 0x9df0b0, 0x17404a); [60, 190, 720, 860].forEach((x, i) => this.im(x, 292, [18, 54, 17, 38][i], 0x5cc79c));
  }
  proximo() {
    this.n++; if (this.n >= this.quadros.length) return this.sair();
    const [cor, pt, monta] = this.quadros[this.n], t = tr(pt); this.motor = null; if (this.fumo) { this.fumo.remove(); this.fumo = null; }
    this.tweens.killTweensOf(this.palco.getAll()); this.palco.removeAll(true); this.time.removeAllEvents(); this.cameras.main.setBackgroundColor(cor); monta();
    if (this.n) this.cameras.main.fadeIn(250);
    let i = 0; this.fala.setText(''); this.completo = t;
    this.letras = this.time.addEvent({ delay: 32, repeat: Math.max(0, t.length - 1), callback: () => { this.fala.setText(t.slice(0, ++i)); if (i % 3 === 0) Som.letra(); } });
    if (t) this.auto = this.time.delayedCall(6000, () => this.proximo()); // o quadro do FIM espera a pessoa
  }
  adiantar() { if (this.saindo) return; if (this.fala.text !== this.completo) { this.letras.remove(); this.fala.setText(this.completo); } else this.proximo(); }
  sair() { if (this.saindo) return; this.saindo = true; transicao(this, false, () => { Som.zona = 0; this.sonho === undefined ? this.scene.start('Fase', { comecar: !this.final }) : this.scene.start('Sonho', { nivel: this.sonho }); }); }
  update() { if (this.motor) for (const s of [-1, 1]) { const p = new Phaser.Math.Vector2(s * 18, 37).rotate(this.motor.rotation); this.fumaca.explode(1, this.motor.x + p.x * this.motor.scaleX, this.motor.y + p.y * this.motor.scaleX); } }
}
