import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dist = path.join(root, 'dist');
const candidates = [process.env.CHROMIUM_PATH, '/repl/tools/bin/chromium', 'chromium'].filter(Boolean);
let executable = '';
for (const candidate of candidates) {
  try {
    await access(candidate);
    executable = candidate;
    break;
  } catch {}
}
if (!executable) {
  console.log('Browser smoke test skipped: Chromium is unavailable. See the manual checklist in README.md.');
  process.exit(0);
}

const profile = await mkdtemp(path.join(os.tmpdir(), 'alexandria-curve-chrome-'));
const child = spawn(executable, [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--allow-file-access-from-files',
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  'about:blank',
], { stdio: 'ignore' });

function failIfStopped() {
  if (child.exitCode !== null) throw new Error(`Chromium exited with code ${child.exitCode}.`);
}
async function waitForPort() {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let attempt = 0; attempt < 100; attempt += 1) {
    failIfStopped();
    try {
      const [port] = (await readFile(portFile, 'utf8')).split(/\r?\n/);
      if (port) return Number(port);
    } catch {}
    await delay(100);
  }
  throw new Error('Chromium did not publish a DevTools port.');
}
async function waitForTarget(port) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find(target => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page;
    } catch {}
    await delay(100);
  }
  throw new Error('Could not connect to the Chromium page target.');
}

let socket;
try {
  const port = await waitForPort();
  const target = await waitForTarget(port);
  socket = new WebSocket(target.webSocketDebuggerUrl);
  const pending = new Map();
  const browserErrors = [];
  let nextId = 0;
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.text);
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      browserErrors.push(message.params.entry.text);
    }
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`Chromium command timed out: ${method}`));
      }
    }, 10000).unref();
  });
  await command('Page.enable');
  await command('Runtime.enable');
  await command('Log.enable');

  const pages = (await import('node:fs/promises')).readdir(dist);
  for (const file of (await pages).filter(name => name.endsWith('.html')).sort()) {
    browserErrors.length = 0;
    const filePath = path.join(dist, file);
    await command('Page.navigate', { url: `file://${filePath}` });
    let state;
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const ready = await command('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
      if (ready.result.value === 'complete') {
        state = await command('Runtime.evaluate', {
          expression: `(() => {
            const canvas = document.getElementById('plot');
            const ctx = canvas.getContext('2d');
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            let drawn = 0;
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) drawn++;
            const trace = document.getElementById('trace-range');
            const before = document.getElementById('trace-value').textContent;
            trace.value = '0.71';
            trace.dispatchEvent(new Event('input', { bubbles: true }));
            const after = document.getElementById('trace-value').textContent;
            const control = document.querySelector('#controls input[type="range"]');
            const controlBefore = document.getElementById('metrics').innerText;
            control.value = control.max;
            control.dispatchEvent(new Event('input', { bubbles: true }));
            return {
              title: document.title,
              canvasWidth: canvas.width,
              canvasHeight: canvas.height,
              drawnPixels: drawn,
              traceUpdated: before !== after,
              controlUpdated: controlBefore !== document.getElementById('metrics').innerText,
              playVisible: getComputedStyle(document.getElementById('play-button')).display !== 'none',
              curvatureVisible: getComputedStyle(document.getElementById('curvature-plot')).display !== 'none',
              sourceItems: document.querySelectorAll('#source-list li').length
            };
          })()`,
          returnByValue: true,
          awaitPromise: true,
        });
        break;
      }
      await delay(100);
    }
    const result = state?.result?.value;
    assert.ok(result, `${file}: page did not finish loading`);
    assert.ok(result.canvasWidth > 0 && result.canvasHeight > 0, `${file}: canvas has no dimensions`);
    assert.ok(result.drawnPixels > 0, `${file}: canvas remained empty`);
    assert.equal(result.traceUpdated, true, `${file}: trace slider did not update its readout`);
    assert.equal(result.controlUpdated, true, `${file}: parameter slider did not update its readout`);
    assert.equal(result.playVisible, file.endsWith('-cycloid.html'), `${file}: cycloid play control visibility is wrong`);
    assert.equal(result.curvatureVisible, file.endsWith('-clothoid.html'), `${file}: curvature plot visibility is wrong`);
    assert.ok(result.sourceItems >= 2, `${file}: source passages did not render`);
    assert.deepEqual(browserErrors, [], `${file}: browser console errors`);
    await command('Runtime.evaluate', { expression: 'document.getElementById("trace-range").focus()' });
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
    const keyboardValue = await command('Runtime.evaluate', {
      expression: 'document.getElementById("trace-range").value',
      returnByValue: true,
    });
    assert.notEqual(keyboardValue.result.value, '0.71', `${file}: trace slider did not respond to keyboard input`);
    if (file.includes('bezier-curve')) {
      const beforePoint = await command('Runtime.evaluate', { expression: 'document.getElementById("point-0-x").value', returnByValue: true });
      await command('Runtime.evaluate', { expression: 'document.getElementById("point-0-x").focus()' });
      await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
      await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
      const afterPoint = await command('Runtime.evaluate', { expression: 'document.getElementById("point-0-x").value', returnByValue: true });
      assert.notEqual(afterPoint.result.value, beforePoint.result.value, `${file}: Bézier coordinate did not respond to keyboard input`);
    }
    if (file.endsWith('-cycloid.html')) {
      await command('Runtime.evaluate', { expression: 'document.getElementById("play-button").click()' });
      const playing = await command('Runtime.evaluate', {
        expression: 'document.getElementById("play-button").getAttribute("aria-pressed")',
        returnByValue: true,
      });
      assert.equal(playing.result.value, 'true', 'cycloid: play button did not start the animation');
      await delay(120);
      await command('Runtime.evaluate', { expression: 'document.getElementById("play-button").click()' });
      const paused = await command('Runtime.evaluate', {
        expression: 'document.getElementById("play-button").getAttribute("aria-pressed")',
        returnByValue: true,
      });
      assert.equal(paused.result.value, 'false', 'cycloid: pause button did not stop the animation');
      await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await command('Runtime.evaluate', { expression: 'document.getElementById("play-button").click()' });
      const reduced = await command('Runtime.evaluate', {
        expression: '({pressed: document.getElementById("play-button").getAttribute("aria-pressed"), message: document.getElementById("status").textContent})',
        returnByValue: true,
      });
      assert.equal(reduced.result.value.pressed, 'false', 'cycloid: animation ran with reduced motion enabled');
      assert.match(reduced.result.value.message, /Reduced motion is enabled/);
      await command('Emulation.setEmulatedMedia', { features: [] });
    }
    await command('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
    const mobile = await command('Runtime.evaluate', {
      expression: '({width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth})',
      returnByValue: true,
    });
    assert.ok(mobile.result.value.scrollWidth <= mobile.result.value.width, `${file}: horizontal overflow at 360 px`);
    await command('Emulation.clearDeviceMetricsOverride');
    console.log(`Browser OK ${file}: painted canvas, responsive at 360 px, controls work, ${result.sourceItems} source quotes`);
  }
} finally {
  if (socket) socket.close();
  child.kill('SIGTERM');
  await new Promise(resolve => {
    if (child.exitCode !== null) return resolve();
    child.once('exit', resolve);
    setTimeout(() => { child.kill('SIGKILL'); resolve(); }, 2000).unref();
  });
  await rm(profile, { recursive: true, force: true });
}
