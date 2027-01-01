# Sky Unit

A police helicopter chase over the city of Croc About Town. Page: `chase.html`. Code: this folder. The city itself comes
from `city.js`, which `./build.sh` makes from `src/`. Nothing in `src/` or `game/` was changed for it.

| File | What it does |
| --- | --- |
| `main.js` | Keys, the rules of a chase, the loop |
| `heli.js` | Flying, bumps, landing, the light, the camera |
| `car.js` | The getaway car, and how traffic makes way for it |
| `roads.js` | The road line the car follows, and the map of free road |
| `air.js` | Solid boxes at real height, roof clutter, lines of sight |
| `hud.js` | Bars, messages, arrow, map, pages |

P shows the frame rate. `chase.html?quality=high` is the High setting.

## Steps

1. **Done.** Simple shapes: flying, one car, light, win and lose.
2. City from the air: trees, courts and cars hidden behind buildings, the edge, haze.
3. Smarter car and traffic.
4. Levels, damage, police cars, roadblocks, score, saving.
5. Detailed helicopter, lighting, sound.
6. Touch controls, speed tuning, publishing.

## Good to know

- E 46 St has no road between Bexley Av and Linden Av (Market Street), so Linden Av at E 46 St is a dead end. The car rarely goes there, and swings round.
- The cross streets are one way. The car may go the wrong way; then the cars coming towards it pull over to their right.
- The main numbers: `FLY` in `heli.js`; `FILL`, `DRAIN`, `LOSE`, `REACH`, `FAR` in `main.js`.
