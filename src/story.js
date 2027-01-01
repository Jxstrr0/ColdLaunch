// The one door between the game and the story campaign.
export {
  fresh,
  open,
  before,
  acts,
  record,
  ending,
  radio,
  onAir,
  clip,
} from '../campaign/campaign.js';

import { ending, CREWS, LESSONS } from '../campaign/campaign.js';
import { save } from './game.js';
// Who speaks, and what they teach, on the side being played.
export const people = () => CREWS[save.story.side];
export const lessons = () => LESSONS[save.story.side];
// An act's closing scene, until it has been watched. story.closed is where the story stood when it was.
export const closing = story => (story.closed === story.at ? null : ending(story));
