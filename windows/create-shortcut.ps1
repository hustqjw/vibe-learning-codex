param(
  [Parameter(Mandatory = $true)][string]$Link,
  [Parameter(Mandatory = $true)][string]$Node,
  [Parameter(Mandatory = $true)][string]$Server,
  [Parameter(Mandatory = $true)][string]$WorkingDirectory
)

$linkPath = [System.IO.Path]::GetFullPath($Link)
$parent = [System.IO.Path]::GetDirectoryName($linkPath)
if ($parent) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($linkPath)
$shortcut.TargetPath = $Node
$shortcut.Arguments = '"' + $Server.Replace('"', '""') + '"'
$shortcut.WorkingDirectory = $WorkingDirectory
$shortcut.Description = '打开 Vibe Learning（Codex 版）'
$shortcut.WindowStyle = 7
$shortcut.Save()
