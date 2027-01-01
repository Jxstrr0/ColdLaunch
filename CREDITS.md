# Credits

Everything here that wasn't made for Cold Launch. Add a line for every asset, with its licence.
Nothing in the game is CC BY yet. If something is, its credit also has to be readable inside the game.

| What | Where | By | Licence |
|---|---|---|---|
| three.js 0.170.0, with its GLTFLoader | `vendor/three/` | three.js authors | MIT |
| Oswald | `vendor/fonts/Oswald-600.woff2` | The Oswald Project Authors | SIL OFL 1.1 |
| PT Sans | `vendor/fonts/PTSans-*.woff2` | ParaType | SIL OFL 1.1 |
| Sea, storm, ship, gun, launch and console recordings | `assets/sounds/` | USC Cinema and Sunset Editorial sound effects collections, on the Internet Archive. Each file is listed in `assets/sounds/sources.json` | CC0 1.0 |
| The orchestra in the music: every string, brass, drum and piano note | played by `tools/score.py` into `assets/music/` | VSCO 2 Community Edition by Versilian Studios, versilian-studios.com/vsco-community. Its steel and pipe sounds come from the USC recordings above | CC0 1.0 |
| Rock, grass and gravel pictures: Aerial Rocks 02, Aerial Grass Rock, Leafy Grass, Marble Cliff 05, Rock Face 04, Rocky Trail | mixed into `assets/models/land.webp` and `land-big.webp` | Poly Haven, polyhaven.com | CC0 1.0 |
| Scanned trees and bushes: Fir Tree 01, Pine Tree 01, Island Tree 01 and 02, Searsia Burchellii, Searsia Lucida | rendered into `assets/models/trees.webp` and `trees-big.webp` | Poly Haven, polyhaven.com | CC0 1.0 |
| Crew voices | `assets/voices/` | Made with ElevenLabs (eleven_v4) in the voices Petr (captain), Oksana (radar), Serghei (engineer), Boris Book Narration (Fonar), Vlad (Kolodets), Nella (open channel) and Boris (second watch). Western crew: Nella (Renwick), Jordie (Pryce), Tarquin (Candlewick) and Verity (Tolliver) | ElevenLabs paid plan, commercial use |

## Made for Cold Launch

No outside pictures or models went into these. The scripts that made them are in the repo.

| What | Where | Made by |
|---|---|---|
| Ships, missiles, shore targets, home port and boulders | `assets/models/*.glb` | `tools/blender/`, with Blender |
| Yard, scorch and worn hill pictures | `assets/models/ground.webp`, `scorch.webp`, `worn.webp` | `tools/blender/` |
| Console keys, gauges, glass and paint | `assets/desk/` | `tools/blender/desk.py`, with Blender |
| Smoke, fire and water films | `assets/fx/` | `tools/fx/bake.py` |
| Foam and clouds | `assets/fx/foam.webp`, `sky.webp` | `tools/fx/sea.py` |
| Music | `assets/music/` | Written and played by `tools/score.py`, with the recorded notes above |
| Story, names and every line the crew says | `campaign/` | Written for the game |
