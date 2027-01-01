// The colours of everything drawn with a pen on the ship's screens: the scope, the plot, the chart and the side views. Each
// navy has its own set. CSS colours are in css/console.css and css/west.css. Read INK while drawing, never before, because it
// changes when you change sides. Two more digits on the end make a colour see-through: INK.lit + '66'.
const INKS = {
  // amber glass: amber for what is there, red for what can hurt you, pale for your own pencil
  red: {
    lit: '#ffb44d',
    foe: '#ff6a45',
    danger: '#f0583a', // where they can see you, on the route chart
    mine: '#fff1d0',
    own: '#9fe0cf', // the ship on the plot
    friend: '#9fd6c4',
    advice: '#9fd6c4', // the line that would have worked
    dead: '#a9762f',
    glass: '#190f07',
    tube: '#41260e',
    seen: '#7a2413', // a height radar can see, from the side
    hill: '#8a5a24',
    deep: '#2f1c0b',
    pale: '#ffd89a',
    hot: '#ff5a3a',
    bright: '#ffe9c4',
    words: '#ffd9a0',
    caution: '#ffb9a3',
    orders: '#ffc2ae', // the name of what you are sent to hit
    spark: '255,190,100',
    sweep: '255,180,77',
    land: [[25, 15, 7], [58, 35, 14], [76, 47, 18], [97, 61, 24], [120, 77, 31]], // the sea, then higher and higher
    rise: [150, 98, 42],
    shore: [255, 180, 77],
  },
  // white glass: white for what is there, red for them, blue for us
  blue: {
    lit: '#ece8dc',
    foe: '#ff6b57',
    danger: '#ff5f4a',
    mine: '#8ec5ff',
    own: '#8ec5ff',
    friend: '#8ec5ff',
    advice: '#fffdf4',
    dead: '#87857c',
    glass: '#111211',
    tube: '#34342f',
    seen: '#6b2620',
    hill: '#77756b',
    deep: '#22231f',
    pale: '#ece8dc',
    hot: '#ff6b57',
    bright: '#fffdf4',
    words: '#e2ded1',
    caution: '#ffbcb1',
    orders: '#ffbcb1',
    spark: '236,232,220',
    sweep: '236,232,220',
    land: [[17, 18, 17], [43, 43, 40], [57, 57, 53], [74, 73, 68], [93, 92, 86]],
    rise: [120, 119, 111],
    shore: [226, 222, 209],
  },
};
export const INK = { ...INKS.red };
export const useInk = side => Object.assign(INK, INKS[side]);

// What the ship's network calls a contact, on ships that have one: m.tag = { says: 'hostile' | 'friendly' | 'unknown',
// sources: 2 }. It can change during a patrol, and every screen shows it the same way.
export const called = m => (m.tag ? (m.tag.says || 'unknown').toUpperCase() : '');
export const sources = m => (m.tag?.sources > 1 ? `CONFIRMED, ${m.tag.sources} SOURCES` : m.tag?.sources ? '1 SOURCE' : '');
export const inkOf = m => ({ hostile: INK.foe, friendly: INK.mine })[m.tag?.says] || INK.lit;
