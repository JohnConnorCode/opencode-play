/* What stands in the road, and what happens with it, each round its own middle on the ground; x runs on along the road, +z is towards him.
   { group, right(h): he does the word and gets past, wrong(h): answers another act, hint(h): while he reads, must: [[x,y,z]]: never under a plate }. count: six small ones.
   What goes somewhere goes by the clock; what gives and swings hangs on a spring. A name never says what is on the plates: log, mound, bed, can and bus stay mute. */
import { Color,Group,Mesh,Object3D,Vector3 } from "../engine/three.js";
import { Part,ball,bend,bolt,box,brick,can,lathe,lump,plate,ring,sheet,star,tube } from "../engine/shape.js";
import { Spring,clamp,ease,mix } from "../engine/move.js";
import { make } from "../engine/thing.js";
import { thing as kindOf } from "../things/index.js";
import { C,like,tone } from "../engine/colors.js";
import { chance,crown,leaf,mushroom,stone,tree,tuft } from "../engine/nature.js";
import { bee,bird,duck,frog } from "../engine/life.js";
import { Rig } from "../engine/rig.js";
import { Flock,Wheels } from "../engine/many.js";
import { car } from "../engine/rail.js";
import { street } from "../engine/town.js";
import { stand } from "../engine/scenery.js";
import { FORD,LAKE,stream } from "./read-way-land.js";

const { sin,cos,abs,max,min,atan2,PI } = Math;
const TAU = PI * 2,O = [0,0,0],X = [90,0,0],Y = new Vector3(0,1,0),STILL = { play() {},puff() {},calm: false };
const SOIL = like(C.earth,"#c4904f"),PALE = like(C.sand,"#e6c283"),BARK = like(C.bark,{ s: "woodz" }),GLINT = like(C.lamp,{ g: .7 }),DROP = like(like(C.water,"#7fd0ff"),{ r: .1,g: 0,s: null });
const cone = (r,h,seg = 10) => lathe([[0,0],[r,0,.02],[0,h]],seg);
/** An eye, toward +z. */
const eye = (p,x,y,z,r) => p.add(ball(r),C.white,[x,y,z]).add(ball(r * .62),C.ink,[x,y,z + r * .6]).add(ball(r * .22,6),GLINT,[x - r * .24,y + r * .26,z + r * 1.13],O,1,true);
/** A small eye. */
const dot = (p,x,y,z,r) => p.add(ball(r),C.ink,[x,y,z]).add(ball(r * .34,6),GLINT,[x - r * .3,y + r * .34,z + r * .86],O,1,true);

// What must be seen: x0 to x1, this high, back to front.
const seen = (x0,x1,y1,z0 = -1.2,z1 = 1.2) => [[x0,0,z0],[x0,0,z1],[x1,0,z0],[x1,0,z1],[x0,y1,0],[x1,y1,0]];
const NUMBERS = ["one","two","three","four","five","six"];
/** Six, one after the other: the act once for each, quickly, the number said. */
async function six(h,word,cue,each) {
 h.quick(true);
 for (let i = 0; i < 6; i++) {
  let done = false; const one = () => { if (done) return; done = true; each(i); h.sound.say(NUMBERS[i]); };
  if (!h.hurried()) await h.act(word,{ [cue]: one }); // He touched: the rest at once.
  one();
 }
 h.quick(false);
}

// Six lie in a row with room between each two: he can count them.
const ROW = [0,.72,1.44,2.16,2.88,3.6];

/** kind: "six" or "big" (one huge one). */
export async function stop(name,S,wish,kind) {
 const group = new Group(),tick = [];
 const mesh = (part,at = O,to = group,shade = true) => { const m = new Mesh(part.build(),S); m.castShadow = shade; m.receiveShadow = true; m.position.set(...at); to.add(m); return m; };
 const thing = async (word,size,at,turn = 0,to = group) => { const t = await make(word,S); t.group.scale.setScalar(size); t.group.position.set(...at); t.group.rotation.y = turn; to.add(t.group); return t; };
 const jig = (apply,stiff = 2.6,calm = .22) => { const s = new Spring(0,stiff,calm); tick.push((time,dt) => apply(s.step(dt),time)); return s; };
 // Gives under a blow: lower and wider.
 const squash = (o,size = 1,stiff = 3.2) => jig((k) => o.scale.set(size * (1 + k * .6),size * (1 - k),size * (1 + k * .6)),stiff,.2);
 // A place for one of many; with a shape it can be measured.
 const handle = (at,to = group,shape) => { const o = new Object3D(); if (shape) { const m = new Mesh(shape,S); m.visible = false; m.userData.deaf = true; o.add(m); } o.position.set(...at); to.add(o); return o; };
 // One shape, one draw, each where its handle is.
 const flock = (shape,handles,shade = true) => { const m = new Flock(shape,S,handles,group); m.castShadow = shade; group.add(m); tick.push(() => m.follow()); return m; };
 // Small and alive (life.js).
 const living = (kin,called,size,at,turn = 0) => {
  const rig = new Rig(kin.spec(),{ solid: S,glass: S }),live = kin.live(rig,STILL),g = rig.group;
  g.scale.setScalar(size); g.position.set(...at); g.rotation.y = turn; g.traverse((o) => o.isMesh && (o.userData.name = called)); group.add(g);
  tick.push((time,dt) => live.step(dt,.6)); g.userData.rig = rig; return g;
 };
 // land: the spring that takes the fall.
 const bounce = (h,o,high = .35,s = .45,land) => { const y = o.position.y; return h.play(s,(t) => { o.position.y = y + sin(t * PI) * high; if (t === 1) land?.kick(Math.sign(high) * 2.4); },(t) => t); };
 const wobble = (h,o,far = .18,s = .7,axis = "z") => { const rest = (o.userData[axis] ??= o.rotation[axis]); return h.play(s,(t) => (o.rotation[axis] = rest + sin(t * PI * 5) * far * (1 - t)),(t) => t); };
 const ripple = async (h,list,high = .45,soft = []) => { for (const [i,o] of list.entries()) { h.sound.play("knock",{ gain: .25,rate: 1.4 }); await bounce(h,o,high,.22,soft[i]); } };
 return { group,tick: (time,dt) => { for (const f of tick) f(time,dt); },...(await STOP[name]({ group,S,mesh,thing,jig,squash,handle,flock,living,bounce,wobble,ripple,tick,wish,count: kind === "six" ? 6 : 1,big: kind === "big" })) };
}

/** A log along z, with rings in each closed end. */
function trunk(p,r,long,seg,open = false) {
 const h = long / 2,knot = ([x,y,z]) => { const a = atan2(z,x),k = 1 + .04 * sin(a * 9 + y * 2.3) + .035 * sin(y * 7 + a * 3); return [x * k,y,z * k]; };
 p.add(bend(lathe([[r * .68,-h + .03],[r * 1.12,-h,r * .12],[r * .96,-h * .55],[r * 1.03,h * .1],[r * .94,h * .6],[r * 1.08,h,r * .12],[r * .68,h - .03]],seg),knot),BARK,O,X);
 for (const s of open ? [-1] : [-1,1]) p.add(can(r * .88,.05,.012,seg),C.plank,[0,0,s * (h - .03)],X).add(ring(r * .56,r * .45,.064,.008,seg),C.wood,[0,0,s * (h - .03)],X).add(can(r * .17,.07,.01),C.wood,[0,0,s * (h - .03)],X);
}
/** Loose sandy earth: lumps, clods, roots. */
function heap(r,high,seg,clods = 10,roots = 3) {
 const R = chance(Math.round(r * 37)),rough = ([x,y,z]) => { const a = atan2(z,x),k = 1 + .07 * sin(a * 5 + y * 9) + .045 * sin(a * 11 - y * 13); return [x * k,y * (1 + .09 * sin((x * 7) / r) * sin((z * 6) / r)),z * k]; };
 const at = (a,k) => [cos(a) * r * (1 - k * k * .85),high * k * .93,sin(a) * r * (1 - k * k * .85)];
 return new Part().thing({ name: "Mud" },(p) => {
  p.add(bend(lathe([[0,-.02],[r,-.02,r * .1],[r * .8,high * .42,r * .4],[r * .42,high * .86,r * .4],[0,high]],seg),rough),SOIL);
  for (let i = 0; i < clods; i++) { const s = r * R.in(.07,.13); p.add(lump(s,{ seg: 10,swell: .4,lumps: 7,seed: i,flat: .75 }),i % 3 ? PALE : SOIL,at(i * 2.4,R.in(.15,.95)),[R.in(-30,30),i * 61,R.in(-30,30)]); }
  for (let i = 0; i < roots; i++) { const a = .6 + i * 2.2,[x,y,z] = at(a,.35),c = cos(a),s = sin(a); p.add(tube([[x * .8,y * .8,z * .8],[x + c * .16,y + .1,z + s * .16],[x + c * .34,y - .02,z + s * .34 + .1]],r * .032,r * .01,{ sides: 6,smooth: 4 }),C.bark); }
 });
}
function edge(r,n) {
 const p = new Part();
 for (let i = 0; i < n; i++) { const a = (i / n) * TAU + .3,at = [cos(a) * r,0,sin(a) * r]; if (i % 2) p.join(stone({ seed: i,moss: i % 4 === 1 }),at,[0,i * 37,0],.34); else p.join(tuft({ seed: i }),at,[0,i * 50,0],.9); }
 return p;
}
function worm(size = 1) {
 const p = new Part("Worm").add(tube([[0,-.2,0],[.04,-.04,0],[-.02,.1,.02],[.01,.22,.07]],.06,.085,{ sides: 10,smooth: 4 }),C.pink).add(ball(.098),C.pink,[.01,.25,.08]);
 for (const s of [-1,1]) eye(p,.01 + s * .052,.3,.14,.042);
 return new Part("Worm").join(p,O,O,size);
}
const apple = (r,paint) => new Part("Apple").add(lathe([[0,-r * .8],[r * .64,-r * .94,r * .3],[r * 1.02,-r * .06,r * .6],[r * .82,r * .84,r * .4],[r * .26,r * .93,r * .12],[0,r * .7]]),paint)
 .add(can(.022,.14,.006,6),C.darkwood,[.012,r * .92,0],[0,0,-12]).add(leaf(),C.leaf2,[.02,r * .93,0],[20,0,-68],.18);

