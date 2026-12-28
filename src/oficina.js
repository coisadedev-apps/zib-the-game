// Oficina do robô: troca moedas e gemas por peças da nave.
// O que o robô diz quando o Zib acorda da fase bônus de cada nível.
const PIADAS = [
  'Um amigo se perdeu na floresta uma vez e teve o mesmo sonho... Ele nunca mais voltou.',
  'Dizem que andar em cavernas causa esses pesadelos.',
  'Entra na fábrica, quase morre e dorme no trabalho. Enfim, um CLT.',
  'Era pra você encontrar o navegador, Zib, e não dormir na plataforma.',
];
class Oficina extends Phaser.Scene {
  constructor() { super('Oficina'); }
  init(d) { this.volta = d && d.volta; this.primeira = d && d.primeira; this.acordou = d && d.acordou; } // depois do Continue, já vem com a fase perdida escolhida
  im(x, y, i, tint, e = 4) { return this.add.image(x, y, 't', i).setTint(tint).setScale(e); }

  create() {
    Som.zona = 4; this.ocupado = false; this.input.setDefaultCursor('default');
    const zn = ZONAS[2], cam = this.cameras.main; cam.setBackgroundColor(0x1d0d18);
    if (cam.postFX) { cam.postFX.addBloom(0xffffff, 1, 1, 1, 0.9, 4); cam.postFX.addColorMatrix().brightness(1.45); cam.postFX.addVignette(0.5, 0.5, 0.95, 0.3); }
    // cenário
    ventilador(this, 96, 90, 4, zn.longe); const pas = ventilador(this, 420, 60, 4, zn.longe)[1]; this.tweens.add({ targets: pas, rotation: Math.PI * 2, duration: 2600, repeat: -1 }); // um parado, um girando
    for (let j = 0; j < 4; j++) this.im(250, 20 + j * 64, 23, zn.perto); this.im(250, 276, 6, zn.perto).setVisible(false);
    for (const x of [32, 480]) for (const y of [332, 268]) this.im(x, y, 225, zn.perto);
    for (let x = 0; x < 16; x++) { this.im(x * 64, 460, S.cheio, zn.massa).setScale(4, 12); this.im(x * 64, 396, 191, zn.linha); }
    this.im(116, 332, 180, zn.deco); this.im(396, 332, 182, zn.deco); [180, 244, 308, 340].forEach(x => this.im(x, 332, 181, zn.deco));
    this.faiscas = this.add.particles(0, 0, 't', { frame: 'px', emitting: false, speed: { min: 80, max: 380 }, gravityY: 700, lifespan: { min: 300, max: 900 }, scale: { start: 5, end: 0 }, tint: [OURO, BRANCO, LARANJA] }).setDepth(9);

    this.nave = criarNave(this, 256, 180, Salvo.d.pecas, 4, true);
    this.tweens.add({ targets: this.nave, y: 174, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.robo = this.im(490, 332, 360, OURO).setFlipX(true); this.zib = this.im(40, 332, S.parado, BRANCO); texto(this, 40, 288, 'x' + Salvo.d.vidas, 16).setOrigin(0.5);
    this.time.addEvent({ delay: 170, loop: true, callback: () => this.robo.setFrame(360 + (Math.floor(this.time.now / 170) % 4)) });
    this.time.addEvent({ delay: 500, loop: true, callback: () => this.faiscas.explode(4, 256 + Phaser.Math.Between(-90, 90), 200) });

    // painel
    this.add.image(752, 227, 't', S.cheio).setTint(0x12080f).setDisplaySize(392, 430).setAlpha(0.95);
    texto(this, 572, 32, 'OFICINA', 16, zn.linha);
    this.im(740, 40, S.moeda[0], OURO, 2); this.tMoedas = texto(this, 762, 32, '', 16, OURO);
    this.im(850, 40, S.gema, AZUL, 2); this.tGemas = texto(this, 872, 32, '', 16, AZUL);
    this.linhas = [...PECAS, null].map((p, i) => {
      const y = p ? 78 + i * 45 : 388, h = p ? 42 : 100, fundo = this.add.image(752, y, 't', S.cheio).setTint(zn.perto).setDisplaySize(376, h).setAlpha(0);
      if (!p) { // escolha de fase: um quadradinho por nível e, no fim, a decolagem
        texto(this, 752, 347, 'ESCOLHA A FASE', 8, BRANCO).setOrigin(0.5);
        const fases = [...NIVEIS, null].map((f, n) => { const x = 752 + (n - NIVEIS.length / 2) * 42; return { q: this.im(x, 369, S.cheio, 0x9df0b0, 2), t: f ? texto(this, x + 1, 369, n + 1, 16).setOrigin(0.5) : this.im(x, 369, 94, BRANCO, 1.5) }; });
        const setas = [this.im(588, y, 92, 0x9df0b0, 2), this.im(916, y, 93, 0x9df0b0, 2)]; setas.forEach((o, n) => this.tweens.add({ targets: o, x: o.x + (n ? 5 : -5), duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
        return { fundo, y, h, fases, setas, nivel: texto(this, 752, 394, '', 16, OURO).setOrigin(0.5), nome: texto(this, 752, 415, '', 16, 0x9df0b0).setOrigin(0.5), recorde: texto(this, 752, 430, '', 8, OURO).setOrigin(0.5) };
      }
      const l = { fundo, y, h, p, icone: this.im(592, y, p.icone, BRANCO, 2).setFlipY(p.id === 'propulsor') };
      l.nome = texto(this, 622, y - 17, p.nome, 16); l.faz = texto(this, 622, y + 6, p.faz, 8, CINZA); l.preco = texto(this, 930, y - 6, '', 8).setOrigin(1, 0);
      return l;
    });
    this.input.keyboard.on('keydown-M', () => Som.alternar());
    this.fala = texto(this, 40, 452, '', 16).setWordWrapWidth(880);
    this.destino = this.volta === undefined ? Math.min(Salvo.d.nivel, NIVEIS.length) : this.volta; while (this.destino && this.trava(this.destino)) this.destino--;
    this.pintar();
    const irPara = n => {
      if (this.ocupado || n < 0 || n === this.destino) return;
      const t = this.trava(n); if (t) { Som.bloco(); return this.dizer(t); }
      this.destino = n; Som.passar(); this.pintar();
    };
    const jogar = this.linhas.length - 1, livre = PECAS.findIndex(p => this.estado(p) === 'livre'), inicio = livre < 0 ? jogar : livre; // começa no que dá para comprar ou, sem nada, na escolha de fase
    this.menu = menu(this, this.linhas.map(l => ({ x: 752, y: l.y, w: 376, h: l.h, lados: !l.p, clique: l.fases && (q => { const n = l.fases.findIndex(f => Math.abs(q.x - f.q.x) < 21 && Math.abs(q.y - f.q.y) < 18); if (n >= 0) irPara(n); return n >= 0; }) })), i => this.linhas.forEach((l, n) => l.fundo.setAlpha(n === i ? 1 : l.p ? 0 : 0.4)), i => this.escolher(this.linhas[i]), (i, d) => { if (!this.linhas[i].p) irPara(this.destino + d); }, inicio);
    this.dizer(this.acordou !== undefined ? 'Robô: ' + PIADAS[this.acordou] : this.volta === undefined ? this.saudacao() : this.primeira ? 'Robô: Consertei você. Mais ' + VIDAS + ' vidas. Se der, monte alguma coisa antes de voltar.' : 'Robô: Consertei você. De novo.');
    const titulo = () => { if (this.ocupado) return; this.ocupado = true; this.menu.desligar(); Som.passar(); transicao(this, false, () => this.scene.start('Fase', { comecar: false })); };
    this.input.keyboard.on('keydown-ESC', titulo); if (this.input.gamepad) this.input.gamepad.on('down', (p, b) => { if (b.index === 1) titulo(); });
    texto(this, 20, 16, 'ESC: MENU INICIAL', 8, CINZA).setInteractive({ useHandCursor: true }).on('pointerdown', titulo);
    transicao(this, true);
  }

  // Por que ainda não dá para ir ao nível n (ou nada, se der).
  trava(n) {
    if (n > NIVEIS.length) return 'Robô: Depois disso, só o espaço.';
    if (n > Salvo.d.nivel) return 'Robô: Termine o nível ' + n + ' primeiro.';
    if (n === 1 && !Salvo.tem('propulsor')) return 'Robô: Na caverna tem parede alta. Sem o propulsor você não passa.';
    if (n === NIVEIS.length && !['propulsor', 'escudo', 'canhao', 'navegador'].every(p => Salvo.tem(p))) return 'Robô: Calma! Para decolar, falta montar peça.';
    return '';
  }
  saudacao() {
    const falta = p => p.preco - Salvo.d.banco, [prop, , , esc, can, nav] = PECAS;
    if (Salvo.d.nivel < 1) return 'Robô: Sua nave se espalhou toda. Ache o propulsor na floresta e traga aqui.';
    for (const [p, livre] of [[prop, 'E em você também.'], [esc, 'E você ganha uma bolha.'], [can, 'Aí nada segura o seu tiro.'], [nav, 'Aí é só decolar.']]) if (!Salvo.tem(p.id) && this.estado(p) !== 'trancada')
      return falta(p) > 0 ? `Robô: Boa, você achou o ${p.nome.toLowerCase()}! Montar custa ${p.preco} moedas. Faltam ${falta(p)}.` : `Robô: Boa, você achou o ${p.nome.toLowerCase()}! Por ${p.preco} moedas eu monto na nave. ${livre}`;
    if (Salvo.gemasLivres() >= 3 && !(Salvo.tem('turbo') && Salvo.tem('farol'))) return 'Robô: Três gemas! Isso é tecnologia boa. Escolha uma melhoria.';
    if (!Salvo.tem('escudo')) return 'Robô: O escudo caiu na caverna. Lá é escuro: a lanterna segue a sua mira.';
    if (!Salvo.tem('canhao')) return 'Robô: O canhão caiu na fábrica. Lá a luz vive caindo: o farol ajuda. E use a bolha para devolver os tiros.';
    if (!Salvo.tem('navegador')) return 'Robô: Só falta o navegador. Está na base de lançamento, com um guardião enorme em cima. Boa sorte.';
    return 'Robô: Nave completa! Escolha DECOLAR quando quiser. Não estou chorando, é óleo.';
  }

  // comprada, livre, cara (falta dinheiro) ou trancada
  estado(p) {
    if (Salvo.tem(p.id)) return 'comprada';
    if (Salvo.d.nivel < p.nivel || (p.precisa && !Salvo.tem(p.precisa))) return 'trancada';
    return (p.moeda === 'gemas' ? Salvo.gemasLivres() : Salvo.d.banco) >= p.preco ? 'livre' : 'cara';
  }
  pintar() {
    this.tMoedas.setText(Salvo.d.banco); this.tGemas.setText(Salvo.gemasLivres());
    const ir = this.linhas[this.linhas.length - 1], voa = this.destino === NIVEIS.length; ir.nivel.setText(voa ? 'DECOLAR!' : 'JOGAR NÍVEL ' + (this.destino + 1)); ir.nome.setText(voa ? 'DE VOLTA PRA CASA' : NIVEIS[this.destino].nome);
    ir.fases.forEach((f, n) => { const aqui = n === this.destino, livre = !this.trava(n); f.q.setTint(aqui ? 0x9df0b0 : 0x12080f).setAlpha(livre ? 1 : 0.4); f.t.setTint(aqui ? 0x12080f : BRANCO).setAlpha(livre ? 1 : 0.3); });
    ir.setas[0].setAlpha(this.destino > 0 ? 1 : 0.2); ir.setas[1].setAlpha(this.trava(this.destino + 1) ? 0.2 : 1);
    const r = Salvo.d.recordes[this.destino]; ir.recorde.setText(r ? 'RECORDE: ' + milhar(r) : '');
    for (const l of this.linhas) if (l.p) {
      const e = this.estado(l.p), a = e === 'trancada' ? 0.35 : 1; [l.icone, l.nome, l.faz].forEach(o => o.setAlpha(a)); l.nome.setColor(e === 'comprada' ? '#9df0b0' : '#ffffff');
      l.preco.setText(e === 'comprada' ? 'MONTADO' : Salvo.d.nivel < l.p.nivel ? 'NÍVEL ' + l.p.nivel : e === 'trancada' ? 'PRECISA DO\nPROPULSOR' : l.p.preco + (l.p.moeda === 'gemas' ? ' GEMAS' : ' MOEDAS'))
        .setAlign('right').setColor(e === 'comprada' ? '#9df0b0' : e === 'livre' ? '#ffd84a' : e === 'cara' ? '#ff5577' : '#8a94b8');
    }
  }
  dizer(t) {
    if (this.letras) this.letras.remove(); let i = 0; t = tr(t); this.fala.setText('');
    this.letras = this.time.addEvent({ delay: 22, repeat: t.length - 1, callback: () => { this.fala.setText(t.slice(0, ++i)); if (i % 3 === 0) Som.letra(); } });
  }
  escolher(l) {
    if (this.ocupado) return;
    if (!l.p) { this.ocupado = true; this.menu.desligar(); Som.ponto(); return transicao(this, false, () => { if (this.destino < NIVEIS.length) this.scene.start('Fase', { comecar: true, nivel: this.destino }); else this.scene.start('Historia', { final: true }); }); }
    const e = this.estado(l.p), p = l.p;
    if (e !== 'livre') {
      Som.bloco(); this.tweens.add({ targets: l.nome, x: { from: 628, to: 622 }, duration: 200, ease: 'Bounce.out' });
      return this.dizer(e === 'comprada' ? 'Robô: Essa já está montada. Ficou linda, eu que fiz.' : Salvo.d.nivel < p.nivel ? 'Robô: Isso ainda não chegou aqui. Você vai achar no nível ' + p.nivel + '.' : e === 'trancada' ? 'Robô: Primeiro o propulsor, depois o turbo.' : p.moeda === 'gemas' ? (Salvo.dif === 3 ? 'Robô: Isso custa 3 gemas. Desconfie das paredes que brilham.' : 'Robô: Isso custa 3 gemas. Procure nos lugares altos.') : 'Robô: Faltam ' + (p.preco - Salvo.d.banco) + ' moedas. Eu não vendo fiado.');
    }
    this.ocupado = true;
    if (p.moeda === 'gemas') Salvo.d.gastas += p.preco; else Salvo.d.banco -= p.preco;
    Salvo.d.pecas.push(p.id); Salvo.gravar(); // grava antes da animação: fechar o jogo agora não perde a compra
    const n = Math.min(p.preco, 12), spr = p.moeda === 'gemas' ? S.gema : S.moeda[0];
    for (let i = 0; i < n; i++) {
      const m = this.im(740, 40, spr, p.moeda === 'gemas' ? AZUL : OURO, 2).setDepth(8);
      this.tweens.add({ targets: m, x: this.robo.x, y: this.robo.y, delay: i * 55, duration: 380, ease: 'Quad.in', onComplete: () => { m.destroy(); Som.moeda(i); } });
    }
    this.pintar(); this.time.delayedCall(n * 55 + 450, () => this.montar(p));
  }
  montar(p) {
    const alvo = this.nave.partes[p.id] || this.nave.partes[p.id === 'farol' ? 'cabine' : 'propulsor'];
    alvo.forEach((o, i) => { const y = o.y; o.setAlpha(1).setY(y + 60); this.tweens.add({ targets: o, y, duration: 420, delay: i * 120, ease: 'Back.in', onComplete: () => {
      this.faiscas.explode(40, this.nave.x + o.x * 4, this.nave.y + o.y * 4); this.cameras.main.shake(180, 0.012); Som.pisao();
      if (i === alvo.length - 1) this.festa(p);
    } }); });
  }
  festa(p) {
    this.cameras.main.flash(180, 255, 255, 255); Som.vitoria(); this.dizer('Robô: ' + { propulsor: 'Pronto! Aperte o pulo de novo no ar. ' + (Salvo.dif === 3 ? 'E desconfie das paredes que brilham.' : 'Tem gemas lá no alto da floresta.'), turbo: 'Turbo ligado! Segure o pulo na queda para planar.', farol: 'Farol instalado! Agora o escuro que tenha medo de você.', escudo: 'Escudo no lugar! Um coração a mais. Segure o botão direito, C ou L2 para ligar a bolha.', canhao: 'Canhão montado! Seu tiro agora atravessa inimigos e quebra até casca fechada.', navegador: 'Navegador ligado! Ele aponta o que falta pegar nas fases. E o caminho de casa.' }[p.id]);
    this.zib.setFrame(S.pula); this.tweens.add({ targets: this.zib, y: 230, duration: 280, yoyo: true, repeat: 2, ease: 'Quad.out', onComplete: () => { this.zib.setFrame(S.parado); this.ocupado = false; if (p.id === 'propulsor' && Salvo.d.nivel > 0) this.destino = 1; if (p.id === 'navegador' && !this.trava(NIVEIS.length)) this.destino = NIVEIS.length; this.pintar(); if (!PECAS.some(q => this.estado(q) === 'livre')) this.menu.ir(this.linhas.length - 1); } }); // nada mais para comprar: o cursor vai para a escolha de fase
  }
}
