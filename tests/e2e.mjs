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
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 896, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8899/' }); await sleep(1500);
await ev(`localStorage.clear(); location.reload()`); await sleep(1500);
const click = t => ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}); if(!b) return 'missing '+${JSON.stringify(t)}; b.click(); return 'ok'})()`);
await snap('setup');
// Beginner at home with no equipment, 3 days, 30 min, knees hurt.
for (const a of ['General fitness', 'Home, no equipment', '3 days', '30 minutes', 'None yet', 'Fewer than 10', 'Under 20 seconds']) ok((await click(a)) === 'ok', 'setup: ' + a);
ok((await click('Knees')) === 'ok', 'setup: Knees'); ok((await click('Next')) === 'ok', 'setup: Next'); ok((await click('No')) === 'ok', 'setup: health No');
await sleep(300); await snap('home');
const home = await ev(`document.body.innerText`);
ok(/Level 1/.test(home) && /Start quest/.test(home), 'home shows Level 1 and the quest');
ok(/Incline push-up/.test(home) && /Sit-to-stand/.test(home), 'beginner gets incline push-ups and sit-to-stand');
ok(!/Jumping jack|Split squat|Burpee/.test(home), 'knee-unsafe exercises left out');
// Quest 1: hit the top of the range on every set.
await click('Start quest'); await sleep(300); await snap('quest');
const fillAll = v => ev(`(()=>{document.querySelectorAll('input[data-f=reps]').forEach(i=>{i.value=${v};i.dispatchEvent(new Event('change'))});return 'ok'})()`);
const logAll = () => ev(`(async()=>{for(let k=0;k<40;k++){const b=[...document.querySelectorAll('[data-done]')].find(b=>b.textContent==='Log'); if(!b) break; b.click(); await new Promise(r=>setTimeout(r,50)); const sk=document.getElementById('skip'); if(sk) sk.click();} return document.querySelectorAll('.set.done').length})()`);
await fillAll(12); const n1 = await logAll(); ok(n1 > 0, `logged ${n1} sets`);
await snap('logged'); await click('Finish quest'); await sleep(300); await snap('done');
const done = await ev(`document.body.innerText`);
ok(/Quest complete/.test(done) && /XP/.test(done), 'quest complete screen with XP');
ok(/Level up: Incline push-up becomes Knee push-up/.test(done), 'push-ups move up a rung after hitting the top');
const st = await ev(`JSON.stringify((({xp,level,rot,history})=>({xp,level,rot,n:history.length}))(JSON.parse(localStorage.getItem('levelup.v1'))))`);
console.log('state', st);
// Quest 2 and 3: miss the bottom of the range twice: should step back.
for (let q = 0; q < 2; q++) { await click('Done'); await sleep(200); await click('Start quest'); await sleep(200); await fillAll(2); await logAll(); await click('Finish quest'); await sleep(200); }
const after = await ev(`document.body.innerText`); ok(/too hard twice/.test(after), 'two misses step an exercise back');
await click('Done'); await sleep(200);
// Test day appears after 28 days.
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('levelup.v1')); s.lastTest='2026-11-01'; localStorage.setItem('levelup.v1',JSON.stringify(s)); location.reload()})()`); await sleep(1200);
ok(/Test day/.test(await ev(`document.body.innerText`)), 'test day shows after 28 days'); await snap('test-due');
await click('Start test'); await sleep(200); await fillAll(9); await logAll(); await click('Finish quest'); await sleep(200);
ok(/\+200 XP/.test(await ev(`document.body.innerText`)), 'test day gives 200 XP');
await click('Done'); await sleep(200); await click('History'); await sleep(200); await snap('history');
ok((await ev(`document.querySelectorAll('.card').length`)) >= 4, 'history lists the sessions');
await click('Back'); await sleep(200); await click('Settings'); await sleep(200); await snap('settings');
ok(/Save backup/.test(await ev(`document.body.innerText`)), 'settings has backup');
// Draft survives a reload mid-quest.
await click('Back'); await sleep(200); await click('Start quest'); await sleep(200); await fillAll(7); await ev(`document.querySelector('[data-done]').click()`); await sleep(200); await ev(`document.getElementById('skip')&&document.getElementById('skip').click()`);
await ev(`location.reload()`); await sleep(1500);
ok(/Finish quest/.test(await ev(`document.body.innerText`)) && (await ev(`document.querySelectorAll('.set.done').length`)) === 1, 'unfinished quest resumes after reload');
ok(errors.length === 0, 'no JS errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
ws.close(); process.exit(0);
