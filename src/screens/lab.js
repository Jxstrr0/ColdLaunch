// Opens the research tree over whatever screen you are on, with your own save. done() runs when it closes.
import { save, keep } from '../game.js';
import { openResearch } from './research.js';
import * as A from '../audio.js';
export function visitLab(done) {
  const el = document.body.appendChild(document.createElement('div'));
  el.id = 'lab';
  openResearch(el, save.lab, () => (el.remove(), done?.()), () => (A.good(), keep()));
}
