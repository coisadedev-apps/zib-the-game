// Placar, título, fim e botões de toque.
class Tela extends Phaser.Scene {
  constructor(nome = 'Tela') { super(nome); }
  txt(x, y, s, tam, c = '#ffffff') { return this.add.text(x, y, s, { fontFamily: 'Pixel', fontSize: tam + 'px', color: c, align: 'center', lineSpacing: 12 }); }
  img(x, y, i, tint, e = 3) { return this.add.image(x, y, 't', i).setTint(tint).setScale(e); }

  create() {
    const f = this.f = this.scene.get('Fase');
    this.hud = this.add.container(0, 0).setAlpha(0);
    this.coracoes = Array.from({ length: f.vidaMax }, (_, i) => this.img(40 + i * 48, 40, S.coracao, PERIGO));
    this.icMoeda = this.img(W - 150, 40, S.moeda[0], OURO); this.nMoeda = this.txt(W - 118, 29, '0', 24, '#ffd84a');
    this.icGemas = [0, 1, 2].map(i => this.img(W - 380 + i * 48, 40, S.gema, AZUL).setAlpha(0.25));
    this.icChave = this.img(W - 210, 40, f.peca.icone, NAVE[f.peca.id][0]).setFlipY(f.peca.id === 'propulsor').setAlpha(f.temChave ? 1 : 0.2);
    this.icArma = this.img(W - 440, 40, S.arma, AZUL).setAlpha(f.armado ? 1 : 0.2);
    this.nPontos = this.txt(355, 29, '000000', 24).setOrigin(0.5, 0);
    this.nVidas = this.txt(W - 118, 78, 'x' + Salvo.d.vidas, 16); this.icVidas = this.img(W - 150, 84, S.parado, BRANCO, 2);
    this.hud.add([this.nVidas, this.icVidas, this.nPontos, ...this.coracoes, this.icArma, this.icMoeda, this.nMoeda, ...this.icGemas, this.icChave]);
    const codigo = [Salvo.teste && 'TESTE: NÃO SALVA', Salvo.infinito && 'VIDA INFINITA'].filter(Boolean).join('   '); if (codigo) this.hud.add(this.txt(W / 2, H - 16, codigo, 8, '#ff5577').setOrigin(0.5));
    if (Salvo.tem('escudo')) { // carga da bolha
      this.barra = this.img(66, 86, S.cheio, VIOLETA, 1).setOrigin(0, 0.5);
      this.hud.add([this.img(40, 86, 228, VIOLETA, 2), this.img(66, 86, S.cheio, VIOLETA, 1).setOrigin(0, 0.5).setDisplaySize(118, 10).setAlpha(0.2), this.barra]);
    }
    this.icGemas.forEach((g, i) => g.setAlpha(i < f.gemas ? 1 : 0.25));
    const pulsa = o => { this.tweens.killTweensOf(o); o.setScale(4.2); this.tweens.add({ targets: o, scale: 3, duration: 260, ease: 'Back.out' }); };
    const placar = q => {
      if (q === 'vidas') { this.nVidas.setText('x' + Salvo.d.vidas); this.tweens.add({ targets: [this.nVidas, this.icVidas], alpha: 0.2, duration: 110, yoyo: true, repeat: 3 }); }
      if (q === 'pontos' || q === 'moeda') this.nPontos.setText(String(f.placar).padStart(6, '0'));
      if (q === 'pontos') { this.tweens.killTweensOf(this.nPontos); this.nPontos.setScale(1.25); this.tweens.add({ targets: this.nPontos, scale: 1, duration: 220 }); }
      if (q === 'moeda') { this.nMoeda.setText(f.moedas); pulsa(this.icMoeda); }
      if (q === 'gema') { const g = this.icGemas[f.gemas - 1]; g.setAlpha(1); pulsa(g); }
      if (q === 'trinca') this.icGemas.forEach((g, i) => this.time.delayedCall(i * 110, () => { g.setTint(BRANCO); pulsa(g); this.time.delayedCall(500, () => g.setTint(AZUL)); }));
      if (q === 'chave') { this.icChave.setAlpha(1); pulsa(this.icChave); }
      if (q === 'arma') { this.icArma.setAlpha(1); pulsa(this.icArma); }
      if (q === 'vida') this.coracoes.forEach((c, i) => { const tem = i < f.vida; if (tem !== (c.frame.name === S.coracao)) pulsa(c); c.setFrame(tem ? S.coracao : S.coracaoVazio).setAlpha(tem ? 1 : 0.35); });
    };
    const abertura = () => {
      const c = '#' + f.zn.linha.toString(16), a = this.txt(W / 2, 150, f.nivel.nome, 40, c).setOrigin(0.5), b = this.txt(W / 2, 108, 'NÍVEL ' + (NIVEL + 1) + (Salvo.dif ? '  ' + dif().nome : ''), 16, dif().cor).setOrigin(0.5);
      const t = [a, b, ...(Salvo.tem('escudo') ? [this.txt(W / 2, 205, 'SEGURE O BOTÃO DIREITO, C OU L2: ESCUDO', 16, '#b99aff').setOrigin(0.5)] : [])].map(o => o.setAlpha(0));
      this.tweens.chain({ targets: t, tweens: [{ alpha: 1, y: '-=20', duration: 350 }, { alpha: 0, y: '-=20', delay: 1300, duration: 400, onComplete: () => t.forEach(o => o.destroy()) }] });
    };
    const fim = c => this.final(c), acabou = () => this.continuar();
    const mudo = m => { const t = this.txt(W / 2, H - 40, m ? 'SOM DESLIGADO' : 'SOM LIGADO', 16).setOrigin(0.5); this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 400, onComplete: () => t.destroy() }); };
    // barra do guardião: recebe a fração de vida, ou nada para sumir
    const barra = [this.txt(W / 2, H - 58, 'GUARDIÃO', 16, '#ff5577').setOrigin(0.5), this.img(W / 2 - 250, H - 32, S.cheio, PERIGO, 1).setOrigin(0, 0.5).setDisplaySize(500, 14).setAlpha(0.2), this.img(W / 2 - 250, H - 32, S.cheio, PERIGO, 1).setOrigin(0, 0.5)].map(o => o.setVisible(false));
    const chefe = v => { barra.forEach(o => o.setVisible(v !== null)); barra[2].setDisplaySize(500 * v, 14); };
    const evs = { placar, fim, acabou, mudo, chefe };
    for (const k in evs) f.events.on(k, evs[k]);
    this.events.once('shutdown', () => { for (const k in evs) f.events.off(k, evs[k]); });
    const pausa = () => this.pausar(); for (const e of ['blur', 'hidden']) this.game.events.on(e, pausa); this.events.once('shutdown', () => { for (const e of ['blur', 'hidden']) this.game.events.off(e, pausa); });
    this.input.keyboard.on('keydown-ESC', pausa); this.input.keyboard.on('keydown-P', pausa); if (this.input.gamepad) { this.input.gamepad.on('down', (p, b) => { if (b.index === 9) pausa(); }); this.input.gamepad.on('disconnected', pausa); }
    this.abertura = abertura;
    this.toques();
    if (f.comecar) this.iniciar(); else this.titulo();
  }

  // livre = false enquanto está pausado: também evita pausar duas vezes no mesmo quadro
  pausar() {
    const f = this.f; if (!f.livre || f.fim || f.morto) return; f.livre = false; for (const k in f.toque) f.toque[k] = false;
    this.scene.launch('Pausa', { zona: Som.zona }); Som.zona = -1; this.scene.pause('Fase'); this.scene.pause();
  }

  update(_, dt) {
    const f = this.f; if (f.livre) { // o placar fica transparente quando algo importante passa atrás dele
      const c = f.cameras.main.worldView, atras = o => o.active && o.y < c.y + 40 && o.y > c.y - 20 && o.x > c.x && o.x < c.right;
      const tapa = atras(f.jog) || f.bichos.getChildren().some(o => o.body.enable && atras(o)) || f.balas.getChildren().some(atras) || f.itens.getChildren().some(o => o.tipo !== 'o' && atras(o));
      this.hud.alpha += ((tapa ? 0.35 : 1) - this.hud.alpha) * (1 - Math.exp(-8 * dt / 1000));
    }
    if (this.barra) this.barra.setDisplaySize(118 * this.f.carga / BOLHA.dura, 10).setAlpha(this.f.bolha || this.f.carga >= BOLHA.minimo ? 1 : 0.45);
  }

  esperar(acao) { // espaço, Enter, clique, toque ou botão do controle
    let foi = false; const vai = ev => { if (foi || (ev && ev.repeat)) return; foi = true; // tecla que já vinha apertada não vale
      Som.ligar(); acao(); };
    this.input.keyboard.on('keydown-SPACE', vai); this.input.keyboard.on('keydown-ENTER', vai); this.input.once('pointerdown', () => vai());
    if (this.input.gamepad) this.input.gamepad.once('down', () => vai());
  }

  iniciar() {
    this.tweens.add({ targets: this.hud, alpha: 1, duration: 400 }); this.abertura(); this.f.t0 = this.f.agora;
    this.time.delayedCall(150, () => { this.f.livre = true; });
  }

  titulo() {
    this.lendo = false; if (Salvo.teste) Salvo.ler(); // voltou ao título: vale o progresso de verdade
    let digitado = ''; const limpo = t => t.normalize('NFD').replace(/[^a-z0-9]/gi, '').toUpperCase();
    const meio = () => { if (!TESTE) return false; const r = digitado.split('FASE'); return digitado.endsWith('SONHO') || (r.length > 1 && NIVEIS.some(f => limpo(f.nome).startsWith(r[r.length - 1]))); }; // no meio de "fase: nome", espaço e M são só letras
    // cenário próprio e vazio no meio: a fase atrás do menu atrapalhava a leitura
    const chao = 456, rnd = new Phaser.Math.RandomDataGenerator(['titulo']);
    this.img(W / 2, H / 2, S.cheio, 0x0a1230, 1).setDisplaySize(W, H);
    for (let i = 0; i < 46; i++) { // estrelas só dos lados e no alto, longe das letras
      const x = rnd.between(8, W - 8), y = rnd.between(8, chao - 60); if (x > 200 && x < W - 200 && y > 40) continue;
      const e = this.img(x, y, S.cheio, 0xbfe0ff, 1).setDisplaySize(3, 3).setAlpha(rnd.realInRange(0.25, 0.8));
      if (i % 3 === 0) this.tweens.add({ targets: e, alpha: 0.1, duration: rnd.between(900, 2200), yoyo: true, repeat: -1 });
    }
    this.img(W / 2, (chao + H) / 2, S.cheio, 0x143c4c, 1).setDisplaySize(W, H - chao); this.img(W / 2, chao + 3, S.cheio, 0x7dffc4, 1).setDisplaySize(W, 6);
    this.txt(W / 2, 106, 'ZIB', 96, '#2f7a6a').setOrigin(0.5); this.txt(W / 2, 96, 'ZIB', 96).setOrigin(0.5);
    this.txt(W / 2, 180, 'DE VOLTA PRA CASA', 24, '#ffd84a').setOrigin(0.5);
    const n = criarNave(this, 135, 290, PECAS.map(p => p.id), 2.4).setAngle(-8); this.tweens.add({ targets: n, y: 310, angle: 5, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const z = this.img(W - 135, chao - 40, S.parado, BRANCO, 5);
    this.tweens.add({ targets: z, y: chao - 74, duration: 330, yoyo: true, repeat: -1, ease: 'Quad.out', onYoyo: () => z.setFrame(S.pula), onRepeat: () => z.setFrame(S.parado) });

    // idioma no canto. Tecla L, clique ou o botão View (8) do joystick
    const idioma = () => { if (this.lendo) return; Idioma.trocar(); Som.ligar(); Som.passar(); this.scene.restart(); };
    this.txt(W - 20, 20, 'L: ' + Idioma.atual.nome, 16, '#8a94b8').setOrigin(1, 0).setInteractive({ useHandCursor: true }).on('pointerdown', idioma);
    if (this.input.gamepad) this.input.gamepad.on('down', (p, b) => { if (b.index === 8) idioma(); });

    // jogar, dificuldade (com setas dos lados), novo jogo e, depois de vencer o Hardcore, o parceiro. Cada dificuldade guarda o seu progresso.
    const ys = Parceiro.livre ? [240, 284, 328, 372, 416] : [250, 302, 354, 406], ajuda = ys.length - 1, par = Parceiro.livre ? 3 : -1, dosLados = n => n === 1 || n === par; let certeza = 0, linha = 0;
    const ts = ys.map(y => this.txt(W / 2, y, '', 24).setOrigin(0.5)), rodape = this.txt(W / 2, 502, '', 16, '#d5f5ea').setOrigin(0.5), seta = this.img(0, 0, 93, OURO, 2);
    const lados = [1, par].filter(n => n > 0).map(n => [n, [92, 93].map(i => this.img(0, ys[n], i, BRANCO, 2))]);
    const pintar = () => {
      ts[0].setText(Salvo.d.comecou ? 'CONTINUAR' : 'COMEÇAR'); ts[1].setText(dif().nome); ts[2].setText(certeza ? 'APAGAR O PROGRESSO?' : 'NOVO JOGO').setAlpha(Salvo.d.comecou ? 1 : 0.25); ts[ajuda].setText('INSTRUÇÕES'); if (par > 0) ts[par].setText(PARCEIROS[Parceiro.modo].nome);
      ts.forEach((t, n) => t.setColor(n === 1 ? dif().cor : n === linha ? '#ffd84a' : '#ffffff'));
      // uma linha de ajuda só, no chão, sobre a opção escolhida
      rodape.setText(linha === 0 ? (Salvo.d.comecou ? `${Math.min(Salvo.d.nivel, NIVEIS.length)} DE ${NIVEIS.length} NÍVEIS   ${Salvo.d.gemas.length} DE ${NIVEIS.length * 3} GEMAS   ${milhar(Salvo.pontos())} PONTOS` : 'UMA NOVA AVENTURA') : linha === 1 ? dif().faz : linha === par ? PARCEIROS[Parceiro.modo].faz : linha === ajuda ? 'CONTROLES E CRÉDITOS' : Salvo.d.comecou ? 'APAGA O PROGRESSO DESTA DIFICULDADE' : '');
      for (const [n, par] of lados) par.forEach((o, k) => o.setX(W / 2 + (k ? 1 : -1) * (ts[n].width / 2 + 30)).setAlpha(linha === n ? 1 : 0.4));
      seta.setPosition(W / 2 - ts[linha].width / 2 - (dosLados(linha) ? 74 : 34), ys[linha]);
    };
    const sair = cena => { m.desligar(); this.lendo = true; Som.ponto(); transicao(this, false, () => { this.scene.stop('Fase'); this.scene.start(cena, {}); }); }; // {} apaga os dados da vez anterior: sem isso, um jogo novo repetia o final
    const trocar = d => {
      if (linha === par) Parceiro.mudar((Parceiro.modo + d + 3) % 3); else if (linha !== 1) return; else Salvo.mudarDif((Salvo.dif + d + DIFS.length) % DIFS.length);
      Som.passar(); pintar();
    };
    const comecar = () => { Salvo.zerar(); Salvo.d.comecou = true; Salvo.gravar(); sair('Historia'); };
    const m = menu(this, ys.map((y, i) => ({ x: W / 2, y, w: 560, h: 42, lados: dosLados(i) })), i => { if (i !== linha) certeza = false; linha = i; pintar(); }, i => {
      if (meio()) { digitado += ' '; return; }
      if (dosLados(i)) return trocar(1);
      if (i === ajuda) { m.desligar(); this.lendo = true; Som.passar(); return this.instrucoes(() => { this.lendo = false; m.ligar(); }); }
      if (i === 0) return Salvo.d.comecou ? sair('Oficina') : comecar();
      if (!Salvo.d.comecou || !certeza) { certeza = Salvo.d.comecou ? Date.now() : 0; pintar(); return Som.bloco(); }
      if (Date.now() - certeza < 600) return; // duplo clique não confirma
      comecar();
    }, (i, d) => trocar(d), 0, false);
    // SONHO e o número do nível mostra a fase bônus dele, também sem salvar
    // códigos digitados no título (sem acento, espaço ou dois-pontos também vale):
    // ROBO libera o robô; ZERAR apaga tudo; INFINITO liga ou desliga a vida infinita; FASE e o nome ou o número começa direto nela
    this.input.keyboard.on('keydown', ev => {
      if (!ev.key || ev.key.length > 1 || !m) return; digitado = (digitado.trim() === digitado ? digitado : digitado.slice(0, -1)) + limpo(ev.key); digitado = digitado.slice(-40); this.f.digitando = meio();
      if (limpo(ev.key) === 'L' && !ev.repeat && !this.f.digitando) return idioma();
      const veio = c => digitado.endsWith(c) && ((digitado = ''), true);
      if (!Parceiro.livre && veio('ROBO')) { Som.ligar(); Parceiro.liberar(); Som.trinca(); this.scene.restart(); }
      if (!TESTE) return; // na versão da loja só o ROBO existe
      const n = NIVEIS.findIndex((f, k) => ['FASE' + (k + 1), 'FASE' + limpo(f.nome)].some(veio));
      const s = n < 0 ? NIVEIS.findIndex((_, k) => veio('SONHO' + (k + 1))) : -1;
      if (n >= 0 || s >= 0) {
        const d = Salvo.d; Salvo.teste = true; // completa o progresso com o que a fase exige, só na memória
        Object.assign(d, { comecou: true, nivel: Math.max(d.nivel, n, s + 1), arma: d.arma || n > 0 || s >= 0, vidas: VIDAS, pecas: [...new Set([...d.pecas, ...PECAS.filter(p => p.moeda === 'moedas' && p.nivel <= Math.max(n, s)).map(p => p.id)])] });
        m.desligar(); Som.ligar(); Som.chave(); return transicao(this, false, () => { if (n >= 0) return this.scene.start('Fase', { comecar: true, nivel: n }); this.scene.stop('Fase'); this.scene.start('Historia', { sonho: s }); });
      }
      if (veio('INFINITO')) { Som.ligar(); Salvo.infinito = !Salvo.infinito; Som.trinca(); this.scene.restart(); }
      if (!veio('ZERAR')) return;
      try { Object.keys(localStorage).filter(k => k.startsWith('zib:')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* sem armazenamento */ }
      Salvo.dif = 0; Salvo.ler(); Parceiro.livre = false; Parceiro.modo = 0; m.desligar(); Som.bloco(); this.scene.start('Fase', { comecar: false });
    });
    if (Salvo.infinito) this.txt(W / 2, 20, 'VIDA INFINITA LIGADA', 8, '#ff5577').setOrigin(0.5);
  }

  instrucoes(depois) {
    const os = [this.add.image(W / 2, H / 2, 't', S.cheio).setTint(0x0a1428).setDisplaySize(W, H), this.txt(W / 2, 56, 'INSTRUÇÕES', 32, '#ffd84a').setOrigin(0.5)];
    const linha = (y, cols, tam, cores) => cols.forEach((t, i) => os.push(this.txt([70, 270, 610][i], y, t, tam, cores[i]).setOrigin(0, 0.5)));
    linha(110, ['', 'TECLADO E MOUSE', 'JOYSTICK'], 16, ['', '#7df0ff', '#7df0ff']);
    [['ANDAR', 'SETAS OU A/D', 'ANALÓGICO'], ['PULAR', 'ESPAÇO', 'A'], ['ATIRAR', 'CLIQUE OU X', 'X, B OU R2'], ['MIRAR', 'MOUSE', 'ANALÓGICO'], ['BOLHA', 'BOTÃO DIREITO OU C', 'L2'], ['SOM', 'M', ''], ['PAUSAR', 'ESC OU P', 'START'], ['TELA CHEIA', 'F11', '']].forEach((l, i) => linha(144 + i * 30, l, 16, ['#ffd84a', '#ffffff', '#ffffff']));
    os.push(this.txt(W / 2, 410, 'O TIRO E A BOLHA VOCÊ GANHA NO CAMINHO.\nPISAR NOS INIMIGOS TAMBÉM VALE PONTOS.', 16, '#9df0b0').setOrigin(0.5), this.txt(W / 2, 464, 'ARTE: KENNEY.NL (CC0)   FONTE: PRESS START 2P (OFL)   FEITO COM PHASER (MIT)', 8, '#5cc79c').setOrigin(0.5), this.txt(W / 2, 500, 'ESPAÇO: VOLTAR', 16, '#8a94b8').setOrigin(0.5)); os.forEach(o => o.setDepth(20));
    const fecha = () => { if (!os.length) return; os.splice(0).forEach(o => o.destroy()); Som.passar(); depois(); };
    this.input.keyboard.once('keydown-ESC', fecha); this.time.delayedCall(50, () => os.length && this.esperar(fecha)); // sem a espera, o clique que abre também fecha
  }

  // Acabaram as vidas: continuar pela oficina ou desistir e recomeçar o jogo só com os recordes.
  continuar() {
    const f = this.f; f.livre = false; this.scene.pause('Fase'); this.hud.setVisible(false); this.botoes.forEach(b => b.setVisible(false)); f.events.emit('chefe', null); this.img(W / 2, H / 2, S.cheio, 0x0a0f22, 1).setDisplaySize(W, H).setAlpha(0.9); Som.zona = -1;
    let primeira = true; try { primeira = !localStorage.getItem('zib:fim'); localStorage.setItem('zib:fim', '1'); } catch (e) { /* sem armazenamento */ } // a explicação só aparece no primeiro Game Over
    Som.derrota();
    Salvo.d.banco += f.moedas; Salvo.d.vidas = VIDAS; Salvo.gravar(); // fechar a página aqui vale como continuar
    this.txt(W / 2, 90, 'FIM DE JOGO', 48, '#ff5577').setOrigin(0.5);
    const z = this.img(W / 2, 190, S.apanha, BRANCO, 5).setAngle(90); this.tweens.add({ targets: z, angle: 82, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.txt(W / 2, 258, 'NÍVEL ' + (NIVEL + 1) + '   ' + milhar(f.placar) + ' PONTOS', 16, '#8a94b8').setOrigin(0.5);
    const ys = [325, 385], ts = ys.map(y => this.txt(W / 2, y, '', 32).setOrigin(0.5)), faz = this.txt(W / 2, 440, '', 16, '#8a94b8').setOrigin(0.5), seta = this.img(0, 0, 93, OURO, 2); let linha = 0, certeza = 0;
    const pintar = () => {
      ts[0].setText('CONTINUAR'); ts[1].setText(certeza ? 'PERDER TUDO?' : 'DESISTIR'); ts.forEach((t, n) => t.setColor(n === linha ? '#ffd84a' : '#ffffff')); seta.setPosition(W / 2 - ts[linha].width / 2 - 34, ys[linha]);
      if (primeira) faz.setText(linha ? 'VOLTA AO INÍCIO DO JOGO, SEM NADA.\nSÓ OS RECORDES FICAM.' : 'MAIS ' + VIDAS + ' VIDAS. PASSE NA OFICINA E\nRECOMECE ESTA FASE DO ZERO.');
    };
    this.time.delayedCall(700, () => { // espera um pouco, para o botão do pulo não escolher sozinho
      const m = menu(this, ys.map(y => ({ x: W / 2, y, w: 560, h: 52 })), i => { if (i !== linha) certeza = false; linha = i; pintar(); }, i => {
        if (i && !certeza) { certeza = Date.now(); pintar(); return Som.bloco(); }
        if (i && Date.now() - certeza < 600) return;
        m.desligar(); Som.ponto(); if (i) Salvo.zerar(); const volta = NIVEL;
        transicao(this, false, () => { if (i) return this.scene.start('Fase', { comecar: false }); this.scene.stop('Fase'); this.scene.start('Oficina', { volta, primeira }); });
      });
    });
  }

  final(c) {
    this.scene.pause('Fase'); this.hud.setVisible(false); this.botoes.forEach(b => b.setVisible(false)); const f = this.f, m = Math.floor(c.seg / 60), s = Math.floor(c.seg % 60).toString().padStart(2, '0');
    this.txt(W / 2, 80, c.perfeita ? 'NÍVEL ' + (NIVEL + 1) + ' PERFEITO!' : 'NÍVEL ' + (NIVEL + 1) + ' COMPLETO!', 40, c.perfeita ? '#7df0ff' : '#ffd84a').setOrigin(0.5);
    if (c.vida) this.txt(W / 2, 118, '+1 VIDA', 16, '#9df0b0').setOrigin(0.5);
    this.linhas = [[320, PERIGO, `${c.inimigosDe.join(' DE ')} INIMIGOS`, c.inimigos], [S.moeda[0], OURO, `${c.moedasDe.join(' DE ')} MOEDAS`, c.moedas], [S.gema, AZUL, `${f.gemas} DE 3 GEMAS`, c.gemas], [S.parado, BRANCO, `${f.mortes} QUEDA${f.mortes === 1 ? '' : 'S'}`, c.quedas], [73, 0x9df0b0, `TEMPO ${m}:${s}`, c.tempo]];
    const entra = (os, ms) => os.forEach(o => { const x = o.x; o.setAlpha(0).setX(x + 60); this.tweens.add({ targets: o, x, alpha: 1, delay: ms, duration: 260, ease: 'Back.out' }); });
    this.linhas.forEach(([i, cor, t, v], n) => {
      const y = 152 + n * 46;
      entra([this.img(150, y, i, cor, 2.5), this.txt(195, y - 11, t, 24), this.txt(820, y - 11, milhar(v), 24, v ? '#ffd84a' : '#8a94b8').setOrigin(1, 0)], 250 + n * 200);
      this.time.delayedCall(250 + n * 200, () => Som.moeda(n * 2));
    });
    const recorde = c.recorde;
    entra([this.txt(132, 390, 'TOTAL', 32).setOrigin(0, 0), this.txt(820, 390, milhar(c.total), 32, '#ffd84a').setOrigin(1, 0)], 1250);
    const r = this.txt(W / 2, 445, recorde ? 'NOVO RECORDE!' : 'RECORDE: ' + milhar(c.antes), 16, recorde ? '#7df0ff' : '#8a94b8').setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: r, alpha: 1, delay: 1500, duration: 200 }); if (recorde) this.time.delayedCall(1500, () => { Som.chave(); this.tweens.add({ targets: r, scale: 1.15, duration: 300, yoyo: true, repeat: -1 }); });
    this.time.delayedCall(1300, () => {
      this.txt(W / 2, 490, c.sonho ? 'ESPAÇO: DESCANSAR UM POUQUINHO...' : 'ESPAÇO: IR PARA A OFICINA', 24, c.sonho ? '#b99aff' : '#9df0b0').setOrigin(0.5);
      this.esperar(() => { this.scene.stop('Fase'); if (c.sonho) this.scene.start('Historia', { sonho: NIVEL }); else this.scene.start('Oficina', {}); });
    });
  }

  // Botões na tela: só aparecem se alguém tocar nela (tablet sem teclado).
  toques() {
    this.input.addPointer(2);
    const bs = this.botoes = [[80, 92, 'e'], [220, 93, 'd'], [W - 90, 94, 'p'], [W - 230, S.arma, 't'], ...(Salvo.tem('escudo') ? [[W - 370, 228, 'q']] : [])].map(([x, i, k]) => {
      const b = this.img(x, H - 75, i, BRANCO, 7).setAlpha(0.35).setVisible(false).setInteractive(new Phaser.Geom.Rectangle(-2, -2, 20, 20), Phaser.Geom.Rectangle.Contains);
      const p = v => () => { this.f.toque[k] = v; b.setAlpha(v ? 0.7 : 0.35); };
      return b.on('pointerdown', p(true)).on('pointerover', q => q.isDown && p(true)()).on('pointerup', p(false)).on('pointerout', p(false));
    });
    bs.push(this.txt(455, 29, 'II', 24, '#8a94b8').setVisible(false).setInteractive(new Phaser.Geom.Rectangle(-20, -20, 88, 64), Phaser.Geom.Rectangle.Contains).on('pointerdown', () => this.pausar()));
    this.input.on('pointerdown', q => { if (q.wasTouch && this.f.livre) { this.f.dedo = true; bs.forEach(b => b.setVisible(true)); } });
  }
}

let jogo;
document.fonts.load('24px Pixel').catch(() => {}).then(() => {
  jogo = new Phaser.Game({
    type: Phaser.AUTO, width: W, height: H, parent: 'tela', pixelArt: true, backgroundColor: '#0e1c36',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, input: { gamepad: true },
    physics: { default: 'arcade', arcade: { gravity: { y: 900 }, fixedStep: false } }, scene: [Fase, Tela, Historia, Sonho, Oficina, Pausa],
  });
  jogo.events.on('poststep', medeQuadros);
});
