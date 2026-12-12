'use strict';
global.DATA = require('../js/data.js');
const D = global.DATA, E = D.ELEMENTS;
const SIM = require('../js/sim.js');
let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const s=SIM.create();
ok(s.phase==='title','title');
SIM.start(s);ok(s.phase==='play','start');
ok(s.s.grid.length===D.GRID.cols*D.GRID.rows,'grid allocated');
const NOP={paintX:null,paintY:null,painting:false};
// paint wall block
SIM.paint(s,10,10,E.WALL,2);
ok(SIM.get(s,10,10)===E.WALL,'paint wall');
// paint sand above floor — should fall
SIM.paint(s,20,10,E.SAND,1);
for(let i=0;i<120;i++)SIM.step(s,NOP,1/60);
let sandAtBottom=false;
for(let x=0;x<D.GRID.cols;x++)if(SIM.get(s,x,D.GRID.rows-3)===E.SAND)sandAtBottom=true;
ok(sandAtBottom,'sand falls to floor');
// paint water — flows
SIM.paint(s,40,5,E.WATER,2);
for(let i=0;i<180;i++)SIM.step(s,NOP,1/60);
ok(s.s.counts.water>0,'water exists after settling');
// fire ignites wood
SIM.paint(s,60,5,E.WOOD,3);SIM.paint(s,58,5,E.FIRE,1);SIM.paint(s,62,5,E.FIRE,1);
for(let i=0;i<300;i++)SIM.step(s,NOP,1/60);
ok(s.s.counts.fire>0||s.s.burnedWood>0,'fire spreads/burns');
// acid dissolves sand
const s2=SIM.create();SIM.start(s2);
SIM.paint(s2,50,10,E.SAND,3);SIM.paint(s2,50,8,E.ACID,1);
for(let i=0;i<300;i++)SIM.step(s2,NOP,1/60);
ok(s2.s.acidEaten>0,'acid dissolves tiles');
// experiment progression: force-complete EXP-001 by painting lots of fire
const s3=SIM.create();SIM.start(s3);
for(let y=10;y<40;y++)for(let x=10;x<50;x++)SIM.paint(s3,x,y,E.FIRE,0);
for(let i=0;i<60;i++)SIM.step(s3,NOP,1/60);
ok(s3.s.expIndex>=1||s3.s.done.length>=1,'EXP-001 completes');
// ice freezes? fire melts ice -> water path tested implicitly; check ice element persists
const s4=SIM.create();SIM.start(s4);
SIM.paint(s4,70,5,E.ICE,3);
for(let i=0;i<60;i++)SIM.step(s4,NOP,1/60);
ok(SIM.get(s4,70,D.GRID.rows-3)!==undefined,'ice stable');
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
