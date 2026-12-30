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
ok(/Incline push-up/.test(home) && /Sit-to-stand/.test(home), 'beginner gets incline push-ups and sit-to-stand');
ok(!/Jumping jack|Split squat|Burpee|High knees/.test(home), 'knee-unsafe exercises left out');
ok(/Crunch/.test(home) && /Fast march/.test(home), 'belly-fat focus mixes abs and cardio into the quest');
ok((await ev(`document.querySelectorAll('svg.thumb[data-fig]').length`)) >= 4, 'quest shows an animated figure per exercise');
ok((await ev(`['abs','cardio','legs'].every(a=>document.querySelector('[data-area='+a+']').classList.contains('on'))`)), "today's focus: main focus plus the extra area");
ok(/about \d+ kcal/.test(home) && /Warm-up/.test(home) && /Cool-down/.test(home), 'quest shows calories, warm-up and cool-down');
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
ok(/First quest/.test(d1), 'first workout unlocks an achievement');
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
ok(/Abs \+ Cardio \+ Legs/.test(fo) && /Crunch/.test(fo) && !/Incline push-up/.test(fo), '"Only these" builds a focus-only workout');
await click('Mixed in'); await sleep(200);
// Three weeks on target: the app offers more days or time.
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1'));const d=new Date();for(let w=1;w<=3;w++)for(let k=0;k<3;k++){const x=new Date(d);x.setDate(x.getDate()-7*w-k+((x.getDay()+6)%7?0:0));s.history.push({date:x.toISOString().slice(0,10),day:'full',items:[],xp:0,minutes:30,kcal:150})}localStorage.setItem('levelup.v1',JSON.stringify(s));location.reload()})()`); await sleep(1200);
ok(/Ready for more\?/.test(await ev(`document.body.innerText`)), 'after 3 weeks on target the app offers more');
await click('+1 day a week'); await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).profile.days`)) === 4 && !/Ready for more/.test(await ev(`document.body.innerText`)), 'one tap adds a training day');
await click('Progress'); await sleep(300); await snap('progress');
const pr = await ev(`document.body.innerText`);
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
await ev(`document.querySelector('[data-style=anime]').click()`); await sleep(200);
ok((await ev(`JSON.parse(localStorage.getItem('levelup.v1')).style`)) === 'anime' && (await ev(`document.querySelector('[data-style=anime]').classList.contains('on')`)), 'anime voice style can be picked');
// Leaving mid-workout keeps your place.
await click('Back'); await sleep(200); await click('Start workout'); await sleep(200);
await ev(`(async()=>{window.SPEED=400;for(let k=0;k<50&&!document.getElementById('done');k++)await new Promise(r=>setTimeout(r,60));document.getElementById('done').click()})()`); await sleep(200);
await ev(`location.reload()`); await sleep(1500);
ok(/Set 2 of|Rest/.test(await ev(`document.body.innerText`)), 'reload mid-workout resumes at the right step');
ok(errors.length === 0, 'no JS errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
ws.close(); process.exit(0);
