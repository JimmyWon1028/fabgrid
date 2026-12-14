//2026.12.14 by codex, Compare Grid behavior and timings without rebuilding or modifying release files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { cpus, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const golden = join(root, 'test/grid-baseline.json');
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const themes = 'default bootstrap cupertino material material-blue material-teal metro metro-blue metro-gray metro-green metro-orange metro-red black dark-hive pepper-grinder sunny mono'.split(' ');
const capture = process.argv[2] === '--capture';
assert(process.argv.length === (capture ? 3 : 2), 'Usage: node scripts/grid-baseline.mjs [--capture]');
const prior = capture ? null : JSON.parse(await readFile(golden, 'utf8'));
const report = {
  environment: { node: process.version, os: process.platform, arch: process.arch, cpu: cpus()[0].model },
  scenarios: {}, metrics: {}, searchFocus: {}
};

function median(rows) {
  const result = {};
  for (const key of Object.keys(rows[0])) {
    const values = rows.map(row => row[key]).sort((a, b) => a - b);
    assert(values.every(Number.isFinite), key);
    result[key] = Number(values[Math.floor(values.length / 2)].toFixed(2));
  }
  return result;
}

const runs = Array.from({ length: 5 }, () => JSON.parse(execFileSync(process.execPath,
  ['scripts/benchmark-grid.mjs'], { cwd: root, encoding: 'utf8' })));
report.metrics.node = median(runs.map(r => ({ ...r.medianMs, renderedCellUpperBound: r.virtualization.renderedCellUpperBound })));
for (const [key, limit] of Object.entries(runs[0].thresholds)) {
  assert(report.metrics.node[key] <= limit, key + ' exceeds ' + limit);
}
console.log('Node', report.metrics.node);

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.gif': 'image/gif' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/') {
    res.setHeader('Content-Type', 'text/html');
    return res.end('<!doctype html><meta charset="utf-8"><body id="baseline"></body>');
  }
  const type = types[extname(path)];
  if (type && /^\/(src|dist|test|demo\/js)\//.test(path)) {
    try {
      const data = await readFile(join(root, path));
      return res.writeHead(200, { 'Content-Type': type }).end(data);
    } catch {}
  }
  res.writeHead(404).end();
});

//2026.12.14 by codex, Use a private DevTools pipe and a fresh browser profile for each run.
function connect(child) {
  let id = 0;
  let buffer = '';
  const pending = new Map();
  child.stdio[4].setEncoding('utf8').on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const request = pending.get(message.id);
      if (!request) continue;
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  });
  child.once('exit', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(new Error('Chrome stopped'));
    }
  });
  return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const key = ++id;
    const timer = setTimeout(() => reject(new Error('Timeout: ' + method)), 30000);
    pending.set(key, { resolve, reject, timer });
    child.stdio[3].write(JSON.stringify({ id: key, method, params, sessionId }) + '\0');
  });
}

