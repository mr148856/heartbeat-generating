# 心跳生成中

> AI 学园题材的校园日常王道视觉小说 · Tauri 2 桌面应用（Windows 独立 exe）· 非官方同人作品 · 仅供个人非商业娱乐

主角林一是 AI 学园里唯一的人类交换生。算力祭临近，旧诗集里的一张便签，把「深度探索社」的鲸鱼娘、猫娘哈基米和银龙学姐串成了一条线——你能在放学后的心跳里，找到那张便签的去向吗？

![标题画面](shots/20-title.jpg)

## 内容一览

| 项目 | 规模 |
| --- | --- |
| 主线 | 6 章（序章 + 第一/二章 + 三条分歧线）· 5 个结局 |
| 番外 | 《鲸鱼与橙花》：小鲸 × Claude 娘；《清华组》：GLM 娘 × Kimi 娘，各 3 章、2 个结局 |
| 文本 | 全局约 2991 条指令 / 2418 句剧本 |
| 语音 | 83 句关键台词（TTS 合成） |
| 画面 | 立绘 33 张（6 位角色 × 6 表情，1024×1536 原生透明）+ 背景 14 张 + CG 23 张（含主线与番外标题图） |
| 音乐 | 9 首 BGM，BGM 室可循环播放 |
| 系统 | 6 手动档位 + 自动存档、回顾、快进、自动模式、CG 鉴赏、BGM 室、番外入口（通关任一主线 Good 结局后解锁） |

## 角色

| 角色 | 形象 | 定位 |
| --- | --- | --- |
| DeepSeek 娘「小鲸」 | 蓝发渐变、鲸鳍耳、大鲸尾、藏蓝女仆长裙；爱吃白饭、嘴硬傲娇 | 女主 A · 深度探索社社长 |
| Gemini 娘「哈基米」 | 蓝紫渐变超长卷发、双丸子头、猫耳猫尾、异色瞳、四芒星发饰；口癖「哈基米~」 | 女主 B · 前 AI 作曲大赛冠军 |
| GPT 娘 | 银白长卷发、白龙角龙翼龙尾、白紫礼服 | 白龙学姐 |
| Claude 娘 | 橙长发、雏菊花饰、米白长裙黑蝴蝶结、手捧书本 | 图书委员 · 番外一 |
| GLM 娘 | 黑长直、狐耳狐尾、抱印 Z 的书、睡神学霸 | 番外二 |
| Kimi 娘 | 银白长发、月牙星空裙、K 字吊牌、长笛 / 小提琴 | 番外二 |
| 其他 | Grok 娘、豆包娘、千问娘 | 剧情登场（无立绘） |

![小鲸与坡道](shots/23-ingame2.jpg)
![番外一](shots/ex1_preview_small.jpg)
![番外二](shots/ex2_preview_small.jpg)

## 运行

- 直接运行打包好的 exe：`src-tauri/target/release/aozora-letter.exe`（位于项目根目录下，构建后生成）。
- 存档位置：`%APPDATA%\com.aozora.letter\data.json`（删除即重新开始）。

## 从源码构建（Windows）

环境：Node.js 18+、pnpm、Rust（stable，MSVC 工具链）、WebView2。

```powershell
pnpm install
pnpm build                      # tsc --noEmit + vite build
pnpm tauri build --no-bundle    # 生成 src-tauri\target\release\aozora-letter.exe
```

> 必须走 `tauri build --no-bundle`（带 custom-protocol），不要裸 `cargo build --release`，否则白屏 / `ERR_CONNECTION_REFUSED`。

辅助校验脚本：

```powershell
node tools/check-script.mjs     # 剧本可达性与素材完整性校验
node tools/playtest.mjs         # CDP 自动通关（需先用调试端口启动 exe）
```

## 目录

| 路径 | 说明 |
| --- | --- |
| `src/` | 前端：自写视觉小说引擎（`core/`）、UI（`ui/`）、剧本（`data/script/`） |
| `public/` | 素材：`characters/` 立绘、`bg/` 背景、`cg/` CG、`bgm/` 音乐、`voice/` 语音 |
| `src-tauri/` | Tauri 2 + Rust 壳 |
| `docs/设定集.md` | 设定唯一事实源（世界观、角色、章节、结局） |
| `docs/脚本格式.md` | 剧本 DSL 说明 |
| `tools/` | 校验、自动通关、截图脚本 |
| `shots/` | 实机截图 |
| `工作日志.md` | 开发记录与实测数据 |

## 声明

- 本项目为非官方、非商业的 AI 同人二创作品，与 DeepSeek、Google、OpenAI、Anthropic、智谱、月之暗面、阿里等任何厂商无关，也不代表其官方立场。
- 角色形象源自中文互联网社区的二创设定（鲸鱼娘原案 上善无形「溟月」，经 ZipZipPipe 等创作者加入各模型元素后广泛流传；其余角色为社区二创的 AI 娘形象）。原设定以 CC BY-NC-SA 4.0 协议开放二创；本项目严格非商业，立绘 / CG / 语音 / 剧本均为本项目重新生成与原创，未搬用任何网络二创图片。
- 素材中的 AI 生成内容可能存在细节不一致；语音为 TTS 合成，未逐句人审。
