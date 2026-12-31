// How act two closes. The first one whose `when` fits is used.
const crates = [
  { who: 'fonar', say: 'Two long crates are waiting for you on the pier. {engineer} will explain what you need to know.' },
  { who: 'engineer', say: 'You will not need to draw a route for these. They have learned from the best we ever recorded. Yours, Weapons.' },
];
export const act2 = [
  { id: 'signed', when: 'papers !friend', title: 'One Signature', lines: [
    { who: 'radar', say: 'Launch paper, the night we lost the {lost}. One test missile, choosing its own target. Under "Is the sea clear?" somebody wrote: "Assumed."' },
    { who: 'captain', say: 'And who signed?' },
    { who: 'radar', say: 'It is only a callsign, Captain. "Fonar."' },
    { who: 'captain', say: 'They told us the sea was empty last night, too. You did not believe them, Weapons. Remember how that felt.' },
    ...crates,
  ] },
  { id: 'signed-late', when: 'papers', title: 'Assumed', lines: [
    { who: 'radar', say: 'Launch paper, the night we lost the {lost}. One test missile, choosing its own target. Under "Is the sea clear?" somebody wrote: "Assumed."' },
    { who: 'radar', say: 'Signed with a callsign. "Fonar."' },
    { who: 'captain', say: 'The same voice told us there was nobody of ours out there. And we believed it. So now we know exactly how it happened.' },
    ...crates,
  ] },
  { id: 'friend-kept', when: '!friend', title: 'Listed as Sunk', lines: [
    { who: 'captain', say: 'Fonar ordered us to sink our own ship, and never asked who she was.' },
    { who: 'radar', say: 'It makes me wonder what else nobody asked, Captain. The night of the {lost}, for one.' },
    { who: 'captain', say: 'Yes. Keep wondering. Quietly.' },
    ...crates,
  ] },
  { id: 'orders', title: 'As Ordered', lines: [
    { who: 'fonar', say: 'The loss of the Kolodets is regretted. She was not where she should have been. That is the record.' },
    { who: 'captain', say: 'They wrote the same about the {lost}. I went and looked. Word for word.' },
    ...crates,
  ] },
];
