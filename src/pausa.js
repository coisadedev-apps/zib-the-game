// Pausa: cena por cima da fase, que fica congelada. Aproveita os textos e as instruções da Tela.
class Pausa extends Tela {
  constructor() { super('Pausa'); }
  update() {}
  create({ zona }) {
    this.input.setDefaultCursor('default');
    this.img(W / 2, H / 2, S.cheio, 0x0a1428, 1).setDisplaySize(W, H).setAlpha(0.88);
    this.txt(W / 2, 80, 'PAUSA', 48, '#ffd84a').setOrigin(0.5);
    const ys = [155, 209, 263, 317, 371, 425], ts = ys.map(y => this.txt(W / 2, y, '', 24).setOrigin(0.5)), aviso = this.txt(W / 2, 460, '', 8, '#8a94b8').setOrigin(0.5), seta = this.img(0, 0, 93, OURO, 2); let linha = 0, certeza = 0, ajuda = false;
    const pintar = () => {
      ['CONTINUAR', 'SOM: ' + (Som.mudo ? 'DESLIGADO' : 'LIGADO'), 'CLARÕES E TREMOR: ' + (Efeitos.calmo ? 'DESLIGADOS' : 'LIGADOS'), 'TELA CHEIA', 'INSTRUÇÕES', certeza ? 'SAIR MESMO?' : 'SAIR PARA A OFICINA'].forEach((t, i) => ts[i].setText(t).setColor(i === linha ? '#ffd84a' : '#ffffff'));
      aviso.setText(linha === 5 ? 'O QUE VOCÊ PEGOU NESTA FASE SE PERDE' : ''); seta.setPosition(W / 2 - ts[linha].width / 2 - 34, ys[linha]);
    };
    const volta = () => {
      const f = this.scene.get('Fase'); Som.zona = zona; f.input.keyboard.resetKeys(); f.segurando = true; f.livre = true; f.input.setDefaultCursor(f.armado ? 'crosshair' : 'default');
      this.scene.resume('Fase'); this.scene.resume('Tela'); this.scene.stop();
    };
    const m = menu(this, ys.map(y => ({ x: W / 2, y, w: 620, h: 52 })), i => { if (i !== linha) certeza = 0; linha = i; pintar(); }, i => {
      if (i === 0) return volta();
      if (i === 1) Som.alternar(); else if (i === 2) { Efeitos.mudar(!Efeitos.calmo); Som.passar(); }
      else if (i === 3) return telaCheia().catch(() => aviso.setText('APERTE F11'));
      else if (i === 4) { ajuda = true; m.desligar(); return this.instrucoes(() => { ajuda = false; m.ligar(); }); }
      else if (!certeza) { certeza = Date.now(); Som.bloco(); } else if (Date.now() - certeza > 600) { m.desligar(); Som.ponto(); this.scene.stop('Tela'); this.scene.stop('Fase'); return this.scene.start('Oficina', {}); }
      pintar();
    });
    const tecla = ev => { if (!ajuda && !(ev && ev.repeat)) volta(); };
    this.input.keyboard.on('keydown-ESC', tecla); this.input.keyboard.on('keydown-P', tecla); this.input.keyboard.on('keydown-M', () => { Som.alternar(); pintar(); });
    if (this.input.gamepad) this.input.gamepad.on('down', (p, b) => { if (b.index === 9) tecla(); });
  }
}
