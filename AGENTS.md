# Vibe Learning：给维护它的 AI 看

新开一个会话，先读这一页：产品是什么、怎么运转、改东西要守的规矩。Codex 会自动读到它。给人看的说明在 `README.md`；页面和回答为什么是现在这样，在 `docs/design.md`。

**本机如果有 `local/` 文件夹**（不进 git），里面是维护者自己的笔记，先读 `local/NOTES.md`，它补充、也优先于这一页。

学习者用中文，回复也用中文，用大白话，少用缩写和行话。

## 一分钟了解

一个在自己电脑上运行的学习小产品。学习者在首页写一句想学的，AI 回答，每个回答配一张 AI 自己画的图（SVG），帮他在脑子里搭起模型；讲的是有先后的事，这张图分几页亮出来，边讲边画：每页出一个变化，讲它的话就画在图里、挨着它（`answer-spec.md`「一步步翻」）。回答里哪段没懂，选中它接着问，问答挂在旁边的备注里，备注还能展开成整页；左边的目录、顶上的地图记着一路是怎么问下来的。想检查自己懂没懂，点白框右上角的图标开一页复述，用自己的话讲，AI 把他讲的模型画出来、和正确的对比、改正；改好的图可以收进首页的「思维模型」。

```
浏览器里的页面  ⇄  serve.mjs（本机服务，127.0.0.1:4178）  ⇄  codex exec（学习者自己的 Codex 登录和额度）
                         │
                  ~/.vibe-learning/<项目>/：topic.json、data/qa/<id>.json、files/
```

- **装**：Windows 上运行 `install.ps1`，把程序放到 `~/.agents/skills/vibe-learning/`，再由 `setup.mjs` 检查 Codex、创建桌面和开始菜单快捷方式、打开首页。
- **打开**：点「Vibe Learning」快捷方式，或者运行 `node serve.mjs`。服务没开就先在后台启动，再打开 `http://127.0.0.1:4178/`。
- **开新项目**：首页写一句话 → `POST /api/new` 建好 `<项目>/topic.json`（带 `preparing`）→ 页面跳到 `/<项目>/?ask=<原话>`，自己开始回答这句话。同时服务在后台（`prepareTopic`）照 `topic-spec.md` 让 AI 起标题、写底稿、找资料、想几个接着问的问题，写回 `topic.json`；页面发现它变了，不刷新就换上新标题。
- **提问**：`template.html` 的 `buildPrompt()` 拼好材料并发到 `api/ask`，服务用 `codex exec --json --ephemeral`。回答仍是一行一个 JSON（文字块、图块）。Codex CLI 通常把最终文字放在完整的 `agent_message` 事件中，因此不保证逐 token 到达。
- **AI 能碰什么**：能用 Codex 网页搜索；shell、用户技能、规则和 MCP 被禁用。Codex 在临时工作区运行，只有 `files/` 的变化会同步回真实项目，别的临时改动全部丢弃。
- **页面自己更新**：开着的页面每两秒问一次 `api/rev`。`template.html`、`home.html`、`answer-spec.md` 改了就刷新；`topic.json` 变了就重新取项目信息。

## Codex 适配

`serve.mjs` 的 `startAgent()` 调用 `codex exec`。输入从 stdin 传入，JSONL 事件转换为 `onStatus` 和 `onDelta`。不要去掉临时工作区和“只同步 files/”的边界；这是防止模型改动学习历史的主要保护。适配器测试在 `test.mjs` 和 `test/mock-codex.mjs`。

## 文件

