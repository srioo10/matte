// A headless Chromium for the tests, over its own debugging socket. No packages.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const root = path.join(os.homedir(), '.cache/ms-playwright'), found = process.env.CHROME || fs.existsSync(root) && fs.readdirSync(root).filter(d => d.startsWith('chromium-')).sort().map(d => path.join(root, d, 'chrome-linux64/chrome')).filter(f => fs.existsSync(f)).at(-1) || ['google-chrome', 'chromium', 'chrome'].flatMap(n => process.env.PATH.split(':').map(d => path.join(d, n))).find(f => fs.existsSync(f));
/** The CSS file that wait_for_pick talks about. */
export const finished = told => fs.readFileSync(/CSS is in (.+\.css)$/m.exec(told)[1], 'utf8');
export async function browser() {
  if (!found) return null; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'matte-chrome-')), p = spawn('nice', ['-n', '19', found, '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--no-sandbox', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = await new Promise((ok, no) => { let t = ''; p.stderr.on('data', d => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); p.on('exit', () => no(new Error('no browser: ' + t.slice(-300)))); }), sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
  process.on('exit', () => { p.kill('SIGKILL'); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }); for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) if (!process.listenerCount(s)) process.on(s, () => process.exit(1));      // a stopped test takes its browser with it
  let n = 0; const waiting = new Map(), errors = []; sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = waiting.get(m.id) || []; waiting.delete(m.id); m.error ? no?.(new Error(m.error.message)) : ok?.(m.result); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const call = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++n, [ok, no]); sock.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const page = async (url, width = 1280, height = 900) => {
    const { targetId } = await call('Target.createTarget', { url: 'about:blank' }), { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true }), go = (m, a) => call(m, a, sessionId); await go('Runtime.enable'); await go('Page.enable'); await go('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await go('Page.navigate', { url });
    const run = async js => { const r = await go('Runtime.evaluate', { expression: `(async()=>{${js}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (js, ms = 40000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { const v = await run(`return ${js}`); if (v) return v; } catch { /* the page is still loading */ } await new Promise(r => setTimeout(r, 80)); } throw new Error('waited too long for ' + js); };
    const key = async (key, code = key, windowsVirtualKeyCode = { Tab: 9, ArrowLeft: 37, ArrowRight: 39 }[key]) => { for (const type of ['rawKeyDown', 'keyUp']) await go('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode }); };
    return { run, until, key, shot: async f => fs.writeFileSync(f, Buffer.from((await go('Page.captureScreenshot', { format: 'png' })).data, 'base64')), close: () => call('Target.closeTarget', { targetId }) };
  };
  return { page, errors, close: async () => { p.removeAllListeners('exit'); p.kill(); await new Promise(r => p.on('exit', r)); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
}
