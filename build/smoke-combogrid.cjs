const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

//2026.10.30 by codex, Exercise source and both Lite artifacts without rebuilding unrelated bundles.
const baseUrl = process.env.FABUI_TEST_URL || 'http://127.0.0.1:4173';
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const modes = process.argv.includes('--source') ? ['source'] : ['source', 'lite', 'lite-min'];
for (const page of ['combogrid', 'combogrid-cell-editor']) {
  for (const mode of modes) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fabui-combogrid-'));
    try {
      const result = spawnSync(chrome, [
        '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
        '--user-data-dir=' + profile, '--window-size=1100,800',
        '--virtual-time-budget=10000', '--dump-dom',
        baseUrl + '/test/' + page + '.html?mode=' + mode
      ], { encoding: 'utf8', timeout: 45000, maxBuffer: 8 * 1024 * 1024 });
      if (result.error) throw result.error;
      const match = result.stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/);
      if (!match) throw new Error(mode + ': browser result missing; ' + result.stderr.slice(-1000));
      const report = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
      if (!report.passed) throw new Error(JSON.stringify(report, null, 2));
      console.log(page + ' ' + mode + ': ' + report.checks.length + ' browser checks passed');
    } finally {
      fs.rmSync(profile, { recursive: true, force: true });
    }
  }
}
