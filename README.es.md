# Zib: De Vuelta a Casa

[Português](README.md) · [English](README.en.md) · **Español**

A Zib su planeta le parecía un aburrimiento. Así que tomó prestada una nave. Solo olvidó pedirla, y aprender a pilotarla.

Juego de plataformas en pixel art para Windows y navegador, con 4 niveles, 4 dificultades y una nave para reconstruir en el taller de un robot. En portugués, inglés y español. Funciona sin internet, sin anuncios y sin recopilar datos.

**[Jugar en el navegador](https://coisadedev-apps.github.io/zib-the-game/)**

![Zib en el bosque](imagens/02-floresta.png)

## Controles

| | Teclado y ratón | Mando |
|---|---|---|
| Moverse | Flechas o A/D | Palanca |
| Saltar | Espacio | A |
| Disparar | Clic o X | X, B o R2 |
| Apuntar | Ratón | Palanca |
| Burbuja | Clic derecho o C | L2 |
| Pausar | ESC o P | Start |
| Pantalla completa | F11 | |
| Idioma, en la pantalla de título | L | View |

## Tocar el código

Solo necesitas Python 3. Ejecuta `python3 montar.py` para generar `jogar.html`, un único archivo que se abre con doble clic, y `docs/`, que es el sitio y la versión de la tienda. El código y los comentarios están en portugués.

Para añadir un idioma, copia `src/texto-en.js`, tradúcelo e incluye el archivo nuevo en la lista de `montar.py`.

¿Encontraste un problema? Abre una [issue](https://github.com/coisadedev-apps/zib-the-game/issues).

## Licencia

El código está bajo la [licencia MIT](LICENSE). El nombre "Zib", el título y la historia no forman parte de ella: si haces tu versión, ponle otro nombre al juego.

- Arte: [1-Bit Platformer Pack](https://kenney.nl/assets/1-bit-platformer-pack), de Kenney (CC0)
- Fuente: Press Start 2P (OFL)
- Motor: [Phaser](https://phaser.io) 3.90 (MIT)

Hecho por Igor Giamoniano, de Coisa de Dev Apps.
