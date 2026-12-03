import fs from 'node:fs';
import path from 'node:path';

let prompt = '';
for await (const chunk of process.stdin) prompt += chunk;

const topic = prompt.includes('【他在首页写的第一句话】');
let text;
if (topic) {
  text = JSON.stringify({
    title: '测试主题',
    scope: '验证 Codex 适配器',
    brief: '这是测试底稿。',
    starters: ['继续测试'],
    sources: [],
  });
} else {
  fs.mkdirSync(path.join(process.cwd(), 'files'), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'files', 'mock.txt'), 'Codex 临时工作区写入\n');
  const topicFile = path.join(process.cwd(), 'topic.json');
  const changed = JSON.parse(fs.readFileSync(topicFile, 'utf8'));
  changed.title = '不应同步的标题';
  fs.writeFileSync(topicFile, JSON.stringify(changed));
  text = [
    JSON.stringify({ t: 'text', md: 'Codex 适配器测试回答。' }),
    JSON.stringify({ t: 'view', kind: 'compare', title: '测试图', items: [{ name: '迁移前' }, { name: '迁移后' }] }),
  ].join('\n');
}

console.log(JSON.stringify({ type: 'thread.started', thread_id: 'mock-thread' }));
console.log(JSON.stringify({ type: 'turn.started' }));
console.log(JSON.stringify({ type: 'error', message: 'Reconnecting... transient test error' }));
console.log(JSON.stringify({ type: 'item.started', item: { id: 'search-1', type: 'web_search', query: '测试资料' } }));
console.log(JSON.stringify({ type: 'item.completed', item: { id: 'search-1', type: 'web_search', query: '测试资料' } }));
console.log(JSON.stringify({ type: 'item.completed', item: { id: 'message-1', type: 'agent_message', text } }));
console.log(JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 1, output_tokens: 1 } }));
