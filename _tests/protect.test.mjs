import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encryptText, decryptText } from '../assets/js/protect.mjs';

const legacy = (await readFile(new URL('./fixtures/legacy-ciphertext.txt', import.meta.url), 'utf8')).trim();
const token = '[2daf0d58ed6eae36445b375cdb5e6520]';

test('authenticated encryption preserves Unicode, whitespace, and math with fresh randomness', async () => {
  const text = '  안녕하세요 🌊\nMath: \\(x^2 + y^2\\)\n';
  const encrypted = await encryptText(text, '비밀번호 🔑');
  assert.match(encrypted, /^v1:/);
  assert.equal(await decryptText(encrypted, '비밀번호 🔑'), text);
  assert.notEqual(await encryptText(text, '비밀번호 🔑'), encrypted);
});

test('wrong passwords and changes to salt, IV, ciphertext, or tag fail authentication', async () => {
  const encrypted = await encryptText('Amount: 1000 USD. Integrity must cover the whole message.', 'test');
  await assert.rejects(decryptText(encrypted, 'wrong'));
  const original = Buffer.from(encrypted.slice(3), 'base64');
  for (const offset of [0, 16, 28, original.length - 1]) {
    const changed = Buffer.from(original);
    changed[offset] ^= 8;
    await assert.rejects(decryptText(`v1:${changed.toString('base64')}`, 'test'));
  }
});

test('the actual legacy post remains readable and the migrated post preserves every character', async () => {
  const text = await decryptText(legacy, 'test', token);
  assert.match(text, /test article of password protection/);
  assert.match(text, /\\\(/);
  const current = await readFile(new URL('../_posts/2026-02-19-encrypt-test.md', import.meta.url), 'utf8');
  const encrypted = current.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '').trim();
  assert.match(encrypted, /^v1:/);
  assert.equal(await decryptText(encrypted, 'test'), text);
  await assert.rejects(decryptText(legacy, 'wrong', token));
  await assert.rejects(decryptText(legacy, 'test', 'incorrect marker'));
  await assert.rejects(decryptText(legacy, 'test'));
});

test('blank or oversized inputs and malformed envelopes are rejected', async () => {
  for (const text of ['', ' \n\t']) await assert.rejects(encryptText(text, 'test'), /both plaintext and password/);
  await assert.rejects(encryptText('message', ''), /both plaintext and password/);
  await assert.rejects(encryptText('message', 'x'.repeat(1025)), /1024/);
  await assert.rejects(encryptText('x'.repeat(1024 * 1024 + 1), 'test'), /1 MiB/);
  await assert.rejects(encryptText('가'.repeat(350000), 'test'), /1 MiB/);
  const shortLegacy = Buffer.alloc(47).toString('base64');
  const badBlockLength = Buffer.alloc(49).toString('base64');
  for (const invalid of ['', 'v2:AAAA', 'v1:AA==', 'v1:AB==', 'not base64',
    `v1:${'A'.repeat(1400000)}`, shortLegacy, badBlockLength, `${legacy}\n`, `v1:${legacy.slice(0, -1)}`]) {
    await assert.rejects(decryptText(invalid, 'test', token));
  }
});
