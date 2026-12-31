// Run: python -m http.server 8899 --bind 127.0.0.1 (in the repo), start a Chromium browser with --remote-debugging-port=<port>,
// then: node tests/e2e.mjs <port> <screenshot-prefix>. Needs Node 22+ (built-in WebSocket).
// Drives the Level Up page in Brave over CDP at iPhone 11 size, as a user would. Prints checks, saves screenshots.
import { writeFileSync } from 'node:fs';
const [port, out] = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.some(t => t.type === 'page')) break; } catch {} await sleep(300); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value).join(' '));
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async js => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
let shot = 0; const snap = async n => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}-${++shot}-${n}.png`, Buffer.from(s.result.data, 'base64')); };
const ok = (c, msg) => console.log((c ? 'PASS ' : 'FAIL ') + msg);
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 896, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8899/' }); await sleep(1500);
await ev(`localStorage.clear(); location.reload()`); await sleep(1500);
const click = t => ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}); if(!b) return 'missing '+${JSON.stringify(t)}; b.click(); return 'ok'})()`);
await snap('setup');
// Beginner at home with no equipment, 3 days, 30 min, knees hurt; main focus belly fat, legs mixed in.
for (const a of ['General fitness', 'Lose belly fat (core and cardio every session, plus full body)']) ok((await click(a)) === 'ok', 'setup: ' + a);
ok((await click('Legs')) === 'ok' && (await click('Next')) === 'ok', 'setup: extra area Legs');
for (const a of ['Home, no equipment', '3 days', '30 minutes', 'None yet', 'Fewer than 10', 'Under 20 seconds']) ok((await click(a)) === 'ok', 'setup: ' + a);
ok((await click('Knees')) === 'ok', 'setup: Knees'); ok((await click('Next')) === 'ok', 'setup: Next'); ok((await click('No')) === 'ok', 'setup: health No');
await ev(`document.getElementById('n_kg').value='82';document.getElementById('n_cm').value='170'`); ok((await click('Next')) === 'ok', 'setup: weight and height');
await sleep(300); await snap('home');
const home = await ev(`document.body.innerText`);
ok(/Level 1/.test(home) && /Start workout/.test(home), 'home shows Level 1 and the quest');
ok(/Crunch/.test(home) && !/Sit-to-stand/.test(home) && !/Incline push-up/.test(home) && /Full-body days unlock/.test(home) && !(await ev(`!!document.querySelector('[data-mode]')`)), 'new user: main focus only (no Legs yet), focus-only workout; Mixed in / On top locked');
ok(!/Jumping jack|Split squat|Burpee|High knees/.test(home), 'knee-unsafe exercises left out');
ok(/Crunch/.test(home) && !/Fast march/.test(home), 'rank E: one area only (Abs, the first of the belly-fat focus) until the first pick');
ok((await ev(`document.querySelectorAll('svg.thumb[data-fig]').length`)) >= 2, 'quest shows an animated figure per exercise');
ok((await ev(`openAreas().join()==='abs'&&areaPicksLeft()===1&&document.querySelectorAll('[data-pick]').length===9&&document.querySelector('[data-pick=abs]').classList.contains('on')`)), "today's focus: rank E has exactly one area; all 9 are offered as your first pick, Abs recommended");
await ev(`document.querySelector('[data-pick=abs]').click()`); await sleep(200);
ok((await ev(`openAreas().join()==='abs'&&areaPicksLeft()===0&&!document.querySelector('[data-pick]')&&!!document.querySelector('[data-area=abs]')`)), 'after the first pick: still one area at E, no more picks until rank D');
ok(/about \d+ kcal/.test(home) && /Warm-up/.test(home) && /Cool-down/.test(home), 'quest shows calories, warm-up and cool-down');
ok(/Main quest · Chapter 1/.test(home) && /Awakening/.test(home), 'main questline starts at chapter 1');
// Unlock path: a beginner starts with the basics; side quests, bonus rounds, augments and dungeons open in order.
ok((await ev(`document.querySelectorAll('.side').length`)) === 0 && !(await ev(`!!document.querySelector('[data-aug]')`)) && (await click('Dungeons')) !== 'ok', 'new user: no side quests, augments or dungeons yet');
ok(/Next unlock/.test(home) && /Side quests/.test(home) && /0 \/ 3/.test(home), 'home shows the next unlock with progress (0 / 3 workouts)');
{ const r = JSON.parse(await ev(`(()=>{const keep=S.history;const mk=d=>({date:d,day:'A',items:[{id:'incline_pushup',slot:'push',sets:[{reps:9,plan:10,done:true}]}]});
    S.history=[mk('2026-12-01'),mk('2026-12-01')];const a=ready(UNLOCKS[0]);S.history.push(mk('2026-12-02'));const b=ready(UNLOCKS[0]),c=ready(UNLOCKS[1]);
    S.history=keep;return JSON.stringify({a,b,c})})()`));
  ok(!r.a && r.b && !r.c, 'evaluator: side quests need 3 workouts on 2+ days; the next unlock needs more (and 75% of sets hit)'); }
