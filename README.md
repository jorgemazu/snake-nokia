# Snake Nokia

Juego básico de Snake estilo Nokia (pantalla LCD verde), para jugar en el iPhone o en el computador.

## Jugar

**https://jorgemazu.github.io/snake-nokia/**

En el menú eliges el tipo de juego:

1. **Velocidad** — cada 5 comidas sube de nivel y la snake se pone más rápida.
2. **Crecimiento sin control** — la snake crece sola todo el rato, a velocidad fija.

Controles: desliza el dedo sobre el tablero, usa el pad en pantalla, o las flechas / WASD en el computador.

## TOP SCORES (v1.1.0, global desde v1.2.0)

Tabla de récords estilo arcade (top 10 por modo). Desde la v1.2.0 es **global**: se guarda en Cloud Firestore (proyecto `snake-nokia-jorge`) y todos los jugadores ven la misma tabla. Si no hay red, cae a la tabla local (localStorage) y el puntaje se reenvía después:

- Si tu puntaje entra al top 10, al terminar aparece **ENTER YOUR INITIALS**: eliges cada letra con ▲/▼ (o deslizando arriba/abajo) y confirmas con **OK** (o deslizando a la derecha). ◀ vuelve a la letra anterior. En el computador: flechas, Enter, o escribir la letra directo.
- La tabla **TOP SCORES** se abre después de ingresar las iniciales, desde el botón del menú o desde la pantalla de fin de partida.
- Una colección por modo: `scores_velocidad` y `scores_crecimiento`. Cada doc tiene exactamente `name` (3 letras A-Z), `score` (entero 1–999999) y `ts` (hora del servidor). Las reglas (`firestore.rules`) permiten leer, crear solo docs válidos, y nada de editar ni borrar.
- La config web de Firebase en `cloud.js` es pública por diseño; la seguridad está en las reglas.
- Pruebas de reglas: `node tests/rules-rest.js <apiKey> [scores_velocidad|scores_crecimiento]`.

Fuente: Press Start 2P (SIL Open Font License, ver `fonts/OFL.txt`).

Versión: v1.2.0
