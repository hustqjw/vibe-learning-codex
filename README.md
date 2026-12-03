# Vibe Learning · Windows + Codex

想学什么，写一句话。Codex 回答时会把概念、关系和规律画成一张图；有先后顺序的内容会分步骤展示。

这个分支在 Windows 上运行，使用你自己的 Codex 登录和额度。学习记录保存在本机。

本项目基于 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 迁移和改造，保留原项目的 MIT 许可证及版权声明。

![首页：写一句想学的](docs/images/home.png)

![一步步翻的图：每页出一个变化](docs/images/step.png)

![翻到最后，整张图连起来](docs/images/answer.png)

## 功能

- 每个回答包含文字和 AI 生成的图。
- 选中没看懂的文字，可以继续追问。
- 目录和地图保留学习路径。
- 可以用自己的话复述，再与正确模型比较。
- 数据保存在 `%USERPROFILE%\.vibe-learning\`。

## 准备

- Windows 10 或 Windows 11。
- Node.js 18 或更高版本。
- 已安装并登录的 Codex Desktop 或 Codex CLI。Windows 安装器会自动查找桌面版内置的 `codex.exe`，不要求它已经加入 PowerShell 的 `PATH`。

## 安装

在本仓库目录打开 PowerShell，运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

安装程序会把应用复制到 `%USERPROFILE%\.agents\skills\vibe-learning\`，创建桌面和开始菜单快捷方式，然后打开首页。不需要管理员权限。

如果只想从仓库运行：

```powershell
node .\serve.mjs
```

浏览器会打开 `http://127.0.0.1:4178/`。

## 使用

- 在首页输入想学的内容并按回车。
- 选中回答中的文字，点“问 Codex”继续追问。
- 鼠标移到回答上，点右上角的复述图标检查理解。
- 关闭服务：`node .\serve.mjs stop`。

## Codex 如何运行

```text
浏览器页面  ⇄  serve.mjs（127.0.0.1:4178）  ⇄  codex exec
                    │
             ~/.vibe-learning/<项目>/
```

每次调用都会创建一次性临时工作区，并使用 `codex exec --json --ephemeral`：

- 不加载用户技能、MCP、规则或项目配置。
- 禁用 shell 命令工具。
- 开题和回答可以使用 Codex 的网页搜索。
- 只有临时工作区 `files/` 中新增或更新的资料会同步回真实学习项目。
- `topic.json`、问答历史和其他项目文件不会从临时工作区同步回来。

Codex CLI 的 JSONL 接口通常在一个完整 `agent_message` 事件中给出回答，因此页面可能先显示“正在回答”，随后一次收到完整回答；网页仍会按回答中的步骤逐页展示图。

## 配置

- `VIBE_LEARNING_HOME`：学习记录目录。
- `VIBE_LEARNING_PORT`：本机服务端口，默认 `4178`。
- `VIBE_LEARNING_CODEX_MODEL`：可选的 Codex 模型覆盖；不设置时使用 Codex 默认模型。
- `VIBE_LEARNING_CODEX_COMMAND`：可选的 Codex 可执行文件路径。

## 测试

不消耗 Codex 额度的适配器测试：

```powershell
npm test
```

页面排版检查：

```powershell
node .\check.mjs <学习项目目录>
```

## 更新与卸载

- 更新：拉取或替换仓库文件后，重新运行 `install.ps1`；学习记录不会被覆盖。
- 卸载：先运行 `node serve.mjs stop`，删除 `%USERPROFILE%\.agents\skills\vibe-learning\` 以及桌面、开始菜单快捷方式。是否删除 `%USERPROFILE%\.vibe-learning\` 由你决定。

## 协议

[MIT](LICENSE)。页面使用的开源库及其协议见 [`vendor/`](vendor/README.md)。
