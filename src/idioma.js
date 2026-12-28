// O português é o texto do código. Todo texto do jogo passa por setText, então basta traduzir ali. Cada outro idioma tem o seu texto-xx.js.
const IDIOMAS = { pt: { nome: 'PORTUGUÊS', local: 'pt-BR', pagina: 'pt-BR' } };
// textos com números ou nomes no meio; cada idioma monta a frase com os pedaços, na mesma ordem
const MOLDES = [
  /^Robô: (.+)$/,
  /^(.+) DE (\d+) NÍVEIS   (.+) DE (\d+) GEMAS   (.+) PONTOS$/,
  /^(\d+) DE (\d+) GEMAS     (.+) PONTOS$/,
  /^(\d+) DE (\d+) (INIMIGOS|MOEDAS|GEMAS)$/,
  /^(\+?\d+) (MOEDAS|GEMAS)$/,
  /^(\d+) QUEDAS?$/,
  /^TEMPO (.+)$/,
  /^RECORDE: (.+)$/,
  /^GEMA (\d\/3)$/,
  /^NÍVEL (\d) (PERFEITO|COMPLETO)!$/,
  /^NÍVEL (\d)   (.+) PONTOS$/,
  /^NÍVEL (\d)(?:  (\S+))?$/,
  /^JOGAR NÍVEL (\d)$/,
  /^([A-ZÃ]+)!$/,
  /^MAIS (\d+) VIDAS\. PASSE NA OFICINA E\nRECOMECE ESTA FASE DO ZERO\.$/,
  /^Consertei você\. Mais (\d+) vidas\. .+$/,
  /^Termine o nível (\d) primeiro\.$/,
  /^Boa, você achou o (.+)! Montar custa (\d+) moedas\. Faltam (\d+)\.$/,
  /^Boa, você achou o (.+)! Por (\d+) moedas eu monto na nave\. (.+)$/,
  /^Isso ainda não chegou aqui\. Você vai achar no nível (\d)\.$/,
  /^Faltam (\d+) moedas\. Eu não vendo fiado\.$/,
];
const Idioma = {
  id: 'pt', get atual() { return IDIOMAS[this.id]; },
  ler() { // o escolhido antes ou, na primeira vez, o do aparelho; sem tradução, inglês
    let v = null; try { v = localStorage.getItem('zib:idioma'); } catch (e) { /* sem armazenamento */ }
    const daqui = (navigator.language || 'pt').slice(0, 2).toLowerCase(); this.id = IDIOMAS[v] ? v : IDIOMAS[daqui] ? daqui : 'en'; this.pagina();
  },
  trocar() { const ids = Object.keys(IDIOMAS); this.id = ids[(ids.indexOf(this.id) + 1) % ids.length]; try { localStorage.setItem('zib:idioma', this.id); } catch (e) { /* segue sem salvar */ } this.pagina(); },
  pagina() { document.documentElement.lang = this.atual.pagina; const t = tr('DE VOLTA PRA CASA').toLowerCase().replace(/(^| )(?!pra |a )(.)/g, m => m.toUpperCase()); document.title = 'Zib: ' + t; },
};
function tr(t) {
  const { textos, moldes } = Idioma.atual; if (!textos || typeof t !== 'string') return t;
  if (Object.hasOwn(textos, t)) return textos[t];
  for (let i = 0; i < MOLDES.length; i++) { const m = t.match(MOLDES[i]); if (m) return moldes[i](...m.slice(1)); }
  return t;
}
{ const p = Phaser.GameObjects.Text.prototype, real = p.setText; p.setText = function (t) { const r = tr(t); return real.call(this, typeof r === 'string' ? r.replace(/f(?=[fil])/g, 'f\u200c') : r); }; } // o separador invisível impede a fonte de juntar fi e fl num quadradinho só
