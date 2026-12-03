import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Codex Desktop for Windows bundles codex.exe inside its AppX package, but that
// directory is not necessarily present in a normal PowerShell session's PATH.
export function findCodex() {
  const configured = String(process.env.VIBE_LEARNING_CODEX_COMMAND || '').trim();
  if (configured) return configured;

  if (process.platform === 'win32') {
    const systemRoot = process.env.SystemRoot || 'C:\\Windows';
    const where = path.join(systemRoot, 'System32', 'where.exe');
    const fromPath = run(where, ['codex']).split(/\r?\n/).map((s) => s.trim()).find((p) => p && fs.existsSync(p));
    if (fromPath) return fromPath;

    const aliases = [
      path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Microsoft', 'WindowsApps', 'codex.exe'),
    ];
    const alias = aliases.find((p) => fs.existsSync(p));
    if (alias) return alias;

    const powershell = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = "Get-AppxPackage -Name 'OpenAI.Codex*' -ErrorAction SilentlyContinue | Sort-Object Version -Descending | ForEach-Object { Join-Path $_.InstallLocation 'app\\resources\\codex.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1";
    const bundled = run(fs.existsSync(powershell) ? powershell : 'powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script]).trim();
    if (bundled && fs.existsSync(bundled)) return bundled;
    return '';
  }

  return run('/bin/sh', ['-c', 'command -v codex']).trim();
}

function run(command, args) {
  try { return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }); }
  catch { return ''; }
}
