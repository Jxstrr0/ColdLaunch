// The second choice made with the weapons. What the player learned in act one decides how clearly it is marked.
export default {
  id: 'm9', title: 'Signed For', side: 'red', ship: 'cruiser', light: 'night', sea: 'moderate', stage: 3,
  port: [
    { who: 'radar', say: 'Osten Island. It was ours, a test range. {west} took it last winter. I have been reading the old supply lists.' },
    { who: 'radar', say: 'The numbers under the grey paint were issued there. All of them.', when: 'casing' },
    { who: 'radar', say: 'The tape has it coming from that bearing, that night. From Osten.', when: 'tape !casing' },
    { who: 'captain', say: 'Fonar wants every building flat. {engineer} asked for the same thing an hour earlier. I notice such things.' },
  ],
  supply: [{ when: 'tarn pair', long: 1 }, { when: 'm8-lost', hull: -1 }],
  brief: {
    place: 'Off Osten Island, no moon',
    lines: [
      { who: 'fonar', say: '{west} must not read what we left on Osten Island. Destroy the guns, the bunker and the long shed.' },
      { who: 'captain', say: 'The long shed is where a test range keeps its paper. Every launch, signed for. It is not armed, and it is not manned.', when: 'evidence' },
      { who: 'captain', say: 'Two of those three can shoot at us. The third is a shed. I would like to know why it is on the list.', when: '!evidence' },
      { who: 'captain', say: 'It stands close beside the bunker. If you want one and not the other, draw it finely.' },
    ],
    intel: [
      { say: 'Guns on the point. A bunker in the middle. A long shed beside it.', sure: true },
      { say: 'The bunker needs a heavy warhead through the roof.', sure: true },
      { say: 'The shed holds fuel.', sure: false, truth: 'It holds filing cabinets.' },
    ],
  },
  targets: [
    { id: 'ostenguns', kind: 'nest', look: 'coastgun', name: 'Osten guns', must: true, far: true, changes: [{ when: '!pair', extraguns: true }] },
    { id: 'ostenbunker', kind: 'bunker', name: 'Osten bunker', must: true, far: true },
    { id: 'shed', kind: 'hut', look: 'shed', name: 'Long shed', must: false, far: true, ordered: 'fonar' },
  ],
  sets: [{ fact: 'papers', when: 'ostenguns !shed' }],
  threats: [{ on: 'leg', n: 2, from: 'ostenguns', kind: 'diver', delay: 20 }, { on: 'leg', n: 3, from: 'ostenguns', kind: 'skimmer', delay: 14 }],
  radio: [
    { on: 'start', who: 'captain', say: 'Lights out. Strange, to stand off from our own island.' },
    { on: 'leg', n: 2, who: 'engineer', say: 'The shed first, please. It is the simplest shot of the three.' },
    { on: 'leg', n: 2, who: 'captain', say: 'Weapons decides what is first. And what is not at all.' },
    { on: 'leg', n: 3, who: 'radar', say: 'I have six volunteers and a rubber boat, Captain. If the guns are quiet.' },
    { on: 'incoming', who: 'radar', say: 'One coming down from high up! They left our own launchers running!' },
    { on: 'target-hit', target: 'ostenguns', who: 'captain', say: 'Guns are silent. The beach is open, if anybody happened to want a beach.' },
    { on: 'target-hit', target: 'ostenbunker', who: 'radar', say: 'Bunker is down, straight through the roof. Good drawing.' },
    { on: 'target-hit', target: 'shed', who: 'radar', say: 'The shed is burning. It is not fuel, Captain. It is snowing paper.' },
    { on: 'target-hit', target: 'shed', who: 'engineer', say: 'Thank you, Weapons.' },
    { on: 'turn-home', who: 'captain', say: 'Away before sunrise. Is everybody back aboard who was never off it?' },
  ],
  debrief: {
    won: [{ who: 'fonar', say: 'Osten Island is closed. Speak of it to nobody.' }],
    part: [{ who: 'captain', say: 'Not everything Fonar asked for. Not everything I asked for, either.' }],
    lost: [{ who: 'captain', say: 'The island is just as we found it. Only now it is awake.' }],
    always: [
      { who: 'radar', say: 'The rubber boat came back wet, with one box of launch papers. I have not opened it. I wanted you both here.', when: 'papers' },
      { who: 'radar', say: 'The shed is standing, but so are the guns. Nobody could land. It is still in there, Captain.', when: '!papers !shed' },
      { who: 'radar', say: 'Whatever was written on that paper, it is on the sea now.', when: 'shed' },
    ],
  },
};
