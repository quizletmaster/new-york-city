# Croc About Town

A free-roaming browser game. You are a crocodile who lives behind a waterfall in the middle of a New York style city. Sneak food, sell it to a pigeon, buy a trench coat, get a job, buy a car, make a home. Day turns into night while you play, and it rains and snows.

What is done and what could come next is in [GAME_PLAN.md](GAME_PLAN.md).

## Run it

The city is written in parts, which are joined into `city.js`. The same script writes the model files as text, so that any host will serve them:

```bash
./build.sh
```

Then serve the folder and open http://localhost:8000/ (a double-clicked file cannot load the models):

```bash
python3 -m http.server 8000
```

| Page | What it is |
|---|---|
| `index.html` | The game |
| `city-test.html` | The city on its own, with set views and no people |

Handy endings for the address: `?quality=high` for the Sharp picture, `?res=1k`, `2k` or `4k` for the size of the crocodile's skin pictures, `?weather=clear`, `rain` or `snow` to hold the weather still.

The folder `dead-stock/` holds a second, separate game, a first-person escape from a dim storage complex. It has its own [README](dead-stock/README.md).

The folder `arsenal/` holds a third, Cold Bore: a team shooter against bots in a ruined desert town or that same building, with six detailed guns. It has its own [README](arsenal/README.md).

## What is where

| Folder | Contents |
|---|---|
| `src/` | The city, in parts: streets, buildings, waterfall, park, signs, light. `p8b_day.js` holds the sun, moon and street lamps, `p8c_weather.js` the rain, snow, puddles and tracks |
| `game/` | The game: player, people, food, jobs, cars, rooms, mini-games, screens. `clock.js` holds the time and what changes at night, `weather.js` the forecast and what rain and snow do |
| `data/` | Models, skin pictures and walks, ready to load |
| `tools/croc/` | The scripts that sculpt, paint and rig the crocodile and cut its clothes |

Three.js 0.170.0 comes from cdn.jsdelivr.net. The only build step is `build.sh`.

## Thanks

- People: bodies, base clothing and hair from MakeHuman and community assets, CC0.
- Walks: adapted from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), created with funding from NSF EIA-0196217.
- The city, the cars and the crocodile are made in code. All shop, company and street names are invented.
