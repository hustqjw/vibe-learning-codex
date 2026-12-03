---
name: vibe-learning
description: 打开、安装、更新或排查 Windows 上的 Vibe Learning Codex 版；也用于用户说“我想用 Vibe Learning 学某个主题”。
---

# Vibe Learning

这个 skill 所在文件夹通常是 `%USERPROFILE%\.agents\skills\vibe-learning`，同时也是程序目录。使用中文和用户交流。

## 打开

运行：

```powershell
$vl = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.agents\skills\vibe-learning'
node (Join-Path $vl 'serve.mjs')
```

服务会在后台启动，并在浏览器打开 `http://127.0.0.1:4178/`。如果本 skill 不在默认目录，把 `$vl` 改成实际目录。

## 用户想学某个主题

先打开服务。服务可用后，向 `http://127.0.0.1:4178/api/new` 发送带 `q` 字段的 JSON，并设置 `Origin: http://127.0.0.1:4178`。拿到 `slug` 后，在浏览器打开：

```text
http://127.0.0.1:4178/<slug>/?ask=<URL 编码后的原问题>
```

## 怎么用

- 首页输入一个想学的主题并按回车。
- 选中没看懂的文字，点“问 Codex”。
- 点回答右上角的复述图标，用自己的话讲一遍。
- 学习记录保存在 `%USERPROFILE%\.vibe-learning\`。

## 更新

在程序目录运行：

```powershell
powershell -ExecutionPolicy Bypass -File (Join-Path $vl 'install.ps1')
```

## 排查

- 首页打不开：运行 `node (Join-Path $vl 'serve.mjs')`，查看 `%USERPROFILE%\.vibe-learning\server.log`。
- 找不到 Codex：确认 Codex Desktop 或 Codex CLI 已安装。Windows 安装器会自动查找桌面版内置的 `codex.exe`，不要求它在 PATH 中。
- 没有登录：运行 `codex login status`；未登录时运行 `codex` 完成登录。
- 网络错误：先确认终端里的 Codex 能正常回答，再检查代理或防火墙。
- 用量到上限：等待额度恢复后重试。

## 卸载

先运行 `node (Join-Path $vl 'serve.mjs') stop`。删除程序目录及“Vibe Learning”桌面、开始菜单快捷方式。学习记录目录要不要删除必须先问用户。

## 修改程序

在程序目录开始工作前先读 `AGENTS.md`，改动后运行 `npm test`。
