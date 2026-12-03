import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-learning-test-'));
const port = 4200 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  VIBE_LEARNING_HOME: data,
  VIBE_LEARNING_PORT: String(port),
  VIBE_LEARNING_CODEX_COMMAND: process.execPath,
  VIBE_LEARNING_CODEX_PREFIX_ARGS: JSON.stringify([path.join(here, 'test', 'mock-codex.mjs')]),
};
const server = spawn(process.execPath, [path.join(here, 'serve.mjs'), 'run'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
let logs = '';
server.stdout.on('data', (b) => { logs += b; });
server.stderr.on('data', (b) => { logs += b; });

try {
  await waitFor(async () => (await fetch(base + '/__vl')).ok, 10000);
  const created = await fetch(base + '/api/new', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ q: '测试 Codex 迁移' }),
  });
  assert.equal(created.status, 200);
  const { slug } = await created.json();
  assert.match(slug, /^[A-Za-z0-9_-]+$/);

  await waitFor(async () => {
    const r = await fetch(`${base}/${slug}/api/topic`);
    const body = await r.json();
    return body.topic?.preparing !== true && body.topic?.title === '测试主题';
  }, 10000);

  const answer = await fetch(`${base}/${slug}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ turns: [{ role: 'user', content: '请回答测试问题' }] }),
  });
  assert.equal(answer.status, 200);
  const lines = (await answer.text()).trim().split('\n').map((line) => JSON.parse(line));
  assert.ok(lines.some((line) => line.status?.includes('测试资料')));
  assert.ok(lines.some((line) => line.delta?.includes('Codex 适配器测试回答')));
  assert.equal(lines.at(-1).done, true);
  assert.equal(lines.at(-1).model, 'Codex');

  const topic = JSON.parse(fs.readFileSync(path.join(data, slug, 'topic.json'), 'utf8'));
  assert.equal(topic.title, '测试主题', '临时工作区对 topic.json 的改动不应同步');
  assert.equal(fs.readFileSync(path.join(data, slug, 'files', 'mock.txt'), 'utf8'), 'Codex 临时工作区写入\n');
  console.log('✓ Windows/Codex 适配器集成测试通过');
} finally {
  server.kill();
  await new Promise((resolve) => server.once('close', resolve));
  fs.rmSync(data, { recursive: true, force: true });
}

async function waitFor(fn, timeout) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await fn()) return; } catch { /* 继续等 */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('等待超时\n' + logs);
}
