#!/usr/bin/env node
// 安装后的本机设置：检查 Codex、创建快捷方式、启动服务并打开首页。
// 测试环境变量：VIBE_LEARNING_APP_DIR、VIBE_LEARNING_DESKTOP、VIBE_LEARNING_NO_OPEN。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NAME = 'Vibe Learning';
const DATA = process.env.VIBE_LEARNING_HOME || process.env.VISUAL_LEARNING_HOME || path.join(os.homedir(), '.vibe-learning');
const PORT = Number(process.env.VIBE_LEARNING_PORT || process.env.VISUAL_LEARNING_PORT) || 4178;
const notes = [];

const codex = findCodex();
if (!codex) {
  console.error('找不到 Codex CLI（codex 命令）。先安装 Codex、运行 codex 登录，再重试。');
  process.exit(1);
}
try {
  execFileSync(codex, ['login', 'status'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 });
} catch {
  notes.push('Codex 还没有登录：在终端运行 codex，照提示登录一次，再打开 Vibe Learning。');
}

fs.mkdirSync(DATA, { recursive: true });
if (process.platform === 'win32') setupWindows();
else if (process.platform === 'darwin') setupMac();
else notes.push('当前系统不会自动创建桌面图标；以后运行 node serve.mjs 即可打开。');

let up = false;
if (!process.env.VIBE_LEARNING_NO_OPEN) {
  try {
    execFileSync(process.execPath, [path.join(HERE, 'serve.mjs')], { stdio: 'inherit', timeout: 20000 });
    for (let i = 0; i < 60 && !up; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { up = (await (await fetch(`http://127.0.0.1:${PORT}/__vl`, { signal: AbortSignal.timeout(500) })).json()).app === 'vibe-learning'; } catch { /* 还没起来 */ }
    }
  } catch { /* 下面统一提示 */ }
  if (!up) notes.push(`首页没能自动打开。运行 node "${path.join(HERE, 'serve.mjs')}" 试试；日志在 ${path.join(DATA, 'server.log')}。`);
}

console.log(`
✓ Vibe Learning（Codex 版）装好了。${up ? '浏览器里已经打开了首页。' : ''}

以后怎么打开
  · Windows：点桌面或开始菜单里的「${NAME}」
  · 也可以运行 node "${path.join(HERE, 'serve.mjs')}"
  · 在 Codex 里说「打开 Vibe Learning」

怎么用
  1. 在首页写一句想学的东西，按回车。AI 会讲解并画图。
  2. 哪一段没看懂，选中它点「问 Codex」。
  3. 想检查自己懂没懂，点回答右上角的复述图标。

要知道的
  · 用的是你自己的 Codex 登录和额度。
  · 学习记录只存在这台电脑上（${DATA.replace(os.homedir(), '~')}）。
  · Codex 在临时工作区运行；只有 files/ 里的补充资料会同步回学习项目。
${notes.length ? '\n还要注意\n' + notes.map((n) => '  · ' + n).join('\n') + '\n' : ''}`);

function findCodex() {
  if (process.env.VIBE_LEARNING_CODEX_COMMAND) return process.env.VIBE_LEARNING_CODEX_COMMAND;
  try {
    if (process.platform === 'win32') return execFileSync('where.exe', ['codex'], { encoding: 'utf8' }).split(/\r?\n/).find(Boolean)?.trim() || '';
    return execFileSync('/bin/sh', ['-c', 'command -v codex'], { encoding: 'utf8' }).trim();
  } catch { return ''; }
}

function setupWindows() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const appDir = process.env.VIBE_LEARNING_APP_DIR || path.join(localAppData, 'Programs', NAME);
  const desktop = process.env.VIBE_LEARNING_DESKTOP || path.join(os.homedir(), 'Desktop');
  const startMenu = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  fs.mkdirSync(appDir, { recursive: true });
  const script = path.join(HERE, 'windows', 'create-shortcut.ps1');
  const links = [path.join(appDir, NAME + '.lnk'), path.join(desktop, NAME + '.lnk')];
  if (!process.env.VIBE_LEARNING_APP_DIR && !process.env.VIBE_LEARNING_DESKTOP) links.push(path.join(startMenu, NAME + '.lnk'));
  for (const link of links) {
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Link', link, '-Node', process.execPath, '-Server', path.join(HERE, 'serve.mjs'), '-WorkingDirectory', HERE], { stdio: 'ignore' });
      console.log(`放好了快捷方式：${link}`);
    } catch { notes.push(`快捷方式没能创建：${link}`); }
  }
}

function setupMac() {
  const appDir = process.env.VIBE_LEARNING_APP_DIR || (writable('/Applications') ? '/Applications' : path.join(os.homedir(), 'Applications'));
  const desktop = process.env.VIBE_LEARNING_DESKTOP || path.join(os.homedir(), 'Desktop');
  fs.mkdirSync(appDir, { recursive: true });
  execFileSync(process.execPath, [path.join(HERE, 'mac', 'make-app.mjs'), appDir], { stdio: 'inherit' });
  const app = path.join(appDir, NAME + '.app');
  const link = path.join(desktop, NAME);
  try {
    if (fs.lstatSync(link).isSymbolicLink()) fs.unlinkSync(link);
  } catch { /* 没有 */ }
  try { if (!fs.existsSync(link)) fs.symlinkSync(app, link); } catch { notes.push('桌面快捷方式没能创建。'); }
}

function writable(dir) {
  try { fs.accessSync(dir, fs.constants.W_OK); return true; } catch { return false; }
}
