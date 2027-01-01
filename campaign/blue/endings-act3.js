// How the story ends. The first one whose `when` fits is used, and lines inside it can have a `when` of their own.
export const act3 = [
  { id: 'sunk', when: 'w12-lost', title: 'Ninety and Twenty', lines: [
    { who: 'radar', say: 'There\'s ninety of us on a boat built for twenty, ma\'am. And she does leak. They weren\'t joking.' },
    { who: 'captain', say: 'They took every one of us off. Nobody asked what colour we were. Somebody gave me a tin mug.' },
    { who: 'shore', say: 'The {thornhaven} was lost tonight to an Eastern missile. Confirmed.' },
    { who: 'captain', say: 'I\'m on the other end of this radio, {shore}. I\'m standing on an Eastern boat, and I\'m looking at who did it. Would you like another source?' },
    { who: 'radar', say: 'The form was in my coat, ma\'am. It\'s damp. You can still read the signature.', when: 'form' },
  ] },
  { id: 'confirmed', when: 'starlast', title: 'Confirmed', lines: [
    { who: 'shore', say: 'Direct hit on the {cruiser}. Seven sources. Well done, {thornhaven}.' },
    { who: 'radar', say: 'Her people are all off, ma\'am. The {boat} cast off the second it happened and went to fetch them. They left their cups.' },
    { who: 'captain', say: 'He answered me. Twenty years, and tonight he answered me.' },
    { who: 'east', say: 'We are all in the boats, Commander. I would like to know why.' },
    { who: 'captain', say: 'So would I. I\'m coming alongside. I\'ll bring the tape, and the form, and anything else you want to shout at.', when: 'tape form' },
    { who: 'captain', say: 'So would I. I\'m coming alongside. You can shout at me for as long as you like.', when: '!tape' },
    { who: 'captain', say: 'So would I. I\'m coming alongside. I\'ll bring the tape.', when: 'tape !form' },
  ] },
  { id: 'own', when: 'ownboats', title: 'Our Own', lines: [
    { who: 'captain', say: 'Two boats, sixty people, every one of them ours, and every one of them wet. They\'re in my wardroom, wrapped in the good blankets.' },
    { who: 'radar', say: 'One of them asked me why we shot at our own side, ma\'am. I asked him the same thing.' },
    { who: 'captain', say: 'And what did he say?' },
    { who: 'radar', say: 'He said it was confirmed.' },
    { who: 'east', say: 'We heard your reel and ours together, Commander. They match.', when: 'tape' },
    { who: 'east', say: 'My radar officer has played you the reel. Now you have heard it too. That makes two who will say so.', when: '!tape' },
    { who: 'captain', say: 'Then let\'s go and tell them. In person. I want to see their faces, and I want them to see ours.' },
  ] },
  { id: 'tea', title: 'Tea at Four', lines: [
    { who: 'radar', say: 'The boats have stopped, ma\'am. They got close enough to see us. An actual look. Then somebody over there said a very rude word, and they stopped.' },
    { who: 'captain', say: 'That\'s all it ever needed. Somebody to get close enough.' },
    { who: 'east', say: 'We played your tape and our reel together, Commander. They match, to the second.', when: 'tape' },
    { who: 'east', say: 'You have heard our reel, Commander. I am sorry about your tape. I have been sorry about it for twenty years.', when: '!tape' },
    { who: 'radar', say: 'And his paper and our form. Theirs says "Assumed". Ours says "Confirmed". Same night, same missile, and nobody on either side had looked.', when: 'form' },
    { who: 'kolodets', say: 'Large grey ship! It is the crane! We hear there is tea!', when: '!tug' },
    { who: 'expert', say: 'I\'d like to change the form. Not "confirmed". I\'d like it to ask for a name, and what they saw, and which window.' },
    { who: 'captain', say: 'You were the best shot I ever sailed with, Weapons. And do you know, tonight I hardly noticed.' },
    { who: 'captain', say: 'It\'s gone four. It\'s always gone four. Sit down, everybody. There\'s room.' },
  ] },
];
