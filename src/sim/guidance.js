// What flies a missile when your thumb isn't on it. pilot() returns the same three inputs a finger gives:
// { x, y, held }. Stage 1 missiles have no pilot: hands off, they hold their height and drift towards the target.
// Later guidance stages go here.
const HANDS_OFF = { x: 0, y: 0, held: false };
export const pilot = (f, run) => HANDS_OFF;
