// Fails if scripts/hooks/pre-push or its test step is removed.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const HOOK = join(process.cwd(), 'scripts/hooks/pre-push');

// Runs the real hook with a fake npm on PATH.
function run(npmExit: number, npmOut: string) {
  const bin = mkdtempSync(join(tmpdir(), 'prepush-bin-'));
  const calls = join(bin, 'calls.txt');
  writeFileSync(join(bin, 'npm'), `#!/bin/sh\necho "npm $*" >> "${calls}"\necho "${npmOut}"\nexit ${npmExit}\n`);
  chmodSync(join(bin, 'npm'), 0o755);
  const r = spawnSync('bash', [HOOK], {
    input: 'refs/heads/x 1111 refs/heads/x 0000\n',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, PREPUSH_LOG_DIR: bin, VERIFY_SKIP: '' },
    encoding: 'utf8',
  });
  return { code: r.status, out: r.stdout + r.stderr, called: existsSync(calls) ? readFileSync(calls, 'utf8') : '' };
}

test('pre-push hook runs npm test and passes when green', () => {
  const r = run(0, 'ok 1 - fine');
  expect(r.code, r.out).toBe(0);
  expect(r.called).toMatch(/^npm test/);
});

test('pre-push hook blocks the push when the tests fail', () => {
  const r = run(1, 'not ok 1 - planted');
  expect(r.code, r.out).toBe(1);
  expect(r.out).toMatch(/BLOCKED[\s\S]*not ok 1 - planted/);
});
