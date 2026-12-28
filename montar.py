#!/usr/bin/env python3
"""python3 montar.py -> jogar.html (um arquivo só, com códigos de teste) e docs/ (versão da loja, instalável)"""
import base64, hashlib, pathlib
r = pathlib.Path(__file__).parent
b64 = lambda p: base64.b64encode((r / p).read_bytes()).decode()
js = "\n".join((r / "src" / f).read_text("utf-8") for f in ("idioma.js", "texto-en.js", "texto-es.js", "audio.js", "fase.js", "base.js", "jogo.js", "robo.js", "historia.js", "sonho.js", "oficina.js", "tela.js", "pausa.js"))
def pagina(teste, extra=""):
    return f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>Zib: De Volta pra Casa</title>
{extra}<style>
@font-face{{font-family:Pixel;src:url(data:font/woff2;base64,{b64("assets/press-start-2p.woff2")})}}
html,body{{margin:0;height:100%;background:#0a1428;overflow:hidden;touch-action:none}}
#tela{{height:100vh;height:100dvh}}
</style></head><body><div id="tela"></div>
<script>{(r / "lib/phaser.min.js").read_text("utf-8")}</script>
<script>
const TESTE = {"true" if teste else "false"}; // códigos de teste no título
const ARTE = "data:image/png;base64,{b64("assets/tilemap.png")}";
{js}
</script></body></html>"""

html = pagina(True, '''<meta name="claude:search" content="Jogo de plataforma 2D em pixel art de 1 bit. Zib, um alienígena rebelde, cai na Terra e explora uma floresta, uma caverna escura com lanterna que segue a mira, uma fábrica de prensas e esteiras e uma base de lançamento com um guardião atrás das peças da sua nave. Moedas e gemas servem para montar, na oficina de um robô, o que ele encontra. Mira com o mouse, teclado ou joystick.">
''')
(r / "jogar.html").write_text(html, "utf-8")
print("jogar.html", len(html) // 1024, "KB")

# versão da loja: sem os códigos de teste e instalável (funciona sem internet)
app = r / "docs"; (app / "icons").mkdir(parents=True, exist_ok=True)
html = pagina(False, """<meta name="description" content="Jogo de plataforma em pixel art. Ajude o Zib a achar as peças da nave e voltar pra casa.">
<meta name="theme-color" content="#0a1428"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png">
<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>
""")
(app / "index.html").write_text(html, "utf-8")
versao = hashlib.sha256(html.encode()).hexdigest()[:10]
(app / "sw.js").write_text((r / "src/sw.modelo.js").read_text("utf-8").replace("VERSAO", versao), "utf-8")
lic = [("Arte: 1-Bit Platformer Pack", "kenney"), ("Fonte: Press Start 2P", "press-start-2p"), ("Motor: Phaser 3.90", "phaser")]
(app / "licencas.txt").write_text("\n\n".join(f"==== {n} ====\n\n" + (r / f"assets/{a}-LICENCA.txt").read_text("utf-8").strip() for n, a in lic) + "\n", "utf-8")
print("docs", versao)
