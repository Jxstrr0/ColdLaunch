// How act one closes. The first one whose `when` fits is used, so the fullest ending comes first.
const home = { who: 'shore', say: '{escort}, come home. There is a much larger ship waiting for you, and a new way of seeing.' };
export const act1 = [
  { id: 'filed', when: 'tape number', title: 'Read and Filed', lines: [
    { who: 'captain', say: 'I played them the tape, over the open channel. All of it. Then I stopped talking, which took some doing.' },
    { who: 'radar', say: 'And the number off the one in the mud is eleven after the number on the one that sank their boat, ma\'am. They made two. Both got out.' },
    { who: 'shore', say: 'Your report has been received, read and filed. The East sank its own boat. We\'ve known since the first night.' },
    { who: 'captain', say: 'Since the first night. And you didn\'t think to mention it?' },
    { who: 'shore', say: 'A great many people have just agreed to pay for a great many radars, Commander. It would only confuse them.' },
    home,
  ] },
  { id: 'tape', when: 'tape', title: 'Played Back', lines: [
    { who: 'captain', say: 'I played them the tape, over the open channel. All of it. Then I stopped talking, which took some doing.' },
    { who: 'radar', say: 'They heard it, ma\'am. The key went down for the whole of it.' },
    { who: 'shore', say: 'The tape is now an official secret, Commander. So is having played it.' },
    { who: 'captain', say: 'It proves we didn\'t do it. I\'d have thought you\'d want it on the front page.' },
    { who: 'shore', say: 'A great many people have just agreed to pay for a great many radars. It would only confuse them.' },
    home,
  ] },
  { id: 'number', when: 'number', title: 'No Receipt', lines: [
    { who: 'radar', say: 'The cabin\'s gone, and the missile went off in a van. All we\'ve got is a number on the back of my hand, ma\'am.' },
    { who: 'captain', say: 'Write it somewhere that doesn\'t wash.' },
    { who: 'shore', say: 'There was no missile on Teal Flats, Commander. We have looked into it very thoroughly.' },
    home,
  ] },
  { id: 'nothing', title: 'Nothing to Add', lines: [
    { who: 'shore', say: 'The matter of the {lost} is closed. They say it was us. We say it wasn\'t. Everybody is comfortable with that.' },
    { who: 'radar', say: 'We heard it, though, ma\'am. Both of us. It went over, and it turned round.' },
    { who: 'captain', say: 'Yes. And now that\'s all it is. Two people who heard something.' },
    home,
  ] },
];
