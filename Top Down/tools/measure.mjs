// Goes round every track and prints what the picture is like: how bright it is on average, how much of it is burnt
// out to full brightness, and how long a frame takes to draw. Run it before and after any change to light, glow or
// detail, and compare. LIGHT.md says what a track should reach.
//
//   npm run measure                       every track, in a browser window you can watch
//   npm run measure -- sushi garden       only these tracks
//   npm run measure -- --hidden           no window: brightness is right, frame times are not to be trusted
//   npm run measure -- --json out.json    also save every number
//   npm run measure -- --shots folder     also save pictures: four places round each lap, and the most burnt-out frame
//   npm run measure -- --expose           also work out the exposure each track needs (for `exposure` in its look)
//   npm run measure -- --points 24 --level 0     places measured round the lap, and the detail level (0 is the best)
//   npm run measure -- sushi --at 9.4,40 --shots folder     only these places on the lap (the place a table gave), with a picture of each
//   npm run measure -- --try "g.bloom.strength = 0.2"     try a change first: any line of code, g is window.__game
//
// It needs Chrome or Edge. Set CHROME_PATH if it is somewhere unusual.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { MAPS, byLevel } from '../src/maps/index.js';
import { BRIGHT, GLARE, BURNT } from '../src/light.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (name) => args.includes(`--${name}`);
const value = (name, or) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : or; };
const named = args.filter((a, i) => !a.startsWith('--') && !['--json', '--shots', '--points', '--level', '--try', '--at'].includes(args[i - 1]));
const hidden = flag('hidden'), points = +value('points', 24), level = +value('level', 0), shots = value('shots'), json = value('json'), trial = value('try', '');
const at = value('at', '').split(',').filter(Boolean).map(Number);
const tracks = byLevel(MAPS.filter((m) => m.data)).filter((m) => !named.length || named.includes(m.id));
if (!tracks.length) { console.error(`No such track. They are: ${MAPS.filter((m) => m.data).map((m) => m.id).join(', ')}`); process.exit(1); }

// Where --expose aims: a track already inside the wanted range is left alone, one outside it is brought just inside,
// so tracks keep their own mood.
const want = `(mean, mood) => { const [lo, hi] = ${JSON.stringify(BRIGHT)}[mood]; return Math.min(hi - 5, Math.max(lo + 5, mean)); }`;