| 文件 | 用途 |
|---|---|
| `SKILL.md` | Codex skill：打开、我想学 X、更新、排错、卸载 |
| `install.ps1` | Windows 安装和更新：复制到 `~/.agents/skills/vibe-learning/`，运行 `setup.mjs` |
| `setup.mjs` | 检查 Codex、创建 Windows 快捷方式、打开首页 |
| `codex-path.mjs` | 查找 PATH 中的 Codex CLI；Windows 上也查找 Codex Desktop 的 AppX 内置 `codex.exe` |
| `serve.mjs` | 本机服务，也是命令行：`node serve.mjs` 打开首页，`node serve.mjs <项目>` 打开某个项目，`stop` 关掉，`run` 前台运行。首页、开新项目（后台开题）、学习页、存取问答、提问都在这里 |
| `render.mjs` | 现场把 `topic.json` 和回答格式填进 `template.html`；首页的项目列表；检查一个项目的数据格式 |
| `template.html` | 学习页，所有项目共用，不为某个项目改它。AI 画的 SVG 在这里清理（去掉脚本和外部资源、给 id 加前缀）后放进页面 |
| `home.html` | 首页：开新项目、学过的项目、收进来的思维模型 |
| `answer-spec.md` | 回答格式：页面上的 AI 每次都照它答 |
| `topic-spec.md` | 开题：新项目建好后，后台的 AI 照它起标题、写底稿、想接着问的问题 |
| `schema.md` | 数据目录、`topic.json`、`data/qa/` 的格式 |
| `check.mjs` | `node check.mjs <项目目录>`：查数据格式，再用无头 Chrome 打开学习页，宽屏、中等窗口、大屏、手机各一次，把各项交互都点一遍 |
| `e2e.mjs` | `node e2e.mjs <服务地址> <一句话> <截图目录>`：用 Chrome 调试协议按真实时间走一遍「首页写一句话 → 跳进新项目 → 等回答写完」，会真的花一次回答的额度 |
| `mac/make-app.mjs` | 保留的 macOS 启动器；当前分支的主要安装目标是 Windows |
| `windows/create-shortcut.ps1` | Windows 上创建桌面、开始菜单快捷方式 |
| `test.mjs` | 不消耗额度的 Codex JSONL、临时工作区和 files/ 同步集成测试 |
| `mac/icon.svg`、`mac/icon.icns` | 应用的图标。改了 `icon.svg`，用无头 Chrome 截成 1024 的透明 PNG，`sips` 缩成各个尺寸，`iconutil` 生成 `icon.icns`。图里不要自带阴影，系统会加 |
| `vendor/` | 页面用的开源库（marked、DOMPurify、KaTeX），服务从 `/_vendor/` 发给页面，不从 CDN 取 |
| `docs/design.md` | 设计记录 |
| `docs/learning-science.md` | 设计背后的研究证据 |
| `docs/images/` | `README.md` 里的截图 |

服务固定在 `127.0.0.1:4178`（`VIBE_LEARNING_PORT` 可改），数据目录 `~/.vibe-learning/`（`VIBE_LEARNING_HOME` 可改），见 `schema.md`。`serve.mjs`、`render.mjs` 改过以后再运行 `node serve.mjs`，会自动重启服务；`template.html`、`home.html`、`answer-spec.md` 改了不用重启，开着的页面两秒内自己刷新。

## 改东西

- 对页面有意见，改 `template.html`；要改回答格式，改 `answer-spec.md`；改了数据结构，同时改 `schema.md`。改完对每个项目跑 `check.mjs`，有新交互就在 `check.mjs` 里加一项检查，并确认改之前的版本过不了这项检查。
- 想要的是少。加功能前先问学习者；页面上不放操作说明类的文字。`docs/design.md` 里记着试过、去掉了的东西。
- 回答格式和发给 AI 的材料里，不写要不要读文件、要不要上网查，让它自己安排。
- 改了 `serve.mjs` 或 `render.mjs`，服务又正开着（`curl.exe --noproxy "*" 127.0.0.1:4178/__vl` 有回应、`code` 和现在的文件对不上），改完运行 `node serve.mjs`；它发现代码变了会自己重启。页面会自己刷新，服务不会。
- 只在本地提交 git，推送前问学习者。提交说明、代码注释、文档会公开，不写学习者个人的事和他的原话。
- 定下来的设计决定，写进 `docs/design.md`，写清原因。

## 数据

- 学习者的问答和资料，不改不删，除非他要求。改数据前先看清 `data/qa/` 里有哪些文件、各是什么时候写的，他可能刚在页面上问过。
- 他对回答不满意（看不懂、太简略、太白话）：先找 `answer-spec.md` 里是哪一条让回答变成这样，改它。要重画已有的回答时，先把项目的 `data/` 和 `topic.json` 复制到数据目录下的 `_backup/<日期时间>-<项目>/`，再按新格式改写 `blocks`，问题和时间不动。
- 重画被备注引用过的回答：别的问答的 `anchor.text` 是在这个回答里选中的原文，页面靠它找位置。重画后要在新回答里挑对应的那一段，改掉 `anchor` 的 `text`、`start`、`end`，再用 `check.mjs` 确认备注还对得上。

## 测试

- 截图只看得到静态画面，滚动、溢出、图有没有画出来靠 `check.mjs`。`check.mjs` 会自动查找 Windows 上的 Chrome 或 Edge；也可以用 `CHROME` 环境变量指定浏览器路径。
- 要测真实的提问、开题，另起一个服务，用临时的数据目录和端口（PowerShell：`$env:VIBE_LEARNING_HOME='<临时目录>'; $env:VIBE_LEARNING_PORT='4188'; node serve.mjs run`），测完删掉，别动学习者真实的数据。关这个测试服务时保留同一端口并运行 `node serve.mjs stop`，不要按进程名批量结束：学习者自己的服务也是同一条命令，会被一起关掉。
- 测安装时把 `VIBE_LEARNING_SOURCE`、`VIBE_LEARNING_DIR`、`VIBE_LEARNING_HOME`、`VIBE_LEARNING_APP_DIR`、`VIBE_LEARNING_DESKTOP` 指向同一个临时根目录下的不同子目录，并设置 `VIBE_LEARNING_NO_OPEN=1`。
- 每次改 `serve.mjs` 的 Codex 适配器，至少运行 `npm test`。
