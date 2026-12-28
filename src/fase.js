// Mapas dos níveis. Cada célula tem 16x16 px; a linha 15 é a de baixo.
// # sólido  = ponte  ^ espinho  o moeda  g gema  ? bloco  S mola  C ponto salvo  K peça da nave  D saída
// A baú com a arma  m/n plataforma móvel (anda 3 ou 5 células)  > placa  P início  N nave caída (centro)
// W bicho lento  H bicho rápido  F voador  X aranha  M morcego  T casca-dura (só o tiro derrota)
// ( ) esteira que empurra para a esquerda ou direita  B prensa (canto de cima)  R torreta que atira
// % parede falsa (só no Hardcore)  G gema dentro dela
// L laser (do emissor até o chão)  V drone que persegue e atira  Z guardião (solta a peça quando perde)
const ALT = 16;
const ZONAS = [ // base do terreno no tilesheet e cores
  { base: 115, fundo: 0x0e1c36, linha: 0x9df0b0, massa: 0x17404a, deco: 0x5cc79c, longe: 0x16294b, perto: 0x1c3a5a, po: 0xd8ff9a },
  { base: 275, fundo: 0x170d2b, linha: 0xcaa8ff, massa: 0x33205a, deco: 0x9273ea, longe: 0x23143f, perto: 0x311d56, po: 0x9fd8ff },
  { base: 190, fundo: 0x260d17, linha: 0xffc890, massa: 0x5a2229, deco: 0xe07a55, longe: 0x391521, perto: 0x4f1e29, po: 0xff9a4a },
  { base: 270, fundo: 0x0a0f2c, linha: 0xa9d4ff, massa: 0x22356b, deco: 0x6f9be8, longe: 0x141d47, perto: 0x1e2c62, po: 0xffffff },
];

// Inimigos a mais de cada nível, [dificuldade mínima, x, y, tipo], e passagens secretas do Hardcore, [entrada, fundo com a gema, y].
const EXTRAS = [
  [[1, 49, 11, 'W'], [1, 64, 3, 'F'], [1, 69, 10, 'H'], [1, 90, 11, 'W'], [1, 118, 5, 'F'], [1, 145, 10, 'W'], [2, 15, 11, 'W'], [2, 73, 5, 'F'], [2, 102, 5, 'F'], [2, 124, 9, 'W'], [2, 137, 10, 'H']],
  [[1, 21, 4, 'M'], [1, 38, 12, 'W'], [1, 59, 4, 'X'], [1, 67, 4, 'M'], [1, 76, 12, 'T'], [1, 111, 4, 'X'], [1, 163, 11, 'T'], [2, 30, 9, 'H'], [2, 73, 12, 'W'], [2, 107, 4, 'M'], [2, 142, 6, 'W'], [2, 155, 11, 'H']],
  [[1, 26, 11, 'W'], [1, 46, 4, 'F'], [1, 35, 9, 'H'], [1, 70, 11, 'W'], [1, 79, 4, 'F'], [1, 125, 9, 'W'], [1, 135, 3, 'F'], [1, 174, 11, 'H'], [2, 34, 4, 'V'], [2, 70, 5, 'V'], [2, 114, 4, 'V'], [2, 148, 4, 'H'], [2, 158, 5, 'V']],
  [[1, 12, 11, 'H'], [1, 36, 11, 'W'], [1, 51, 11, 'H'], [1, 90, 5, 'F'], [1, 99, 9, 'H'], [1, 104, 9, 'T'], [2, 25, 9, 'R'], [2, 56, 2, 'V'], [2, 100, 3, 'V'], [2, 121, 11, 'W'], [2, 136, 7, 'R']],
];
const SEGREDOS = [
  [[84, 82, 11], [93, 95, 11], [133, 131, 10]],
  [[45, 47, 12], [68, 66, 12], [146, 144, 11]],
  [[31, 33, 11], [62, 60, 11], [152, 150, 11]],
  [[19, 21, 11], [112, 110, 11], [129, 131, 11]],
];

