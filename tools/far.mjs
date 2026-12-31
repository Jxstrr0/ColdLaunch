// Fires a self-flying missile from the cruiser at something tens of kilometres off, and saves a picture of each step.
// node tools/far.mjs <folder> [metres] [topolka route | kochan pack]
import { openGame } from './page.mjs';
const [,,out='/tmp/shots',dist=30000,frame='topolka',brain='route']=process.argv;
const tab=await openGame(),{p}=tab;let n=0;
const shot=async l=>{await p.evaluate(async()=>{GAME.blind=false;GAME.frame(.001);const c=document.querySelector('#c');document.querySelector('#window').style.background=`url(${c.toDataURL()}) 0 0 / 100% 100%`;c.style.visibility='hidden';await new Promise(r=>setTimeout(r,60))});await p.screenshot({path:`${out}/far-${frame}-${n++}-${l}.jpg`,type:'jpeg',quality:85})};
const step=s=>p.evaluate(s=>{GAME.hold=GAME.blind=true;for(let t=0;t<s;t+=1/30)GAME.frame(1/30);return GAME.game.fast},s);
await p.evaluate(async([d,frame,brain])=>{
  const M=await import('/src/sim/mission.js'),B=await import('/src/screens/bridge.js'),W=await import('/src/world/index.js'),show=await import('/src/show.js'),G=GAME.game;
  const mi={id:'far',side:'red',ship:'cruiser',stage:3,route:[[-d,-400],[-d,2600]],radio:[],targets:[{id:'a',kind:'radar',name:'Far station',must:true,z:0,L:2300,seed:1.9,radar:{r:3200},most:3,guns:.8,off:100},{id:'b',kind:'bunker',name:'Depot',z:1300,L:2300,seed:3.3,armour:2,guns:.7,off:40}]};
  const b={frame,motor:'long',head:frame==='kochan'?'heavy':'light',fins:'small',eye:'match',gadget:'decoy',brain};
  G.run=M.startRun(mi,Array(12).fill(b).map((b,i)=>i<4?{...b,frame:'rubanok',motor:'std',brain:'auto',eye:'sharp',head:'light'}:frame==='kochan'&&i<10?{...b,frame:'topolka',brain:'route'}:b),{fit:['director','sam1']});
  Object.assign(G,{heard:{},f:null,target:null,hatch:frame==='kochan'?10:4});W.setShip('cruiser');show.open(G.run);await W.loadMissile('topolka');await W.loadMissile('kochan');GAME.go(B.bridge);window.R=G.run;window.L=(await import('/src/sim/flight.js')).lineTo},[+dist,frame,brain]);
await step(1);await p.evaluate(h=>document.querySelector(`[data-h="${h}"]`).click(),frame==='kochan'?10:4);await step(.3);await shot('ready');
await p.evaluate(()=>document.querySelector('#fire').click());await p.waitForTimeout(450);await shot('chart');
await p.evaluate(()=>document.querySelector('#ch-zoom').click());await shot('chart-near');
await p.evaluate(()=>document.querySelector('#ch-go').click());
await step(1.5);await shot('launch');await step(6);await shot('away');
console.log('speed up shown',await p.evaluate(()=>{const b=document.querySelector('#fast');b?.click();return !!b}));
let t=0;while(t<900&&await p.evaluate(()=>R.flights.length>0&&!R.flights.some(f=>L(f).d<f.v*4))){await step(1);t+=1;if(t===8)await shot('cruise');await p.evaluate(()=>{const b=document.querySelector('#fast');if(b&&!GAME.game.fast)b.click()})}
await shot('monitor');await step(8);await shot('end');
console.log('real seconds',t,await p.evaluate(()=>JSON.stringify({t:R.t|0,shots:R.shots.map(f=>[f.end,f.t|0])})),tab.errors);await tab.close();
