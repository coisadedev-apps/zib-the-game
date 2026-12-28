# Zib: De Volta pra Casa

**Português** · [English](README.en.md) · [Español](README.es.md)

Zib achava o seu planeta um tédio. Então pegou uma nave emprestada. Só esqueceu de pedir, e de aprender a pilotar.

Jogo de plataforma em pixel art para Windows e navegador, com 4 fases, 4 dificuldades e uma nave para montar na oficina de um robô. Em português, inglês e espanhol. Funciona sem internet, sem anúncios e sem coletar dados.

**[Jogar no navegador](https://coisadedev-apps.github.io/zib-the-game/)**

![Zib na floresta](imagens/02-floresta.png)

## Controles

| | Teclado e mouse | Joystick |
|---|---|---|
| Andar | Setas ou A/D | Analógico |
| Pular | Espaço | A |
| Atirar | Clique ou X | X, B ou R2 |
| Mirar | Mouse | Analógico |
| Bolha | Botão direito ou C | L2 |
| Pausar | ESC ou P | Start |
| Tela cheia | F11 | |
| Idioma, na tela de título | L | View |

## Mexer no código

Só precisa de Python 3, sem instalar nada:

```
python3 montar.py
```

Isso gera `jogar.html`, um arquivo único que abre com dois cliques, e a pasta `docs/`, que é o site e a versão da loja.

| Arquivo | O que tem |
|---|---|
| `src/idioma.js`, `src/texto-en.js`, `src/texto-es.js` | idiomas e traduções |
| `src/fase.js` | mapas e cores das fases |
| `src/jogo.js` | regras, física e câmera |
| `src/base.js` | progresso salvo, dificuldades, preços e menus |
| `src/audio.js` | músicas e efeitos, criados em código |
| `src/historia.js` | abertura e final |
| `src/oficina.js` | loja do robô |
| `src/sonho.js`, `src/robo.js` | segredos (contém spoilers) |
| `src/tela.js`, `src/pausa.js` | título, placar, resultado e pausa |

Quer traduzir para outro idioma? Copie `src/texto-en.js`, traduza e inclua o arquivo novo na lista do `montar.py`.

Achou um problema? Abra uma [issue](https://github.com/coisadedev-apps/zib-the-game/issues).

## Licença

O código está sob a [licença MIT](LICENSE). O nome "Zib", o título e a história não fazem parte dela: se fizer a sua versão, dê outro nome ao jogo.

- Arte: [1-Bit Platformer Pack](https://kenney.nl/assets/1-bit-platformer-pack), de Kenney (CC0)
- Fonte: Press Start 2P (OFL)
- Motor: [Phaser](https://phaser.io) 3.90 (MIT)

Feito por Igor Giamoniano, do Coisa de Dev Apps.
