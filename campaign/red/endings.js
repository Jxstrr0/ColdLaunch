// How act one closes. The first one whose `when` fits is used, so the fullest ending comes first.
export const endings = [
  { id: 'both', when: 'tape casing', title: 'The Whole Story', lines: [
    { who: 'blue', say: 'I am going to play you a tape, Captain. Then I am going to stop talking.' },
    { who: 'radar', say: 'One missile. It comes from the east, passes over them, finds nothing it likes, and turns. It goes looking. It finds the {lost}.' },
    { who: 'radar', say: 'And the casing on our deck matches the crates in our own hold.' },
    { who: 'captain', say: 'Nobody fired at her. We built something that chooses, and it chose her.' },
    { who: 'fonar', say: 'Ryabina, return to port. A larger ship is being prepared for you. There is a new weapon to carry.' },
  ] },
  { id: 'tape', when: 'tape', title: 'Her Word', lines: [
    { who: 'blue', say: 'I am going to play you a tape, Captain. Then I am going to stop talking.' },
    { who: 'radar', say: 'One missile, from the east. It turns by itself. Then the {lost} calls for help.' },
    { who: 'captain', say: 'A tape from the other side. Fonar will say it is a forgery. I would, in their place.' },
    { who: 'fonar', say: 'Ryabina, return to port. A larger ship is being prepared for you. There is a new weapon to carry.' },
  ] },
  { id: 'casing', when: 'casing', title: 'Grey Paint', lines: [
    { who: 'radar', say: 'I cleaned the paint off the casing, Captain. Then I cleaned one of ours. The numbers are eleven apart.' },
    { who: 'captain', say: 'So it was one of ours. And we just burned the only thing that could say how.' },
    { who: 'fonar', say: 'Ryabina, return to port. A larger ship is being prepared for you. There is a new weapon to carry.' },
  ] },
  { id: 'nothing', title: 'The Matter Is Closed', lines: [
    { who: 'fonar', say: 'All targets are accounted for. The {lost} was sunk by {west}. That is the record.' },
    { who: 'radar', say: 'We have nothing, Captain. No wreck, no tape.' },
    { who: 'captain', say: 'We have the crates in the hold. Somebody made them. Somebody always signs for things.' },
    { who: 'fonar', say: 'Ryabina, return to port. A larger ship is being prepared for you. There is a new weapon to carry.' },
  ] },
];