async function browser(send, origin) {
  report.environment.browser = (await send('Browser.getVersion')).product;
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 850, deviceScaleFactor: 1, mobile: false });

  async function evaluate(expression) {
    const { result, exceptionDetails } = await call('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }

  async function open(path) {
    const url = origin + path;
    await call('Page.navigate', { url });
    for (let i = 0; i < 300; i++) {
      await delay(50);
      const status = await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'
        && (document.body.id === 'baseline' || window.autoRowHeightReport ||
        (document.querySelector('#result')?.dataset.complete === 'true' && JSON.parse(document.querySelector('#result').textContent)))`);
      if (status) return status;
    }
    throw new Error('Timeout loading ' + url);
  }

  async function memory() {
    await call('HeapProfiler.collectGarbage');
    const { usedSize } = await call('Runtime.getHeapUsage');
    const { nodes, jsEventListeners } = await call('Memory.getDOMCounters');
    return { heapKiB: Math.round(usedSize / 1024), nodes, jsEventListeners };
  }

  const failed = [];
  let members;
  for (const mode of ['source', 'full', 'lite']) {
    console.log('Checking', mode);
    await open('/?mode=' + mode);
    await evaluate(`import('/test/grid-baseline.mjs').then(m => { window.suite = m; return m.init('${mode}'); })`);
    const { x, y, searchFocus } = await evaluate('suite.beginBehavior()');
    report.searchFocus[mode] = searchFocus;
    if (searchFocus.started && !searchFocus.editing) {
      console.warn(mode + ': startEditing returned true but editing ended while leaving search input.');
    }
    for (const type of ['mousePressed', 'mouseReleased']) {
      await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    const contract = await evaluate('suite.stability(' + JSON.stringify(themes) + ')');
    if (mode === 'source') report.contract = contract;
    else assert.deepEqual(contract, report.contract, mode + ' differs from source');
    await evaluate('suite.cycles(5)');
    const before = await memory();
    await evaluate('suite.cycles(30)');
    const after = await memory();
    const timings = [];
    for (let i = 0; i < 3; i++) {
      const sample = await evaluate('suite.measure()');
      assert(sample.peakCells > 0 && sample.peakCells <= runs[0].thresholds.renderedCellUpperBound,
        mode + ' rendered ' + sample.peakCells + ' cells');
      timings.push(sample);
    }
    report.metrics[mode] = { ...median(timings), heapDeltaKiB: after.heapKiB - before.heapKiB,
      nodesDelta: after.nodes - before.nodes, listenersDelta: after.jsEventListeners - before.jsEventListeners };
    console.log(mode, report.metrics[mode]);
    const audit = await evaluate('suite.audit()');
    if (mode === 'source') {
      members = audit.members;
      assert.deepEqual(audit.staleFocus, [], 'Stale requests moved focus in source');
    } else {
      assert.deepEqual(audit.members, members, mode + ' Grid prototype differs from source');
    }
    if (audit.staleFocus.length) console.warn(mode, 'Stale focus cases', audit.staleFocus);
    console.log(mode, 'Grid prototype members', audit.members.length);
  }
  for (const name of ['right-frozen', 'auto-row-heights', 'search-clear', 'performance-smoke']) {
    const result = await open('/test/grid-' + name + '.html');
    if (!result.passed) {
      failed.push(name);
      console.error(name, result.checks?.length, result.error || result);
      continue;
    }
    report.scenarios[name] = result.checks ? {
      count: result.checks.length,
      sha256: createHash('sha256').update(JSON.stringify(result.checks)).digest('hex')
    } : true;
    if (name === 'performance-smoke') {
      report.metrics.edit = { repeatedEditMoveAverageMs: result.repeatedEditMoveAverageMs,
        repeatedEditMoveMaxMs: result.repeatedEditMoveMaxMs, rapidScrollMaxHandlerMs: result.rapidScrollMaxHandlerMs };
    }
    console.log(name, result.checks?.length || 'passed');
  }

  assert.deepEqual(failed, [], 'Browser scenarios failed: ' + failed.join(', '));
}

const profile = await mkdtemp(join(tmpdir(), 'fabgrid-baseline-'));
let child;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  child = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-extensions',
    '--disable-background-timer-throttling', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  await once(child, 'spawn');
  await browser(connect(child), 'http://127.0.0.1:' + server.address().port);
} finally {
  if (child?.pid && child.exitCode === null && !child.signalCode) {
    const stopped = once(child, 'exit');
    child.kill();
    await stopped;
  }
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}

if (prior) {
  assert.deepEqual(report.scenarios, prior.scenarios);
  assert.deepEqual(report.contract, prior.contract);
  if (JSON.stringify(prior.searchFocus) !== JSON.stringify(report.searchFocus)) {
    console.warn('Search focus behavior changed. Review separately.', report.searchFocus);
  }
  if (JSON.stringify(prior.environment) !== JSON.stringify(report.environment)) {
    console.warn('Environment changed. Timing and memory results may not be comparable.');
  }
  const comparison = [];
  for (const [mode, metrics] of Object.entries(report.metrics)) {
    for (const [metric, value] of Object.entries(metrics)) {
      const baseline = prior.metrics[mode][metric];
      assert(Number.isFinite(baseline) && Number.isFinite(value), mode + '.' + metric);
      comparison.push({ mode, metric, baseline, value, delta: Number((value - baseline).toFixed(2)) });
    }
  }
  console.table(comparison);
  console.log('Behavior and style snapshots match. Review performance deltas separately.');
} else {
  await writeFile(golden, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log('Created', golden);
}