await ev(`(()=>{const mk=d=>({date:d,day:'A',items:[{id:'incline_pushup',slot:'push',sets:[{reps:10,plan:10,done:true}]}]});window._keep=S.history;S.history=[mk('2026-12-01'),mk('2026-12-02'),mk('2026-12-03')];home()})()`);
ok(/Recommended for you/.test(await ev(`document.body.innerText`)) && (await click('Unlock side quests')) === 'ok', 'when ready, it recommends the unlock');
await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).unlocked.join()`)) === 'side' && (await ev(`document.querySelectorAll('.side').length`)) === 3 && /Next unlock/.test(await ev(`document.body.innerText`)) && /Full-body days/.test(await ev(`document.body.innerText`)), 'unlocking shows side quests; full-body days are next');
await ev(`(()=>{S.history=window._keep;S.xp=0;S.chapter=0;S.badges={};S.unlocked=UNLOCKS.map(u=>u.id);delete S.side;save();home()})()`); await sleep(200);
const home2 = await ev(`document.body.innerText`);
ok((await ev(`document.querySelectorAll('.side').length`)) === 3 && /Burn \d+ kcal this week/.test(home2), 'three side quests this week (belly focus always has a calorie quest)');
ok((await ev(`rankOf(4)==='E'&&rankOf(5)==='D'&&rankOf(15)==='C'&&rankOf(69)==='SS'&&rankOf(70)==='SSS'`)), 'rank tiers E to SSS widen as levels rise, SSS is 70-100');
const augPick = await ev(`(()=>{const b=document.querySelector('[data-aug]');const k=b.dataset.aug;b.click();return k})()`); await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).aug.id`)) === augPick && /Augment active/.test(await ev(`document.body.innerText`)), 'picking an augment card activates it: ' + augPick);
// Guided workout: runs itself. SPEED makes timers fast; reps need Done.
const run = (adj = 0) => ev(`(async()=>{window.SPEED=400; const w=ms=>new Promise(r=>setTimeout(r,ms)); let spoke=0;
  for(let k=0;k<400;k++){ const t=document.body.innerText; if(/complete/.test(t)) return 'complete';
    const done=document.getElementById('done'); const kg=document.getElementById('kg');
    if(kg&&!kg.value){kg.value='20';}
    if(done){ for(let a=0;a<${adj};a++) document.getElementById('minus').click(); done.click(); }
    await w(60); } return 'stuck: '+document.body.innerText.slice(0,200) })()`);
await click('Start workout'); await sleep(300); await snap('ready');
ok(/Get ready/.test(await ev(`document.body.innerText`)) && /Warm-up/.test(await ev(`document.body.innerText`)), 'workout opens on a get-ready countdown for the warm-up');
ok((await ev(`!!document.querySelector('svg.fig[data-fig]')`)), 'get-ready card shows the move as an animated figure');
await ev(`document.querySelector('.figbox').click()`);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).figSpeed`)) === 1.5 && /Speed 1.5×/.test(await ev(`document.body.innerText`)), 'tapping the figure changes its speed');
await ev(`document.querySelector('.figbox').click()`);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).figSpeed`)) === 0.5, 'speed cycles to half speed');
// first rep screen
await ev(`(async()=>{window.SPEED=400;for(let k=0;k<50&&!document.getElementById('done');k++)await new Promise(r=>setTimeout(r,60))})()`); await snap('reps');
ok(/reps/.test(await ev(`document.body.innerText`)) && (await ev(`!!document.getElementById('done')`)), 'rep exercise shows target and Done');
ok((await ev(`!!document.querySelector('svg.fig[data-fig]')`)) && /Exercise 1 of/.test(await ev(`document.body.innerText`)), 'rep screen shows the figure and counts only real exercises');
ok(+(await ev(`document.getElementById('kcal').textContent`)) > 0, 'live calorie counter runs during the workout');
ok((await run()) === 'complete', 'workout runs to the end on its own'); await snap('done');
const d1 = await ev(`document.body.innerText`);
ok(/Workout complete/.test(d1) && /XP/.test(d1) && /about \d+ kcal/.test(d1), 'complete screen with XP, time and calories');
ok(/First quest/.test(d1) && /Augment .*: XP ×/.test(d1), 'first workout unlocks an achievement and applies the augment');
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).history[0].kcal`)) > 0, 'calories saved in the workout history');
ok(/Bonus round/.test(d1) && /One more set of/.test(d1) && /hit every target/.test(d1), 'coach offers a bonus set after hitting every target');
const xp0 = await ev(`JSON.parse(localStorage.getItem('levelup.v1')).xp`);
await click('Yes, add it'); await sleep(200); ok((await run()) === 'complete', 'bonus round runs');
const sb = await ev(`JSON.parse(localStorage.getItem('levelup.v1'))`);
ok(/Bonus round complete/.test(await ev(`document.body.innerText`)) && sb.history.length === 1 && sb.xp > xp0, 'bonus joins today\'s workout (same history entry, more XP)');
const t1 = await ev(`JSON.stringify(JSON.parse(localStorage.getItem('levelup.v1')).tgts)`);
ok(/"incline_pushup":9/.test(t1), 'hitting the target raises it by 1 rep: ' + t1);
// Push the incline target to the top of the range: next success must move up a rung.
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1')); s.tgts.incline_pushup=12; localStorage.setItem('levelup.v1',JSON.stringify(s)); location.reload()})()`); await sleep(1200);
await click('Start workout'); await sleep(200); await run(); const d2 = await ev(`document.body.innerText`);
ok(/Level up: Incline push-up becomes Knee push-up/.test(d2), 'past the top of the range moves to a harder move');
// Two short workouts in a row (tap - 3 times every set): target eases off.
for (let q = 0; q < 2; q++) { await click('Done'); await sleep(200); await click('Start workout'); await sleep(200); await run(3); }
ok(/easier target|too hard twice/.test(await ev(`document.body.innerText`)), 'falling short twice eases off');
await click('Done'); await sleep(200);
// Test day after 28 days.
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1')); s.lastTest='2026-11-01'; localStorage.setItem('levelup.v1',JSON.stringify(s)); location.reload()})()`); await sleep(1200);
ok(/Test day/.test(await ev(`document.body.innerText`)), 'test day shows after 28 days');
ok(/Back up your progress/.test(await ev(`document.body.innerText`)), 'home reminds to back up when there is no backup');
await click('Start test'); await sleep(200);
await ev(`(async()=>{window.SPEED=400;const w=ms=>new Promise(r=>setTimeout(r,ms));for(let k=0;k<400;k++){if(/complete/.test(document.body.innerText))return;
  const p=document.getElementById('plus'),d=document.getElementById('done'),st=document.getElementById('stop');
  if(d){for(let a=0;a<9;a++)p.click();d.click()} else if(st){await w(300);st.click()} await w(60)}})()`);
