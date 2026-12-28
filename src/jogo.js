// Todos os desenhos vêm do tilesheet do Kenney; o número é a posição do sprite na folha (20 por linha).
const T = 16, W = 960, H = 540, Z = 3;
const S = {
  parado: 260, corre: [262, 263], pula: 264, agacha: 266, apanha: 265,
  coracao: 42, coracaoVazio: 40, moeda: [2, 102], gema: 82, chave: 96, bloco: 7, blocoUsado: 11, bau: 389, bauAberto: 390, arma: 22, tiro: 21,
  espinho: 183, mola: [163, 164, 165], placaOff: 75, placaOn: 74, porta: 57, portaAberta: 58, cheio: 375,
  ponte: [160, 161, 162, 160], esteira: [124, 125, 126], fio: 325, aranha: 345,
};
const OURO = 0xffd84a, PERIGO = 0xff5577, BRANCO = 0xffffff, AZUL = 0x7df0ff;
// Bolha do escudo, em ms: quanto dura cheia, o mínimo para ligar e quanto leva para recarregar de vazia a cheia.
const BOLHA = { dura: 3000, minimo: 500, recarrega: 5000 };
// Sensação do movimento, em px/s e px/s². Mexa aqui para deixar mais pesado ou mais leve.
const MOV = { max: 118, arranque: 520, acelera: 195, solta: 230, derrapa: 560, soltaNoAr: 60, viraNoAr: 420, pulo: 312, puloCorrendo: 16 };
const cor = Phaser.Display.Color;
const mistura = (a, b, t) => { const c = cor.Interpolate.ColorWithColor(cor.IntegerToColor(a), cor.IntegerToColor(b), 100, t * 100); return cor.GetColor(c.r, c.g, c.b); };

// Em máquina lenta, um passo grande faria o Zib atravessar o chão: a física anda no máximo PASSO_MAX ms por quadro e o jogo fica mais devagar.
const PASSO_MAX = 33, passoReal = Phaser.Physics.Arcade.World.prototype.update;
Phaser.Physics.Arcade.World.prototype.update = function (t, dt) { passoReal.call(this, t, Math.min(dt, PASSO_MAX)); };

class Fase extends Phaser.Scene {
  constructor() { super('Fase'); this.agora = 0; } // agora: relógio que só anda com a fase, e por isso não conta pausa, história nem oficina
  init(d) { this.comecar = !!(d && d.comecar); abrirNivel((d && d.nivel) || 0); this.nivel = NIVEIS[NIVEL]; this.zn = ZONAS[this.nivel.zona]; }
  preload() { this.load.spritesheet('t', ARTE, { frameWidth: T, frameHeight: T }); }

  create() {
    // recorte 2x2 de um sprite cheio do pacote: é o "pixel" das partículas
    if (!this.textures.get('t').has('px')) this.textures.get('t').add('px', 0, 15 * T + 4, 18 * T + 4, 2, 2);
    this.rnd = new Phaser.Math.RandomDataGenerator(['zib']);
    this.moedas = 0; const antigas = this.lugares = MAPA.flatMap((l, y) => l.map((c, x) => 'gG'.includes(c) ? `${NIVEL + 1}:${x},${y}` : '')).filter(Boolean); // progresso de antes guardava a posição da gema; agora guarda a ordem, que não muda se a gema trocar de lugar
    Salvo.d.gemas = Salvo.d.gemas.map(id => antigas.includes(id) ? `${NIVEL + 1}:${antigas.indexOf(id)}` : id);
    this.achadas = antigas.map((_, i) => `${NIVEL + 1}:${i}`).filter(id => Salvo.d.gemas.includes(id)); this.gemas = this.achadas.length; this.mortes = 0; this.vidaMax = 3 + (Salvo.tem('escudo') ? 1 : 0); this.vida = this.vidaMax; this.jaTem = Salvo.d.nivel > NIVEL; this.temChave = this.jaTem; /* peça achada em outra partida não aparece de novo */ this.armado = false; this.recarga = 0;
    this.combo = 0; this.comboAte = 0; this.placar = 0; this.abates = 0; this.serie = 0; this.serieAte = 0; this.zona = this.nivel.zona; Som.zona = this.zona === 3 ? 5 : this.zona; this.chefe = null; this.t0 = null; this.fim = false; this.morto = false; this.livre = false; this.digitando = false;

    this.physics.world.setBounds(0, -200, LARG * T, ALT * T + 400);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.fundos();
    this.terreno();
    this.particulas();
    this.elenco();

    const cam = this.cameras.main;
    cam.setZoom(Z).setBounds(0, 0, LARG * T, ALT * T).setRoundPixels(false);
    this.frente = 34; this.focar(1e4);
    cam.setBackgroundColor(this.zn.fundo);
    if (cam.postFX) { cam.postFX.addBloom(0xffffff, 1, 1, 1, 0.9, 4); cam.postFX.addColorMatrix().brightness(1.45); cam.postFX.addVignette(0.5, 0.5, 0.95, 0.35); }

    this.teclas = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE,M,X,J,C,K');
    this.input.mouse.disableContextMenu(); // o botão direito é o escudo
    this.teclas.M.on('down', () => { if (this.digitando) return; Som.ligar(); this.events.emit('mudo', Som.alternar()); });
    this.mx = this.input.activePointer.x; this.my = this.input.activePointer.y; this.miraMouse = false; // a luz só segue o mouse depois que ele se mexe
    this.toque = { e: false, d: false, p: false, t: false, q: false };
    this.escuro = this.seta = null; this.breu = this.nivel.escuro ? 1 : 0; this.apagado = false; if (this.nivel.escuro || this.nivel.apagao) this.escurecer(); // a cena é reaproveitada entre os níveis
    if (Salvo.d.arma) this.pegarArma();
    transicao(this, true);
    this.scene.launch('Tela');
  }

  idGema(x, y) { return `${NIVEL + 1}:${this.lugares.indexOf(`${NIVEL + 1}:${x},${y}`)}`; }

  // ---------- cenário ----------
  tile(l, x, y, i, tint) { const t = l.putTileAt(i, x, y); if (t) t.tint = tint; return t; }

  terreno() {
    const map = this.make.tilemap({ width: LARG, height: ALT, tileWidth: T, tileHeight: T });
    const ts = map.addTilesetImage('t', 't', T, T, 0, 0, 0);
    const massa = map.createBlankLayer('massa', ts).setDepth(1);
    const enfeite = map.createBlankLayer('enfeite', ts).setDepth(2);
    const chao = this.chao = map.createBlankLayer('chao', ts).setDepth(3);
    const cantos = map.createBlankLayer('cantos', ts).setDepth(4);
    this.correias = []; this.pontes = [];
    const solido = (x, y) => y >= ALT || x < 0 || x >= LARG || '#()'.includes(MAPA[Math.max(y, 0)][x]);
    this.solido = solido; this.falsos = []; this.entradas = [];
    const parece = (x, y) => solido(x, y) || (y >= 0 && y < ALT && '%G'.includes(MAPA[y][x])); // parede falsa parece parede

    for (let y = 0; y < ALT; y++) for (let x = 0; x < LARG; x++) {
      const zn = this.zn, c = MAPA[y][x];
      if ('#%G'.includes(c)) {
        const u = parece(x, y - 1), d = parece(x, y + 1), l = parece(x - 1, y), r = parece(x + 1, y);
        const linha = !u && !d ? 3 : !u ? 0 : !d ? 2 : 1, col = !l && !r ? 3 : !l ? 0 : !r ? 2 : 1;
        // miolo quase sempre liso, com textura de vez em quando
        const miolo = linha === 1 && col === 1, i = zn.base + linha * 20 + col;
        if (c !== '#') { // imagens por cima de tudo: escondem a gema e ficam transparentes quando o Zib entra
          const por = (k, tint) => this.falsos.push(this.add.image(x * T + 8, y * T + 8, 't', k).setTint(tint).setDepth(9));
          let p = 1; busca: for (; p < 5; p++) for (let j = -p; j <= p; j++) for (let k = -p; k <= p; k++) if (!parece(x + k, y + j)) break busca;
          por(S.cheio, mistura(zn.massa, zn.fundo, (p - 1) / 4.6)); if (!miolo) por(i, zn.linha);
          if (!l || !r) this.entradas.push([x * T + (l ? 16 : 0), y * T + 8]);
          continue;
        }
        const t = miolo ? chao.putTileAt(this.rnd.frac() < 0.12 && zn.base !== 190 ? (zn.base === 115 ? 291 : i) : 0, x, y) : chao.putTileAt(i, x, y);
        t.tint = miolo ? mistura(zn.massa, zn.linha, 0.3) : zn.linha;
        t.setCollision(true);
        let prof = 1; // quanto mais longe da borda, mais escuro
        busca: for (; prof < 5; prof++) for (let j = -prof; j <= prof; j++) for (let k = -prof; k <= prof; k++) if (!parece(x + k, y + j)) break busca;
        this.tile(massa, x, y, S.cheio, mistura(zn.massa, zn.fundo, (prof - 1) / 4.6));
        const quina = u && r && !parece(x + 1, y - 1) ? 0 : d && r && !parece(x + 1, y + 1) ? 1 : d && l && !parece(x - 1, y + 1) ? 2 : u && l && !parece(x - 1, y - 1) ? 3 : -1;
        if (quina >= 0) this.tile(cantos, x, y, zn.base + 4 + quina * 20, zn.linha);
      } else if (c === '(' || c === ')') {
        this.tile(massa, x, y, S.cheio, zn.massa); chao.putTileAt(0, x, y).setCollision(true);
        const pontaE = MAPA[y][x - 1] !== c, pontaD = MAPA[y][x + 1] !== c, X = x * T + 8, Y = y * T + 8;
        if (pontaE || pontaD) this.add.image(X, Y, 't', S.esteira[pontaE ? 0 : 2]).setTint(OURO).setDepth(3);
        else { const o = this.add.tileSprite(X, Y, T, T, 't', S.esteira[1]).setTint(OURO).setDepth(3); o.vai = c === ')' ? 1 : -1; this.correias.push(o); }
      } else if (c === '=') {
        const l = MAPA[y][x - 1] === '=', r = MAPA[y][x + 1] === '=';
        this.tile(chao, x, y, S.ponte[l && r ? 1 : l ? 2 : 0], zn.linha).setCollision(false, false, true, false);
        if (this.zona === 0 && Salvo.dif) { if (!l) this.pontes.push({ x, y, n: 0, peso: 0, est: '' }); this.pontes[this.pontes.length - 1].n++; } // na floresta, do Médio para cima, a plataforma não aguenta muito tempo
      } else if (c === '?') this.tile(chao, x, y, S.bloco, OURO).setCollision(true);
      else if (c === '.' || c === 'o') this.enfeitar(enfeite, x, y, zn, solido);
    }
  }

