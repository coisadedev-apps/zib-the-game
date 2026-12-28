# Zib: Way Back Home

[Português](README.md) · **English** · [Español](README.es.md)

Zib thought his planet was boring. So he borrowed a spaceship. He just forgot to ask, and to learn how to fly.

A pixel art platformer for Windows and the browser, with 4 levels, 4 difficulties and a ship to rebuild in a robot's workshop. In Portuguese, English and Spanish. Works offline, with no ads and no data collection.

**[Play in your browser](https://coisadedev-apps.github.io/zib-the-game/)**

![Zib in the forest](imagens/02-floresta.png)

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move | Arrows or A/D | Stick |
| Jump | Space | A |
| Shoot | Click or X | X, B or R2 |
| Aim | Mouse | Stick |
| Bubble | Right click or C | L2 |
| Pause | ESC or P | Start |
| Full screen | F11 | |
| Language, on the title screen | L | View |

## Building

You only need Python 3. Run `python3 montar.py` to generate `jogar.html`, a single file you can double-click, and `docs/`, which is the website and the store version. The code and its comments are in Portuguese.

To add a language, copy `src/texto-en.js`, translate it and add the new file to the list in `montar.py`.

Found a problem? Open an [issue](https://github.com/coisadedev-apps/zib-the-game/issues).

## License

The code is under the [MIT license](LICENSE). The name "Zib", the title and the story are not part of it: if you make your own version, give the game another name.

- Art: [1-Bit Platformer Pack](https://kenney.nl/assets/1-bit-platformer-pack), by Kenney (CC0)
- Font: Press Start 2P (OFL)
- Engine: [Phaser](https://phaser.io) 3.90 (MIT)

Made by Igor Giamoniano, from Coisa de Dev Apps.
