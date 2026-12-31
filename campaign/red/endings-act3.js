// How the story ends. The first one whose `when` fits is used, and lines inside it can have a `when` of their own,
// so the same ending remembers different things.
export const act3 = [
  { id: 'again', when: 'oldboat', title: 'Word for Word', lines: [
    { who: 'fonar', say: 'The {boat} was lost tonight to a {west} missile. That is the record.' },
    { who: 'radar', say: 'We counted heads in the raft, Captain. All of us. I had the reel inside my coat.' },
    { who: 'radar', say: 'It is wet. It may still play.', when: '!papers' },
    { who: 'radar', say: 'It is wet. But we still have the paper, and the paper is dry.', when: 'papers' },
    { who: 'captain', say: 'There is a new launch form for tonight. It has the same box on it. "Is the sea clear?"' },
    { who: 'captain', say: 'Fill it in, Weapons. In your own hand. Write what we knew. This time nobody assumes anything.' },
  ] },
  { id: 'war', when: 'meeting', title: 'As Ordered', lines: [
    { who: 'fonar', say: 'Direct hit on the command ship. Well done, {cruiser}.' },
    { who: 'radar', say: 'We have ninety of theirs aboard a boat built for twenty. Nobody is lost. She still leaks, Captain.' },
    { who: 'blue', say: 'I came with a tablecloth, Captain.' },
    { who: 'captain', say: 'I know. I am coming alongside. You can shout at me in person.' },
    { who: 'radar', say: 'The reel is safe. I do not know who will want to hear it now.' },
    { who: 'captain', say: 'Then we play it until somebody does.' },
  ] },
  { id: 'shut', when: '!m14-big', title: 'The Hatch Stayed Shut', lines: [
    { who: 'fonar', say: '{cruiser}, explain why the weapon was not fired.' },
    { who: 'captain', say: 'Weapons looked, and the sea was not clear. Write that down. You will find there is a box for it.' },
    { who: 'blue', say: 'We played your reel and my tape together. They match, to the second.', when: 'tape' },
    { who: 'blue', say: 'We played your reel. I had a tape of my own once. Yours will have to do for both of us.', when: '!tape' },
    { who: 'radar', say: '{boat} here. We are coming home. Second time, as promised.' },
    { who: 'radar', say: 'And the Kolodets says hello. She is towing two of their missile boats, and she will not stop talking about it.', when: '!friend m14-won' },
    { who: 'captain', say: 'I have served with a great many weapons, Weapons. You are the first one that knew when not to.' },
  ] },
  { id: 'asked', title: 'It Asked', lines: [
    { who: 'fonar', say: '{cruiser}, the weapon did not strike the target it was given.' },
    { who: 'captain', say: 'No. It asked, and somebody answered. It turns out that is the whole trick.' },
    { who: 'blue', say: 'It came over us, Captain. Low enough to read the number. Then it went away again.' },
    { who: 'blue', say: 'I heard one do that before. That time, nobody told it no.' },
    { who: 'radar', say: '{boat} here. We are coming home. Second time, as promised.' },
    { who: 'engineer', say: 'I would like the form changed. Not "assumed." Never again "assumed." A name, and a pair of eyes.' },
    { who: 'captain', say: 'Close the hatch. It is empty, and I am tired of looking at it.' },
  ] },
];
