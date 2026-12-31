# The story

**Spoilers. This gives away the ending.** Names in {braces} come from `names.js`.

## The idea

A missile sank the {lost} in her own water, and everyone ashore says the other side did it. It was a red test missile, the first that could choose its own target. The player spends the game climbing towards that same kind of weapon, and gets to decide whether to fire it.

So the story and the tech tree are one climb. Every step up takes some of the work, and some of the choice, out of the player's hands.

## The three acts

Each act jumps ahead some years. No year is ever shown. The gear, the radio and the captain's age show it.

### Act one: Cold Water (written, five missions)

A small missile boat and missiles flown by hand. Late in the act they can fly themselves and be corrected.

| | Mission | Has to go | Extra | What the briefing gets wrong |
|---|---|---|---|---|
| 1 | Open the Door | Gannet Head radar | Shore bunker | "No guns on this shore" |
| 2 | Thick Walls | Harrow Point bunker | Harrow mast | A launcher that isn't there |
| 3 | Past the Ridge | Sallow Ridge site | | It can't hit ships at all |
| 4 | Slow Lift | Lantern Rock radar, Cutler's Reach bunker | | Who gets shelled |
| 5 | What the Tape Says | Corran Point radar and ridge guns | Recording cabin | What the cabin is for |

In mission five, Fonar orders the recording cabin destroyed. The player answers by firing at it or leaving it alone, never by picking from a menu. The tape (cabin spared) and the casing (mission four won) decide which of four endings plays.

### Act two: Long Reach (outline)

A cruiser with big angled tubes along her sides. The same captain, greyer, and the same radar operator, now senior. The player draws a missile's route and picks where it ends. Air defence arrives, if Kelbo wants it.

1. **New Paint.** First cruise. Hit a site far past the horizon that nobody on board has seen. The report is a few hundred metres off.
2. **Decoy Fleet.** The first enemy ships. Some are dummies towed on barges. There aren't enough missiles for all of them.
3. **The Long Way Round.** {blue} commands the {blueship} now and jams everything. The route matters more than the missile.
4. **Signed For.** The papers for the painted-over crates turn up on a red island. If act one kept the tape or the casing, the captain knows which building to spare.

### Act three: Cold Launch (outline)

Kochan comes aboard: two at most, very fast, and it chooses from what it sees.

1. **Two Aboard.** Learn what it does. It may pick a target the player didn't mean, unless overruled.
2. **Crowded Water.** Red and blue ships close together. This is how the {lost} was lost, and the player sees it from the missile's side.
3. **The Same Night.** Fonar orders a launch into a sea where nobody has checked what is there. Fire, overrule it, or keep the hatch shut.

## Rules for writing it

- The player never steers the ship. The captain says so on day one, and again when it matters.
- Losing never ends the campaign. It makes the next mission worse.
- Something in every briefing is wrong, and the player finds out by looking.
- Military targets only. Nobody is shown being hurt. The {lost}'s crew reached the rafts, and the cabin is empty.
- Radio lines are short enough to read while steering: 115 characters at most, everyday ones 60.
- The captain is dry and never shouts jokes. Radar is exact and asks the awkward question. Fonar never explains.

## How the files work

- `campaign.js`: which mission is next and what earlier ones changed. `open(state)`, `record(state, result)`, `radio(...)`, `ending(state)`.
- `names.js`: every invented name.
- `red/`: one file per mission, plus everyday radio lines and the endings.
- `node tools/campaign.mjs` plays every way through the story and checks the lines.