ok(/\+200 XP/.test(await ev(`document.body.innerText`)), 'test day gives 200 XP');
await click('Done'); await sleep(200);
ok(/This week: \d+ kcal/.test(await ev(`document.body.innerText`)), 'home shows this week against last week');
// Focus only: a workout just for the chosen areas.
await click('Only these'); await sleep(200);
const fo = await ev(`document.body.innerText`);
ok(/Abs/.test(fo) && /Crunch/.test(fo) && !/Incline push-up/.test(fo), '"Only these" builds a focus-only workout');
await click('Mixed in'); await sleep(200);
// Three weeks on target: the app offers more days or time.
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1'));const d=new Date();for(let w=1;w<=3;w++)for(let k=0;k<3;k++){const x=new Date(d);x.setDate(x.getDate()-7*w-k+((x.getDay()+6)%7?0:0));s.history.push({date:x.toISOString().slice(0,10),day:'full',items:[],xp:0,minutes:30,kcal:150})}localStorage.setItem('levelup.v1',JSON.stringify(s));location.reload()})()`); await sleep(1200);
ok(/Ready for more\?/.test(await ev(`document.body.innerText`)), 'after 3 weeks on target the app offers more');
await click('+1 day a week'); await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).profile.days`)) === 4 && !/Ready for more/.test(await ev(`document.body.innerText`)), 'one tap adds a training day');
// Dungeon: fight floor 1, force an evolution, then the daily limit
await click('Dungeons'); await sleep(300); await snap('dungeons');
const dg = await ev(`document.body.innerText`);
ok(/Mossy Cellar/.test(dg) && /Gloom Slime/.test(dg) && !/Ash Woods/.test(dg) && /Floor 1/i.test(dg) && /Sealed/.test(dg) && /HP/.test(dg) && /13\d% of your normal volume/.test(dg), 'dungeon screen hides names: current monster named, next dungeons Sealed; level, HP, 130%+ volume');
ok(/Evolution chance 10%/.test(dg) && (await ev(`document.querySelectorAll('.sil svg').length`)) === 1, 'evolution chance shown (10%), shadow icons drawn');
ok((await ev(`[0,1,2,3,4,5].map(floorsOf).join()`)) === '3,4,5,6,7,8' && (await ev(`monster(5,7).boss && !monster(5,6).boss`)), 'floors grow with tier (E 3 ... S 8), boss on the last');
const hpPlan = await ev(`monster(0,0).items.every(it=>it.sets[0].plan>=tgt(it.id))`);
ok(hpPlan, 'monster sets are at least your normal targets');
await ev(`Math.random=()=>0`); await click('Fight'); await sleep(200);
ok((await run()) === 'complete', 'dungeon fight runs');
const dv = await ev(`document.body.innerText`);
ok(/Defeated Gloom Slime!/.test(dv) && (await ev(`JSON.parse(localStorage.getItem('levelup.v1')).dg.f`)) === 1, 'hitting every set defeats the monster and opens floor 2');
ok(/Dire Gloom Slime/.test(dv) && /10% more/.test(dv), 'monster evolution can trigger after a win');
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).evoCh`)) === 0, 'evolution chance resets to 0% once triggered');
await click('Fight it'); await sleep(200); ok((await run()) === 'complete', 'evolved monster fight runs (no daily limit for it)');
ok(/Defeated Dire Gloom Slime!/.test(await ev(`document.body.innerText`)), 'evolved monster defeated');
await click('Done'); await sleep(200); await click('Dungeons'); await sleep(300);
{ const t2 = await ev(`document.body.innerText`); ok(/Back tomorrow/.test(t2) && /Floor 2/i.test(t2) && /Cave Rat/.test(t2) && /Evolution chance 0%/.test(t2), 'one dungeon run a day; floor 2 monster up next; chance shows 0%'); }
ok((await ev(`(()=>{const c=S.evoCh;S.dgDay='';Math.random=()=>0.99;dungeons();return c})()`)) === 0, 'setup for growth check');
await click('Fight'); await sleep(200); await run();
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).evoCh`)) === 0.1, 'a win without evolution raises the chance by 10%');
await click('Done'); await sleep(200);
await click('Back'); await sleep(200);
await click('Progress'); await sleep(300); await snap('progress');
const pr = await ev(`document.body.innerText`);
ok(/Rank tiers/.test(pr) && /Lifetime/.test(pr) && /100 push-ups/.test(pr) && (await ev(`JSON.parse(localStorage.getItem('levelup.v1')).chapter`)) >= 1, 'progress shows rank tiers, lifetime totals and rep achievements; chapter 1 paid out');
ok(/Calories burned/.test(pr) && /Today/.test(pr) && /Year/.test(pr) && /kg\s+of fat/.test(pr) && /★ First quest/.test(pr), 'progress: calorie log (day/week/month/year), fat estimate, achievements');
await click('Months'); await sleep(200); ok((await ev(`document.querySelectorAll('.weeks i').length`)) >= 12, 'calorie log switches to months');
// an older weigh-in, so today's entry draws a line
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1'));s.bw.unshift({date:'2026-12-01',kg:84});localStorage.setItem('levelup.v1',JSON.stringify(s));location.reload()})()`); await sleep(1200);
await click('Progress'); await sleep(300);
await ev(`document.getElementById('wkg').value='81'`); await click('Save'); await sleep(200);
const bt = await ev(`document.body.innerText`);
ok(/BMI 28\.0/.test(bt) && /81 kg/.test(bt) && (await ev(`document.querySelectorAll('polyline circle, svg circle').length`)) >= 2 && (await ev(`!!document.querySelector('polyline')`)), 'weight log updates BMI and draws the weight chart: ' + (bt.match(/Weight[^\n]*/)||[''])[0]);
ok(/Workouts/.test(pr) && /Personal bests/.test(pr) && (await ev(`document.querySelectorAll('.cal .hit').length`)) >= 1, 'progress shows totals, calendar day and records');
await click('Back'); await sleep(200); await click('Settings'); await sleep(200);
ok(/Voice cues: on/.test(await ev(`document.body.innerText`)) && /Save backup/.test(await ev(`document.body.innerText`)), 'settings has voice switch and backup');
ok(/Daily reminder/.test(await ev(`document.body.innerText`)) && /Warm-up and cool-down: on/.test(await ev(`document.body.innerText`)) && (await ev(`!!document.querySelector('[data-extra=legs].on')`)), 'settings: focus areas, warm-up switch, daily reminder');
// Theme: Auto -> Dark -> Light
await click('Theme: Auto (follows your phone)'); await sleep(150); await click('Theme: Dark'); await sleep(150);
ok((await ev(`document.documentElement.dataset.theme`)) === 'light' && (await ev(`JSON.parse(localStorage.getItem('levelup.v1')).theme`)) === 'light', 'light theme can be picked');
await snap('light');
await click('Theme: Light'); await sleep(150);
// Sync against a fake GitHub gist API (no network): connect, encrypted push, pull of a newer copy
await ev(`window._g={};window.fetch=async(u,o={})=>{const m=o.method||'GET',J=x=>new Response(JSON.stringify(x),{status:200});
  if(u.includes('/gists?per_page'))return J(window._g.id?[{id:'g1',description:'Level Up sync (encrypted)',files:{'levelup-sync.json':{}}}]:[]);
  if(m==='POST'){window._g.id='g1';window._g.content=JSON.parse(o.body).files['levelup-sync.json'].content;return J({id:'g1'})}
  if(m==='PATCH'){window._g.content=JSON.parse(o.body).files['levelup-sync.json'].content;return J({id:'g1'})}
  if(u.endsWith('/gists/g1'))return J({files:{'levelup-sync.json':{content:window._g.content}}});return new Response('{}',{status:404})}`);
