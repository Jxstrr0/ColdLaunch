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
  lessons,
} from '../campaign/campaign.js';
export { PEOPLE } from '../campaign/red/index.js';

import { ending } from '../campaign/campaign.js';
// An act's closing scene, until it has been watched. story.closed is where the story stood when it was.
export const closing = story => (story.closed === story.at ? null : ending(story));
