// test/startup.test.js — no database at start-up must mean exit 1.
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');

test('an unreachable database stops the service with exit 1', () => {
  const run = spawnSync(process.execPath, ['tools/server.js'], {
    // nothing listens on port 1, so the connection is refused at once
    env: { ...process.env, PORT: '0', DB_URL: 'postgres://u:p@127.0.0.1:1/db' },
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.strictEqual(run.status, 1);
  assert.match(run.stderr, /cannot reach the database/);
});