await ev(`document.getElementById('tok').value='test-token'`); await click('Connect'); await sleep(1500);
ok(/Last synced/.test(await ev(`document.body.innerText`)) && (await ev(`!!window._g.content && !window._g.content.includes('history') && !window._g.content.includes('incline')`)), 'connect pushes an encrypted copy (no readable data in the gist)');
const pulled = await ev(`(async()=>{const r=await unseal(window._g.content,'test-token');r.xp=99999;r.updatedAt=Date.now()+5000;window._g.content=await seal(r,'test-token');await syncNow();return S.xp})()`);
ok(pulled === 99999, 'a newer copy from another device is pulled in');
await ev(`(async()=>{S.weight.test=1;save();await new Promise(r=>setTimeout(r,4600));})()`);
ok((await ev(`(async()=>{for(let i=0;i<40;i++){const r=await unseal(window._g.content,'test-token');if(r.weight.test===1)return 1;await new Promise(z=>setTimeout(z,250))}return 0})()`)) === 1, 'finishing something syncs it a few seconds later');
await ev(`localStorage.removeItem('levelup.sync')`);
await ev(`document.querySelector('[data-style=anime]').click()`); await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).style`)) === 'anime' && (await ev(`document.querySelector('[data-style=anime]').classList.contains('on')`)), 'anime voice style can be picked');
// Leaving mid-workout keeps your place.
await click('Back'); await sleep(200); await click('Start workout'); await sleep(200);
await ev(`(async()=>{window.SPEED=400;for(let k=0;k<50&&!document.getElementById('done');k++)await new Promise(r=>setTimeout(r,60));document.getElementById('done').click()})()`); await sleep(200);
await ev(`location.reload()`); await sleep(1500);
ok(/Set 2 of|Rest/.test(await ev(`document.body.innerText`)), 'reload mid-workout resumes at the right step');
// Rest times: per exercise, used by normal workouts, ignored by dungeons; the shorten-rest ask
{ const r = await ev(`(()=>{const id=restIds()[0],d=restOf(id);settings();
    const p=[...document.querySelectorAll('[data-rd]')].find(b=>b.dataset.rd===id&&b.dataset.d==='5');p.click();
    const p2=[...document.querySelectorAll('[data-rd]')].find(b=>b.dataset.rd===id&&b.dataset.d==='5');p2.click();
    const s=buildSession(nextDay(),todayFocus()),st=steps(s),i=s.items.findIndex(x=>x.id===id);
    const after=st.find((x,k)=>k>0&&st[k-1].k==='work'&&st[k-1].i===i&&x.k==='rest'&&x.i===i);
    const dgRest=steps({items:monster(0,0).items,rest:20}).filter(x=>x.k==='rest').every(x=>x.sec===20);
    return JSON.stringify({d,now:restOf(id),shown:document.body.innerText.includes(restOf(id)+' s'),used:after?after.sec:null,dgRest})})()`);
  await ev(`document.querySelector('.rrow').scrollIntoView({block:'center'})`); await sleep(150); await snap('rest');
  const o = JSON.parse(r);
  ok(o.now === o.d + 10 && o.shown, 'rest time per exercise can be raised in Settings (' + o.d + ' -> ' + o.now + ' s)');
  ok(o.used === null || o.used === o.now, 'a workout uses that exercise\'s own rest');
  ok(o.dgRest, 'dungeon rests stay 20 s whatever you set');
  const q = JSON.parse(await ev(`(()=>{const id=restIds()[0];setRest(id,60);S.restNo={};
    const mk=()=>({date:today(),day:nextDay(),items:[{id,slot:'push',sets:[{reps:10,plan:10,done:true}]}]});
    S.history.push(mk(),mk());const a=suggestRest();S.restNo={[id]:today()};const b=suggestRest();
    return JSON.stringify({a,b})})()`));
  ok(q.a && q.a.from === 60 && q.a.to === 45, 'after 2 workouts with every set hit, it asks to cut rest 60 -> 45 s');
  ok(q.b === null, 'saying No keeps it quiet about that exercise for a week');
}
// Classes: 6 basic, jobs are weapons in order, points + training days self-upgrade, two finished open a combined class
await ev(`home()`); await sleep(200);
await ev(`document.querySelector('[data-cls]').scrollIntoView({block:'start'})`); await sleep(150); await snap('picker');
ok(/Choose your class/.test(await ev(`document.body.innerText`)) && (await ev(`document.querySelectorAll('[data-cls]').length`)) === 6 && (await ev(`document.querySelectorAll('[data-cls] svg').length`)) >= 30, 'class choice: 6 basic classes with class and weapon icons');
await ev(`document.querySelector('[data-cls=knight]').click()`); await sleep(200); await ev(`document.querySelector('.wpn').scrollIntoView({block:'start'})`); await sleep(150); await snap('class');
{ const c = JSON.parse(await ev(`(()=>{const s=buildSession(nextDay(),todayFocus());return JSON.stringify({id:S.cls.id,drill:s.items.filter(i=>i.cls).length,rest:restOf('__none__'),txt:document.body.innerText})})()`));
  ok(c.id === 'knight' && /Sword & Shield/.test(c.txt) && /Job 1 of 4/.test(c.txt) && /Training days/.test(c.txt) && /brace your core/.test(c.txt), 'Knight job 1 is Sword & Shield: points, training days and tempo shown');
  ok(c.drill === 1 && c.rest === 65, 'the weapon adds a drill and sets the default rest (60 s x 1.1 = 65 s)'); }
await ev(`S.cp={knight:{job:0,pts:39,days:[]}};save();home()`); await sleep(200);
await click('Start workout'); await sleep(200);
await ev(`(async()=>{window.SPEED=400;for(let k=0;k<80&&!document.getElementById('done');k++)await new Promise(r=>setTimeout(r,60))})()`);
ok(/Sword & Shield tempo/.test(await ev(`document.body.innerText`)), 'rep screen shows the weapon tempo');
await run();
ok(!/Job up/.test(await ev(`document.body.innerText`)) && (await ev(`S.cp.knight.job`)) === 0 && (await ev(`S.cp.knight.pts`)) >= 40, 'enough points but too few training days: no upgrade yet');
await click('Done'); await sleep(200);
await ev(`S.cp.knight.days=['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05'];save();home()`); await sleep(200);
await click('Start workout'); await sleep(200); await run();
ok(/Job up: Knight job 2, Longsword!/.test(await ev(`document.body.innerText`)) && (await ev(`S.cp.knight.job`)) === 1, 'points + training days: the job upgrades itself to Longsword');
await click('Done'); await sleep(200);
await ev(`S.clsDone=['monk'];S.cp.knight={job:3,pts:999,days:Array.from({length:20},(_,i)=>'2026-11-'+String(i+1).padStart(2,'0'))};save();home()`); await sleep(200);
await click('Start workout'); await sleep(200); await run();
{ const f = await ev(`document.body.innerText`);
  ok(/Class finished: Knight!/.test(f) && /Combined classes unlocked!/.test(f), 'finishing job 4 finishes the class; two finished classes open combined classes'); }
await click('Done'); await sleep(200);
{ const t3 = await ev(`document.body.innerText`);
  ok(/Choose your next class/.test(t3) && /Combined classes/.test(t3) && (await ev(`!!document.querySelector('[data-cls="knight+monk"]')`)) && (await ev(`document.querySelector('[data-cls=knight]').disabled`)), 'Paladin (Knight + Monk) offered; Knight shows finished'); }
await ev(`document.querySelector('[data-cls="knight+monk"]').click()`); await sleep(200);
{ const p = JSON.parse(await ev(`(()=>{const s=buildSession(nextDay(),todayFocus());return JSON.stringify({id:S.cls.id,drill:s.items.filter(i=>i.cls).length,change:!!document.getElementById('clschange'),txt:document.body.innerText})})()`));
  ok(p.id === 'knight+monk' && /Paladin/.test(p.txt) && /Sword & Shield \+ Open Palm/.test(p.txt) && /Locked in/.test(p.txt) && !p.change && p.drill >= 2, 'Paladin: combined weapons, 2+ drills, locked in (no Change)'); }
// Memory lane and calendar marks
await ev(`progressView()`); await sleep(300); await ev(`[...document.querySelectorAll('h3')].find(x=>x.textContent==='Memory lane').scrollIntoView({block:'start'})`); await sleep(150); await snap('lane');
{ const lt = await ev(`document.body.innerText`);
  ok(/Memory lane/.test(lt) && /First workout/.test(lt) && /Unlocked Side quests/.test(lt) && /First quest/.test(lt), 'memory lane lists first workout, unlocks and achievements with dates');
  ok(/Chose the Knight class/.test(lt) && /Reached Longsword \(Knight\)/.test(lt) && /Finished the Knight class/.test(lt) && /Chose the Paladin class/.test(lt), 'memory lane records class picked, job reached and mastery');
  ok((await ev(`document.querySelectorAll('.cal .ev').length`)) >= 1 && (await ev(`[...document.querySelectorAll('.cal .ev')].some(x=>/Chose the Knight class/.test(x.title))`)), 'calendar marks the day with its milestones'); }
{ const b = await ev(`(()=>{const keep=S.history;S.history=[{date:'2026-11-01',items:[]},{date:'2026-11-12',items:[]}];const r=breaks().map(x=>x.text).join('|');S.history=keep;return r})()`);
  ok(/Back after 10 days off/.test(b), 'breaks of 7+ days show as a comeback in the lane: ' + b); }
{ const m = await ev(`(()=>{const k={h:S.history,s:S.start,d:S.profile.days};S.profile.days=2;S.start='2026-11-30';S.history=[{date:'2026-12-01',items:[]},{date:'2026-12-08',items:[]},{date:'2026-12-09',items:[]}];
    const r=missedWeeks().map(x=>x.date+' '+x.text).join('|');S.history=k.h;S.start=k.s;S.profile.days=k.d;return r})()`);
  ok(/2026-12-06 Missed weekly target: 1 of 2 days/.test(m) && !/2026-12-13/.test(m) && /2026-12-20 Missed weekly target: 0 of 2/.test(m), 'weeks below target show as missed (dated that Sunday): ' + m.slice(0,120)); }
// Exercise library: every move has a figure and how-to text; warm-up and cool-down rotate
ok((await ev(`Object.keys(EX).filter(id=>!FIG.has(id)).join()`)) === '' && (await ev(`Object.keys(EX).length`)) >= 90, 'every exercise (90+) has a drawn figure');
ok((await ev(`Object.values(EX).every(e=>e.c&&e.c.length>30)`)), 'every exercise has how-to steps');
{ const w = JSON.parse(await ev(`(()=>{const keep=S.history;const a=warmCool([]).map(i=>i.id);S.history=[...keep,{date:'2026-01-01',items:[]}];const b=warmCool([]).map(i=>i.id);S.history=keep;return JSON.stringify({a,b})})()`));
  ok(w.a.length === 8 && w.a.join() !== w.b.join() && ['march','step_jack','butt_kicks'].includes(w.a[0]), 'warm-up (4) and cool-down (4) rotate each workout, starting with a heart-rate move: ' + w.a.join(',')); }
ok((await ev(`(()=>{const k=S.profile.injuries;S.profile.injuries=['knees'];const r=warmCool([]).map(i=>i.id);S.profile.injuries=k;return r.every(id=>!(EX[id].avoid||[]).includes('knees'))})()`)), 'warm-up and cool-down skip moves your injuries rule out');
// Basic -> Intermediate -> Advanced
{ const r = JSON.parse(await ev(`JSON.stringify({a:tierOf('push','wall_pushup'),b:tierOf('push','pushup'),c:tierOf('push','diamond_pushup'),d:tierOf('legs','jump_squat'),e:tierOf('cardio','march')})`));
  ok(r.a === 0 && r.b === 1 && r.c === 2 && r.d === 2 && r.e === 0, 'tiers run Basic, Intermediate, Advanced along each ladder'); }
ok((await ev(`(()=>{const keep=JSON.stringify(S),q=Q;Q={...S.profile,injuries:[],push:3,legs:2,core:1};finishSetup();const r=[EX[exFor('push')].n,EX[exFor('legs')].n,EX[exFor('pull')].n].join();S=JSON.parse(keep);Q=q;save();home();return r})()`)) === 'Decline push-up,Split squat,Backpack row', 'setup answers place each area by move name (16-30 push-ups -> decline, 26-50 squats -> split squat)');
ok((await ev(`(()=>{const sv=JSON.stringify(S.level),st=JSON.stringify(S.tgts),ev=(S.events||[]).length,th=S.tierHi;S.tierHi={};S.level.push=1;const id='incline_pushup';S.tgts[id]=range(id)[1];
  const n=progress({id,slot:'push',sets:[1,2,3].map(()=>({done:true,reps:99}))});const lg=(S.events||[]).slice(ev).some(e=>e.type==='tier');S.level=JSON.parse(sv);S.tgts=JSON.parse(st);S.events=(S.events||[]).slice(0,ev);S.tierHi=th;save();return /now Intermediate!/.test(n)&&lg})()`)), 'moving into a new tier says so and lands in the memory lane');
await click('Progress'); await sleep(300);
ok(/Your levels/.test(await ev('document.body.innerText')) && (await ev(`document.querySelectorAll('.lvrow').length`)) >= 3, 'Progress shows Your levels with a tier per area');
await ev(`document.querySelector('.lvrow').closest('.card').scrollIntoView()`); await snap('levels'); await click('Back'); await sleep(200);
ok((await ev(`(()=>{const x=S.xp,tr=S.trials;S.trials=Object.keys(TRIALS);S.xp=1e9;const L=levelInfo();S.xp=x;S.trials=tr;return L.l===100&&L.max&&rankOf(L.l)==='SSS'})()`)), 'level stops at 100 (max level)');
ok((await ev(`(()=>{const x=S.xp,tr=S.trials;S.trials=Object.keys(TRIALS);S.xp=0;for(let l=1;l<99;l++)S.xp+=needFor(l);const a=levelInfo().l;S.xp=x;S.trials=tr;return a})()`)) === 99, 'level 99 still reachable normally');
await ev(`document.querySelector('#rankBtn').click()`); await sleep(300);
{ const r = JSON.parse(await ev(`JSON.stringify({n:document.querySelectorAll('dialog.ranks .rk').length,on:document.querySelector('dialog.ranks .rk.on b')?.textContent,me:rankOf(levelInfo().l)})`));
  ok(r.n === 11 && r.on === r.me, 'tapping the rank shows all 11 tiers (E to ZZZ) with yours highlighted'); }
await snap('ranks'); await ev(`document.querySelector('#rkClose').click()`); await sleep(200);
ok((await ev(`!document.querySelector('dialog.ranks')`)), 'rank panel closes');
// Rank trials: the level waits at each rank's door until its trial is passed
{ const r = JSON.parse(await ev(`(()=>{const x=S.xp,tr=S.trials;S.trials=[];S.xp=0;for(let l=1;l<20;l++)S.xp+=needFor(l);const L=levelInfo();
    const p=checkTrials(),L2=levelInfo(),okp=p.every(k=>ready(TRIALS[k]));const card=(home(),!!document.querySelector('#trialcard'));S.xp=x;S.trials=tr;save();home();
    return JSON.stringify({l:L.l,held:L.held,bank:L.bank>0,okp,l2:L2.l,held2:L2.held||null,card,n:p.length})})()`));
  ok(r.l === 4 && r.held === 'D' && r.bank, 'without the trial, level holds at 4 (rank E) and XP banks');
  ok(r.okp && (r.held2 ? r.l2 === ({D:4,C:14,B:24,A:34,S:44,SS:56,SSS:69})[r.held2] && r.card : r.l2 === 20), 'trials pass only when every goal is met; level then climbs to the next door (passed ' + r.n + ', now lv ' + r.l2 + ')'); }
await ev(`(()=>{window._tx=[S.xp,S.trials];S.trials=['D'];S.xp=0;for(let l=1;l<30;l++)S.xp+=needFor(l);home();document.querySelector('#trialcard')?.scrollIntoView()})()`); await sleep(300); await snap('trial');
await ev(`document.querySelector('#rankBtn').click()`); await sleep(300); await snap('trial-ranks'); await ev(`document.querySelector('#rkClose').click();[S.xp,S.trials]=window._tx;save();home()`); await sleep(200);
ok((await ev(`Object.keys(TRIALS).join()===RANKS.filter(r=>r[0]>1&&r[0]<=100).map(r=>r[1]).reverse().join()&&Object.values(TRIALS).every(t=>t.req().length>=2)`)), 'a trial with 2+ goals guards every rank from D to SSS');
await ev(`window.ALLA=(reps,plan,kg,load)=>Object.values(AREAS).map(a=>({slot:a.s[0],id:'pushup',sets:[{done:true,reps,plan,...(kg!=null?{kg}:{}),...(load?{load}:{})}]}))`);
// Rank Z: 52-week challenge after level 100
{ const r = JSON.parse(await ev(`(()=>{const keep=JSON.stringify(S);S.trials=Object.keys(TRIALS);delete S.zt;S.xp=0;for(let l=1;l<100;l++)S.xp+=needFor(l);
    const before=buildSession(nextDay()),p=checkTrials(),L0=levelInfo(),after=buildSession(nextDay());
    const b=mainItems(before)[0],a=mainItems(after).find(it=>it.id===b.id)||mainItems(after)[0];
    const fake=n=>{const H=[];const d0=new Date();for(let w=0;w<n;w++)for(let k=0;k<S.profile.days;k++){const d=new Date(d0);d.setDate(d.getDate()+7*w+k%3);H.push({date:ymd(d),day:nextDay(),xp:0,minutes:30,items:ALLA(10,10)})}return H};
    const h0=S.history;S.history=fake(26);const L26=levelInfo();S.history=fake(52);const L52=levelInfo();
    S.history=[...fake(3).map(r=>({...r,items:ALLA(5,10)}))];const Lbad=levelInfo();
    S=JSON.parse(keep);save();home();
    return JSON.stringify({p,z0:L0.z,l0:L0.l,sets:[b.sets.length,a.sets.length],plan:[b.sets[0].plan,a.sets[0].plan],l26:L26.l,l52:L52.l,max:!!L52.max,lbad:Lbad.l,rank:rankOf(150)})})()`));
  ok(r.p.join() === 'Z' && r.z0 && r.l0 === 100, 'level 100 with SSS opens rank Z, the 52-week challenge');
  ok(r.sets[1] === r.sets[0] + 1 && r.plan[1] === Math.ceil(r.plan[0] * 1.25), 'rank Z workouts are harder: +1 set, +25% reps (' + r.sets.join('->') + ' sets, ' + r.plan.join('->') + ')');
  ok(r.l26 === 150 && r.l52 === 200 && !r.max && r.rank === 'Z', '26 qualifying weeks = level 150, 52 weeks = level 200 (Z complete, ZZ next)');
  ok(r.lbad === 100, 'weeks below 90% of sets hit do not count toward Z'); }
// ZZ and ZZZ: same weekly rule, plus a load on rep exercises
{ const r = JSON.parse(await ev(`(()=>{const keep=JSON.stringify(S);S.trials=Object.keys(TRIALS);S.xp=0;for(let l=1;l<100;l++)S.xp+=needFor(l);
    const d0=new Date();d0.setDate(d0.getDate()-1);S.zt={Z:ymd(d0)};
    const fake=(n,kg,load)=>{const H=[];for(let w=0;w<n;w++)for(let k=0;k<S.profile.days;k++){const d=new Date();d.setDate(d.getDate()+7*w+k%3);H.push({date:ymd(d),day:nextDay(),xp:0,minutes:30,items:ALLA(10,10,kg,load)})}return H};
    S.history=fake(52);const L200=levelInfo().l,p=checkTrials(),LZZ=levelInfo();
    const sess=buildSession(nextDay()),ld=mainItems(sess).flatMap(it=>it.sets).filter(x=>x.load),need=zLoad(Z_TIERS[1]);
    S.zt.ZZ=ymd(new Date(Date.now()+864e5*400));S.history=[...fake(52),...fake(104).map(r=>({...r,date:ymd(new Date(new Date(r.date).getTime()+864e5*406))}))];
    S.history=S.history.map((r,i)=>i>=52*S.profile.days?{...r,items:ALLA(10,10,need,need)}:r);const Lfull=levelInfo();
    S.history=S.history.map((r,i)=>i>=52*S.profile.days?{...r,items:ALLA(10,10,0,need)}:r);const Lnoload=levelInfo();
    S=JSON.parse(keep);save();home();
    return JSON.stringify({L200,p,zz:LZZ.z?.r,ld:ld.length>0&&ld.every(x=>x.load===need&&+x.kg===need),need,full:Lfull.l,noload:Lnoload.l,rank:[rankOf(201),rankOf(500),rankOf(501),rankOf(1000)].join()})})()`));
  ok(r.L200 === 200 && r.p.join() === 'ZZ' && r.zz === 'ZZ', 'finishing Z (level 200) opens rank ZZ');
  ok(r.ld && r.need > 0, 'rank ZZ: rep exercises carry a light load (' + r.need + ' kg, 10% of body weight)');
  ok(r.full === 500 && r.noload === 200, 'ZZ: 104 loaded weeks = level 500; weeks without the load do not count');
  ok(r.rank === 'ZZ,ZZ,ZZZ,ZZZ', 'ZZ is 201-500, ZZZ is 501-1000'); }
ok((await ev(`zLoad(Z_TIERS[2])===Math.round(bodyKgOr(70)*0.25*2)/2&&Z_TIERS[2].load>Z_TIERS[1].load`)), 'ZZZ carries a heavy load (25% of body weight)');
ok((await ev(`(()=>{const inj=S.profile.injuries;S.profile.injuries=[];const a=zLoadFor('jump_squat',Z_TIERS[2]),b=zLoadFor('pushup',Z_TIERS[2]);S.profile.injuries=['knees'];const c=zLoadFor('jump_squat',Z_TIERS[2]);S.profile.injuries=inj;return a===zLoad(Z_TIERS[1])&&b===zLoad(Z_TIERS[2])&&c===0})()`)), 'safety: jumping moves never go past the light load, and carry none with knee or back injuries');
await ev(`showGear()`); await sleep(300);
ok(/Weighted vest/.test(await ev(`document.querySelector('dialog.ranks')?.innerText||''`)) && /Ankle weights/.test(await ev(`document.querySelector('dialog.ranks').innerText`)), 'gear and safety guide: vest, ankle and wrist weights with limits');
await snap('gear'); await ev(`document.querySelector('#rkClose').click()`); await sleep(200);
await ev(`document.querySelector('[data-food]').click()`); await sleep(300);
{ const f = await ev(`document.querySelector('dialog.ranks')?.innerText||''`);
  ok(/What to eat/.test(f) && /Protein/.test(f) && /(Itlog|Tinola|Sinigang|Arroz caldo|bangus|Tahong)/i.test(f), 'home links a Filipino food guide for your rank, with a protein target'); 
  ok(/Rank (E|D|C|B|A|S|SS|SSS|Z|ZZ|ZZZ) ·/.test(f) && !/E-C|B-SSS|ZZ-ZZZ/.test(f), 'food guide names only your current rank'); }
await snap('food'); await ev(`document.querySelector('#rkClose').click()`); await sleep(200);
ok((await ev(`(()=>{const x=S.xp,tr=S.trials,zt=S.zt;S.trials=Object.keys(TRIALS);S.xp=0;for(let l=1;l<30;l++)S.xp+=needFor(l);const a=foodStage().r;S.zt={Z:today()};S.xp=0;for(let l=1;l<100;l++)S.xp+=needFor(l);const b=foodStage().r;S.xp=x;S.trials=tr;S.zt=zt;return a+'|'+b})()`)) === 'B-SSS|Z', 'food guide changes with rank (B-SSS, then Z)');
// Fixed navigation: bottom tabs on main screens, hidden in a workout; header stays pinned
ok((await ev(`!$('#tabs').hidden&&document.querySelectorAll('#tabs [data-tab]').length>=3&&$('#tabs .on').dataset.tab==='home'`)), 'home shows the fixed bottom tabs');
await ev(`$('#tabs [data-tab=progressView]').click()`); await sleep(300);
ok((await ev(`/Progress/.test($('h1').textContent)&&$('#tabs .on').dataset.tab==='progressView'&&getComputedStyle($('#app>.row.between')).position==='sticky'`)), 'tab goes to Progress; its header is pinned to the top');
await ev(`scrollTo(0,2000)`); await sleep(200); await snap('tabs-scrolled');
await ev(`$('#tabs [data-tab=home]').click()`); await sleep(300);
await click('Start workout'); await sleep(300);
ok((await ev(`$('#tabs').hidden&&!document.body.classList.contains('tabs')`)), 'tabs hide during a workout');
await ev(`$('#quit').click()`); await sleep(300); await ev(`delete S.draft;save();home()`); await sleep(200);
ok((await ev(`!$('#tabs').hidden`)), 'tabs come back after leaving the workout');
{ const r = JSON.parse(await ev(`(()=>{const x=S.xp,tr=S.trials,ao=S.areasOpen;const at=l=>{S.trials=Object.keys(TRIALS);S.xp=0;for(let i=1;i<l;i++)S.xp+=needFor(i);return openAreas()};
    const e=at(1),d=at(5),b=at(25),a=at(35);S.xp=x;S.trials=tr;S.areasOpen=ao;save();home();return JSON.stringify({e,d,b,a,n:Object.keys(AREAS).length})})()`));
  ok(r.e.length === 1 && r.d.length === r.e.length && r.a.length === r.n, 'areas: one at E, nothing opens by itself, all at rank A'); }
{ const r = JSON.parse(await ev(`(()=>{const x=S.xp,tr=S.trials,ap=S.areaPicks,ao=S.areasOpen,td=S.today;S.areaPicks=[];S.trials=Object.keys(TRIALS);S.xp=0;for(let i=1;i<15;i++)S.xp+=needFor(i);
    home();const left=areaPicksLeft(),pickBtns=document.querySelectorAll('[data-pick]').length;document.querySelector('[data-pick=biceps]').click();
    const open=openAreas(),after=areaPicksLeft(),chip=!!document.querySelector('[data-area=biceps]');S.xp=x;S.trials=tr;S.areaPicks=ap;S.areasOpen=ao;S.today=td;save();home();
    return JSON.stringify({left,pickBtns,open,after,chip})})()`));
  ok(r.left === 3 && r.pickBtns === 9 && r.open.join() === 'biceps' && r.after === 2 && r.chip, 'rank C with no picks yet: 3 free picks (E, D, C); you choose any area (picked Biceps)'); }
{ const r = JSON.parse(await ev(`(()=>{const ap=S.areaPicks,ev=(S.events||[]).length;S.areaPicks=['glutes'];const tag=areaTag('glutes');home();document.querySelector('[data-pick]')?.click();const log=(S.events||[]).slice(ev).some(e=>/Unlocked the .* area \\(rank/.test(e.text));
    progressView();const card=/Your areas/.test(document.body.innerText);S.areaPicks=ap;S.events=(S.events||[]).slice(0,ev);save();home();return JSON.stringify({tag,log,card})})()`));
  ok(r.tag === 'E' && r.log && r.card, 'area picks are tagged with their rank, logged to the memory lane, and listed in Progress'); }
ok((await ev(`(()=>{const x=S.xp,tr=S.trials,td=S.today;delete S.today;S.trials=Object.keys(TRIALS);S.xp=0;for(let i=1;i<35;i++)S.xp+=needFor(i);const f=todayFocus(),w=weekAreas();
  const ok=allAreasRank()&&f.mode==='extra'&&f.areas.some(a=>!w.includes(a)&&!(MAIN[S.profile.main]?.a||[]).includes(a))||w.length===Object.keys(AREAS).length;S.xp=x;S.trials=tr;S.today=td;save();home();return ok})()`)), 'rank A: daily focus fills in areas not yet trained this week');
ok((await ev(`(()=>{const h=S.history;S.history=[{date:today(),day:nextDay(),xp:0,minutes:30,items:[{slot:'push',id:'pushup',sets:[{done:true,reps:10,plan:10}]}]}];const a=fullWeeks();S.history=[{date:today(),day:nextDay(),xp:0,minutes:30,items:ALLA(10,10)}];const b=fullWeeks();S.history=h;return a===0&&b===1})()`)), 'a week counts as full only when every area was trained');
await ev(`scrollTo(0,300);document.querySelector('#rankBtn')?.click()||showRanks()`); await sleep(300);
{ const r = JSON.parse(await ev(`(()=>{const d=document.querySelector('dialog.ranks'),ov=getComputedStyle(d).overflowY;const fixed=getComputedStyle(document.body).position==='fixed';d.scrollTop=9999;const inner=d.scrollTop>0;d.querySelector('#rkClose').click();return JSON.stringify({ov,fit:d.getBoundingClientRect().height<=innerHeight,fixed,inner,back:getComputedStyle(document.body).position!=='fixed'})})()`));
  ok(r.ov === 'auto' && r.fit && r.fixed && r.inner && r.back, 'rank popup scrolls inside itself, the page behind is frozen, and released on close ' + JSON.stringify(r)); }
ok(errors.length === 0, 'no JS errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
ws.close(); process.exit(0);
