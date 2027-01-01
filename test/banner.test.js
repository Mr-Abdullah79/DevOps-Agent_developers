const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

function waitForReady(child, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in time')), timeoutMs);
    let out = '';
    child.stdout.on('data', (chunk) => {
      out += chunk.toString();
      for (const line of out.split('\n')) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.msg === 'listening' && typeof msg.port === 'number') {
            clearTimeout(timer);
            resolve(msg.port);
            return;
          }
        } catch {
          // ignore non-JSON lines
        }
      }
    });
    child.stderr.on('data', (chunk) => {
      out += chunk.toString();
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited early with code ${code}: ${out}`));
    });
  });
}

function get(port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: urlPath }, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

test('banner is HTML-escaped on /', async (t) => {
  const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-banner-'));
  fs.writeFileSync(path.join(siteDir, 'index.html'), '<h1>Home</h1>');

  const banner = `A & B <script> "q" 's'`;
  const child = spawn(process.execPath, ['tools/server.js'], {
    env: {
      ...process.env,
      PORT: '0',
      SITE_DIR: siteDir,
      BANNER: banner,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  t.after(() => {
    child.kill('SIGTERM');
    fs.rmSync(siteDir, { recursive: true, force: true });
  });

  const port = await waitForReady(child);
  const res = await get(port, '/');
  assert.equal(res.status, 200);
  assert.match(
    res.body,
    /<p><strong>A &amp; B &lt;script&gt; &quot;q&quot; &#39;s&#39;<\/strong><\/p>/
  );
});
