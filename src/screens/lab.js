// Opens the research tree beside the view, over whatever card is up, with your own save. done() runs when it closes.
import { save, keep } from '../game.js';
import { openResearch } from './research.js';
import { frame } from '../ui.js';
import * as A from '../audio.js';
export function visitLab(done) {
  openResearch(frame.plan(true), save.lab, () => (frame.plan(false), done?.()), () => (A.good(), keep()));
}
