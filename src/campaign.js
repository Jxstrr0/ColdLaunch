// Which mission comes next. A stand-in until the story campaign lands: one mission, played again and again.
import first from './missions/first.js';
const MISSIONS = [first];
// The next mission to sail, given the saved story so far.
export const open = story => MISSIONS[(story.at || 0) % MISSIONS.length];
// Move the story on after a mission. Losing never ends the campaign.
export function record(story, result) {
  if (result.won) story.at = (story.at || 0) + 1;
  (story.log ||= []).push(result);
}