function browser() {
  const P = process.env, list = [P.CHROME_PATH,
    `${P.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`, `${P['ProgramFiles(x86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${P.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    `${P['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`, `${P.ProgramFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const found = list.find((p) => p && fs.existsSync(p)); if (!found) throw new Error('Chrome or Edge was not found. Set CHROME_PATH to the program.');
  return found;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, secs, test) { for (const t = Date.now(); Date.now() - t < secs * 1000; await wait(250)) { const v = await test(); if (v) return v; } throw new Error(`Gave up waiting for ${what}`); }

// The part that runs inside the game's page. Each place is set up, drawn and read back in one go, so the game's own
// frames cannot move anything in between.
async function probe(o) {
  const g = window.__game, R = g.renderer, gl = R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const px = new Uint8Array(W * H * 4), one = new Uint8Array(4), pause = () => new Promise((r) => setTimeout(r));
  if (o.trial) new Function('g', o.trial)(g); // --try: a change to try out, without touching a file
  if (g.state === 'menu') g.begin(); g.race.laps = 99; // never the last lap, when some tracks change their light, and never the finish
  for (let k = 0; k < 400; k++) g.advance(0.016); // past the countdown
  const total = g.T.u[g.T.n - 1];
  const place = (u, settle = 20) => { g.jump(u); for (let j = 0; j < settle; j++) g.advance(0.016); R.shadowMap.needsUpdate = true; g.draw(); };
  // [average brightness 0 to 255, % of the picture that is burnt out, % that is a strong colour]. Burnt out: two or
  // more of red, green and blue are at full strength, so it has gone to white or to a flat yellow, pink or pale blue
  // and its colour and detail are lost. One alone at full strength is only a strong colour, like a red toadstool.
  const read = () => {
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let sum = 0, hot = 0, strong = 0, n = 0;
    for (let i = 0; i < px.length; i += 16) { const r = px[i], G = px[i + 1], b = px[i + 2], full = (r >= 252) + (G >= 252) + (b >= 252); sum += 0.2126 * r + 0.7152 * G + 0.0722 * b; if (full) { strong++; if (full > 1) hot++; } n++; }
    return [sum / n, (100 * hot) / n, (100 * strong) / n];
  };
  // Glare: % of the picture brighter than a flame should ever be, taken from the picture as it is before the camera's
  // exposure, where 1 is white paper in full light. It is what catches a sign or a lamp that is far too bright.
  // The numbers there are 16-bit floats, and for those a bigger number has a bigger bit pattern, so they compare as they are.
  const C = g.composer, raw = C ? new Uint16Array(C.renderTarget1.width * C.renderTarget1.height * 4) : null, bits = (v) => { const e = Math.floor(Math.log2(v)); return ((e + 15) << 10) | Math.round((v / 2 ** e - 1) * 1024); }, over = bits(o.glare);
  const glare = () => {
    if (!C) return undefined; let most = 0;
    for (const rt of [C.renderTarget1, C.renderTarget2]) { // one of the two holds the picture before exposure; the other is never this bright
      R.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, raw); let hot = 0, n = 0;
      for (let i = 0; i < raw.length; i += 16) { const r = raw[i], G = raw[i + 1], b = raw[i + 2]; if ((r > over && r < 0x7c00) || (G > over && G < 0x7c00) || (b > over && b < 0x7c00)) hot++; n++; }
      most = Math.max(most, (100 * hot) / n);
    }
    return most;
  };
  const time = (n = 12) => { // milliseconds to draw a frame, the graphics card made to finish each one
    g.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const t = performance.now();
    for (let k = 0; k < n; k++) { R.shadowMap.needsUpdate = true; g.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); } return (performance.now() - t) / n;
  };
  const info = gl.getExtension('WEBGL_debug_renderer_info'), out = { id: g.T.map.id, size: [W, H], level: g.level, exposure: R.toneMappingExposure, mood: g.look?.mood || 'sun', card: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', rows: [] };
  window.__shots = {}; let worst = [-1, 0];
  const places = o.at.length ? o.at : Array.from({ length: o.points }, (_, k) => (total * (k + 0.5)) / o.points);
  for (let k = 0; k < places.length; k++) {
    const u = places[k]; place(u); const [mean, hot, strong] = read(), gl2 = glare(), row = { u: +u.toFixed(1), mean: +mean.toFixed(1), glare: gl2 === undefined ? undefined : +gl2.toFixed(2), burnt: +hot.toFixed(2), strong: +strong.toFixed(2), calls: g.stats.calls, tris: g.stats.tris };
    if (o.shots && (o.at.length || k % Math.max(1, Math.round(o.points / 4)) === 0)) window.__shots[o.at.length ? `at${u}` : `${k}`] = R.domElement.toDataURL('image/jpeg', 0.9);
    if ((gl2 ?? hot) > worst[0]) worst = [gl2 ?? hot, u];
    if (k % 4 === 0) { row.ms = +time().toFixed(2); const t = performance.now(); for (let j = 0; j < 30; j++) g.advance(1 / 60); row.sim = +((performance.now() - t) / 30).toFixed(2); }
    out.rows.push(row); await pause();
  }
  if (o.shots) { place(worst[1]); window.__shots.glare = R.domElement.toDataURL('image/jpeg', 0.9); }
  if (o.expose) { // the exposure that brings the lap's average to `want`, found by trying it
    const lap = (e) => { R.toneMappingExposure = e; let s = 0; for (const u of places) { place(u, 6); s += read()[0]; } return s / places.length; };
    const was = R.toneMappingExposure; let e = 1, avg = lap(1); const first = avg, want = o.want(first, out.mood);
    for (let pass = 0; pass < 5 && Math.abs(avg - want) > 1.5; pass++) { e = Math.min(1.8, Math.max(0.55, e * Math.pow(want / avg, 1.2))); avg = lap(e); await pause(); }
    out.expose = { at1: +first.toFixed(1), want: +want.toFixed(1), exposure: +e.toFixed(2), gives: +avg.toFixed(1) }; R.toneMappingExposure = was;
  }
  return out;
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-'));
let chrome = null, server = null;
async function stop() { try { chrome?.kill(); } catch { /* already gone */ } await server?.close().catch(() => {}); for (let k = 0; k < 20; k++) { try { fs.rmSync(profile, { recursive: true, force: true }); break; } catch { await wait(250); } } }
process.on('SIGINT', () => stop().then(() => process.exit(130)));

async function main() {
  server = await createServer({ root, cacheDir: path.join(root, 'node_modules/.vite-measure'), logLevel: 'error', clearScreen: false, server: { host: '127.0.0.1', port: 5230, fs: { strict: false } } });
  await server.listen(); const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  chrome = spawn(browser(), [`--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--force_high_performance_gpu', '--window-size=1920,1080', '--window-position=0,0', ...(hidden ? ['--headless=new'] : []), 'about:blank'], { stdio: 'ignore' });
  const port = await until('the browser', 30, () => { try { return +fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { return 0; } });
  const page = await until('a page', 15, async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'));
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(), errors = [], thrown = []; let next = 0;
  await new Promise((ok, no) => { ws.addEventListener('open', ok); ws.addEventListener('error', () => no(new Error('Could not talk to the browser'))); });
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data), w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') { errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); thrown.push(errors.at(-1)); }
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')); }); // a shader that will not build says so here
  const send = (method, params = {}) => new Promise((ok, no) => { const id = ++next; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  if (shots) fs.mkdirSync(shots, { recursive: true });

  const all = [], pad = (s, n) => String(s).padEnd(n), num = (v, n, d = 0) => (v === undefined ? '' : v.toFixed(d)).padStart(n);
  console.log(`\n${pad('track', 11)}mood  bright   low-high   glare  worst   burnt   frame  worst    sim   draws    tris   ${flag('expose') ? 'exposure         ' : ''}verdict`);
  for (const m of tracks) try {
    errors.length = thrown.length = 0; await send('Page.navigate', { url: `${base}?map=${m.id}&level=${level}&auto` });
    await until(`${m.id} to load`, 240, async () => { const ok = await run('!!(window.__game && window.__game.ready)').catch(() => false); if (!ok && thrown.length) throw new Error(`${m.id} would not start: ${thrown[0]}`); return ok; });
    const r = await run(`(${probe})({ points: ${points}, at: ${JSON.stringify(at)}, shots: ${!!shots}, glare: ${GLARE[0]}, expose: ${flag('expose')}, want: ${want}, trial: ${JSON.stringify(trial)} })`);
    if (shots) for (const k of await run('Object.keys(window.__shots)')) fs.writeFileSync(path.join(shots, `${m.id}-${k}.jpg`), Buffer.from((await run(`window.__shots[${JSON.stringify(k)}]`)).split(',')[1], 'base64'));
    const means = r.rows.map((q) => q.mean), burnt = r.rows.map((q) => q.burnt), ms = r.rows.filter((q) => q.ms).map((q) => q.ms).sort((a, b) => a - b), sims = r.rows.filter((q) => q.sim).map((q) => q.sim);
    const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length, [lo, hi] = BRIGHT[r.mood], worst = r.rows.reduce((a, b) => (b.burnt > a.burnt ? b : a)), glary = r.rows.reduce((a, b) => ((b.glare ?? 0) > (a.glare ?? 0) ? b : a));
    r.mean = avg(means); r.range = [Math.min(...means), Math.max(...means)]; r.glare = avg(r.rows.map((q) => q.glare ?? 0)); r.glareWorst = glary.glare ?? 0; r.glareAt = glary.u; r.burnt = avg(burnt); r.worst = worst.burnt; r.worstAt = worst.u; r.strong = avg(r.rows.map((q) => q.strong)); r.ms = ms[ms.length >> 1]; r.msWorst = ms.at(-1); r.sim = avg(sims);
    r.calls = Math.max(...r.rows.map((q) => q.calls)); r.tris = Math.max(...r.rows.map((q) => q.tris)); r.errors = [...errors];
    r.verdict = [r.mean < lo && 'too dark', r.mean > hi && 'too bright', r.glareWorst > GLARE[1] && `glare at ${glary.u}`, r.worst > BURNT && `burnt out at ${worst.u}`, errors.length && `${errors.length} errors`].filter(Boolean).join(', ') || 'ok';
    console.log(`${pad(m.id, 11)}${pad(r.mood, 6)}${num(r.mean, 6)}  ${num(r.range[0], 4)}-${pad(r.range[1].toFixed(0), 4)}  ${num(r.glare, 6, 2)} ${num(r.glareWorst, 6, 2)}  ${num(r.worst, 6, 2)}  ${num(r.ms, 6, 1)} ${num(r.msWorst, 6, 1)} ${num(r.sim, 6, 1)}  ${num(r.calls, 6)} ${num(r.tris / 1e6, 6, 2)}M   ${flag('expose') ? pad(`${r.expose.exposure} (${r.expose.at1.toFixed(0)} to ${r.expose.gives.toFixed(0)})`, 17) : ''}${r.verdict}`);
    for (const e of new Set(errors)) console.log(`  ! ${String(e).split('\n').slice(0, 6).join('\n    ')}`);
    all.push(r);
  } catch (e) { console.log(`${pad(m.id, 11)}failed: ${e.message.split('\n')[0]}`); process.exitCode = 1; } // one broken track does not lose the rest
  const card = all[0]?.card || '';
  console.log(`\nbright: average brightness of the picture round a lap, 0 to 255. Wanted: ${Object.entries(BRIGHT).map(([k, v]) => `${v.join(' to ')} (${k})`).join(', ')}.`);
  console.log(`glare: % of the picture more than ${GLARE[0]} times as bright as white paper in full light, which is brighter than anything should be. Lap average and worst frame. Wanted: under ${GLARE[1]} in every frame.`);
  console.log(`burnt: % of the worst frame burnt out to white or a flat pale colour. Wanted: under ${BURNT}.`);
  console.log(`frame, sim: milliseconds to draw a frame (middle and worst place) and to move the race on by one. 16.7 is 60 a second, 6.9 is 144.`);
  console.log(`Drawn at ${all[0]?.size.join(' x ')}, detail level ${level}, on ${card}.`);
  if (hidden || /SwiftShader|Basic Render/i.test(card)) console.log('Frame times here are not the real thing: run without --hidden, on the graphics card, with nothing else busy.');
  if (json) fs.writeFileSync(json, JSON.stringify({ when: new Date().toISOString(), level, hidden, card, tracks: all }, null, 1));
  ws.close();
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(stop);
