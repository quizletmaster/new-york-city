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
| `copter/` | The helicopter model, built in code: `shape.js` outer shape in real metres, `parts.js` every part, `skin.js` paint and lettering, `bake.js` soft shade, `kit.js` modelling tools, `index.js` puts it together |

P shows the frame rate. `chase.html?quality=high` is the High setting.

## Steps

1. **Done.** Simple shapes: flying, one car, light, win and lose.
2. City from the air: trees, courts and cars hidden behind buildings, the edge, haze.
3. Smarter car and traffic.
4. Levels, damage, police cars, roadblocks, score, saving.
5. Detailed helicopter (**done early**), lighting, sound.
6. Touch controls, speed tuning, publishing.

## Good to know

- E 46 St has no road between Bexley Av and Linden Av (Market Street), so Linden Av at E 46 St is a dead end. The car rarely goes there, and swings round.
- The cross streets are one way. The car may go the wrong way; then the cars coming towards it pull over to their right.
- The helicopter has the size and shape of a real light police helicopter, measured from photographs. Paint, badge and names are our own.
- It is built in two versions: a fine one for the start page and a lighter one for flying. High uses a finer one everywhere.
- `thin()` in `main.js` keeps the picture under 500,000 triangles on the normal setting: small things in far streets and shadow boxes that cannot reach the car are left out.
- The main numbers: `FLY` in `heli.js`; `FILL`, `DRAIN`, `LOSE`, `REACH`, `FAR` in `main.js`.