  enfeitar(l, x, y, zn, solido) {
    const z = ZONAS.indexOf(zn), s = this.rnd.frac(), livre = (a, b) => MAPA[b] && MAPA[b][a] === '.';
    const um = lista => this.rnd.pick(lista);
    const fraca = mistura(zn.deco, zn.fundo, 0.35);
    if (solido(x, y + 1)) {
      if (y + 1 < ALT && MAPA[y + 1][x] !== '#') return; // nada em cima de esteira
      if (z === 0) {
        if (s < 0.2 && livre(x, y - 1)) { const k = um([14, 15]); this.tile(l, x, y, k + 20, fraca); this.tile(l, x, y - 1, k, zn.deco); }
        else if (s < 0.75) this.tile(l, x, y, um([16, 17, 18, 36, 37, 38, 13, 54]), zn.deco);
      } else if (z === 1) { if (s < 0.5) this.tile(l, x, y, um([53, 54, 54, 36, 38, 38]), zn.deco); }
      else if (s < 0.14) this.tile(l, x, y, 185, zn.deco);
      else if (s < 0.4) this.tile(l, x, y, 223, fraca);
    } else if (y > 0 && solido(x, y - 1)) {
      if (z === 1 && s < 0.3) this.tile(l, x, y, 166, zn.deco);
      else if (z === 1 && s < 0.5) { this.tile(l, x, y, 19, fraca); if (livre(x, y + 1)) this.tile(l, x, y + 1, 39, fraca); }
    }
  }

  // Camadas de fundo: mesma arte, mais escura e mais lenta que a frente.
  fundos() {
    const zn = this.zn, z = this.nivel.zona; this.helices = [];
    {
      const por = (vista, tela, y, i, f, tint) => {
        // converte "onde aparece na tela" para a posição no mundo com esse fator de rolagem
        const o = this.add.image(W / 2 - W / Z / 2 + (vista - 320) * f + tela, H / 2 - H / Z / 2 + (ALT * T - H / Z - 180) * f + y, 't', i)
          .setOrigin(0, 1).setScrollFactor(f).setTint(tint).setDepth(f - 2);
        return o;
      };
      for (const [f, tint, chaoY, dens] of [[0.2, zn.longe, 118, 0.85], [0.45, zn.perto, 142, 0.6]]) {
        const larg = LARG * T * f + W / Z;
        for (let x = -32; x < larg; x += T) {
          const v = 0, h = this.rnd.between(0, 2) * T;
          if (z === 0) {
            if (this.rnd.frac() < dens) {
              const k = this.rnd.pick([14, 15, 15]), alt = this.rnd.between(0, 3);
              for (let j = 0; j <= alt; j++) por(v, x, chaoY - j * T, k + 20, f, tint);
              por(v, x, chaoY - (alt + 1) * T, k, f, tint);
            }
            for (let y = chaoY + T; y <= 260; y += T) por(v, x, y, S.cheio, f, tint);
          } else if (z === 1) {
            for (let y = chaoY + T - h; y <= 260; y += T) por(v, x, y, S.cheio, f, tint);
            if (this.rnd.frac() < 0.35) por(v, x, chaoY - h, this.rnd.pick([53, 54, 122]), f, tint);
            const alto = this.rnd.between(0, 3); // colunas que descem do teto
            for (let j = -4; j < alto; j++) por(v, x, 24 + j * T, S.cheio, f, tint);
            if (this.rnd.frac() < 0.6) por(v, x, 24 + alto * T, 166, f, tint);
          } else if (z === 3) { // céu de noite, torres e foguetes
            for (let y = chaoY + T; y <= 260; y += T) por(v, x, y, S.cheio, f, tint);
            if (f < 0.3) for (let k = 0; k < 2; k++) por(v, x + this.rnd.between(0, 15), this.rnd.between(4, 110), 'px', f, 0xffffff).setAlpha(this.rnd.realInRange(0.15, 0.6)).setScale(this.rnd.pick([0.5, 0.5, 1]));
            const n = ((x + 32) / T) % 13;
            if (n === 2) for (let j = 0; j < 7; j++) por(v, x, chaoY - j * T, 225, f, tint);
            if (n === 5) { // foguete
              for (let j = 1; j < 5; j++) for (const l of [0, 1]) por(v, x + l * T, chaoY - j * T, S.cheio, f, tint);
              por(v, x, chaoY - 5 * T, 227, f, tint); por(v, x + T, chaoY - 5 * T, 229, f, tint); por(v, x - T, chaoY - T, 207, f, tint); por(v, x + 2 * T, chaoY - T, 209, f, tint); por(v, x, chaoY, 289, f, tint).setFlipY(true); por(v, x + T, chaoY, 289, f, tint).setFlipY(true);
            }
            if (n > 7 && n < 12) por(v, x, chaoY, 223, f, tint);
          } else {
            for (let y = chaoY + T; y <= 260; y += T) por(v, x, y, S.cheio, f, tint);
            const n = ((x + 32) / T) % 9;
            if (n === 1) for (let j = 0; j < 12; j++) por(v, x, chaoY - j * T, 247, f, tint);           // cano vertical
            if (n === 4) { // ventilador: de cada três, um está parado
              const k = this.helices.length, m = por(v, x + T, chaoY - 50, 'px', f, tint), [grade, pas] = ventilador(this, m.x, m.y, 1, tint); m.destroy();
              for (const o of [grade, pas]) o.setScrollFactor(f).setDepth(f - 2); pas.vel = [0, 2.4, -5][k % 3]; this.helices.push(pas);
            }
            if (n === 7) for (let j = 0; j < 7; j++) por(v, x, j * T, j === 6 ? 6 : 23, f, tint);         // corrente com gancho
            if (n > 2 && n < 7) por(v, x, chaoY, 223, f, tint);
          }
        }
      }
    }
  }

