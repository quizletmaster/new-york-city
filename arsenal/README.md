# Cold Bore

A first-person team shooter against computer-controlled fighters. Two gangs, the **Lamplighters** and the **Rust Crows**, fight over Tinder Flats, a dead desert town with a shelter underneath it, or over the warehouse from [Dead Stock](../dead-stock/README.md). You pick the sides, the numbers, the guns and how good the others are. You can also walk around alone with all six guns.

It has its own copies of the warehouse files, so a change here never touches Dead Stock.

## Run it

There is no build step. Serve the repository folder and open http://localhost:8000/arsenal/ (a double-clicked file cannot load its modules):

```bash
python3 -m http.server 8000
```

## Setting up a match

| Choice | Options |
|---|---|
| Play | Team fight (everyone comes back, most kills wins), Last team standing (rounds), Walk around (nobody else) |
| Where | Tinder Flats, The warehouse |
| How many | 0 to 5 teammates, 1 to 8 enemies |
| They are | Greenhorn, Drifter, Veteran, Deadeye |
| Your gun, Sidearm | Any rifle or SMG and either pistol, or all six |
| They carry, Team carries | Mixed, rifles, SMGs, pistols |
| First to, Time, Friendly fire | 10 to 50 kills or 1 to 5 rounds, 5 to 15 minutes, off or on |

The level changes how fast the others notice you, how well they aim, how far they hear, and whether they take cover, flank and shoot in turns. It applies to your teammates too. Their figures are in `LEVELS` in `bots.js`.

## Controls

| Key | Does |
|---|---|
| W A S D, mouse | Move and look |
| Left click, right click | Fire, aim |
| R | Reload. An empty gun also gets its bolt or slide released |
| 1 to 6, wheel, Q | Pick a gun, next gun, last gun |
| Shift, C, Space | Run, crouch, jump |
| Tab | Hold for the scores in a match. Opens the arsenal when you are alone |
| X | Turn the gun over in your hands |
| B, F | Fire mode, weapon light |
| Esc or P, M | Pause and settings, sound |
| \` | Frame rate |

On a phone the left thumb moves, the right thumb looks, and dragging on Fire does both. `?quality=high` opens with the Sharp picture.

## The guns

| Gun | Kind | Round | Magazine | Fires |
|---|---|---|---|---|
| VK-4 | Assault rifle | 5.56 mm | 30 | 780 a minute, suppressed |
| KR-74 | Assault rifle | 7.62 mm | 30 | 620 a minute |
| HX-9 | SMG | 9 mm | 30 | 820 a minute |
| MV-45 | SMG | .45 | 25 | 1080 a minute |
| NYX 9 | Pistol | 9 mm | 17 | One per pull |
| RV-50 | Pistol | .50 | 7 | One per pull |

All names and makers are invented.

## What is where

| File | Contents |
|---|---|
| `guns.js` | Each gun's figures and feel, and the loader |
| `weapons.js`, `arms.js` | Recoil, aiming, reloads, inspecting, and the hands that do it |
| `gunshader.js` | Metal, polymer, wood, glass, gloves and muzzle fire |
| `fx.js`, `trace.js` | Smoke, sparks, brass and holes, and what a bullet hits |
| `sound.js` | Every sound, made in code |
| `bots.js` | How one fighter sees, hears, decides, moves and shoots, and the four levels |
| `match.js` | Teams, where people start, damage, score and rounds |
| `people.js`, `people/` | The eight characters: skeleton, walking, aiming, falling, and their packed models |
| `town.js`, `town-map.js`, `town-signs.js`, `scrap.js` | Tinder Flats: its buildings, layout, signs and wrecks |
| `maps.js` | What each map needs, and what its places are called |
| `ui.js` | The setup screen, score, names and scoreboard |
| `main.js`, `input.js`, `index.html` | The game loop, controls and screens |
| `render.js`, `shaders.js` | The picture: light shafts, haze, glow and grade |
| `level.js`, `props.js`, `field.js`, `kit.js`, `space.js`, `textures*.js` | The building |
| `guns/` | Packed models, baked surface maps and hand poses |
| `tools/` | The Blender scripts that make `guns/` and `people/` |

## Rebuild a gun

The models are written as Python for Blender's `bpy` module (5.3 was used), one script per gun. This models, unwraps and bakes the VK-4 in about a minute and a half:

```bash
cd arsenal/tools && python export.py vk4 ../guns
```

`preview.py` renders a quick picture of a gun before you bake it. If you change a grip or foregrip, run `hands.py` again so the fingers close on the new shape.

## Rebuild the characters

Each one is a dressed and armed MakeHuman body from `data/people/`. The first command makes all eight, or only the ones you name. The second makes the simpler guns they hold, and needs the `meshoptimizer` package from npm:

```bash
cd arsenal/tools && python people.py ../people crow1 lamp1
```

```bash
cd arsenal/tools && node far.mjs PATH_TO/meshoptimizer/index.js
```

## Thanks

The bodies and heads under the gear come from MakeHuman, released under CC0. The hands start from the WebXR generic hand in `@webxr-input-profiles/assets` 1.0.20, MIT, Copyright (c) 2019 Amazon ([licence](guns/HAND-LICENSE.txt)). Three.js 0.170.0 comes from cdn.jsdelivr.net.