const STOP = {
 // A fallen log with a bird on it and a fox cub in its hollow end.
 async log({ group,mesh,jig,squash,handle,flock,living,bounce,ripple,tick,count }) {
  if (count > 1) {
   // Six small ones: each rolls to him and is hopped.
   const p = new Part().thing({},(p) => {
    trunk(p,.2,2.1,14);
    p.add(lump(.13,{ seg: 10,swell: .3,flat: .45 }),C.moss,[.02,.185,.45]).add(can(.07,.16,.02),BARK,[.03,.2,-.4],[0,0,-18]).add(leaf(),C.leaf2,[.07,.25,-.4],[0,40,-55],.2);
   });
   const shape = p.build(),logs = ROW.map((x) => handle([x,.2,0],group,shape)),soft = logs.map((o) => squash(o));
   flock(shape,logs);
   const b = new Part("Ladybird").add(lathe([[0,0],[.13,0,.03],[.11,.08,.05],[0,.12]]),C.red).add(ball(.06),C.ink,[-.12,.045,0]);
   for (const [x,z] of [[.02,.07],[.05,-.05],[-.04,-.06]]) b.add(ball(.028,6),C.ink,[x,.092,z]);
   const bug = mesh(b,[3.6,.4,.55],group,false);
   tick.push((time) => { const o = logs[5]; bug.visible = o.visible; bug.position.set(o.position.x + sin(time * .8) * .04,o.position.y + .2,.55 + sin(time * .5) * .2); bug.rotation.y = sin(time * 1.3) * .5; });
   const roll = (h,o,to,s) => { const from = o.position.x; return h.play(s,(t) => { o.position.x = mix(from,to,t); o.rotation.z = -o.position.x / .2; },(t) => t); };
   return {
    items: logs,pace: 1.7,
    must: seen(0,3.8,.8,-1.1,1.1),
    async right(h) {
     await h.walk(.7);
     await six(h,"hop","leap",(i) => { h.sound.play("boing",{ gain: .5,rate: 1 + i * .08 }); roll(h,logs[i],-3 - (5 - i) * .5,.42).catch(() => {}); logs.slice(i + 1).forEach((o,k) => { soft[i + 1 + k].kick(1.6); roll(h,o,ROW[k],.42).catch(() => {}); }); });
     await h.walk(2.6);
    },
    async wrong(h) { h.sound.play("chain",{ gain: .3,rate: .9 }); await ripple(h,logs.slice(0,3),.3,soft); },
    hint(h) { return ripple(h,logs,.45,soft); },
   };
  }
  const R = .46,p = new Part().thing({},(p) => {
   trunk(p,R,3.1,24,true);
   // The hollow end.
   p.add(ring(R * .96,R * .68,.08,.02),C.plank,[0,0,1.52],X).add(ring(R * .84,R * .77,.095,.008),C.wood,[0,0,1.52],X).add(ring(R * .72,R * .66,.5,.008),C.darkwood,[0,0,1.25],X).add(can(R * .67,.03,.005),C.hole,[0,0,1.0],X);
   for (const [z,a] of [[-.75,34],[.55,-28]]) p.add(can(.12,.36,.03),BARK,[a * .008,.48,z],[0,0,-a]).add(can(.09,.03,.008),C.plank,[a * .0112,.65,z],[0,0,-a]).add(leaf(),C.leaf2,[a * .01,.62,z],[0,60,-a * 1.9],.32).add(leaf(),C.leaf,[a * .01,.62,z],[0,-40,-a * .6],.26);
   for (const [z,s,x] of [[-.3,.3,.02],[.05,.2,.14],[-1.15,.22,-.08]]) p.add(lump(s,{ seg: 14,swell: .35,lumps: 9,seed: s * 40,flat: .34 }),C.moss,[x,.43,z]);
  });
  p.join(mushroom({ seed: 3,size: .8 }),[.34,.22,-.55],[0,0,-46]);
  const log = mesh(p,[0,R,0]),soft = squash(log);
  const f = new Part("Fox").add(ball(.23),C.orange,O,O,[1.08,.92,.9]).add(ball(.11),C.cream,[0,-.07,.17],O,[1.2,.8,1]).add(ball(.04),C.ink,[0,-.03,.28]);
  for (const s of [-1,1]) { f.add(cone(.1,.21,8),C.orange,[s * .14,.12,-.02],[0,0,-s * 24]).add(cone(.05,.12,6),C.ink,[s * .15,.17,.035],[0,0,-s * 24]).add(ball(.07),C.cream,[s * .16,-.06,.1]); dot(f,s * .085,.045,.19,.036); }
  const fox = mesh(f,[0,-.04,1.33],log,false),shy = jig(() => {},1.5,.3);
  tick.push((time) => { fox.position.z = 1.33 + sin(time * .6) * .03 - clamp(shy.x,-.2,.34); fox.rotation.z = sin(time * .7) * .18; });
  const perch = living(bird,"Bird",1.7,[0,R * 2 - .03,.25],-PI / 2),wings = perch.userData.rig.nodes;
  let away = false;
  tick.push((time) => { if (!away) return; const w = sin(time * 34) * .9; wings.wingL.rotation.set(0,.05,w); wings.wingR.rotation.set(0,-.05,-w); });
  return {
   items: [log],
   must: seen(-.6,.6,1.4,-1.6,1.6),
   async right(h) {
    await h.walk(1.15);
    away = true; shy.kick(3);
    h.sound.play("boing",{ rate: 1.2 }); h.play(.9,(t) => perch.position.set(t * 1.4,.9 + sin(t * 2.4) * 1.8 + t,.2 - t)).then(() => (perch.visible = false),() => {});
    await h.act("hop",{ road: 3.6,land: () => { soft.kick(2.6); h.sound.play("thud"); h.bits.puff(h.at(1.2,.1,0),9,{ wide: 2 }); } });
   },
   async wrong(h) { h.sound.play("chain",{ gain: .3,rate: .6 }); shy.kick(3.4); h.play(.8,(t) => { log.position.x = sin(t * PI * 3) * .14 * (1 - t); log.rotation.z = -log.position.x / R; }).catch(() => {}); await bounce(h,perch,.5); h.sound.play("yip",{ gain: .5,rate: 1.5 }); },
   hint(h) { shy.kick(-1.8); h.sound.play("yip",{ gain: .35,rate: 1.7 }); return bounce(h,perch,.4); },
  };
 },
 // Sandy earth with a spade in it; a worm looks out to see who is digging.
 async mud({ group,mesh,jig,squash,handle,flock,bounce,wobble,ripple,tick,count,big }) {
  const clod = new Part().add(lump(.5,{ seg: 10,swell: .5,lumps: 7,flat: .8 }),SOIL).add(lump(.26,{ seg: 8,swell: .4,lumps: 6 }),PALE,[.26,.2,.12]).build();
  const bits = [...Array(8)].map(() => Object.assign(handle(O),{ visible: false }));
  let next = 0;
  const toss = () => flock(clod,bits);
  const fly = (h,size,from,side,away = 2.6) => { const m = bits[next++ % bits.length]; return h.play(.6,(t) => { m.visible = t < 1; m.position.set(from[0] + t * .5,from[1] + sin(t * PI) * 1.5 - t * from[1],from[2] + side * t * away); m.rotation.set(t * 7,t * 3,0); m.scale.setScalar(size * (1 - t * .5)); }).catch(() => {}); };
 // It ducks when the spade bites.
  const peek = (at,size = 1) => { const w = mesh(worm(size),at,group,false),up = jig(() => {},2,.25); tick.push((time) => { w.position.y = at[1] + clamp(up.x,-.3,.3) + sin(time * 1.4) * .03; w.rotation.z = sin(time * 1.9) * .2; }); return { w,up }; };
  if (count > 1) {
   // Six small mounds, a star in each.
   const p = heap(.27,.3,14,4,0).add(plate(star(.17),.09,.03),C.gold,[0,.54,0],[0,0,8]).add(brick(.05,.2,.05),C.wood,[0,.34,0]);
   const shape = p.build(),piles = ROW.map((x) => handle([x,0,0],group,shape)),soft = piles.map((o) => squash(o));
   flock(shape,piles); toss();
   const { w } = peek([4.15,.12,.35],.75);
   return {
    items: piles,pace: 1.7,
    must: seen(-.4,4,.8,-.5,.5),
    async right(h) {
     await h.walk(1.0);
     await six(h,"dig","scoop",(i) => { const m = piles[i],side = i % 2 ? -1 : 1; h.sound.play("dig",{ rate: .9 + i * .07 }); h.bits.puff(h.at(m.position.x,.4,0),5,{ color: "#d5ac72",size: .2 }); m.visible = false; soft[i + 1]?.kick(2.2); fly(h,.34,[m.position.x,.3,0],side,2.2); });
     w.visible = false;
     h.sound.play("ding");
     await h.walk(2.2);
    },
    async wrong(h) { h.sound.play("shovel",{ rate: .8 }); await ripple(h,piles.slice(0,3),.3,soft); },
    hint(h) { return ripple(h,piles,.45,soft); },
   };
  }
  if (big) {
   // One huge mound: a great lump off at each scoop.
   mesh(edge(1.85,11),O,group,false);
   const hill = mesh(heap(1.7,1.3,26,14,4)),gold = mesh(new Part("Star").add(plate(star(.36),.14,.05),C.gold),[.2,1.62,-.1]);
   let bites = 0,high = 1;
   const shake = jig((k) => hill.scale.set(1 + k * .3,high * (1 - k),1 + k * .3),3,.18),{ w,up } = peek([1.45,.42,.75],1.1);
   tick.push((time) => (gold.rotation.z = sin(time * 1.6) * .12)); toss();
   const bite = (h) => { bites++; fly(h,.62,[0,1.1,0],bites % 2 ? -1 : 1,3); high = 1 - bites * .28; shake.kick(2.2); up.kick(-2.4); gold.position.y = 1.62 - bites * .36; };
   return {
    items: [hill],
    must: seen(-1.9,1.9,2.1,-1.9,1.9),
    async right(h) {
     await h.walk(1.15);
     await h.act("dig",{ scoop: () => { bite(h); h.sound.play("dig",{ rate: .8 + bites * .1 }); h.bits.puff(h.at(0,1,0),10,{ color: "#d5ac72",size: .3 }); } });
     high = .08; w.visible = false; h.sound.play("ding"); h.bits.spark(h.at(0,1,0),18);
    },
    async wrong(h) { h.sound.play("shovel",{ rate: .6 }); up.kick(2.6); await wobble(h,hill,.08); },
    hint(h) { up.kick(2); h.sound.play("shovel",{ gain: .5 }); return bounce(h,gold,.4); },
   };
  }
  mesh(edge(1.55,11),O,group,false);
  const mound = mesh(heap(1.4,.78,26,12,3));
  let gone = 0,high = 1;
  const shake = jig((k) => mound.scale.set(1 + k * .3,high * (1 - k),1.15 * (1 + k * .3)),3.2,.18);
  const s = new Part("Spade").add(can(.065,1.15,.02),C.post,[0,.82,0]).add(tube([[-.02,1.36,0],[-.2,1.5,0],[-.17,1.66,0],[0,1.69,0],[.17,1.66,0],[.2,1.5,0],[.02,1.36,0]],.05,.05,{ sides: 8,smooth: 3 }),C.red)
   .add(can(.095,.24,.03),C.red,[0,.34,0]).add(plate([[-.25,.28,.05],[-.23,-.08,.14],[0,-.3,.14],[.23,-.08,.14],[.25,.28,.05]],.07,.025),C.steel,[0,.02,0]);
  for (const x of [-.08,.08]) s.add(bolt(.035,.03),C.iron,[x,.18,.045]);
  const spade = mesh(s,[-.55,.52,.55]);
  spade.rotation.set(.12,.35,.34);
  const prize = mesh(new Part("Star").add(plate(star(.3),.14,.05),C.gold),[.18,1.02,-.08]),{ w,up } = peek([.78,.52,.62]);
  tick.push((time) => (prize.rotation.z = sin(time * 1.8) * .14)); toss();
  const fling = (h) => { for (let i = 0; i < 2 && gone < 6; i++) { gone++; fly(h,.34,[.2 * i,.7,-.2 + .4 * i],gone % 2 ? -1 : 1); } high = 1 - gone * .12; shake.kick(1.8); up.kick(-2); prize.position.y = 1.02 - gone * .085; w.position.x = .78 + gone * .06; };
  return {
   items: [mound],
   must: seen(-1.5,1.7,1.9,-1.7,1.7),
   async right(h) {
    await h.walk(1.15);
    await h.act("dig",{ scoop: () => { fling(h); h.sound.play("dig",{ rate: .85 + gone * .05 }); h.bits.puff(h.at(0,.6,0),6,{ color: "#d5ac72",size: .22 }); if (gone >= 6) { prize.visible = false; h.bits.spark(h.at(0,1.1,0),18); h.sound.play("ding"); } } });
   },
   async wrong(h) { h.sound.play("shovel",{ rate: .7 }); h.bits.puff(h.at(0,.7,.4),8,{ color: "#d5ac72",size: .26 }); up.kick(2.6); await wobble(h,spade,.55); },
   hint(h) { up.kick(2); h.sound.play("shovel",{ gain: .5 }); return bounce(h,prize,.4); },
  };
 },
 // A low branch over a soft pillow, an owl in the tree. He naps and the branch is up again.
 async branch({ group,mesh,jig,squash,wobble,bounce,tick }) {
  mesh(tree({ kind: "round",seed: 5,size: 1.75 }).add(can(.24,.12,.03),C.hole,[0,1.3,.2],X).add(ring(.3,.22,.11,.035),C.darkwood,[0,1.3,.24],X),[0,0,-2.6]);
  const o = new Part("Bird").add(ball(.2),C.brown,[0,-.02,0],O,[1,1.05,.7]).add(cone(.05,.11,6),C.amber,[0,-.04,.17],[104,0,0]);
  for (const s of [-1,1]) { eye(o,s * .082,.045,.1,.072); o.add(cone(.05,.14,6),C.brown,[s * .13,.13,.04],[0,0,-s * 34]); }
  const owl = mesh(o,[0,1.3,-2.34],group,false),pop = jig(() => {},2.2,.25);
  tick.push((time) => { owl.position.z = -2.34 + clamp(pop.x,-.08,.18); owl.rotation.z = sin(time * .8) * .12; owl.scale.y = sin(time * .9) > .97 ? .9 : 1; });
  const a = new Part("Tree").add(tube([[0,0,-.1],[.1,.13,.9],[-.07,.04,2.0],[0,.1,3.3]],.17,.07,{ sides: 10,smooth: 5 }),BARK).add(tube([[.05,.08,1.5],[.35,.28,1.8],[.5,.34,2.1]],.06,.03,{ sides: 6,smooth: 3 }),BARK);
  crown(a,chance(3),[[0,.13,3.42,.42,.75,C.leaf],[.48,.34,2.16,.26,.7,C.leaf3],[-.1,.2,.75,.25,.7,C.leaf2]],{ fine: [3],lumps: 12,leaves: 30,long: .23,greens: [C.leaf2,C.leaf3,C.grass2] });
  const arm = mesh(a,[0,2.15,-2.5]);
  const fruit = mesh(apple(.2,C.red),[-.1,1.82,.2]),give = squash(fruit);
 // The apple's stalk stretches like a yo-yo's.
  const vine = mesh(new Part("Tree").add(can(.02,1,0,6),C.leaf3,[0,.5,0]),O,group,false),top = new Vector3();
  tick.push((time) => {
   const t = arm.rotation.x,y = .05,z = 2.7;
   top.set(0,2.15 + y * cos(t) - z * sin(t),-2.5 + y * sin(t) + z * cos(t));
   vine.position.copy(fruit.position); vine.position.y += .17; top.sub(vine.position);
   vine.scale.y = max(.02,top.length()); vine.quaternion.setFromUnitVectors(Y,top.normalize()); fruit.rotation.z = sin(time * 1.7) * .1;
  });
  const sq = (v) => v * (1 + .45 * (1 - v * v)),c = new Part().thing({ name: "Pillow" },(p) => {
   p.add(bend(ball(1,24),([x,y,z]) => [sq(x) * .6,y * (y > 0 ? .11 + .09 * x * x + .05 * z * z : .15),sq(z) * .43]),like(C.linen,"#fff3dc"),[0,.16,0]);
   p.add(ring(.25,.19,.03,.01),C.teal,[0,.265,0],O,[1.4,1,.9]);
   for (const x of [-.53,.53]) for (const z of [-.38,.38]) p.add(ball(.06),C.amber,[x,.15,z]).add(cone(.055,.13,8),C.yellow,[x * 1.08,.1,z * 1.08],[z > 0 ? 70 : -70,0,x > 0 ? -70 : 70]);
  }).thing({ name: "Ladybird" },(p) => {
   p.add(lathe([[0,0],[.1,0,.02],[.085,.06,.04],[0,.09]]),C.red,[.18,.26,.08]).add(ball(.045),C.ink,[.09,.29,.08]).add(ball(.02,6),C.ink,[.19,.345,.13]).add(ball(.02,6),C.ink,[.22,.34,.04]);
  });
  const pillow = mesh(c,[-.9,0,-1.15]),plump = squash(pillow,1,2.6);
  const lift = (h) => h.play(.9,(t) => { const k = ease.back(t); arm.rotation.x = -.62 * k; fruit.position.set(-.1,1.82 + k * 1.9,.2 - k * .5); });
  return {
   pace: 1.8,
   must: [[-1.4,0,-1.15],[-.1,1.6,.2],[0,4.6,-2.6],[1,2,-2.5],[.3,0,0]],
   async right(h) {
    await h.walk(1.2);
    await h.act("nap",{ yawn: () => { plump.kick(1.2); h.sound.play("snore",{ rate: 1.4,gain: .6 }); },asleep: () => { plump.kick(2.6); h.sound.play("snore"); h.wait(.5).then(() => { h.sound.play("creak",{ rate: 1.3 }); pop.kick(2.4); return lift(h); }).catch(() => {}); },wake: () => { plump.kick(-2); h.sound.play("yip",{ gain: .6,rate: 1.4 }); } });
    await h.walk(2.4);
   },
   async wrong(h) { h.sound.play("rustle"); pop.kick(2.6); wobble(h,arm,.1,.7,"x").catch(() => {}); const y = fruit.position.y; await h.play(.5,(t) => (fruit.position.y = y - ease.in(t) * (y - .2)),(t) => t); give.kick(3.4); h.sound.play("thud",{ gain: .5,rate: 1.6 }); await h.wait(.3); await h.play(.4,(t) => (fruit.position.y = .2 + ease.back(t) * (y - .2))); },
   hint(h) { h.sound.play("rustle",{ gain: .6 }); pop.kick(1.8); return bounce(h,fruit,-.2,.45,give); },
  };
 },
 // A barrow of apples; one has a lodger.
 async barrow({ group,mesh,jig,squash,handle,flock,bounce,wobble,tick }) {
  const cart = new Group(); group.add(cart);
  const p = new Part("Barrow").add(plate([[-.55,.5,.14],[.55,.5,.14],[.8,1.15,.08],[-.8,1.15,.08]],2.0,.1),C.teal)
   .add(tube([[-.8,1.17,-.98],[0,1.17,-1.02],[.8,1.17,-.98],[.83,1.17,0],[.8,1.17,.98],[0,1.17,1.02],[-.8,1.17,.98],[-.83,1.17,0]],.075,.075,{ sides: 8,smooth: 3,closed: true }),C.navy).add(box(1.5,.08,1.9,.03,1),C.deepteal,[0,1.13,0]);
  for (const x of [-.45,0,.45]) p.add(bolt(.05,.04),C.brass,[x,.98,1.02]);
  for (const z of [-.8,.8]) {
   p.add(ring(.38,.25,.2,.07),C.rubber,[.45,.38,z],X).add(can(.11,.26,.04),C.yellow,[.45,.38,z],X);
   for (const a of [0,60,120]) p.add(brick(.52,.07,.07),C.steel,[.45,.38,z],[0,0,a]);
   p.add(can(.065,.6,.025),C.navy,[-.55,.3,z]).add(tube([[-.5,.72,z],[-.95,.98,z],[-1.3,1.07,z]],.065,.06,{ sides: 8,smooth: 3 }),C.post).add(can(.085,.24,.04),C.red,[-1.36,1.085,z],[0,0,81]);
  }
  mesh(p,O,cart);
  const PLACES = [[-.45,0,-.55],[.1,.1,-.1],[.45,0,.55],[-.3,0,.45],[.3,0,-.7],[-.05,.3,.2]];
  const apples = PLACES.map(([x,y,z]) => handle([x,1.4 + y,z],cart)),soft = apples.map((o) => squash(o));
  for (const [paint,odd] of [[C.red,false],[C.yellow,true]]) flock(apple(.27,paint).build(),apples.filter((o,i) => (i % 3 === 2) === odd));
  const w = mesh(worm(.75),[.04,.26,.1],apples[5],false),up = jig(() => {},2,.25),shudder = jig((k) => (cart.scale.y = 1 - k),3.4,.2);
  tick.push((time) => { w.position.y = .24 + clamp(up.x,-.2,.25) + sin(time * 1.5) * .03; w.rotation.z = sin(time * 2.1) * .25; });
  return {
   must: seen(-1.5,.9,1.8,-1,1),
   async right(h) {
    await h.walk(1.0);
    await h.act("tip",{
     lift: () => { shudder.kick(1.4); h.sound.play("creak"); },
     flip: () => h.play(.7,(t) => {
      const k = ease.in(t); cart.rotation.x = -k * 1.5; cart.position.z = -k * 1.4;
      apples.forEach((a,i) => { if (!a.userData.a) { group.attach(a); a.userData.a = a.position.clone(); } const s = a.userData.a; a.position.set(s.x + (i - 2.5) * .42 * t,max(.27,mix(s.y,.27,k) + abs(sin(t * PI * 2)) * .5 * (1 - t)),s.z - (1.6 + (i % 3) * .5) * t); a.rotation.z = t * 7; });
     },(t) => t).then(() => { for (const s of soft) s.kick(2.6); h.sound.play("thud"); h.jolt(.6); return h.play(.5,(t) => { cart.position.z = -1.4 - ease.in(t) * 2.2; cart.position.y = abs(sin(t * PI * 3)) * .16 * (1 - t); },(t) => t); }),
    });
    await h.walk(2.4);
   },
   async wrong(h) { h.sound.play("creak",{ rate: .8 }); wobble(h,cart,.1).catch(() => {}); up.kick(2.6); await bounce(h,apples[5],1.1,.6,soft[5]); h.sound.play("thud",{ gain: .4,rate: 1.8 }); },
   hint(h) { h.sound.play("creak",{ gain: .4 }); up.kick(2); return wobble(h,cart,.07); },
  };
 },
 // A gate that slides open and shut for ever: while it is open, run!
 async gate({ group,mesh,jig,squash,handle,flock,tick }) {
  const g = new Group(); g.position.x = .8; group.add(g); // Further on, so the near post is not in front of him.
  const p = new Part("Gate").add(box(.2,.2,4.6,.09,2),C.navy,[0,3.55,0]);
  for (const z of [-2.35,2.35]) {
   p.add(box(.62,.22,.62,.09,2),C.stone,[0,.11,z]).add(can(.2,3.9,.06),C.navy,[0,1.95,z]).add(can(.27,.2,.08),C.yellow,[0,3.92,z]).add(can(.14,.12,.03),C.iron,[0,4.05,z]);
   for (const y of [.55,3.2]) p.add(ring(.25,.18,.14,.04),C.yellow,[0,y,z]);
  }
  mesh(p,O,g);
  const q = new Part("Gate").add(box(.2,3.0,1.1,.09,2),C.orange,[0,1.75,0]);
  for (const y of [.75,1.75,2.75]) { q.add(box(.25,.34,1.12,.07,1),C.white,[0,y,0]); for (const z of [-.4,.4]) q.add(bolt(.05,.04),C.iron,[-.13,y,z],[0,-90,0]); }
  for (const z of [-.3,.3]) q.add(ring(.15,.07,.2,.05),C.rubber,[0,.16,z],[0,0,90]);
  const leaves = [handle([0,0,-.56],g),handle([0,0,.56],g)],soft = leaves.map((o) => squash(o,1,3.6));
  flock(q.build(),leaves);
  const lamps = (paint) => { const l = new Part("Lamp"); for (const z of [-2.35,2.35]) l.add(ball(.24),paint,[0,4.27,z]); return mesh(l,O,g,false); };
  const go = lamps(C.go),halt = lamps(C.stop);
  const bell = mesh(new Part("Bell").add(lathe([[.1,-.36],[.24,-.35,.025],[.18,-.26,.06],[.14,-.1,.08],[0,-.05]]),C.brass).add(ring(.05,.025,.04,.012),C.brass,[0,-.02,0],X).add(ball(.06),C.iron,[0,-.38,0]),[0,3.48,0],g,false);
  const ding = jig((k) => (bell.rotation.x = k),1.6,.12);
  const c = new Part("Cat").add(ball(.24),C.amber,[0,.22,0],O,[.95,1,1.15]).add(ball(.19),C.amber,[-.06,.52,.1]).add(ball(.09),C.cream,[-.2,.47,.1],O,[.9,.7,1.1]).add(ball(.03),C.pink,[-.27,.49,.1])
   .add(tube([[.05,.1,-.24],[.14,.02,-.42],[.17,-.26,-.44],[.17,-.42,-.3]],.055,.045,{ sides: 8,smooth: 4 }),C.deep);
  for (const s of [-1,1]) { const z = .1 + s * .1; c.add(cone(.065,.14,8),C.amber,[-.06,.66,z],[s * 18,0,0]).add(ball(.04),C.ink,[-.23,.56,z]).add(ball(.012,6),GLINT,[-.265,.575,z]).add(ball(.075),C.cream,[-.19,.05,z]); }
  const cat = mesh(c,[0,3.65,1.0],g),startle = jig(() => {},2.4,.2);
 // Open 1.3 s, closing 0.7, shut 0.6, opening 0.6.
  const rhythm = (t) => { const x = t % 3.2; return x < 1.3 ? 1 : x < 2 ? 1 - ease.inOut((x - 1.3) / .7) : x < 2.6 ? 0 : ease.inOut((x - 2.6) / .6); };
  let clock = 0,hold = null,open = 1,shut = false;
  tick.push((time,dt) => {
   clock += dt; open = hold ?? rhythm(clock);
   leaves.forEach((l,i) => (l.position.z = (i ? 1 : -1) * (.56 + open * 1.16)));
   const green = open > .97; go.visible = green; halt.visible = !green;
   if (open < .04 !== shut) { shut = open < .04; if (shut) { for (const s of soft) s.kick(1.6); startle.kick(2.4); ding.kick(5); } }
   cat.position.y = 3.65 + max(0,startle.x) * .9; cat.scale.y = 1 + startle.x * .6 + sin(time * 2) * .02;
  });
  const to = (h,k,s) => { const from = open; hold = from; return h.play(s,(t) => (hold = mix(from,k,t))); };
  const free = () => { hold = null; clock = 0; };
  return {
   open: () => open,
   must: seen(.3,1.3,4.4,-2.5,2.5),
   async right(h) {
    ding.kick(8); h.sound.play("bell"); await to(h,1,.35);
    let closing = false;
    await h.walk(6.6,{ kind: "run",each: (k) => { if (k > .78 && !closing) { closing = true; to(h,0,.25).then(() => { h.sound.play("clank"); h.jolt(.8); },() => {}); } } });
    h.sound.play("thud",{ gain: .5 });
   },
   async wrong(h) { h.sound.play("chain",{ gain: .4 }); ding.kick(3); await to(h,0,.3); h.sound.play("clank"); await h.wait(.4); await to(h,1,.4); free(); },
   async hint(h) { ding.kick(6); h.sound.play("bell",{ gain: .5 }); await to(h,1,.3); await to(h,0,.5); h.sound.play("clank",{ gain: .4 }); await to(h,1,.5); free(); },
  };
 },
 // A stream and a line over it. The fish has brought a snorkel.
 async river({ group,S,mesh,jig,tick }) {
  stand({ paint: { solid: S } },stream(),group); // First in the group.
  const p = new Part("Rope");
  const WIRE = 7.1;
  for (const x of [-2.4,2.9]) p.add(can(.13,WIRE,.03),C.post,[x,WIRE / 2,-1.5]).add(ball(.21),C.red,[x,WIRE + .06,-1.5]).add(brick(.09,.09,1.5),C.iron,[x,WIRE - .15,-.75]);
  mesh(p.add(brick(5.3,.06,.06),C.ink,[.25,WIRE - .15,0]));
  const h = new Part("Rope").add(can(.085,2.5,.03),C.orange,O,[0,0,90]);
  for (const x of [-1.2,1.2]) h.add(can(.14,.36,.06),C.navy,[x,0,0],[0,0,90]);
  const grip = mesh(h,[-.5,5.2,0]);
  const strap = mesh(new Part("Rope").add(brick(.07,1,.07),C.ink,[0,.5,0]).add(can(.19,.1,.035),C.yellow,[0,1,0],X),O,grip,false);
  const twist = jig((k) => (grip.rotation.y = k),1.2,.18);
  const hang = (x,y) => { grip.position.set(x,y,0); strap.scale.y = max(.3,WIRE - .15 - y); };
  hang(-.5,5.2);
  const f = new Part("Fish").add(ball(.3),C.orange,O,O,[.7,1.3,.6]).add(plate([[-.2,-.22,.05],[.2,-.22,.05],[0,.1,.02]],.06,.02),C.yellow,[0,-.45,0]);
  for (const x of [-.1,.1]) f.add(ball(.075),C.white,[x,.17,.16]).add(brick(.05,.06,.03),C.ink,[x,.18,.235]);
  f.add(tube([[.02,-.02,.19],[.19,-.04,.17],[.25,.2,.08],[.25,.54,.05]],.028,.028,{ sides: 5,smooth: 2 }),C.teal);
  const fish = mesh(f,[.2,-.8,1.4]);
  tick.push((time) => (fish.rotation.y = sin(time * 2.6) * .3));
  const leap = (h) => h.play(.8,(t) => { const k = cos(t * PI) * .18; fish.position.y = -.7 + sin(t * PI) * 2.1; fish.rotation.z = (t - .5) * -2.6; fish.scale.set(1 - abs(k),1 + abs(k),1); },(t) => t).then(() => { fish.scale.setScalar(1); h.sound.play("splash",{ gain: .6 }); h.bits.puff(h.at(.2,-.15,1.4),7,{ color: "#cdeeff",size: .22 }); });
  return {
   ford: true,// Land cuts its ground.
   must: [[-2.4,5.2,-1.5],[-2.4,0,-1.5],[2.9,0,-1.5],[2.9,4,-1.5],[.2,0,2],[2,.7,-5],[-.4,.7,-5]],
   async right(h) {
    await h.walk(.9);
    h.sound.play("click");
    let top = 4.6;
    await h.act("zip",{
     grab: () => { top = h.hands(); const y = grip.position.y; twist.kick(2); return h.play(.3,(t) => hang(mix(-.5,-2.1,t),mix(y,top,t))); },
     ride: () => { h.sound.play("zip"); return h.play(1.3,(t) => { const up = sin(PI * t) * .9 + .25 * min(1,t * 6,(1 - t) * 6); h.run(4.4 * t); h.lift(up); hang(-2.1 + 4.4 * t,top + up); }); },
    });
    twist.kick(5);
    h.play(.4,(t) => hang(2.3,mix(top,4.6,t))).catch(() => {});
   },
   async wrong(h) { h.sound.play("splash",{ gain: .5,rate: 1.4 }); twist.kick(3); await leap(h); },
   hint(h) { twist.kick(2); return leap(h); },
  };
 },
 // Broken road ends over a dark hole, a sign, and the frog who lives there.
 async gap({ mesh,jig,living,bounce,tick }) {
  const CX = .3,RX = 1.05,RZ = 1.7,ragged = (a) => 1 + .07 * sin(a * 5 + 1) + .05 * sin(a * 9);
  const round = (nv,f,tint) => sheet(32,nv,(u,v) => { const a = u * TAU,[k,y] = f(v),j = k * ragged(a); return [CX + cos(a) * RX * j,y,sin(a) * RZ * j]; },tint);
  const deep = tone("#0d0a12",SOIL),dark = (x,y) => { const k = clamp((y - .03) / .26) ** 1.4; return deep.map((d) => mix(d,.9,k)); };
  const p = new Part("Road")
   .add(round(4,(v) => [mix(.68,1,v),mix(.02,.3,v * v)],dark),SOIL) // Brown earth, then black.
   .add(round(3,(v) => [mix(1,1.24,v),mix(.3,-.02,v * (1.6 - .6 * v))]),SOIL)
   .add(round(2,(v) => [.69 * v,.022]),C.hole);
  for (const [x,turn] of [[-.93,-17],[1.55,17]]) for (const [z,k] of [[-.98,1.25],[.05,.7],[1.04,1.05]]) p.add(box(.6,.2,.98,.07,1),C.road,[x,.22,z],[0,(k - 1) * 30,turn * k]).add(box(.1,.03,.36,.012,1),C.plaster,[x,.34,z],[0,(k - 1) * 30,turn * k]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + .2,j = ragged(a) * 1.04; p.add(lump(.13 + .05 * (i % 3),{ seg: 10,swell: .3,lumps: 7,seed: i,flat: .7 }),i % 2 ? C.stone : C.slate,[CX + cos(a) * RX * j,.27,sin(a) * RZ * j],[i * 23,i * 47,0]); }
  for (const [a,l] of [[3.9,.22],[4.8,.3],[5.5,.2]]) { const x = CX + cos(a) * RX * .93,z = sin(a) * RZ * .93; p.add(tube([[x,.26,z],[x + .03,.18,z + l * .6],[x - .03,.08,z + l]],.035,.012,{ sides: 6,smooth: 4 }),C.bark); }
  mesh(p);
  const s = new Part("Sign").add(can(.075,1.15,.03),C.post,[0,.56,0]).add(plate([[-.66,.96,.16],[.66,.96,.16],[0,2.08,.16]],.1,.04),C.navy,[0,0,.06]).add(plate([[-.52,1.05,.11],[.52,1.05,.11],[0,1.93,.11]],.1,.035),C.yellow,[0,0,.1])
   .add(box(.12,.36,.06,.028,1),C.ink,[0,1.48,.16]).add(ball(.075),C.ink,[0,1.19,.15]);
  s.add(leaf(),C.leaf2,[.05,.3,.04],[0,0,-60],.34).add(leaf(),C.leaf,[-.05,.16,.04],[0,0,70],.26);
  const sign = mesh(s,[-.8,0,-2.1]),sway = jig((k) => (sign.rotation.z = k),1.8,.14);
  const rock = mesh(new Part("Rock").add(lump(.23,{ seg: 16,swell: .22,lumps: 9 }),C.stone).add(lump(.11,{ seg: 10,swell: .3,flat: .4 }),C.moss,[-.04,.19,0]),[-.75,.42,1.0]);
  const home = living(frog,"Frog",1.7,[.45,.05,.5],-.5),hop = jig(() => {},1.4,.3);
  tick.push((time) => (home.position.y = .05 + max(-.1,hop.x) + sin(time * .9) * .02));
  return {
   must: [[-.8,2,-2.1],[-1.1,0,1.6],[1.6,0,1.6],[1.6,0,-1.6],[-1.1,0,-1.6]],
   async right(h) {
    await h.walk(1.25);
    h.sound.play("boing",{ rate: .8 });
    await h.act("jump",{ road: 3.8,off: () => { hop.kick(-1.6); h.sound.play("whoosh"); },land: () => { sway.kick(2.4); hop.kick(3.4); h.sound.play("thud"); h.jolt(1); h.bits.puff(h.at(1.6,.1,0),12,{ wide: 2.4 }); } });
   },
   async wrong(h) { await h.play(.7,(t) => { rock.position.set(-.75 + t * .9,.42 - ease.in(t) * .9 + sin(t * PI) * .3,1 - t * .2); rock.rotation.z = -t * 5; }); hop.kick(4.2); h.sound.play("plop"); await h.wait(.3); rock.position.set(-.75,.42,1.0); rock.rotation.z = 0; },
   hint(h) { h.sound.play("knock",{ gain: .5 }); sway.kick(1.6); hop.kick(2.2); return bounce(h,sign,.3); },
  };
 },
 // A turning gate with a windmill on top.
 async turnstile({ mesh,jig,tick }) {
  const p = new Part("Gate").add(can(.56,.18,.07),C.navy,[0,.09,0]).add(can(.15,2.55,.04),C.yellow,[0,1.35,0]).add(can(.23,.2,.08),C.red,[0,2.7,0]);
  for (const y of [.42,1.8]) p.add(ring(.22,.14,.14,.04),C.red,[0,y,0]);
  for (const z of [-2.2,2.2]) p.add(can(.24,.14,.05),C.navy,[0,.07,z]).add(can(.11,1.3,.04),C.navy,[0,.7,z]).add(ball(.17),C.yellow,[0,1.45,z]).add(tube([[0,1.2,z],[0,1.0,z * .88],[0,1.15,z * .77]],.035,.035,{ sides: 6,smooth: 5 }),C.brass);
  mesh(p);
  const q = new Part("Gate");
  for (let k = 0; k < 4; k++) {
   const a = (k * PI) / 2 + .4,turn = [0,(a * 180) / PI,0],to = (r,y) => [cos(a) * r,y,-sin(a) * r],paint = k % 2 ? C.teal : C.orange;
   for (const y of [.75,1.45]) q.add(box(1.6,.17,.17,.08,2),paint,to(.9,y),turn).add(ball(.13),C.cream,to(1.74,y));
   q.add(box(.13,.62,.11,.045,1),paint,to(1.1,1.1),turn);
  }
  const arms = mesh(q),rattle = jig((k) => arms.scale.set(1 + k * .2,1 - k,1 + k * .2),4,.16);
  const w = new Part("Windmill").add(can(.09,.1,.03),C.navy,[0,0,.09],X);
  [C.red,C.yellow,C.teal,C.orange].forEach((paint,i) => w.add(plate([[.03,.03,.02],[.42,.08,.1],[.3,.36,.14]],.05,.02,{ steps: 2,rim: 1 }),paint,[0,0,.04],[0,0,i * 90]));
  const stick = mesh(w,[0,3.14,.02],undefined,false);
  let turn = 0,last = 0;
  tick.push((time,dt) => { const d = arms.rotation.y - last; last = arms.rotation.y; stick.rotation.z -= dt * 1.1 + abs(d) * 2.2; });
  const spin = (h,far,s) => { const from = turn; turn += far; return h.play(s,(t) => (arms.rotation.y = from + far * t)); };
  return {
   must: seen(-.6,.6,2.9,-2.2,2.2),
   async right(h) {
    await h.walk(1.6);
    h.sound.play("whoosh"); h.sound.play("ratchet",{ gain: .6 });
    await h.act("spin",{ turning: () => { rattle.kick(2); spin(h,PI * 3,1.5).catch(() => {}); return h.play(1.3,(t) => h.run(2.9 * t)); } });
    await h.walk(1.2);
   },
   async wrong(h) { h.sound.play("clack"); rattle.kick(2.2); await spin(h,.35,.25); h.sound.play("clack",{ rate: .8 }); rattle.kick(2.2); await spin(h,-.35,.4); },
   hint(h) { h.sound.play("ratchet",{ gain: .35 }); rattle.kick(1); return spin(h,PI / 2,.8); },
  };
 },
 // A mother duck and three; the last still wears its eggshell.
 async ducks({ group,mesh,jig,squash,handle,flock,bounce,tick }) {
  const Z0 = [-1.5,-2.35,-3.0,-3.65],spec = duck.spec({ color: C.white }).nodes,mother = new Group(); group.add(mother); mother.position.set(-.2,0,Z0[0]);
  const big = 3.0,body = mesh(new Part("Duck").join(spec.body.part).join(spec.tail.part),O,mother),head = new Mesh(spec.head.part.build(spec.head.from),body.material);
  head.castShadow = head.receiveShadow = true; head.userData.name = "Duck"; head.position.set(...spec.head.from); body.add(head); body.scale.setScalar(big);
  const d = new Part("Duck").add(ball(.23),C.yellow,[0,.29,-.03],O,[.95,.9,1.15]).add(ball(.17),C.yellow,[0,.57,.13]).add(cone(.075,.15,8),C.orange,[0,.54,.27],[96,0,0],[1.2,1,.65]).add(cone(.09,.19,8),C.yellow,[0,.36,-.24],[-56,0,0]);
  for (const s of [-1,1]) { dot(d,s * .075,.615,.27,.031); d.add(ball(.11),C.amber,[s * .2,.3,-.05],[20,0,0],[.4,.65,1.1]).add(box(.11,.05,.19,.024,1),C.orange,[s * .09,.03,.05]).add(can(.022,.1,.008,6),C.orange,[s * .09,.09,.01]); }
  const young = [1,2,3].map((i) => handle([-.2,0,Z0[i]])),row = [mother,...young],soft = [squash(body,big,2.8),...young.map((o) => squash(o))];
  flock(d.build(),young);
  const shell = new Part("Egg").add(bend(lathe([[.15,0],[.14,.07,.04],[.06,.15,.06],[0,.16]]),([x,y,z]) => [x,y - (y < .02 ? .035 * abs(sin(atan2(z,x) * 4)) : 0),z]),C.cream);
  const hat = mesh(shell,[.02,.69,.11],young[2],false),tip = jig(() => {},2.4,.16);
  tick.push((time) => { head.rotation.x = sin(time * 1.3) * .08 + (sin(time * .6) > .8 ? .22 : 0); head.rotation.y = sin(time * .8) * .25; hat.position.y = .69 + max(0,tip.x) * .5; hat.rotation.z = -.24 + sin(time * 1.9) * .05 + tip.x; });
  return {
   pace: 1.8,
   must: [[-.7,0,-1.5],[.3,1.5,-1.5],[-.4,0,-3.65],[-.2,.9,-3.6],[.2,0,-1]],
   async right(h) {
    h.sound.play("quack");
    const cross = h.play(2.6,(t) => row.forEach((o,i) => { o.position.z = Z0[i] + t * 7.4; o.rotation.z = sin(t * 40 + i) * .16; o.rotation.y = sin(t * 40 + i) * .1; o.position.y = abs(sin(t * 40 + i)) * .11; }),(t) => t);
    await h.act("stop",{ halt: () => { for (const s of soft) s.kick(1.8); tip.kick(2.6); h.sound.play("brake",{ gain: .6 }); h.wait(.7).then(() => h.sound.play("quack",{ rate: 1.3 })).catch(() => {}); } });
    await cross;
    await h.walk(3.2);
   },
   async wrong(h) { h.sound.play("quack",{ rate: .8 }); await bounce(h,row[0],.55,.4,soft[0]); h.sound.play("quack",{ rate: 1.4 }); await bounce(h,row[1],.4,.3,soft[1]); tip.kick(3); },
   hint(h) { h.sound.play("quack",{ gain: .6 }); tip.kick(2); return bounce(h,row[0],.3,.45,soft[0]); },
  };
 },
 // A bear asleep in the road, its small bear close by.
 async bear({ group,mesh,jig,squash,handle,flock,tick }) {
  const bear = new Group(); group.add(bear);
  const FUR = like(C.brown,{ r: .85,s: "cloth" }),SNOUT = like(C.skin,{ r: .85,s: "cloth" });
  const b = new Part("Bear").add(ball(.9),FUR,[0,.72,-.2],O,[1.05,.82,1.3]).add(ball(.6),SNOUT,[0,.5,.42],O,[1.05,.66,.9]).add(ball(.17),FUR,[0,.95,-1.32]);
  for (const x of [-.64,.64]) b.add(ball(.32),FUR,[x,.28,-.9]).add(ball(.13),SNOUT,[x * 1.08,.2,-.61],O,[1,1,.4]);
  for (const x of [-.55,.55]) { b.add(ball(.26),FUR,[x,.22,.75],O,[1,.8,1.6]).add(ball(.12),SNOUT,[x,.2,1.14],O,[1,.8,.35]); for (const k of [-1,0,1]) b.add(ball(.05),SNOUT,[x + k * .12,.31,1.1]); }
  mesh(b,O,bear);
  const head = new Group(); head.position.set(-.3,.72,.95); bear.add(head);
  const face = new Part("Bear").add(ball(.55),FUR).add(ball(.26),SNOUT,[0,-.13,.44]).add(ball(.095),C.ink,[0,-.04,.69],O,[1.2,.85,1]).add(tube([[-.1,-.23,.66],[0,-.27,.69],[.1,-.23,.66]],.016,.016,{ sides: 6,smooth: 4 }),C.ink);
  for (const x of [-.4,.4]) face.add(ball(.2),FUR,[x,.42,-.02]).add(ball(.11),C.pink,[x,.42,.14],O,[1,1,.5]);
  face.add(ring(.34,.24,.13,.05),C.cream,[.03,.5,-.02],[-6,0,-10]).add(tube([[.03,.5,-.02],[.14,.82,-.04],[.46,.9,-.04],[.72,.64,.02]],.28,.05,{ sides: 14,smooth: 5,caps: false }),C.blue).add(ball(.12),C.cream,[.74,.6,.03]);
  mesh(face,O,head);
  const l = new Part("Bear");
  for (const x of [-.22,.22]) l.add(tube([[x - .09,.11,.52],[x,.065,.56],[x + .09,.11,.52]],.02,.02,{ sides: 6,smooth: 4 }),C.ink);
  const shut = mesh(l,O,head,false),o = new Part("Bear");
  for (const x of [-.22,.22]) eye(o,x,.11,.47,.09);
  const open = mesh(o,O,head,false); open.visible = false;
  const Z = new Part("Bear").add(plate([[-.14,.14,0],[.14,.14,0],[.14,.09,0],[-.04,-.09,0],[.14,-.09,0],[.14,-.14,0],[-.14,-.14,0],[-.14,-.09,0],[.04,.09,0],[-.14,.09,0]].reverse(),.07,.016),C.white);
  const zz = [0,1].map(() => handle(O)); flock(Z.build(),zz,false);
  const t = new Part("Bear").add(ball(.2),SNOUT,[0,.22,0],O,[1,1.1,.9]).add(ball(.18),SNOUT,[0,.54,.02]).add(ball(.08),C.cream,[0,.49,.17]).add(ball(.028,6),C.ink,[0,.52,.25]).add(ring(.14,.09,.07,.025),C.red,[0,.39,.01]);
  for (const s of [-1,1]) { t.add(ball(.07),SNOUT,[s * .14,.69,0]).add(ball(.08),SNOUT,[s * .2,.3,.05],[0,0,-s * 40],[.8,1.4,.8]).add(ball(.09),SNOUT,[s * .12,.07,.12],O,[1,.8,1.5]); dot(t,s * .062,.58,.18,.028); }
  const cub = mesh(t,[.98,0,1.15]),cheer = squash(cub);
  cub.rotation.y = -.35;
  let asleep = 1;
  tick.push((time) => { const k = sin(time * 2); bear.scale.y = 1 + k * .035 * asleep; head.rotation.x = .3 * asleep + k * .04; cub.rotation.z = sin(time * 1.4) * .09; zz.forEach((z,i) => { const u = (time * .45 + i * .5) % 1; z.visible = asleep > .5; z.position.set(-.5 - u * .5,1.5 + u * 1.4,1); z.rotation.z = sin(u * 7) * .2; z.scale.setScalar((.5 + u) * min(1,(1 - u) * 5)); }); });
  const eyes = (awake) => { open.visible = awake; shut.visible = !awake; };
  return {
   pace: 1.5,
   must: seen(-1.1,1.1,1.9,-1.2,1.6),
   async right(h) {
    await h.walk(1.1);
    let n = 0,up = null;
    const rear = () => h.play(1,(t) => { const k = sin(PI * t); bear.rotation.x = -k * .95; bear.position.y = k * .6; bear.scale.y = 1 + k * .25; head.rotation.x = -k * .4; });
    await h.act("clap",{ clap: () => { h.sound.play("clap"); n++; cheer.kick(2.6); if (n === 1) wob(h,head); if (n === 3) { eyes(true); asleep = 0; h.sound.play("roar",{ rate: 1.3,gain: .6 }); up = rear(); up.catch(() => {}); } h.bits.spark(h.at(-1.8,h.high * .6,.6),6); } });
    await (up || rear()); // Up for a stretch, and away.
    const walk = h.play(1.6,(t) => { bear.position.z = -t * 4.6; bear.rotation.y = min(1,t * 4) * PI; bear.rotation.z = sin(t * 22) * .1; bear.position.y = abs(sin(t * 22)) * .1; },(t) => t);
    await h.wait(1.3);
    cheer.kick(-2.4);
    await h.walk(3.0); await walk;
   },
   async wrong(h) { h.sound.play("snore",{ rate: .8 }); cheer.kick(2); await h.play(.9,(t) => (bear.rotation.z = sin(t * PI) * .3)); eyes(true); await h.wait(.35); eyes(false); },
   hint(h) { h.sound.play("snore",{ gain: .6 }); cheer.kick(1.6); return wob(h,head); },
  };
  function wob(h,o) { return h.play(.5,(t) => (o.rotation.z = sin(t * PI * 4) * .2 * (1 - t))); }
 },
 // A striped ball with a face.
 async ball({ group,mesh,squash,handle,flock,bounce,ripple,count }) {
  const striped = (r,nu,nv) => {
   const p = new Part("Ball");
   [C.red,C.white,C.teal,C.white,C.yellow,C.white].forEach((paint,g) => p.add(sheet(nu,nv,(u,v) => { const a = -((g + u) / 6) * TAU,b = (v - .5) * PI; return [cos(b) * cos(a) * r,sin(b) * r,cos(b) * sin(a) * r]; }),paint));
   for (const s of [-1,1]) { p.add(can(r * .2,r * .07,r * .025),C.navy,[0,s * r * .985,0]); dot(p,s * r * .24,r * .16,r * .975,r * .1); p.add(ball(r * .085),C.pink,[s * r * .46,-r * .04,r * .875],[0,s * 28,0],[1,.8,.4]); }
   return p.add(tube([[-r * .26,-r * .13,r * .96],[0,-r * .27,r * .975],[r * .26,-r * .13,r * .96]],r * .032,r * .032,{ sides: 6,smooth: 4 }),C.ink);
  };
  const fly = (h,o,r) => { const x = o.position.x; return h.play(1.1,(t) => { o.position.set(x + t * 6,r + sin(t * PI * .85) * 4.4,-t * 4); o.rotation.z = -t * 14; if (t === 1) o.visible = false; },(t) => t).catch(() => {}); };
  if (count > 1) {
   const shape = striped(.27,3,9).build(),toys = ROW.map((x) => handle([x,.28,0],group,shape)),soft = toys.map((o) => squash(o));
   flock(shape,toys);
   return {
    items: toys,pace: 1.7,
    must: seen(-.3,3.9,.7,-.4,.4),
    async right(h) {
     await h.walk(1.6);
     await six(h,"kick","strike",(i) => { h.sound.play("kick",{ rate: 1 + i * .06 }); h.jolt(.3); fly(h,toys[i],.28); toys.slice(i + 1).forEach((o,k) => { const from = o.position.x; soft[i + 1 + k].kick(1.6); h.play(.3,(t) => { o.position.x = mix(from,ROW[k],t); o.rotation.z = -o.position.x / .27; }).catch(() => {}); }); });
     await h.walk(2.4);
    },
    async wrong(h) { h.sound.play("boing",{ gain: .5 }); await ripple(h,toys.slice(0,3),.45,soft); },
    hint(h) { return ripple(h,toys,.45,soft); },
   };
  }
  const toy = mesh(striped(.78,6,16),[0,.8,0]),soft = squash(toy,1,2.8);
  return {
   items: [toy],
   must: seen(-.8,.8,1.7,-.8,.8),
   async right(h) {
    await h.walk(1.4);
    await h.act("kick",{ strike: () => { soft.kick(3); h.sound.play("kick"); h.jolt(1); h.bits.puff(h.at(-1.3,.3,0),8); fly(h,toy,.8); h.wait(.5).then(() => h.sound.play("boing",{ rate: 1.3 })).catch(() => {}); } });
    await h.walk(2.6);
   },
   async wrong(h) { h.sound.play("boing",{ rate: .8,gain: .6 }); soft.kick(2); await h.play(1.1,(t) => { const x = sin(t * PI) * .7; toy.position.x = x; toy.rotation.z = -x / .78; }); },
   hint(h) { h.sound.play("boing",{ gain: .4,rate: 1.4 }); return bounce(h,toy,.6,.45,soft); },
  };
 },
 // A chick who can not get to sleep; moon and stars swing over the cradle.
 async cradle({ group,mesh,thing,jig,squash,bounce,wobble,tick }) {
  const bed = new Group(); group.add(bed);
  const p = new Part("Cradle").add(plate([[-.88,.5,.3],[.88,.5,.3],[1.14,1.15,.12],[-1.14,1.15,.12]],1.24,.12),C.wood).add(box(1.95,.18,1.08,.085,2),C.linen,[0,1.14,0])
   .add(box(.36,.16,.84,.075,2),C.white,[-.82,1.24,0],[0,0,8]).add(plate(star(.17),.05,.015),C.gold,[-.3,.83,.66]).add(plate(star(.11),.05,.015),C.gold,[.28,.9,.66],[0,0,20]);
  p.add(lathe([[.62,0],[.62,.22,.2],[.42,.52,.2],[0,.62]],undefined,.5),C.orange,[.98,1.1,0]).add(lathe([[0,.6],[.4,.5,.2],[.59,.21,.2],[.59,0]],undefined,.5),C.cream,[.98,1.1,0]).add(ring(.66,.56,.12,.04,undefined,.5),C.cream,[.98,1.12,0],[0,0,90]);
  for (const x of [-1.08,1.08]) for (const z of [-.56,.56]) p.add(can(.05,.2,.02),C.post,[x,1.2,z]).add(ball(.09),C.yellow,[x,1.35,z]);
  for (const x of [-.74,.74]) p.add(ring(.76,.62,.17,.05,undefined,.42,.54),C.navy,[x,.78,0],[0,90,90]).add(box(.15,.42,1.16,.065,1),C.navy,[x,.33,0]);
  p.add(tube([[.98,1.6,-.35],[1.05,2.15,-.25],[.78,2.36,-.05],[.52,2.24,.08]],.032,.028,{ sides: 6,smooth: 6 }),C.brass);
  mesh(p,O,bed);
  const chick = await thing("chick",1.25,[-.1,1.1,0],-.5,bed);
  for (const m of Object.values(chick.parts)) m.userData.name = "Bird";
  const m = new Part("Moon").add(brick(.5,.024,.024),C.brass,[0,-.03,0]).add(brick(.01,.3,.01),C.ink,[-.23,-.18,0]).add(brick(.01,.4,.01),C.ink,[.02,-.23,0]).add(brick(.01,.24,.01),C.ink,[.23,-.15,0])
   .add(plate([[.04,.14,.03],[-.09,.08,.06],[-.11,-.06,.06],[0,-.13,.03],[-.02,-.04,.05],[-.015,.05,.05]],.07,.025),C.gold,[.02,-.55,0]).add(plate(star(.11),.06,.022),C.sky,[-.23,-.42,0]).add(plate(star(.11),.06,.022),C.pink,[.23,-.36,0]);
  const mobile = mesh(m,[.52,2.22,.09],bed,false),swing = jig((k) => (mobile.rotation.z = k),.8,.1),peep = squash(chick.group,1.25);
  tick.push((time) => { swing.to = -bed.rotation.z * 1.6 + sin(time * 1.1) * .07; mobile.rotation.y = sin(time * .7) * .6; });
  let sway = 0;
  return {
   pace: 1.6,
   must: seen(-1.2,1.2,2.1,-.7,.7),
   async right(h) {
    await h.walk(.95);
    let n = 0;
    await h.act("rock",{ push: () => { const from = sway; sway = [.3,-.26,.2,-.12][n++ % 4]; peep.kick(1.4); h.sound.play("creak",{ rate: 1.1 - n * .08,gain: .6 }); h.play(.45,(t) => (bed.rotation.z = mix(from,sway,t))).catch(() => {}); } });
    h.sound.play("snore",{ rate: 1.6,gain: .5 });
    await h.play(.5,(t) => { bed.rotation.z = sway * (1 - t); chick.group.rotation.z = t * .9; chick.group.position.y = 1.1 - t * .15; });
    peep.kick(2.4); h.bits.spark(h.at(0,2.2,0),10);
    const off = h.play(1.2,(t) => { bed.position.z = -t * 3.6; bed.rotation.z = sin(t * PI * 4) * .09 * (1 - t); });
    await h.wait(1); await h.walk(3.4); await off;
   },
   async wrong(h) { h.sound.play("yip",{ rate: 1.6 }); wobble(h,bed,.12).catch(() => {}); await bounce(h,chick.group,.5,.4,peep); h.sound.play("yip",{ rate: 1.9 }); },
   hint(h) { h.sound.play("yip",{ gain: .5,rate: 1.5 }); swing.kick(2); return bounce(h,chick.group,.35,.45,peep); },
  };
 },
 // ---------- whole lines ----------
 async bed({ mesh,thing,squash,bounce }) {
  const bed = await thing("bed",2.9,[0,0,-1.3],-PI / 2),give = squash(bed.group,2.9,2.6);
  const p = new Part().join(street({ kind: "lamp" }),[1.95,0,-2.3]).thing({ name: "Rabbit" },(p) => {
   for (const [x,z,turn] of [[-1.82,-.55,-22],[-1.86,-1.05,8]]) {
    const s = new Part().add(box(.46,.15,.27,.072,2),C.pink,[0,.08,0]).add(box(.24,.1,.25,.048,1),C.cream,[.09,.16,0]).add(ball(.035),C.dark,[-.24,.1,0]);
    for (const k of [-1,1]) { s.add(ball(.065),C.pink,[-.09,.3,k * .08],[k * 24,0,16],[.6,2.1,.9]); dot(s,-.2,.15,k * .065,.028); }
    p.join(s,[x,0,z],[0,turn,0]);
   }
  });
  mesh(p);
  return {
   pace: 2,
   must: seen(-1.45,1.45,1.5,-2,-.6),
   async right(h) {
    await h.walk(.6);
  // Onto the bed, a nap, and off.
    const hop = async (far,y0,y1) => { h.mark(); h.sound.play("boing",{ gain: .5 }); await h.play(.6,(t) => { h.run(far * t); h.lift(mix(y0,y1,t) + sin(PI * t) * 1.5); },(t) => t); h.sound.play("thud",{ gain: .5 }); h.jolt(.15); };
    await hop(2.3,0,1.5);
    give.kick(2.4);
    await h.act("nap",{ yawn: () => h.sound.play("snore",{ rate: 1.4,gain: .6 }),asleep: () => { give.kick(1.4); h.sound.play("snore"); },wake: () => h.sound.play("yip",{ gain: .6,rate: 1.4 }) });
    give.kick(-1.8);
    await hop(2.7,1.5,0);
    await h.walk(.4);
   },
   async wrong(h) { h.sound.play("boing",{ gain: .5 }); await bounce(h,bed.group,.4,.45,give); },
   hint(h) { h.sound.play("snore",{ gain: .4,rate: 1.3 }); return bounce(h,bed.group,.2,.45,give); },
  };
 },
 // A bee wonders what is in the can.
 async can({ thing,jig,squash,living,bounce,wobble,tick }) {
  const tin = await thing("can",1.7,O),give = squash(tin.group,1.7);
  const guest = living(bee,"Bee",1.7,[.72,1.6,.25],-.5),flee = jig(() => {},.9,.35);
  tick.push((time) => guest.position.set(.72 + sin(time * .8) * .08 + flee.x * .5,1.6 + sin(time * 1.7) * .09 + flee.x,.25));
  return {
   must: seen(-.6,.6,1.4,-.6,.6),
   async right(h) {
    await h.walk(1.5);
    await h.act("kick",{ strike: () => { give.kick(3); flee.kick(5); h.sound.play("kick"); h.sound.play("clank"); h.jolt(1); h.play(1.2,(t) => { tin.group.position.set(t * 6,sin(t * PI * .9) * 4,-t * 4); tin.group.rotation.z = -t * 16; },(t) => t).then(() => (tin.group.visible = false),() => {}); } });
    await h.walk(2.6);
   },
   async wrong(h) { h.sound.play("clank",{ gain: .6 }); give.kick(2); flee.kick(3); await wobble(h,tin.group,.3); },
   hint(h) { h.sound.play("clink",{ gain: .6 }); flee.kick(2); return bounce(h,tin.group,.4,.45,give); },
  };
 },
 async bus({ group,S,mesh,jig,bounce,tick }) {
  const s = new Part("Sign").add(can(.28,.14,.05),C.stone,[0,.07,0]).add(can(.075,2.5,.025),C.navy,[0,1.34,0]).add(ring(.11,.07,.14,.04),C.yellow,[0,.55,0]).add(can(.46,.12,.04),C.yellow,[0,2.75,0],X).add(ring(.53,.43,.17,.05),C.navy,[0,2.75,0],X)
   .add(box(.5,.3,.06,.028,1),C.navy,[0,2.78,.07]);
  for (const x of [-.14,0,.14]) s.add(brick(.1,.11,.02),C.cream,[x,2.82,.11]);
  for (const x of [-.13,.13]) s.add(can(.065,.06,.018),C.ink,[x,2.62,.08],X);
  mesh(s,[.2,0,-1.9]);
 // A duck at one window.
  const bus = new Group(),made = car({ kind: "bus",color: "yellow" }),BIG = 1.35,OFF = .42; group.add(bus); bus.position.set(2.3,0,-.3); bus.scale.setScalar(BIG);
  made.body.name = made.wheel.name = undefined;
  const body = mesh(new Part().join(made.body),[OFF,0,0],bus),wheels = new Wheels(made.wheel.build(O,.4),S,made.wheels);
  wheels.position.x = OFF; bus.add(wheels); wheels.geometry.addEventListener("dispose",() => wheels.dispose());
  const d = new Part("Duck").add(ball(.17),C.yellow).add(cone(.075,.14,8),C.orange,[.03,-.05,.15],[96,0,0],[1.2,1,.7]).add(lathe([[.165,0],[.15,.07,.05],[0,.11]]),C.navy,[0,.09,0]).add(box(.2,.03,.12,.012,1),C.navy,[.02,.1,.17]);
  for (const x of [-.065,.075]) dot(d,x,.035,.155,.032);
  const driver = mesh(d,[OFF + .35,1.15,.43],bus,false),nod = jig(() => {},2.2,.2),pitch = jig((k) => (body.rotation.z = k),2,.2);
  tick.push((time) => { wheels.roll((bus.position.x - 2.3) / BIG); driver.position.y = 1.15 + max(-.06,nod.x) * .5 + body.position.y; driver.rotation.z = sin(time * 1.7) * .14 + nod.x * .4; });
  const honk = () => { nod.kick(2.2); pitch.kick(.5); };
  return {
   pace: 1.8,
   must: [[.2,2.9,-1.9],[1,0,-.3],[4.8,0,.3],[4.8,2.6,0],[1,2.6,0]],
   // It honks and rolls: now he has to run.
   async intro(h) { honk(); h.sound.play("toot"); h.sound.play("engine",{ gain: .25 }); await h.play(.7,(t) => (bus.position.x = 2.3 + ease.inOut(t) * .8)); },
   rolled: () => bus.position.x - 2.3,
   async right(h) {
    await h.walk(3.4,{ kind: "run" });
    honk(); h.sound.play("toot"); await bounce(h,bus,.3,.45,pitch);
    pitch.kick(1.1); h.sound.play("engine",{ gain: .3 }); await h.play(1.2,(t) => (bus.position.x = 3.1 + ease.in(t) * 11),(t) => t);
    bus.visible = false; // Out of the next thing's way.
   },
   async wrong(h) { honk(); h.sound.play("toot"); await bounce(h,bus,.35,.45,pitch); },
   hint(h) { honk(); h.sound.play("toot",{ gain: .5 }); return h.film.play(2.4,(t) => { body.position.y = abs(sin(t * PI * 4)) * .07 * (1 - t); driver.position.z = .43 + sin(t * PI) * .14; },(t) => t); },
  };
 },
 // ---------- somebody's wish: two words ----------
 async wish({ group,mesh,thing,squash,bounce,wish,tick }) {
  const dog = await thing("dog",2.1,[.1,0,-.5],-.75);
  for (const m of Object.values(dog.parts)) m.userData.name = "Dog";
  dog.parts.tail.castShadow = false;
 // Painted red, or wet; the name stays with him to read.
  const drop = lathe([[0,0],[.085,.045,.055],[0,.24]]);
  const build = async (word) => {
   const [adj,noun] = word.split(" "),spec = await kindOf(noun),pieces = new Part();
   for (const part of Object.values(spec.parts())) pieces.join(part);
   repaint(pieces,adj === "red" ? .995 : .6);
   if (adj === "wet") { for (const [x,y,z] of [[-.42,.75,.3],[.45,.62,.35],[.1,.98,.2],[-.2,.3,.62],[.4,.2,.55],[0,1.15,-.1]]) pieces.add(drop,DROP,[x,y - .06,z]); pieces.add(can(.55,.04,0),C.water,[0,.02,.1]); }
   return { part: new Part().thing({},(p) => p.join(pieces)),turn: noun === "bus" || noun === "van" ? 1.4 : .7 }; // From the side a bus is no van.
  };
 // A thought cloud over its head, the wish in it.
  const cloud = new Group(); cloud.position.set(.45,3.75,-.2); cloud.rotation.y = .5; group.add(cloud);
  const BUMPS = [[0,0,1.0],[-.72,-.08,.6],[.72,-.06,.64],[-.3,.46,.64],[.36,.46,.58]];
  const rim = (grow) => [...Array(44)].map((_,i) => { const a = (i / 44) * TAU,x = cos(a),y = sin(a); let far = 0; for (const [cx,cy,r] of BUMPS) { const along = cx * x + cy * y,d = along * along - cx * cx - cy * cy + r * r; if (d > 0) far = max(far,along + Math.sqrt(d)); } return [x * (far + grow),y * (far + grow),.07]; });
  const WHITEST = like(C.white,{ g: .12,r: .9 }),shown = await build(wish);
  const p = new Part().thing({ name: "Cloud" },(p) => {
   p.add(plate(rim(.09),.1,.045),C.navy,[0,0,-.13]).add(plate(rim(0),.14,.06),WHITEST,[0,0,-.06]);
   for (const [x,y,r] of [[-.5,-1.2,.2],[-.68,-1.6,.12]]) p.add(can(r + .07,.08,.035),C.navy,[x,y,-.13],X).add(can(r,.12,.05),WHITEST,[x,y,-.05],X);
  });
  p.join(shown.part,[0,-.62,.5],[0,(shown.turn - .5) * (180 / PI),0],1.35);
  mesh(p,O,cloud,false);
  const puff = squash(cloud,1,2.4);
 // It looks up at its wish; the tail will not be still.
  tick.push((time) => { dog.parts.head.rotation.x = cloud.visible ? -.5 : 0; dog.parts.head.rotation.z = sin(time * .9) * .1; dog.parts.tail.rotation.z = sin(time * 9) * (sin(time * .7) > 0 ? .45 : .15); });
  const come = async (h,word) => {
   const made = await build(word),g = new Group(),m = mesh(made.part,O,g),give = squash(m,1,2.8);
   group.add(g); g.rotation.y = made.turn; g.scale.setScalar(.2);
   const from = h.chest(); group.worldToLocal(from); h.sound.play("pop");
   await h.play(.7,(k) => { g.position.set(mix(from.x,-.2,k),mix(from.y,0,k) + sin(PI * k) * 1.6,mix(from.z,1.1,k)); g.scale.setScalar(mix(.2,2.4,k)); });
   give.kick(3); h.sound.play("thud",{ gain: .5 });
   return { group: g,free: () => { g.removeFromParent(); m.geometry.dispose(); } };
  };
  return {
   must: [[-1,0,0],[1.2,0,0],[-.55,3.7,.3],[1.65,3.7,-.8],[.45,4.85,-.2],[-.15,2.15,.1]],
   async ask(h) { for (let i = 0; i < 2; i++) { puff.kick(1.4); h.sound.play("yip",{ gain: .5,rate: 1.2 + i * .2 }); await h.play(.36,(k) => (dog.group.position.y = sin(k * PI) * .45),(k) => k); } },
   async right(h,word) {
    const [,t] = await Promise.all([h.act("wave"),come(h,word)]);
    cloud.visible = false; h.sound.play("yip");
    await h.play(.6,(k) => { dog.group.position.set(mix(.1,-.2,k),mix(0,1.9,k) + sin(PI * k) * 1.2,mix(-.5,1.1,k)); });
    h.sound.play("toot");
    await h.play(1.2,(k) => { const far = ease.in(k) * 10,jolt = abs(sin(k * 26)) * .12; t.group.position.set(-.2 + far,jolt,1.1); dog.group.position.x = -.2 + far; dog.group.position.y = 1.9 + jolt * 1.6; t.group.rotation.y += (PI / 2 - t.group.rotation.y) * min(1,k * 3); },(k) => k);
    t.group.visible = dog.group.visible = false;
    await h.walk(3);
   },
   async wrong(h,word) { const t = await come(h,word); h.sound.play("yip",{ rate: .7 }); await h.play(.6,(k) => (dog.group.rotation.y = -.75 + sin(k * PI * 4) * .45)); await h.play(.4,(k) => t.group.scale.setScalar(2.4 * (1 - k) + .01)); t.free(); },
   hint(h) { puff.kick(2.2); h.sound.play("yip",{ gain: .6 }); return bounce(h,cloud,.3,.45,puff); },
  };
 },
};

// Its main colour becomes another; light and dark stay.
function repaint(part,hue) {
 const col = new Color(),hsl = {},a = new Vector3(),b = new Vector3(),c = new Vector3(),area = new Map();
 const of = (paint) => { col.set(paint.c).getHSL(hsl); return hsl.s > .45 && hsl.l > .08 && hsl.l < .6 ? Math.round(hsl.h * 20) % 20 : -1; };
 for (const { shape,paint,m } of part.pieces) {
  const k = of(paint),at = shape.attributes.position,x = shape.index.array; if (k < 0) continue;
  for (let i = 0; i < x.length; i += 3) { a.fromBufferAttribute(at,x[i]).applyMatrix4(m); b.fromBufferAttribute(at,x[i + 1]).applyMatrix4(m).sub(a); c.fromBufferAttribute(at,x[i + 2]).applyMatrix4(m).sub(a); area.set(k,(area.get(k) || 0) + b.cross(c).length()); }
 }
 const main = [...area].sort((x,y) => y[1] - x[1])[0]?.[0]; if (main === undefined) return;
 for (const piece of part.pieces) if (of(piece.paint) === main) piece.paint = { ...piece.paint,c: new Color().setHSL(hue,max(hsl.s,.8),hsl.l) };
}