const NIVEIS = [
  { nome: 'FLORESTA', zona: 0, larg: 150, peca: 'propulsor', altas: [[38, 7.6], [106, 4.4]], /* gemas só com pulo duplo */ monta(solo, teto, por) {
    solo(0, 17, 12); por(1, 10, '    '); por(1, 11, ' N  '); por(5, 11, 'P'); por(8, 11, '>'); por(10, 10, '==='); por(10, 9, 'ooo');
    solo(18, 27, 11); por(20, 7, '???'); por(23, 10, 'W'); por(26, 10, 'A');
    solo(28, 30, 13); por(28, 8, 'o'); por(29, 7, 'o'); por(30, 8, 'o'); // o primeiro buraco é raso: ensina a pular sem matar
    solo(31, 41, 12); por(34, 11, '^^'); por(32, 9, '===='); por(33, 8, 'oo'); por(39, 11, 'W');
    por(37, 4, '==='); por(38, 3, 'g'); // só com pulo duplo
    por(42, 9, 'o'); por(43, 8, 'o'); por(44, 9, 'o');
    solo(45, 57, 12); por(47, 11, 'S'); por(49, 6, '====='); por(49, 5, 'ooooo'); por(52, 11, 'H'); por(56, 11, 'C');
    por(58, 9, 'o'); por(59, 8, 'o'); por(60, 9, 'o');
    solo(61, 70, 11); por(64, 7, '???'); por(66, 10, 'W'); por(68, 10, 'oo');
    por(71, 11, 'n'); por(74, 8, 'ooo');
    solo(79, 84, 9); por(82, 8, 'H');
    solo(85, 92, 12); por(87, 11, '^^'); por(87, 9, '==='); por(87, 8, 'ooo'); por(91, 8, 'F');
    solo(93, 98, 10); por(95, 9, 'C'); por(97, 9, 'oo');
    por(100, 9, '==='); por(101, 8, 'o'); por(105, 7, '==='); por(106, 6, 'o'); por(110, 8, '==='); por(111, 7, 'o'); por(113, 4, 'F');
    por(105, 2, '==='); por(106, 1, 'g'); // só com pulo duplo
    solo(115, 126, 10); por(118, 9, 'W'); por(120, 7, '==='); por(121, 6, 'g'); por(122, 9, 'H'); por(126, 9, 'S');
    solo(127, 133, 5); por(130, 4, 'K');
    por(135, 6, 'o'); por(136, 7, 'o'); por(137, 8, 'o');
    solo(134, 149, 11); por(138, 10, 'oo'); por(141, 10, 'W'); por(143, 7, '???'); por(147, 10, 'D');
  } },
  { nome: 'CAVERNA', zona: 1, larg: 170, peca: 'escudo', escuro: true, monta(solo, teto, por) {
    teto(0, 169, 3);
    solo(0, 12, 12); por(3, 11, 'P'); por(6, 11, '>'); por(10, 4, 'X'); por(8, 10, 'oo');
    solo(13, 18, 10); por(16, 9, 'T'); por(14, 5, '=='); por(15, 4, 'g');
    solo(19, 26, 15); por(19, 14, '^^^^^^^^'); por(19, 10, 'n'); por(21, 7, 'ooo');
    solo(27, 35, 10); por(29, 6, '??'); por(28, 9, 'oo'); por(32, 9, 'T'); por(34, 4, 'M');
    solo(36, 44, 13); por(38, 10, '==='); por(42, 8, '==='); por(43, 7, 'g'); por(41, 12, 'oo'); por(40, 4, 'X');
    solo(45, 46, 11); solo(47, 53, 9); por(50, 4, 'X'); por(48, 8, 'o'); por(52, 8, 'C');
    por(54, 7, 'o'); por(55, 6, 'o'); por(56, 7, 'o');
    solo(57, 60, 11); solo(61, 68, 7); por(60, 7, 'o'); por(60, 6, 'o'); por(62, 6, 'oo'); por(65, 6, 'T'); // parede de 4: pulo duplo
    solo(69, 84, 13); por(72, 4, 'M'); por(74, 9, '???'); por(78, 4, 'M'); por(79, 12, 'ooo'); por(81, 12, 'T'); por(84, 12, 'C');
    solo(85, 86, 11); solo(87, 88, 9);
    solo(89, 104, 15); por(89, 14, '^^^^^^^^^^^^^^^^'); por(90, 9, '==='); por(91, 8, 'o'); por(95, 7, '=='); por(95, 6, 'oo'); por(93, 4, 'X'); por(98, 9, 'm'); por(100, 6, 'oo');
    solo(105, 114, 9); por(106, 8, 'oo'); por(108, 8, 'T'); por(110, 6, '==='); por(111, 5, 'g'); por(113, 8, 'H');
    solo(115, 133, 12); por(118, 4, 'X'); por(119, 11, 'C'); por(122, 11, 'oo'); por(125, 11, '^^'); por(130, 11, 'T'); por(133, 11, 'S');
    solo(134, 146, 7); por(138, 6, 'T'); por(140, 6, 'oo'); por(143, 6, 'K');
    solo(147, 169, 12); por(147, 8, 'o'); por(148, 9, 'o'); por(152, 4, 'M'); por(156, 11, 'T'); por(156, 8, '???'); por(159, 11, 'oo'); por(161, 4, 'M'); por(166, 11, 'D');
  } },
  { nome: 'FÁBRICA', zona: 2, larg: 180, peca: 'canhao', apagao: true, monta(solo, teto, por) {
    teto(0, 179, 1);
    solo(0, 30, 12); por(3, 11, 'P'); por(6, 11, '>'); por(9, 11, 'oo'); por(15, 12, '))))))))'); por(20, 5, 'B'); por(24, 11, 'oo'); por(28, 11, 'W');
    solo(31, 40, 10); por(33, 9, 'oo'); por(38, 9, 'R');
    solo(41, 50, 15); por(41, 14, '^^^^^^^^^^'); por(43, 10, '((('); por(44, 8, 'o'); por(48, 9, '((('); por(49, 7, 'o');
    solo(51, 62, 9); por(53, 8, 'C'); por(57, 2, 'B'); por(59, 8, 'oo'); por(61, 2, 'B');
    por(52, 4, '==='); por(53, 3, 'g'); // só com pulo duplo
    solo(63, 74, 12); por(66, 11, 'W'); por(67, 8, '???'); por(72, 11, 'H');
    por(75, 11, 'n'); por(78, 8, 'ooo');
    solo(83, 98, 10); por(85, 10, '((((((((('); por(87, 3, 'B'); por(89, 9, 'oo'); por(91, 3, 'B'); por(95, 9, 'oo'); por(97, 9, 'C');
    solo(99, 104, 7); por(100, 6, 'oo'); por(103, 6, 'R');
    solo(105, 116, 13); por(107, 12, '^^^^^^^'); por(106, 9, '==='); por(107, 8, 'o'); por(111, 8, '==='); por(112, 7, 'o'); por(110, 4, 'F'); por(115, 12, 'g'); // gema no fundo
    solo(117, 133, 10); por(119, 9, 'C'); por(122, 9, 'T'); por(123, 6, '??'); por(128, 9, 'R'); por(130, 10, '))))');
    por(134, 8, 'o'); por(135, 7, 'o'); por(136, 7, 'o');
    solo(138, 146, 8); por(141, 2, 'B'); por(143, 7, 'oo');
    solo(147, 152, 5); por(150, 4, 'K');
    solo(153, 179, 12); por(154, 11, 'C'); por(156, 8, '???'); por(157, 11, 'W'); por(162, 11, 'R');
    por(163, 7, '==='); por(164, 6, 'g'); // só com pulo duplo
    por(166, 12, '(((((('); por(168, 5, 'B'); por(172, 11, 'oo'); por(177, 11, 'D');
  } },
  { nome: 'BASE DE LANÇAMENTO', zona: 3, larg: 186, peca: 'navegador', monta(solo, teto, por) {
    solo(0, 18, 12); por(3, 11, 'P'); por(6, 11, '>'); por(9, 11, 'oo'); por(15, 6, 'V');
    solo(19, 26, 10); por(20, 6, '???'); por(24, 9, 'W');
    por(27, 7, '==='); por(28, 6, 'o');
    solo(31, 52, 12); por(32, 11, 'C'); for (const y of [4, 5]) por(34, y, '#'.repeat(17)); por(38, 6, 'L'); por(43, 6, 'L'); por(48, 6, 'L'); por(40, 11, 'oo'); por(45, 11, 'oo');
    por(40, 3, 'ooo'); por(49, 3, 'g'); // em cima do telhado: pulo duplo a partir da ponte
    solo(53, 62, 9); por(55, 8, 'oo'); por(60, 8, 'R');
    por(63, 9, 'n'); por(66, 6, 'ooo'); por(67, 2, 'V');
    solo(71, 84, 11); por(72, 10, 'C'); por(75, 11, ')))))))'); teto(74, 83, 4); por(78, 5, 'L'); por(82, 5, 'L'); por(80, 10, 'o');
    por(86, 8, '==='); por(87, 7, 'o'); por(88, 13, '==='); por(89, 12, 'g'); // gema embaixo da ponte
    solo(93, 108, 10); por(96, 9, 'T'); por(97, 6, '???'); por(101, 9, 'W'); por(106, 9, 'R');
    solo(109, 112, 7); por(110, 6, 'oo');
    solo(113, 128, 12); por(115, 11, 'C'); teto(117, 127, 5); por(119, 6, 'L'); por(122, 6, 'L'); por(125, 6, 'L'); por(120, 11, 'o'); por(123, 11, 'o');
    solo(129, 131, 10); solo(132, 136, 8); por(133, 7, 'oo'); por(135, 3, 'V');
    por(138, 5, '==='); por(139, 4, 'g');
    solo(142, 185, 12); por(144, 11, 'C'); por(153, 9, '==='); por(162, 6, 'Z'); por(169, 9, '==='); por(176, 11, 'oo'); por(181, 11, 'D');
  } },
];

let NIVEL = 0, LARG, MAPA; // nível aberto agora
function abrirNivel(n) {
  NIVEL = n; LARG = NIVEIS[n].larg;
  const g = Array.from({ length: ALT }, () => Array(LARG).fill('.'));
  const encher = (a, b, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = a; x <= b; x++) g[y][x] = '#'; };
  NIVEIS[n].monta((a, b, topo) => encher(a, b, topo, ALT - 1), (a, b, fim) => encher(a, b, 0, fim), (x, y, s) => [...s].forEach((c, i) => { g[y][x + i] = c; }));
  for (const [d, x, y, c] of EXTRAS[n]) if (Salvo.dif >= d) g[y][x] = c;
  if (Salvo.dif === 3) {
    let k = 0; g.forEach((l, y) => l.forEach((c, x) => { if (c === 'g' || (c === 'o' && k++ % 4 === 3)) g[y][x] = '.'; })); // um quarto das moedas a menos
    for (const [a, b, y] of SEGREDOS[n]) { for (let x = Math.min(a, b); x <= Math.max(a, b); x++) g[y][x] = '%'; g[y][b] = 'G'; }
  }
  MAPA = g;
}
