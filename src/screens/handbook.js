// How to play, and who made what. Both fill a card with something to read.
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const keys = list => `<dl class="hb-keys">${list.map(([k, what]) => `<dt>${k.split(' ').map(c => (c === 'to' ? 'to ' : `<kbd>${c}</kbd>`)).join('')}</dt><dd>${what}</dd>`).join('')}</dl>`;
const AT_SEA = mouse
    ? keys([
        ['M F G T', 'Missiles, Fly, Gun, Track'],
        ['1 to 0', 'Pick a hatch'],
        ['Space', 'Fire. It asks you to draw a route if the missile flies itself'],
        ['V', 'The next view'],
        ['X', 'Speed up, when nothing needs you'],
        ['P', 'Photo mode. Drag to go round, wheel to come closer'],
        ['Esc', 'Menu, and the clock stops'],
      ])
    : '<ul><li>Pick a target, pick a hatch, and press Fire.</li><li>Drag the picture to look round the ship.</li><li>Speed up, at the top, skips the quiet parts.</li><li>Menu stops the clock. Photo mode is in there too.</li></ul>',
  FLYING = mouse
    ? keys([
        ['↑ ↓ ← →', 'Steer. W, A, S and D do the same, or drag with the mouse'],
        ['Space', 'Dive on the target'],
        ['Shift', 'Use the extra you fitted'],
      ])
    : '<ul><li>Drag anywhere to steer. Let go to hold your height.</li><li>Dive sends it down on the target.</li><li>Sensor looks through the missile’s own camera.</li></ul>',
  GUN = mouse
    ? keys([
        ['↑ ↓ ← →', 'Aim, or drag with the mouse'],
        ['Space', 'Fire. Short bursts keep it cool'],
      ])
    : '<ul><li>Hold to fire, and drag to aim. Short bursts keep it cool.</li><li>Tap a spot on the scope to swing to it.</li><li>Leave it alone and the crew shoots for you.</li></ul>';
export const howTo = () => `<h1 class="con-plate">How to play</h1>
  <div class="con-screen">The captain sails the ship. You choose what goes in each hatch, when to fire, and where it lands.</div>
  <div class="slip hb"><h2>At sea</h2>${AT_SEA}</div>
  <div class="slip hb"><h2>Flying a missile</h2>${FLYING}</div>
  <div class="slip hb"><h2>The gun</h2>${GUN}</div>
  <div class="slip hb"><h2>Getting through</h2><ul>
    <li>Fly low. Radar can’t see under its own horizon, or behind a hill.</li>
    <li>Guns miss what turns. Thick roofs need a heavy warhead, from above.</li>
    <li>A missile that fails still teaches you something. Spend that in Research.</li></ul></div>`;
// Keep in step with CREDITS.md.
export const credits = () => `<h1 class="con-plate">Credits</h1>
  <div class="con-screen"><p><b>Cold Launch</b></p><p>By Kelbo, at Longlight Interactive.</p></div>
  <div class="slip hb"><h2>Crew voices</h2><p>Made with ElevenLabs: Petr, Oksana, Serghei, Boris, Boris Book Narration, Vlad, Nella, Jordie, Tarquin and Verity.</p></div>
  <div class="slip hb"><h2>Recordings</h2><p>USC Cinema and Sunset Editorial sound effects collections, on the Internet Archive. CC0.</p></div>
  <div class="slip hb"><h2>Music</h2><p>Written for the game, and played with the recorded orchestra of VSCO 2 Community Edition by Versilian Studios. CC0.</p></div>
  <div class="slip hb"><h2>Rock, grass and trees</h2><p>Scans by Poly Haven, polyhaven.com. CC0.</p></div>
  <div class="slip hb"><h2>Made with</h2><p>three.js, under the MIT licence. Oswald by the Oswald Project Authors and PT Sans by ParaType, under the SIL Open Font License. Ships, missiles and consoles modelled in Blender.</p></div>`;
