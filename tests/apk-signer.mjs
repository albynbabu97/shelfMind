import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const digest = 'ab'.repeat(32);
const legacy = `Signer #1 certificate SHA-256 digest: ${digest}`;
const modern = `V2 Signer: certificate SHA-256 digest: ${digest}`;
const other = modern.replace(digest, 'cd'.repeat(32));

function check(input) {
  return spawnSync('awk', ['-v', `expected=${digest}`, '-f', 'scripts/check-signer.awk'], { input }).status;
}

test('accepts numbered and Build Tools 37 certificate labels', () => {
  for (const input of [legacy, modern, modern + '\n' + modern.replace('V2', 'V3')]) {
    assert.equal(check(input), 0);
  }
});

test('rejects missing, malformed, unexpected and mixed certificates', () => {
  for (const input of ['', modern.slice(0, -1), modern.replace('certificate', 'public key'), other, legacy + '\n' + other]) {
    assert.equal(check(input), 1);
  }
});
