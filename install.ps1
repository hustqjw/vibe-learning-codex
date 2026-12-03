[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$userProfile = [Environment]::GetFolderPath('UserProfile')
$source = if ($env:VIBE_LEARNING_SOURCE) { $env:VIBE_LEARNING_SOURCE } else { $PSScriptRoot }
$target = if ($env:VIBE_LEARNING_DIR) { $env:VIBE_LEARNING_DIR } else { Join-Path $userProfile '.agents\skills\vibe-learning' }
$sourcePath = [System.IO.Path]::GetFullPath($source).TrimEnd('\')
$targetPath = [System.IO.Path]::GetFullPath($target).TrimEnd('\')

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js 18 or newer is required. Install it from https://nodejs.org/.' }
$nodeMajor = [int](& $node.Source -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) { throw "Node.js 18 or newer is required; found major version $nodeMajor." }

$codexCommand = Get-Command codex -ErrorAction SilentlyContinue
$codex = if ($codexCommand) { $codexCommand.Source } else { $null }
if (-not $codex) {
  $codex = Get-AppxPackage -Name 'OpenAI.Codex*' -ErrorAction SilentlyContinue |
    Sort-Object Version -Descending |
    ForEach-Object { Join-Path $_.InstallLocation 'app\resources\codex.exe' } |
    Where-Object { Test-Path -LiteralPath $_ } |
    Select-Object -First 1
}
if (-not $codex) { throw 'Codex was not found. Install Codex Desktop or Codex CLI and sign in before continuing.' }
$env:VIBE_LEARNING_CODEX_COMMAND = $codex

if ($sourcePath -ne $targetPath) {
  New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
  Get-ChildItem -LiteralPath $sourcePath -Force |
    Where-Object { $_.Name -ne '.git' -and $_.Name -ne 'local' } |
    Copy-Item -Destination $targetPath -Recurse -Force
  Write-Host "Program copied to: $targetPath"
}

& $node.Source (Join-Path $targetPath 'setup.mjs')
