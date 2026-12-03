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

$codex = Get-Command codex -ErrorAction SilentlyContinue
if (-not $codex) { throw 'Codex CLI was not found. Install Codex and sign in before continuing.' }

if ($sourcePath -ne $targetPath) {
  New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
  Get-ChildItem -LiteralPath $sourcePath -Force |
    Where-Object { $_.Name -ne '.git' -and $_.Name -ne 'local' } |
    Copy-Item -Destination $targetPath -Recurse -Force
  Write-Host "Program copied to: $targetPath"
}

& $node.Source (Join-Path $targetPath 'setup.mjs')
