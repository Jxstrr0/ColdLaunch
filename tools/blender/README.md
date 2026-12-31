# Ships made in Blender

The ships are built by script, with no window open. To set up once (Python 3.13):

    python3.13 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 pillow scipy

Then, for a ship described in `boat.py`:

    B=/tmp/blender/bin/python
    $B tools/blender/bake.py boat      # builds the shape and works out shade and edges (about a minute)
    $B tools/blender/paint.py boat     # paint, rust, streaks and numbers (half a minute)
    $B tools/blender/export.py boat    # writes assets/models/boat.glb
    node tools/shiplook.mjs /tmp/look  # pictures in the game's own sea

Changing only the paint? Skip `bake.py`. `look.py` makes quick pictures without the game.

| File | What it does |
|---|---|
| `shapes.py` | Boxes, tubes, hull shapes, railings. Shared by every ship. |
| `boat.py` | The player's boat: its shape, moving parts and markings. |
| `bake.py`, `paint.py`, `export.py` | Shared by every ship. Give them the ship's file name. |

## Rules for a ship

- 1 unit is 1 metre, the bow points along +x, y is up, and the waterline is y = 0.
- Moving parts are their own nodes, each with its hinge at its own origin: `hatch_0` onwards (tip about z), `radar`,
  `gun_bow` and `gun_stern` (turn about y), `gun_bow_barrels` (tip about z, inside `gun_bow`) and `gun_bow_muzzle`.
- One set of pictures for the whole ship: colour 2048, roughness and shade 1024, dents 1024, all WebP.
- The boat is about 16,000 triangles and 1.8 MB. It draws in 12 pieces.
- No real ship names, numbers or flags.