  // ---------- partículas ----------
  particulas() {
    const e = (cfg, prof = 9) => this.add.particles(0, 0, 't', { frame: 'px', emitting: false, ...cfg }).setDepth(prof);
    this.poeira = e({ speedX: { min: -45, max: 45 }, speedY: { min: -40, max: -5 }, gravityY: 90, lifespan: { min: 180, max: 420 }, scale: { start: 1.3, end: 0 }, alpha: 0.8 });
    this.brilho = e({ speed: { min: 30, max: 110 }, lifespan: { min: 200, max: 480 }, scale: { start: 1.1, end: 0 }, tint: OURO });
    this.cacos = e({ speed: { min: 50, max: 190 }, gravityY: 500, lifespan: { min: 300, max: 700 }, scale: { start: 1.8, end: 0 }, tint: PERIGO });
    this.claros = e({ speed: { min: 40, max: 170 }, gravityY: 260, lifespan: { min: 350, max: 800 }, scale: { start: 1.8, end: 0 }, tint: BRANCO });
    this.jato = e({ speedX: { min: -35, max: 35 }, speedY: { min: 40, max: 130 }, lifespan: { min: 160, max: 380 }, scale: { start: 1.7, end: 0 }, tint: [LARANJA, OURO, PERIGO] });
    this.rastro = e({ speed: { min: 2, max: 14 }, lifespan: 260, scale: { start: 1.2, end: 0 }, tint: AZUL });
    // vaga-lumes, poeira da caverna e faíscas da fábrica
    this.areaAr = new Phaser.Geom.Rectangle(0, 0, 400, 190);
    const zn = this.zn, z = this.zona; e({
      emitting: true, frequency: z === 2 ? 70 : 130, tint: zn.po, lifespan: 3200, alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.75 },
      emitZone: { type: 'random', source: this.areaAr },
      speedX: { min: -10, max: 10 }, speedY: z === 2 ? { min: -45, max: -18 } : z === 1 ? { min: 4, max: 14 } : { min: -8, max: 8 }, scale: { min: 0.4, max: 0.9 },
    }, 8);
  }

  // ---------- jogador, bichos e objetos ----------
  elenco() {
    this.peca = PECAS.find(p => p.id === this.nivel.peca);
    const g = () => this.physics.add.group({ allowGravity: false, immovable: true });
    this.itens = g(); this.espinhos = g(); this.molas = g(); this.moveis = g(); this.pontos = g(); this.portas = g(); this.baus = g(); this.tiros = g(); this.balas = g(); this.prensas = g(); this.lasers = g();
    this.bichos = this.physics.add.group();
    const px = v => v * T + 8;
    for (let y = 0; y < ALT; y++) for (let x = 0; x < LARG; x++) {
      const c = MAPA[y][x], X = px(x), Y = px(y), zn = this.zn;
      if ('gG'.includes(c) && this.achadas.includes(this.idGema(x, y))) continue; // gema já guardada em outra partida
      if (c === 'N') { // nave caída, tombada e soltando fumaça
        criarNave(this, X, Y - 2, [], 1).setAngle(12).setDepth(4);
        this.time.addEvent({ delay: 260, loop: true, callback: () => { this.poeira.setParticleTint(CINZA); this.poeira.explode(1, X + 4, Y - 16); } });
      }
      if (c === 'P') { this.volta = { x: X, y: Y }; }
      if ('ogGK'.includes(c) && !(c === 'K' && this.jaTem)) Object.assign(this.item(c === 'G' ? 'g' : c, X, Y), { id: this.idGema(x, y), segredo: c === 'G' });
      if (c === 'L') {
        let chao = y; while (!this.solido(x, chao)) chao++;
        const o = this.lasers.create(X, Y, 't', S.cheio).setVisible(false), a = (chao - y) * T; o.body.setSize(6, a).setOffset(5, 0); o.fase = x * 330;
        o.feixe = this.add.image(X, Y - 8, 't', S.cheio).setOrigin(0.5, 0).setTint(PERIGO).setDepth(5).setDisplaySize(4, a); o.boca = this.add.image(X, Y - 2, 't', 31).setTint(zn.deco).setDepth(6);
      }
      if (c === '^') { const o = this.espinhos.create(X, Y, 't', S.espinho).setTint(PERIGO).setDepth(5); o.body.setSize(10, 7).setOffset(3, 9); }
      if (c === 'S') { const o = this.molas.create(X, Y, 't', S.mola[1]).setTint(AZUL).setDepth(5); o.body.setSize(14, 8).setOffset(1, 8); }
      if (c === 'C') this.pontos.create(X, Y, 't', S.placaOff).setTint(zn.deco).setDepth(5);
      if (c === 'A') this.baus.create(X, Y, 't', S.bau).setTint(AZUL).setDepth(5);
      if (c === '>') this.add.image(X, Y, 't', 73).setTint(zn.linha).setDepth(5);
      if (c === 'D') this.porta = this.portas.create(X, Y, 't', S.porta).setTint(OURO).setDepth(5);
      if (c === 'm' || c === 'n') {
        const o = this.moveis.create(X + T, Y, 't', S.esteira[1]).setVisible(false); // corpo de 3 tiles
        o.body.setSize(48, 8).setOffset(-16, 2); o.body.checkCollision.down = o.body.checkCollision.left = o.body.checkCollision.right = false;
        o.partes = S.esteira.map(i => this.add.image(0, Y, 't', i).setTint(zn.linha).setDepth(5));
        o.body.friction.x = 0; o.x0 = X + T; o.x1 = o.x0 + (c === 'n' ? 5 : 3) * T; o.setVelocityX(38);
      }
      if (c === 'B') { // prensa: bloco de 2x2 com dentes embaixo, pendurado em uma haste
        const o = this.prensas.create(X + 8, Y + 8, 't', S.cheio).setVisible(false); o.body.setSize(26, 36).setOffset(-5, -6);
        let chao = y; while (!this.solido(x, chao)) chao++;
        Object.assign(o, { y0: Y + 8, y1: chao * T - 24, fase: x * 330 });
        const metal = mistura(zn.deco, zn.fundo, 0.3);
        const im = (i, dx, dy, tint) => Object.assign(this.add.image(X + 8 + dx, 0, 't', i).setTint(tint).setDepth(6), { dy });
        o.partes = [im(354, -8, -8, metal), im(356, 8, -8, metal), im(394, -8, 8, metal), im(396, 8, 8, metal), im(S.espinho, -8, 20, PERIGO).setFlipY(true), im(S.espinho, 8, 20, PERIGO).setFlipY(true),
          ...Array.from({ length: 9 }, (_, i) => im(329, 0, -24 - i * T, zn.deco).setDepth(0.5))];
      }
      if ('WHFXMTRVZ'.includes(c)) {
        const quadros = { W: [320, 321, 322, 323], H: [340, 341, 342, 343], F: [380, 381], X: [S.aranha], M: [384, 383], T: [360, 361, 362, 363], R: [386], V: [366], Z: [386] }[c];
        const o = this.bichos.create(X, Y, 't', quadros[0]).setTint(PERIGO).setDepth(6);
        Object.assign(o, { tipo: c, quadros, y0: Y, x0: X, dir: -1 }); o.body.setSize(12, 11).setOffset(2, 5);
        if (c === 'R') o.vidas = 3;
        if (c === 'V') o.vidas = 2;
        if (c === 'Z') { o.vidas = o.vidaMax = dif().chefe; o.setScale(3); let k = y; while (!this.solido(x, k)) k++; o.y1 = k * T - 25; }
        if ('FXMVZ'.includes(c)) o.body.setAllowGravity(false);
        if (c === 'X') { o.body.setSize(12, 12).setOffset(2, 2); o.fios = Array.from({ length: 6 }, () => this.add.image(X, 0, 't', S.fio).setTint(mistura(zn.linha, zn.fundo, 0.4)).setDepth(5).setVisible(false)); }
      }
    }
    this.blocos = this.chao.getTilesWithin().filter(t => t.index === S.bloco); this.total = this.restam(); this.ensinar();
    const j = this.jog = this.physics.add.sprite(this.volta.x, this.volta.y, 't', S.parado).setVisible(false).setCollideWorldBounds(true);
    j.body.setSize(9, 12).setOffset(3.5, 4).setMaxVelocity(400, 480);
    this.arte = this.add.sprite(j.x, j.y, 't', S.parado).setOrigin(0.5, 1).setDepth(7);
    this.orbe = this.add.image(j.x, j.y, 't', S.tiro).setTint(AZUL).setDepth(8).setVisible(false);
    this.anel = this.criarAnel();
    this.carga = BOLHA.dura; this.bolha = false; this.batida = 0;
    this.andado = 0; this.coyote = 0; this.buffer = 0; this.invul = 0; this.noChao = true; this.saltoAr = false; this.vyAntes = 0; this.passoAte = 0;

    this.physics.add.collider(j, this.chao, (_, t) => { if (t.index === S.bloco && j.body.blocked.up) this.bater(t); });
    this.physics.add.collider(this.bichos, this.chao);
    this.physics.add.collider(j, this.moveis, (_, m) => { if (j.body.touching.down && m.body.touching.up) this.montado = m; });
    // quem está em cima da plataforma anda junto, passo a passo da física
    const carregar = (p, b, d) => {
      const piso = b.blocked.down && (MAPA[Math.floor((b.bottom + 2) / T)] || [])[Math.floor(b.center.x / T)];
      const v = p.velPlat = p.montado ? p.montado.body.velocity.x : piso === ')' ? 45 : piso === '(' ? -45 : 0; p.montado = null;
      if (v && !this.solido(Math.floor((v > 0 ? b.right + 1 : b.x - 1) / T), Math.floor(b.center.y / T))) b.position.x += v * d;
    };
    const levar = d => { carregar(this, j.body, d); if (this.robo && !this.robo.voa) carregar(this.robo, this.robo.body, d); };
    this.physics.world.on('worldstep', levar);
    this.events.once('shutdown', () => { if (this.physics.world) this.physics.world.off('worldstep', levar); });
    this.physics.add.overlap(j, this.baus, (_, o) => this.armar(o));
    this.physics.add.overlap(this.tiros, this.bichos, (t, b) => { if (!t.active || !b.body.enable) return;
      if (b.tipo === 'Z') { this.apagar(t); return this.acertar(b, t.dano || (Salvo.tem('canhao') ? 2 : 1)); }
      if (Salvo.tem('canhao')) return this.esmagar(b); // tiro do canhão atravessa tudo
      this.apagar(t); if (b.vidas > 1) { b.vidas--; b.setTint(BRANCO); this.time.delayedCall(70, () => b.active && b.setTint(PERIGO)); Som.ricochete(); } else if (b.fechado > this.agora) { Som.ricochete(); this.aviso(b.x, b.y - 8, 'FECHADO', CINZA); } else this.esmagar(b); });
    this.physics.add.overlap(j, this.lasers, (_, o) => { if (o.ligado) this.ferir(); });
    this.physics.add.overlap(j, this.prensas, (_, o) => this.ferir(o.x));
    this.physics.add.overlap(j, this.balas, (_, t) => {
      if (!t.active || this.morto) return;
      if (this.coberto()) this.devolver(t);
      this.ferir(t.x); t.destroy();
    });
    this.physics.add.overlap(j, this.itens, (_, o) => this.pegar(o));
    this.physics.add.overlap(j, this.espinhos, () => this.ferir());
    this.physics.add.overlap(j, this.molas, (_, o) => this.quicar(o));
    this.physics.add.overlap(j, this.pontos, (_, o) => this.salvar(o));
    this.physics.add.overlap(j, this.portas, (_, o) => this.sair(o));
    this.physics.add.overlap(j, this.bichos, (_, b) => this.tocarBicho(b));
    this.robo = null; if (Parceiro.modo) this.criarRobo();
  }

  item(c, X, Y) {
    const o = this.itens.create(X, Y, 't', c === 'o' ? S.moeda[0] : c === 'g' ? S.gema : this.peca.icone).setDepth(5).setTint(c === 'g' ? AZUL : c === 'K' ? NAVE[this.peca.id][0] : OURO).setFlipY(c === 'K' && this.peca.id === 'propulsor');
    return Object.assign(o, { tipo: c, fase: X / T * 0.6, y0: Y });
  }

  // Dicas escritas no cenário da primeira fase, até ela ser vencida. Trocam conforme o controle em uso.
  ensinar() {
    this.dicas = []; if (NIVEL || !this.comecar) return;
    const por = (x, y, t, cor) => this.add.text(x * T, y * T, t, { fontFamily: 'Pixel', fontSize: '16px', color: cor, align: 'center', lineSpacing: 8 }).setOrigin(0.5).setScale(1 / Z).setDepth(5).setAlpha(0);
    if (!Salvo.d.nivel) for (const [x, y, ...ts] of [[5, 8.3, 'SETAS OU A/D\nANDAR', 'ANALÓGICO\nANDAR', 'SETAS\nANDAR'], [16.4, 8.3, 'ESPAÇO: PULAR\nSEGURE: MAIS ALTO', 'A: PULAR\nSEGURE: MAIS ALTO', 'SETA ACIMA: PULAR\nSEGURE: MAIS ALTO'], [25.6, 8, ...Array(3).fill('PISE NOS\nINIMIGOS')]]) this.dicas.push({ ts, o: por(x, y, ts[0], '#d8ff9a') });
    if (!Salvo.tem('propulsor')) for (const [x, y] of this.nivel.altas) if (this.itens.getChildren().some(o => o.tipo === 'g' && o.x === x * T + 8)) this.dicas.push({ o: por(x + 1.5, y, 'GEMA NO ALTO:\nSÓ COM PROPULSOR', '#ffa04a') });
    if (this.dicas.length) this.time.addEvent({ delay: 400, loop: true, callback: () => { const k = this.pads().length ? 1 : this.dedo ? 2 : 0; for (const d of this.dicas) if (d.ts) d.o.setText(d.ts[k]); } });
  }

  // ---------- escuro ----------
  // Um véu quase preto em baixa resolução, em que as luzes abrem buracos. A lanterna segue a mira.
  escurecer() {
    if (!this.textures.exists('luz')) {
      const cria = (nome, l, a, pinta) => { const c = this.textures.createCanvas(nome, l, a), x = c.getContext(); pinta(x); c.refresh(); };
      const degraus = (g, f) => { for (let i = 0; i < 6; i++) { const a = f(1 - i / 5); g.addColorStop(i / 6, `rgba(255,255,255,${a})`); g.addColorStop((i + 0.99) / 6, `rgba(255,255,255,${a})`); } g.addColorStop(1, 'rgba(255,255,255,0)'); return g; };
      cria('luz', 128, 128, x => { x.fillStyle = degraus(x.createRadialGradient(64, 64, 0, 64, 64, 64), v => v); x.fillRect(0, 0, 128, 128); });
      cria('cone', 192, 160, x => { x.fillStyle = degraus(x.createRadialGradient(0, 80, 10, 0, 80, 190), v => Math.min(1, v * 1.15)); x.beginPath(); x.moveTo(0, 80); x.lineTo(192, 14); x.lineTo(192, 146); x.fill(); });
    }
    // 40 px a mais de cada lado: sobra para o tremor de tela
    this.escuro = this.add.renderTexture(W / 2, H / 2, W / Z + 80, H / Z + 80).setScrollFactor(0).setDepth(10);
    this.luzes = Array.from({ length: 48 }, () => this.make.image({ key: 'luz', add: false }));
    this.cone = this.make.image({ key: 'cone', add: false }).setOrigin(0.02, 0.5); this.angLuz = 0;
    this.lampadas = []; // cogumelos acesos
    this.chao.tilemap.getLayer('enfeite').data.forEach(l => l.forEach(t => { if (t.index === 53 || t.index === 54) this.lampadas.push([t.getCenterX(), t.getCenterY(), 44, 0.75]); }));
  }
  // Apagão: pisca, fica escuro um tempo, pisca e volta.
  faltaLuz(agora) {
    const A = APAGAO, t = this.t0 === null ? 0 : (agora - this.t0) % (A.claro + A.pisca * 2 + A.escuro), fim = A.claro + A.pisca + A.escuro, pisca = Math.floor(t / 80) % 4 < 2 ? 0.75 : 0.1;
    this.breu = t < A.claro ? 0 : t < A.claro + A.pisca ? pisca : t < fim ? 1 : pisca;
    const sem = t >= A.claro + A.pisca && t < fim; if (sem !== this.apagado) { this.apagado = sem; if (!this.fim) { Som.luz(!sem); if (sem && !this.morto) this.aviso(this.jog.x, this.jog.y - 22, 'APAGÃO!', OURO); } }
    this.escuro.setVisible(this.breu > 0);
  }
  iluminar(ent, dt) {
    const sx = this.cameras.main.scrollX + W / 2 - W / Z / 2 - 40, sy = this.cameras.main.scrollY + H / 2 - H / Z / 2 - 40, j = this.jog, agora = this.agora, forte = Salvo.tem('farol'), falta = this.nivel.apagao; // no apagão, só quem tem o farol tem lanterna
    let n = 0; const luz = (x, y, raio, a) => { if (n < 48 && x > sx - raio && x < sx + W / Z + 80 + raio) this.luzes[n++].setPosition(x - sx, y - sy).setScale(raio / 64).setAlpha(a); };
    luz(j.x, j.y, this.bolha ? 74 : forte ? 62 : falta ? 40 : 46, 0.95);
    for (const o of this.prensas.getChildren()) luz(o.x, o.y + 8, 30, 0.6);
    for (const o of this.lasers.getChildren()) if (o.ligado) luz(o.x, o.y + 40, 60, 0.7);
    if (this.robo) luz(this.robo.x, this.robo.y, this.robo.bolha ? 74 : 44, 0.9);
    for (const [x, y, r, a] of this.lampadas) luz(x, y, r + Math.sin(agora / 500 + x) * 3, a);
    for (const t of this.tiros.getChildren()) luz(t.x, t.y, 40, 0.9);
    for (const o of this.itens.getChildren()) if (o.active && !o.segredo) luz(o.x, o.y, o.tipo === 'o' ? 15 : 34, o.tipo === 'o' ? 0.55 : 0.85);
    for (const o of this.bichos.getChildren()) if (o.active) luz(o.x, o.y, 15, 0.6); // perigo nunca fica invisível
    for (const o of this.pontos.getChildren()) luz(o.x, o.y, o.aceso ? 60 : 24, 0.85);
    for (const o of [this.porta, ...this.moveis.getChildren()]) luz(o.x, o.y, 40, 0.6);
    for (const o of this.espinhos.getChildren()) luz(o.x, o.y + 2, 13, 0.45);
    const alvo = ent.luz ? Math.atan2(ent.luz.y - j.y, ent.luz.x - j.x) : this.arte.flipX ? Math.PI : 0;
    this.angLuz = Phaser.Math.Angle.RotateTo(this.angLuz, alvo, dt / 90);
    this.cone.setPosition(j.x - sx, j.y - sy - 1).setRotation(this.angLuz).setScale(forte ? 1.25 : 0.85, forte ? 1.2 : 0.8);
    this.escuro.clear().fill(0x05030c, 0.84 * this.breu).erase([...(falta && !forte ? [] : [this.cone]), ...this.luzes.slice(0, n)]);
  }

  // ---------- acontecimentos ----------
  achatar(sx, sy, ms = 160) { this.tweens.killTweensOf(this.arte); this.arte.setScale(sx, sy); this.tweens.add({ targets: this.arte, scaleX: 1, scaleY: 1, duration: ms, ease: 'Back.out' }); }
  congelar(ms) { this.physics.world.pause(); this.time.delayedCall(ms, () => { if (!this.fim) this.physics.world.resume(); }); }
  aviso(x, y, txt, tint, ms = 750) {
    const t = this.add.text(x, y, txt, { fontFamily: 'Pixel', fontSize: '24px', color: '#' + tint.toString(16).padStart(6, '0') }).setOrigin(0.5).setScale(1 / Z).setDepth(12);
    this.tweens.add({ targets: t, y: y - 18, alpha: { from: 1, to: 0 }, duration: ms, ease: 'Quad.in', onComplete: () => t.destroy() });
  }

  ganharMoeda(x, y) {
    const t = this.agora; this.combo = t < this.comboAte ? this.combo + 1 : 0; this.comboAte = t + 900;
    this.moedas++; this.somar(PONTOS.moeda); Som.moeda(this.combo); this.brilho.explode(9, x, y); this.events.emit('placar', 'moeda');
  }
  pegar(o) {
    if (this.morto) return;
    o.disableBody(true, true);
    if (o.tipo === 'o') return this.ganharMoeda(o.x, o.y);
    this.brilho.explode(26, o.x, o.y); this.cameras.main.flash(120, 125, 240, 255, true); Som.chave();
    if (o.tipo === 'g') { this.gemas++; this.achadas.push(o.id); this.aviso(o.x, o.y - 8, this.gemas === 3 ? 'TODAS AS GEMAS!' : 'GEMA ' + this.gemas + '/3', AZUL); this.events.emit('placar', 'gema'); if (this.gemas === 3) this.trinca(o); }
    else { this.temChave = true; this.aviso(o.x, o.y - 8, this.peca.nome + '!', OURO); this.events.emit('placar', 'chave'); }
  }
  trinca(o) { // as três gemas do nível: fanfarra própria e chuva de brilhos
    Som.trinca(); this.events.emit('placar', 'trinca');
    [AZUL, OURO, BRANCO, VIOLETA, AZUL].forEach((c, i) => this.time.delayedCall(i * 130, () => { this.brilho.setParticleTint(c); this.brilho.explode(30, o.x + (i - 2) * 12, o.y - (i % 2) * 14); this.brilho.setParticleTint(OURO); }));
  }
  bater(t) {
    const z = this.zn, x = t.getCenterX(), y = t.getCenterY();
    t.index = S.blocoUsado; t.tint = z.deco; t.alpha = 0;
    const b = this.add.image(x, y, 't', S.blocoUsado).setTint(z.deco).setDepth(6);
    this.tweens.add({ targets: b, y: y - 6, duration: 70, yoyo: true, ease: 'Quad.out', onComplete: () => { b.destroy(); t.alpha = 1; } });
    const m = this.add.image(x, y - 10, 't', S.moeda[0]).setTint(OURO).setDepth(6);
    this.tweens.add({ targets: m, y: y - 34, duration: 230, ease: 'Quad.out', onComplete: () => { this.ganharMoeda(m.x, m.y); m.destroy(); } });
    this.cameras.main.shake(70, 0.0025); Som.bloco();
    this.bichos.getChildren().forEach(c => { if (c.active && c.body.enable && Math.abs(c.x - x) < 12 && Math.abs(c.y - (y - 16)) < 10) this.esmagar(c); });
  }
  armar(o) {
    if (this.armado || this.morto) return; this.pegarArma();
    o.setFrame(S.bauAberto); this.brilho.explode(30, o.x, o.y); this.cameras.main.flash(120, 125, 240, 255, true); Som.chave();
    this.aviso(o.x, o.y - 26, this.pads().length ? 'TIRO: X, B OU R2' : 'TIRO: CLIQUE OU X', AZUL, 3500); this.orbe.setPosition(o.x, o.y - 8); this.events.emit('placar', 'arma');
  }
  pegarArma() { this.armado = true; this.orbe.setPosition(this.jog.x, this.jog.y - 8); this.input.setDefaultCursor('crosshair'); this.baus.getChildren().forEach(o => o.setFrame(S.bauAberto)); }
  atirar(mira) { // mira: ponto do mundo (mouse) ou nada, e aí sai reto para a frente
    const j = this.jog, o = this.orbe, a = mira ? Math.atan2(mira.y - j.y, mira.x - j.x) : this.arte.flipX ? Math.PI : 0;
    if (mira && Math.abs(mira.x - j.x) > 1) this.arte.flipX = mira.x < j.x; // reto para cima não vira o Zib
    this.recarga = this.agora + 240;
    this.disparar(j, a); // sai do Zib, e não da esfera, para nunca nascer do outro lado de uma parede
    o.setPosition(j.x + Math.cos(a) * 12, j.y + Math.sin(a) * 12).setScale(1.8); // coice visual
    this.cameras.main.shake(50, 0.0015); Som.tiro();
  }
  disparar(j, a) {
    const forte = Salvo.tem('canhao'), t = this.tiros.create(j.x, j.y + 1, 't', S.tiro).setTint(forte ? LARANJA : j === this.jog ? AZUL : 0xffe9a0).setScale(forte ? 1.7 : 1).setDepth(8); t.body.setSize(8, 8);
    t.ate = this.agora + (forte ? 1000 : 750); this.physics.velocityFromRotation(a, 270, t.body.velocity);
  }
  apagar(t) { this.brilho.setParticleTint(AZUL); this.brilho.explode(8, t.x, t.y); this.brilho.setParticleTint(OURO); t.destroy(); }
  quicar(o) {
    const j = this.jog; if (this.morto || j.body.velocity.y < 0) return;
    j.body.setVelocityY(-465); this.molaAte = this.agora + 80; /* o botão de pulo não pode cortar a mola */ this.pulando = false; this.coyote = 0; this.saltoAr = true; this.achatar(0.6, 1.5, 300); Som.mola();
    this.poeira.setParticleTint(AZUL); this.poeira.explode(10, o.x, o.y);
    o.setFrame(S.mola[0]); this.time.delayedCall(60, () => o.setFrame(S.mola[2])); this.time.delayedCall(260, () => o.setFrame(S.mola[1]));
  }
  salvar(o) {
    if (o.aceso || this.morto) return; o.aceso = true; this.volta = { x: o.x, y: o.y }; this.vida = this.vidaMax; this.events.emit('placar', 'vida');
    o.setFrame(S.placaOn).setTint(OURO); this.brilho.explode(22, o.x, o.y); this.aviso(o.x, o.y - 14, 'SALVO', OURO); Som.ponto();
    this.tweens.add({ targets: o, scaleY: { from: 1.4, to: 1 }, scaleX: { from: 0.7, to: 1 }, duration: 350, ease: 'Elastic.out' });
  }
  tocarBicho(b) {
    const j = this.jog; if (this.morto || !b.body.enable) return;
    if (this.vyAntes > 20 && j.body.bottom < b.body.center.y + 5) {
      this.pisar(b);
      j.body.setVelocityY(this.segurando ? -330 : -230); this.pulando = false; this.achatar(1.3, 0.75);
    } else if (this.coberto() && 'WHT'.includes(b.tipo)) { b.dir = b.x < j.x ? -1 : 1; b.foge = this.agora + 800; this.ferir(b.x); // bate na bolha e dá meia-volta
    } else if (!(b.fechado > this.agora)) this.ferir(b.x); // de casca fechada, não machuca
  }
  pisar(b) {
    if (b.tipo === 'Z') this.acertar(b, 3);
    else if (b.tipo === 'T') { b.fechado = this.agora + 2200; b.setVelocityX(0); Som.ricochete(); this.poeira.setParticleTint(PERIGO); this.poeira.explode(8, b.x, b.y - 4); } else this.esmagar(b);
  }
  // A cada 5.000 pontos na fase, um coração de volta. Com a vida cheia, moedas.
  somar(n) {
    const antes = Math.floor(this.placar / PONTOS.premio), j = this.jog; this.placar += n;
    if (Math.floor(this.placar / PONTOS.premio) === antes || this.morto) return;
    const cura = this.vida < this.vidaMax; if (cura) { this.vida++; this.events.emit('placar', 'vida'); } else for (let i = 0; i < 5; i++) this.ganharMoeda(j.x, j.y);
    this.aviso(j.x, j.y - 24, cura ? '+1 CORAÇÃO' : '+5 MOEDAS', cura ? PERIGO : OURO); Som.seq([523, 659, 784, 1047], 0.07, 0.14); this.claros.explode(18, j.x, j.y);
  }
  // Derrotar um inimigo atrás do outro multiplica os pontos: x2, x3... até x5. Levar dano quebra a sequência.
  pontuar(b) {
    const t = this.agora, chefe = b.tipo === 'Z'; this.serie = t < this.serieAte ? Math.min(this.serie + 1, PONTOS.maximo) : 1; this.serieAte = t + PONTOS.janela;
    const v = chefe ? 1 : this.serie, p = PONTOS[b.tipo] * v; this.somar(p); this.abates++;
    this.aviso(b.x, b.y - 8, '+' + p + (v > 1 ? ' x' + v : ''), v > 1 ? OURO : BRANCO); if (v > 1) Som.moeda(v * 2); this.events.emit('placar', 'pontos');
  }
  esmagar(b) {
    b.body.enable = false; b.setFrame({ W: 324, H: 344, F: 382, X: S.aranha, M: 384, T: 364, R: 386, V: 366 }[b.tipo]).setTint(BRANCO);
    this.time.delayedCall(70, () => b.setTint(PERIGO));
    if (b.fios) b.fios.forEach(f => f.setVisible(false));
    this.cacos.explode(16, b.x, b.y); this.pontuar(b);
    this.tweens.add({ targets: b, alpha: 0, delay: 260, duration: 160, onComplete: () => b.disableBody(true, true) });
    this.cameras.main.shake(110, 0.005); this.congelar(55); Som.pisao();
  }
  acertar(b, dano) { // só o guardião tem barra de vida
    if (!this.chefe) return; b.vidas -= dano; this.events.emit('chefe', Math.max(0, b.vidas / b.vidaMax)); Som.pisao();
    b.setTint(BRANCO); this.time.delayedCall(60, () => b.active && b.setTint(PERIGO)); this.cacos.explode(4 * dano, b.x, b.y);
    if (b.vidas > 0) return;
    this.pontuar(b); b.body.enable = false; this.chefe = null; this.balas.clear(true, true); this.invul = this.agora + 2500; Som.zona = 7;
    this.time.addEvent({ delay: 130, repeat: 9, callback: () => { this.cacos.explode(14, b.x + Phaser.Math.Between(-22, 22), b.y + Phaser.Math.Between(-20, 20)); this.cameras.main.shake(120, 0.008); Som.pisao(); b.setTint(b.tintTopLeft === BRANCO ? PERIGO : BRANCO); } });
    this.time.delayedCall(1450, () => {
      this.claros.explode(60, b.x, b.y); this.cacos.explode(60, b.x, b.y); this.cameras.main.flash(260, 255, 255, 255); Som.vitoria(); this.events.emit('chefe', null);
      const cai = (o, x) => this.tweens.add({ targets: o, y0: b.y1 + 17, x, duration: 600, ease: 'Bounce.out' });
      if (this.jaTem) for (let i = -4; i <= 4; i++) cai(this.item('o', b.x, b.y), b.x + i * 11); else cai(this.item('K', b.x, b.y), b.x); // sem peça, solta moedas
      b.disableBody(true, true);
    });
  }
  devolver(t) { const r = this.tiros.create(t.x, t.y, 't', S.tiro).setTint(AZUL).setDepth(8); r.body.setSize(8, 8); r.ate = this.agora + 900; r.dano = 3; r.body.velocity.set(-t.body.velocity.x * 2, -t.body.velocity.y * 2); } // a bolha devolve o tiro
  bala(x, y, ang, vel) { const t = this.balas.create(x, y, 't', S.tiro).setTint(PERIGO).setDepth(8); t.body.setSize(6, 6); t.ate = this.agora + 2200; this.physics.velocityFromRotation(ang, vel * dif().tiro, t.body.velocity); }
  ferir(deX) {
    const j = this.jog; if (!this.livre || this.morto || this.fim || this.agora < this.invul) return; // atrás do título (livre = false) ninguém apanha
    if (this.coberto()) { if (this.agora > this.batida) { this.batida = this.agora + 300; Som.ricochete(); this.rastro.explode(10, j.x, j.y); } return; }
    if (!Salvo.infinito) this.vida--; this.serieAte = 0; this.events.emit('placar', 'vida'); Som.dano(); this.cacos.explode(12, j.x, j.y);
    this.cameras.main.shake(220, 0.011); this.cameras.main.flash(90, 255, 85, 119, true);
    if (this.vida <= 0) return this.morrer();
    this.invul = this.agora + 1300; this.semControle = this.agora + 220;
    const lado = deX === undefined ? (this.arte.flipX ? 1 : -1) : (j.x < deX ? -1 : 1);
    j.body.setVelocity(130 * lado, -210); this.pulando = false; this.congelar(70);
  }
  criarAnel() { return Array.from({ length: 26 }, (_, i) => this.add.image(0, 0, 't', 'px').setTint(i % 3 ? 0xd9c8ff : BRANCO).setScale(1.5).setDepth(11).setVisible(false)); }
  // Segurou: a bolha liga e gasta a carga. Soltou ou acabou: desliga e recarrega aos poucos.
  proteger(quer, dt, p = this, j = this.jog) { // p guarda o estado: o Zib (a própria fase) ou o robô
    const antes = p.bolha, apertou = quer && !p.querBolha, agora = this.agora; p.querBolha = quer;
    p.bolha = quer && p.carga > 0 && (antes || (apertou && p.carga >= BOLHA.minimo));
    p.carga = Phaser.Math.Clamp(p.carga + (p.bolha ? -dt : dt * BOLHA.dura / BOLHA.recarrega), 0, BOLHA.dura);
    if (p.bolha !== antes) { p.ligada = agora; Som.bolha(p.bolha); if (!p.bolha && quer) p.invul = Math.max(p.invul, agora + 400); }
    const r = 14 * Math.min(1, (agora - p.ligada) / 90) + (agora < p.batida ? 2 : 0) + Math.sin(agora / 120) * 0.6;
    const ve = p.bolha && (p.carga > 700 || Math.floor(agora / 70) % 2); // pisca quando está acabando
    p.anel.forEach((o, i) => { const a = i / p.anel.length * Math.PI * 2 + agora / 700; o.setVisible(!!ve).setPosition(j.x + Math.cos(a) * r, j.y + 1 + Math.sin(a) * r); });
  }
  morrer() {
    if (this.morto) return; this.morto = true; this.mortes++; const j = this.jog; if (!Salvo.infinito) Salvo.d.vidas--; Salvo.gravar(); this.events.emit('placar', 'vidas');
    j.body.enable = false; this.arte.setVisible(false); this.claros.explode(34, j.x, Math.min(j.y, ALT * T - 6));
    this.time.delayedCall(550, () => transicao(this, false, () => {
      if (Salvo.d.vidas < 1) return this.events.emit('acabou');
      this.vida = this.vidaMax; this.carga = BOLHA.dura; j.body.enable = true; j.body.reset(this.volta.x, this.volta.y);
      j.x = this.volta.x; j.y = this.volta.y; this.focar(1e4); this.arte.setVisible(true); this.invul = this.agora + 1200; this.morto = false;
      this.balas.clear(true, true); if (this.robo) this.chamarRobo(); const c = this.chefe; if (c) { c.vidas = c.vidaMax; this.chefe = null; Som.zona = 5; this.events.emit('chefe', null); } // a luta recomeça
      this.events.emit('placar', 'vida'); transicao(this, true);
    }));
  }
  // Gemas de outras partidas também contam, para o recorde poder ser batido ao rejogar.
  fecharConta(seg) {
    const moedas = this.moedas * PONTOS.moeda, c = { seg, moedas, inimigos: this.placar - moedas, gemas: this.gemas * PONTOS.gema + (this.gemas === 3 ? PONTOS.todas : 0), quedas: this.mortes ? 0 : PONTOS.semQueda, tempo: Math.max(0, PONTOS.tempo - Math.floor(seg)) * PONTOS.segundo };
    c.total = c.moedas + c.inimigos + c.gemas + c.quedas + c.tempo; c.antes = Salvo.d.recordes[NIVEL]; c.recorde = !Salvo.infinito && c.total > c.antes; if (c.recorde) Salvo.d.recordes[NIVEL] = c.total; return c;
  }
  // O que ainda dá para derrotar e pegar na fase. Sem nada sobrando, a fase foi perfeita.
  restam() {
    return { inimigos: this.bichos.getChildren().filter(b => b.active && b.body.enable && b.y < ALT * T).length,
      moedas: this.itens.getChildren().filter(i => i.active && i.tipo === 'o').length + this.blocos.filter(t => t.index === S.bloco).length };
  }
  sair(o) {
    if (this.fim || this.morto) return;
    if (!this.temChave) { if (this.agora > (this.avisou || 0)) { this.avisou = this.agora + 1500; this.aviso(o.x, o.y - 14, 'FALTA A PEÇA DA NAVE', OURO); } return; }
    this.fim = true; const ganhou = Salvo.d.vidas < VIDAS; if (ganhou) Salvo.d.vidas++; Salvo.d.banco += this.moedas; Salvo.d.nivel = Math.max(Salvo.d.nivel, NIVEL + 1); Salvo.d.arma = Salvo.d.arma || this.armado; Salvo.d.gemas = [...new Set([...Salvo.d.gemas, ...this.achadas])]; const conta = this.fecharConta((this.agora - this.t0) / 1000), r = this.restam(); conta.inimigosDe = [Math.max(0, this.total.inimigos - r.inimigos), this.total.inimigos]; conta.moedasDe = [Math.max(0, this.total.moedas - r.moedas), this.total.moedas];
    conta.perfeita = !r.inimigos && !r.moedas && this.gemas === 3; conta.vida = ganhou; conta.sonho = conta.perfeita && !Salvo.d.sonhos.includes(NIVEL); Salvo.gravar();
    this.jog.body.setVelocity(0, 0); this.physics.world.pause(); o.setFrame(S.portaAberta); Som.vitoria(); this.brilho.explode(50, o.x, o.y);
    this.tweens.killTweensOf(this.arte); this.arte.setFrame(S.parado).setScale(1);
    this.tweens.add({ targets: this.arte, x: o.x, scaleX: 0.2, scaleY: 0.2, alpha: 0, delay: 350, duration: 500 });
    if (this.robo) { this.robo.setVelocity(0, 0); this.tweens.add({ targets: this.robo, x: o.x, y: o.y, scaleX: 0.2, scaleY: 0.2, alpha: 0, delay: 500, duration: 500 }); }
    this.cameras.main.zoomTo(Z * 1.5, 1100, 'Sine.easeInOut'); this.cameras.main.pan(o.x, o.y, 1100, 'Sine.easeInOut');
    this.time.delayedCall(1100, () => transicao(this, false, () => this.events.emit('fim', conta)));
  }
  // ---------- laço ----------
  // Um joystick vira intenção de movimento. Serve para o Zib e para o robô do jogador 2.
  lerPad(p, j, noChao) {
    if (!p) return { x: 0, alvo: null };
    let x = (p.right ? 1 : 0) - (p.left ? 1 : 0);
    if (!x && Math.abs(p.leftStick.x) > 0.25) x = Phaser.Math.Clamp(p.leftStick.x * 1.45, -1, 1); // analógico: anda devagar se inclinar pouco, e na diagonal corre inteiro
    const rx = p.rightStick.x, ry = p.rightStick.y; // analógico direito: mira livre
    let alvo = Math.hypot(rx, ry) > 0.35 ? { x: j.x + rx * 80, y: j.y + ry * 80 } : null;
    if (!alvo) { // direcional ou analógico esquerdo: 8 direções. Para baixo, só no ar
      const dx = (p.right ? 1 : 0) - (p.left ? 1 : 0) || p.leftStick.x, dy = (p.down ? 1 : 0) - (p.up ? 1 : 0) || p.leftStick.y;
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4;
      if (Math.hypot(dx, dy) > 0.35 && !(noChao && Math.abs(a - Math.PI / 2) < 0.1)) alvo = { x: j.x + Math.cos(a) * 80, y: j.y + Math.sin(a) * 80 };
    }
    return { x, alvo, pulo: p.A, tiro: p.X || p.B || p.R2 > 0.3, escudo: p.L2 > 0.3 };
  }
  // Quem joga com o quê, no modo 2 jogadores: com dois joysticks, um para cada (o teclado também move o Zib);
  // com um só, ele é do Zib e o robô fica no teclado e mouse; sem nenhum, o Zib usa o teclado e o robô age sozinho.
  pads() { return this.input.gamepad ? this.input.gamepad.getAll().filter(p => navigator.getGamepads()[p.index]) : []; } // o Phaser não esquece o joystick desligado
  roboNoTeclado() { return !!this.robo && Parceiro.modo === 2 && this.pads().length === 1; }
  lerTeclado() {
    const k = this.teclas, mouse = this.input.activePointer, dedo = mouse.wasTouch;
    if (mouse.x !== this.mx || mouse.y !== this.my || mouse.leftButtonDown()) this.miraMouse = !dedo;
    this.mx = mouse.x; this.my = mouse.y;
    const ponto = this.miraMouse ? this.cameras.main.getWorldPoint(mouse.x, mouse.y) : null, clique = !dedo && mouse.leftButtonDown();
    return { x: (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0), pulo: k.SPACE.isDown || k.UP.isDown || k.W.isDown,
      tiro: clique || k.X.isDown || k.J.isDown, escudo: (!dedo && mouse.rightButtonDown()) || k.C.isDown || k.K.isDown, ponto, alvo: clique ? ponto : null };
  }
  entrada() {
    const m = this.toque, p = this.lerPad(this.pads()[0], this.jog, this.noChao), alvo = p.alvo, t = this.roboNoTeclado() ? {} : this.lerTeclado();
    if (alvo) { this.miraMouse = false; t.ponto = null; }
    return { x: t.x || (m.d ? 1 : 0) - (m.e ? 1 : 0) || p.x, pulo: !!(t.pulo || m.p || p.pulo), tiro: !!(t.tiro || m.t || p.tiro), escudo: !!(t.escudo || m.q || p.escudo),
      mira: t.alvo || alvo, luz: alvo || t.ponto, pad: alvo };
  }

  // Câmera própria: mesma suavidade em 60 ou 144 Hz e sem tremer, porque para sempre em um pixel inteiro da tela.
  focar(dt) {
    const j = this.jog, lx = W / Z, ly = H / Z, perto = (a, b, v) => a + (b - a) * (1 - Math.exp(-v * dt / 1000));
    this.frente = perto(this.frente, this.arte.flipX ? -34 : 34, 2.2);
    const x = Phaser.Math.Clamp(j.x + this.frente, lx / 2, LARG * T - lx / 2), y = Phaser.Math.Clamp(j.y - 14, ly / 2, ALT * T - ly / 2);
    this.camX = perto(this.camX ?? x, x, 8); this.camY = perto(this.camY ?? y, y, 7);
    this.cameras.main.setScroll(Math.round(this.camX * Z) / Z - W / 2, Math.round(this.camY * Z) / Z - H / 2);
  }

  update(_, dt) {
    const j = this.jog, b = j.body, cam = this.cameras.main, wv = cam.worldView; dt = this.dt = Math.min(dt, PASSO_MAX); const agora = this.agora += dt;
    const ent = this.livre && !this.fim ? this.entrada() : { x: 0, pulo: false, tiro: false };
    const gelo = this.physics.world.isPaused, apertou = !gelo && ent.pulo && !this.segurando; if (!gelo) this.segurando = ent.pulo; // pulo apertado durante o congelamento vale quando ele acaba

    if (!this.morto && !this.fim && !this.physics.world.isPaused) {
      const chao = (b.blocked.down || b.touching.down) && agora > (this.molaAte || 0), solto = agora > (this.semControle || 0); let derrapa = false;
      this.coyote = chao ? 90 : this.coyote - dt; this.buffer = apertou ? 110 : this.buffer - dt;
      if (chao && !this.noChao && this.vyAntes > 120) {
        const f = Math.min(this.vyAntes / 360, 1); this.achatar(1 + 0.4 * f, 1 - 0.35 * f); Som.pouso();
        this.poeira.setParticleTint(this.zn.linha); this.poeira.explode(4 + 8 * f, j.x, b.bottom);
      }
      if (solto) {
        const v = b.velocity.x, alvo = ent.x * MOV.max, contra = v * ent.x < 0, sobra = !ent.x || (!contra && Math.abs(v) > Math.abs(alvo));
        // arranca rápido, ganha velocidade aos poucos, desliza ao soltar e derrapa ao inverter
        const ac = (contra ? (chao ? MOV.derrapa : MOV.viraNoAr) : sobra ? (chao ? MOV.solta : MOV.soltaNoAr) : Math.abs(v) < 35 ? MOV.arranque : MOV.acelera) * dt / 1000;
        b.velocity.x = Math.abs(alvo - v) <= ac ? alvo : v + Math.sign(alvo - v) * ac;
        derrapa = chao && contra && Math.abs(v) > 25;
        if (chao) this.saltoAr = true;
        if (apertou && !chao && this.coyote <= 0 && this.saltoAr && Salvo.tem('propulsor')) { // pulo duplo
          this.saltoAr = false; this.buffer = 0; this.pulando = true; b.setVelocityY(-300); this.achatar(0.75, 1.3, 220); Som.jato(); this.jato.explode(14, j.x, b.bottom);
        }
        if (this.buffer > 0 && this.coyote > 0) {
          b.setVelocityY(-MOV.pulo - MOV.puloCorrendo * Math.min(1, Math.abs(b.velocity.x) / MOV.max)); b.velocity.x += this.velPlat || 0; this.buffer = this.coyote = 0; this.pulando = true; this.achatar(0.72, 1.32, 220); Som.pulo();
          this.poeira.setParticleTint(this.zn.linha); this.poeira.explode(7, j.x, b.bottom);
        }
      }
      if (this.pulando && !ent.pulo && b.velocity.y < -90) { b.velocity.y *= 0.45; this.pulando = false; }
      b.setGravityY(b.velocity.y > 0 ? 300 : 0); // cai mais rápido do que sobe
      if (ent.pulo && b.velocity.y > 55 && Salvo.tem('turbo')) { b.velocity.y = 55; if (Math.random() < dt / 30) this.jato.explode(1, j.x, b.bottom); } // plana
      if (chao && (derrapa || Math.abs(b.velocity.x) > 60) && agora > this.passoAte) { this.passoAte = agora + (derrapa ? 35 : 130); if (derrapa) Som.derrapa(); this.poeira.setParticleTint(this.zn.deco); this.poeira.explode(2, j.x - 4 * Math.sign(b.velocity.x), b.bottom); }
      if (b.velocity.y > 360) b.velocity.y = 360;
      this.noChao = chao; this.vyAntes = b.velocity.y;
      if (ent.x) this.arte.flipX = ent.x < 0;
      const vel = Math.abs(b.velocity.x), corre = vel > 8; this.andado += Math.max(vel, 30) * dt / 1000; // a perna acompanha a velocidade
      this.arte.setFrame(!solto ? S.apanha : !chao ? S.pula : derrapa ? S.apanha : corre ? S.corre[Math.floor(this.andado / 10) % 2] : agora % 2600 < 140 ? S.agacha : S.parado);
      if (this.armado && ent.tiro && solto && agora > this.recarga) this.atirar(ent.mira);
      if (this.livre && j.y > ALT * T + 20) { this.vida = 0; this.events.emit('placar', 'vida'); Som.dano(); cam.shake(200, 0.01); this.morrer(); }
    }
    if (!this.fim) { this.arte.setPosition(Math.round(j.x * Z) / Z, Math.round((j.y + 8) * Z) / Z); this.arte.alpha = agora < this.invul && Math.floor(agora / 70) % 2 ? 0.25 : 1; }
    if (!this.fim && !this.morto) this.focar(dt);
    if (Salvo.tem('escudo')) this.proteger(!!ent.escudo && !this.morto, dt);
    if (this.robo && !this.fim && !this.physics.world.isPaused) this.guiarRobo(dt, agora);
    if (this.armado) { // a esfera flutua atrás do coelho
      const o = this.orbe, q = 1 - Math.exp(-9 * dt / 1000);
      const a = ent.pad && Math.atan2(ent.pad.y - j.y, ent.pad.x - j.x), r = ent.pad ? 1 - Math.exp(-25 * dt / 1000) : q; // no joystick, a esfera aponta a mira
      o.x += ((ent.pad ? j.x + Math.cos(a) * 15 : j.x + (this.arte.flipX ? 11 : -11)) - o.x) * r; o.y += ((ent.pad ? j.y + 1 + Math.sin(a) * 15 : j.y - 9 + Math.sin(agora / 240) * 2) - o.y) * r; o.setScale(o.scaleX + (1 - o.scaleX) * q).setVisible(!this.morto && !this.fim);
    }
    for (const t of [...this.tiros.getChildren()]) {
      const cx = Math.floor(t.x / T), cy = Math.floor(t.y / T), bl = this.chao.getTileAt(cx, cy);
      if (bl && bl.index === S.bloco) { this.apagar(t); this.bater(bl); }
      else if (this.solido(cx, cy) || (bl && bl.index === S.blocoUsado) || agora > t.ate) this.apagar(t);
      else { t.rotation += dt / 60; if (Math.random() < dt / 30) { this.rastro.explode(1, t.x, t.y); } }
    }

    for (const o of this.itens.getChildren()) if (o.active) { o.y = o.y0 + Math.sin(agora / 260 + o.fase) * 2; if (o.tipo === 'o') o.setFrame(S.moeda[Math.floor(agora / 220 + o.fase) % 4 === 3 ? 1 : 0]); }
    for (const o of this.moveis.getChildren()) {
      if (o.x >= o.x1) o.setVelocityX(-38); else if (o.x <= o.x0) o.setVelocityX(38);
      o.partes.forEach((p, i) => p.setX(o.x + (i - 1) * T));
    }
    for (const d of this.dicas) { // a dica aparece quando o Zib chega perto e some conforme ele passa, sem voltar
      const v = j.x - d.o.x; d.resta = Math.min(d.resta ?? 1, Phaser.Math.Clamp(1 - (v - 24) / 60, 0, 1)); d.o.setAlpha(0.85 * Math.min(d.resta, Phaser.Math.Clamp(1 + (v + 90) / 50, 0, 1)));
    }
    for (const p of this.pontes) this.balancar(p, agora, dt);
    for (const o of this.correias) o.tilePositionX -= o.vai * 45 * dt / 1000;
    for (const o of this.lasers.getChildren()) { // apagado, aviso fino piscando, ligado
      const t = (agora + o.fase) % 2600, liga = t > 1700; if (liga && !o.ligado && o.x > wv.x && o.x < wv.right) Som.laser(); o.ligado = liga;
      o.feixe.setVisible(t > 1200).setAlpha(liga ? 0.85 + Math.sin(agora / 25) * 0.15 : Math.floor(agora / 60) % 2 ? 0.5 : 0.15).setDisplaySize(liga ? 5 : 1, o.body.height); o.boca.setTint(t > 1200 ? PERIGO : this.zn.deco);
    }
    if (this.falsos.length) { // passagem secreta: um brilho fraco denuncia a entrada
      const dentro = '%G'.includes((MAPA[Math.floor(j.y / T)] || [])[Math.floor(j.x / T)] || '.');
      for (const o of this.falsos) o.alpha += ((dentro && Math.abs(o.x - j.x) < 80 ? 0.25 : 1) - o.alpha) * (1 - Math.exp(-12 * dt / 1000));
      if (agora > (this.dica || 0)) { this.dica = agora + 1500; for (const [x, y] of this.entradas) this.rastro.explode(2, x, y); }
    }
    if (Salvo.tem('navegador')) this.navegar();
    for (const o of this.prensas.getChildren()) this.prensar(o, agora, wv);
    for (const t of [...this.balas.getChildren()]) { t.rotation += dt / 80; if (agora > t.ate || this.solido(Math.floor(t.x / T), Math.floor(t.y / T))) t.destroy(); }
    for (const o of this.bichos.getChildren()) if (o.active && o.body.enable) this.mover(o, agora, wv);

    this.areaAr.setPosition(wv.x - 40, wv.y + (this.zona === 2 ? 60 : 0));
    if (this.nivel.apagao) this.faltaLuz(agora);
    for (const h of this.helices) h.rotation += h.vel * dt / 1000 * (1 - this.breu); // sem luz, param
    if (this.escuro && this.breu) this.iluminar(ent, dt);
  }

  // Plataforma flutuante: mais de 1 s em cima, treme e cai. Volta sozinha depois de um tempo.
  balancar(p, agora, dt) {
    const j = this.jog.body, X = p.x * T, tiles = () => Array.from({ length: p.n }, (_, i) => this.chao.getTileAt(p.x + i, p.y)), muda = (c, v) => tiles().forEach((t, i) => { t.alpha = v; t.setCollision(false, false, c, false); MAPA[p.y][p.x + i] = c ? '=' : '.'; });
    if (!p.est) {
      const em = this.noChao && !this.morto && Math.abs(j.bottom - p.y * T) < 2 && j.right > X && j.x < X + p.n * T; p.peso = em ? p.peso + dt : 0;
      if (p.peso > 1000) { p.est = 'treme'; p.ate = agora + 550; p.ims = tiles().map(t => { t.alpha = 0; return this.add.image(t.getCenterX(), t.getCenterY(), 't', t.index).setTint(t.tint).setDepth(3); }); Som.derrapa(); }
    } else if (p.est === 'treme') {
      p.ims.forEach((o, i) => o.setPosition(X + i * T + 8 + Math.sin(agora / 14) * 1.3, p.y * T + 8 + Math.sin(agora / 11 + i) * 0.7)); if (Math.random() < dt / 60) { this.poeira.setParticleTint(this.zn.linha); this.poeira.explode(1, X + Math.random() * p.n * T, p.y * T + 10); }
      if (agora > p.ate) { p.est = 'caiu'; p.ate = agora + 3500; muda(false, 0); Som.bloco(); p.ims.forEach(o => this.tweens.add({ targets: o, y: o.y + 130, angle: Phaser.Math.Between(-60, 60), alpha: 0, duration: 650, ease: 'Quad.in', onComplete: () => o.destroy() })); }
    } else if (agora > p.ate) { p.est = ''; p.peso = 0; muda(true, 1); this.brilho.explode(6, X + p.n * 8, p.y * T + 6); }
  }

  // Navegador montado: uma seta em volta do Zib aponta a gema mais próxima que falta. Sem gemas, aponta moedas, blocos e inimigos, para fechar a fase perfeita.
  navegar() {
    const j = this.jog, s = this.seta || (this.seta = this.add.image(0, 0, 't', 93).setTint(AZUL).setDepth(11).setScale(0.6)); let g = null, d = 1e9;
    const ve = (os, tint) => { for (const o of os) { const k = Math.hypot(o.x - j.x, o.y - j.y); if (k < d) { d = k; g = o; s.setTint(tint); } } }, itens = q => this.itens.getChildren().filter(o => o.active && o.tipo === q);
    ve(itens('g'), AZUL); if (!g) { ve(itens('o'), OURO); ve(this.blocos.filter(t => t.index === S.bloco).map(t => ({ x: t.getCenterX(), y: t.getCenterY() })), OURO); ve(this.bichos.getChildren().filter(o => o.active && o.body.enable && o.y < ALT * T), PERIGO); }
    s.setVisible(!!g && d > 44 && !this.morto && !this.fim); if (!g) return;
    const a = Math.atan2(g.y - j.y, g.x - j.x); s.setPosition(j.x + Math.cos(a) * 25, j.y + Math.sin(a) * 25).setRotation(a).setAlpha(0.55 + Math.sin(this.agora / 200) * 0.25);
  }

  // Guardião: voa e atira em leque, para em cima do Zib, despenca, descansa e sobe. Com metade da vida, fica bravo.
  guardar(o, agora) {
    const j = this.jog, bravo = o.vidas < o.vidaMax * (dif().todos ? 0.7 : 0.5), vai = (e, ms) => { o.est = e; o.ate = agora + ms; o.yi = o.y; }, ar = o.y0 + Math.sin(agora / 400) * 5;
    if (!this.chefe) {
      o.setPosition(o.x0, ar); if (this.morto || Math.abs(j.x - o.x0) > 10 * T) return;
      this.chefe = o; vai('voa', 2600); o.atira = agora + 1100; Som.zona = 6; Som.guincho(); this.events.emit('chefe', 1); return;
    }
    if (o.est === 'voa') {
      const alvo = Phaser.Math.Clamp(j.x, o.x0 - 9 * T, o.x0 + 9 * T), v = (bravo ? 78 : 56) * dif().ritmo * this.dt / 1000;
      o.setPosition(o.x + Phaser.Math.Clamp(alvo - o.x, -v, v), ar);
      if (agora > o.atira && !this.morto) { o.atira = agora + (bravo ? 1050 : 1350) * dif().pausa; const n = bravo ? 2 : 1, a = Math.atan2(j.y - o.y, j.x - o.x); for (let i = -n; i <= n; i++) this.bala(o.x, o.y + 8, a + i * 0.3, 105); Som.torreta(); }
      if (agora > o.ate) { o.xi = o.x; vai('mira', 620); Som.guincho(); }
    } else if (o.est === 'mira') { o.setX(o.xi + Math.sin(agora / 16) * 1.5).setTint(Math.floor(agora / 60) % 2 ? BRANCO : PERIGO); if (agora > o.ate) { o.setX(o.xi).setTint(PERIGO); vai('cai', 230); } }
    else if (o.est === 'cai') {
      const k = Math.min(1, 1 - (o.ate - agora) / 230); o.setY(o.yi + (o.y1 - o.yi) * k * k);
      if (k === 1) { vai('chao', (bravo ? 850 : 1250) * dif().pausa); this.cameras.main.shake(160, 0.009); Som.prensa(); this.poeira.setParticleTint(this.zn.linha); this.poeira.explode(20, o.x, o.y1 + 22); this.bala(o.x - 18, o.y1 + 16, Math.PI, 120); this.bala(o.x + 18, o.y1 + 16, 0, 120); }
    } else if (o.est === 'chao') { if (agora > o.ate) vai('sobe', 700); }
    else { const k = Math.min(1, 1 - (o.ate - agora) / 700); o.setY(o.yi + (ar - o.yi) * k); if (k === 1) { vai('voa', bravo ? 1900 : 2600); o.atira = agora + 500; } }
  }

  // Ciclo da prensa: espera, treme, cai, segura e sobe.
  prensar(o, agora, wv) {
    const t = (agora + o.fase) % 2800, k = t < 1400 ? 0 : t < 1580 ? ((t - 1400) / 180) ** 2 : t < 2000 ? 1 : 1 - (t - 2000) / 800;
    const y = Math.round((o.y0 + (o.y1 - o.y0) * k) * Z) / Z, treme = t > 1000 && t < 1400 ? Math.sin(agora / 14) * 0.8 : 0;
    if (t >= 1580 && t < 2000 && !o.bateu && o.x > wv.x && o.x < wv.right) { this.cameras.main.shake(90, 0.005); Som.prensa(Phaser.Math.Clamp(1.25 - Math.abs(o.x - this.jog.x) / 190, 0.3, 1)); this.poeira.setParticleTint(this.zn.linha); this.poeira.explode(8, o.x, o.y1 + 22); }
    o.bateu = t >= 1580; o.t = t; o.y = y; o.partes.forEach((p, i) => p.setPosition(o.x + (i < 6 ? (i % 2 ? 8 : -8) : 0) + treme, y + p.dy));
  }

  mover(o, agora, wv) {
    if (o.tipo === 'Z') return this.guardar(o, agora);
    if (o.tipo === 'R' || o.tipo === 'V') { // torreta e drone: miram, piscam e atiram
      const j = this.jog, perto = !this.morto && Math.abs(j.x - o.x) < 150 && Math.abs(j.y - o.y) < (o.tipo === 'V' ? 150 : 80); o.setVelocityX(0).setFlipX(j.x > o.x);
      if (o.tipo === 'V') { const alvo = perto ? Phaser.Math.Clamp(j.x, o.x0 - 80, o.x0 + 80) : o.x0, v = 42 * dif().ritmo * this.dt / 1000; o.setPosition(o.x + Phaser.Math.Clamp(alvo - o.x, -v, v), o.y0 + Math.sin(agora / 300) * 4); }
      if (!perto) { o.atira = agora + 900; return; }
      if (!(o.vidas < 3 && agora < o.atira - 600)) o.setTint(o.atira - agora < 400 && Math.floor(agora / 60) % 2 ? BRANCO : PERIGO);
      if (agora < o.atira) return;
      o.atira = agora + 2000 * dif().pausa; this.bala(o.x, o.y - 2, Math.atan2(j.y - o.y, j.x - o.x), 115); Som.torreta(); return;
    }
    const z = this.jog, D = dif();
    if (D.todos && !(o.fechado > agora)) { // no Difícil, todo mundo atira
      const vê = !this.morto && o.x > wv.x && o.x < wv.right && Math.hypot(z.x - o.x, z.y - o.y) < 150;
      o.atira = Math.max(o.atira || agora + (o.x0 * 37) % 1500, vê ? 0 : agora + 800);
      o.setTint(o.atira - agora < 400 && Math.floor(agora / 60) % 2 ? BRANCO : PERIGO);
      if (agora > o.atira) { o.atira = agora + 2800; this.bala(o.x, o.y, Math.atan2(z.y - o.y, z.x - o.x), 75); Som.torreta(); }
    }
    if (o.tipo === 'F') { const a = D.caca ? 40 : 22; o.setPosition(o.x0 + Math.sin(agora * D.ritmo / 1100) * a, o.y0 + Math.sin(agora * D.ritmo / 420) * 14); o.setFrame(o.quadros[Math.floor(agora / 70) % 2]); return; }
    if (o.tipo === 'X') {
      o.y = o.y0 + (Math.sin(agora * D.ritmo / 900) + 1) * (D.caca ? 32 : 26);
      o.fios.forEach((f, i) => { const y = o.y - 14 - i * T; f.setPosition(o.x, y).setVisible(y > o.y0 - 12); });
      return;
    }
    if (o.tipo === 'M') { // dorme no teto, treme, mergulha até onde o Zib estava e volta
      const j = this.jog;
      if (!o.voo && !this.morto && agora > (o.descansa || 0) && Math.abs(j.x - o.x0) < (D.caca ? 104 : 84) && j.y > o.y0) { o.voo = agora + 380; Som.guincho(); }
      if (!o.voo) { o.setPosition(o.x0, o.y0).setFrame(384).setFlipY(true); return; }
      if (agora < o.voo) { o.setX(o.x0 + Math.sin(agora / 18) * 1.5); o.ax = j.x; o.ay = j.y - 2; return; }
      const t = (agora - o.voo) / (1500 / D.ritmo), k = Math.sin(Math.min(t, 1) * Math.PI);
      o.setFlipY(false).setFrame(o.quadros[Math.floor(agora / 90) % 2]).setPosition(o.x0 + (o.ax - o.x0) * k * (t < 0.5 ? 1 : 1.25), o.y0 + (o.ay - o.y0) * k);
      if (t >= 1) { o.voo = 0; o.descansa = agora + 900; } return;
    }
    if (o.fechado > agora) { o.setVelocityX(0).setFrame(o.fechado - agora < 500 && Math.floor(agora / 60) % 2 ? 364 : 365); return; }
    if (o.x < wv.x - 80 || o.x > wv.right + 80) { o.setVelocityX(0); return; } // dorme fora da tela
    const caca = D.caca && !this.morto && !(o.foge > agora) && Math.abs(z.y - o.y) < 24 && Math.abs(z.x - o.x) < 110;
    if (caca && Math.abs(z.x - o.x) > 6) o.dir = Math.sign(z.x - o.x); // viu o Zib: vai atrás
    const x = Math.floor((o.x + o.dir * 9) / T), y = Math.floor(o.body.center.y / T);
    const livre = this.solido(x, y) || MAPA[y][x] === '%' || !this.solido(x, y + 1) || '^S'.includes(MAPA[y][x]);
    if (livre && o.body.blocked.down) { if (caca) { o.setVelocityX(0).setFlipX(o.dir > 0); return; } o.dir *= -1; }
    o.setVelocityX(o.dir * (o.tipo === 'H' ? 52 : 28) * D.ritmo).setFlipX(o.dir > 0);
    o.setFrame(o.quadros[Math.floor(agora / (o.tipo === 'H' ? 80 : 130)) % 4]);
  }
}
