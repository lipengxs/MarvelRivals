# Tracker 与 Last Slot 交付说明

实现日期：2026-12-03。分支：`codex/tracker-last-slot`。代码为原生 HTML / CSS / ES modules，无生产依赖、账号、后端或构建步骤。

## 本地运行

```sh
node scripts/preview.mjs
```

- 游戏：<http://127.0.0.1:4173/play/last-slot/>
- Tracker：<http://127.0.0.1:4173/guides/rivals-tracker>
- 玩家统计：<http://127.0.0.1:4173/guides/marvel-rivals-player-stats>
- 比赛历史：<http://127.0.0.1:4173/guides/marvel-rivals-match-history>
- 第一教学题：<http://127.0.0.1:4173/play/last-slot/#challenge=learn-01&v=1>

HTTP 服务器只监听本机。线上仍使用现有静态托管方式；必须支持原有无扩展名攻略路由，以及目录入口 `/play/last-slot/`。服务器需要为 `.mjs` 返回 JavaScript MIME。

## 验证命令

```sh
node --test tests/*.test.mjs
node scripts/check-last-slot.mjs
git diff --check
```

自动化覆盖八英雄能力、非法动作、路径救援、破墙暴露、炮台遮挡、多射线免疫、第三回合结算、确定性重放、存档损坏 / 不可用、首次成绩、重试计数、UTC 排期、旧分享链接、分享回退，以及路由、元数据、资源、单次事件和发布范围。

19 题均有验证解：5 教学 + 14 每日；10 道每日题有不同通关操作序列。解法枚举使用生产规则模块，不以独立的简化模拟器代替。

浏览器验证记录见 [验收记录](tracker-last-slot-verification.md)。真实玩家 5–10 人试玩、生产 GA 收件和 GSC URL Inspection 需要在对应环境完成，不能用本地通过替代。

## Tracker 内容核验

已在 2026-12-03 通过普通浏览器核验：

| 项目 | 证据与边界 |
|---|---|
| Tracker.gg | 输入公共 UID `805451230` 后打开 wispr. 的资料页；有 Overview、Matches、模式及赛季控件；本次资料的历史私密。无需登录查看该页面。 |
| Tracker.gg 平台 | 首页有 PC / PSN / Xbox 排行榜示例；不是完整平台 / 模式覆盖的证明。桌面应用说明针对 Windows PC，不是主机。 |
| RivalsMeta | UID 帮助面板、排行榜 → 公共资料页、Heroes 等页签、私密数据提示可见；未确认搜索框完整查询成功。 |
| UID 位置 | RivalsMeta 帮助称在 Career Overview 或屏幕最左下方；这是发布方说明，未独立打开游戏客户端确认。 |
| 自动访问限制 | Tracker.gg 的自动 HTTP 访问受到限制，但浏览器可正常打开，不能写成服务宕机。 |

没有核验完整历史深度、更新间隔、游戏内隐私设置菜单路径，不把这些写成承诺。图示是导航图，不是伪造的工具截图。外部应用指向发布方说明页，没有 ZIP 主下载按钮。

维护者每周检查工具链接，每月人工复核平台 / 步骤，并在工具变化时及时更新。只有实际复核后才修改页面 review date 与 `dateModified`。

## 生产发布：分两次，避免带入旧本地改动

仓库与线上有未发布差异，尤其是 `/season/`、team composer 和旧赛季卡片。**不要直接把整个当前 checkout 部署上线。**

```sh
node scripts/build-release.mjs artifacts/release-YYYY-MM-DD-HHMM
```

该命令只读当前线上，保存 16 份原页面 / sitemap 响应与 SHA-256，生成：

- `tracker/overlay/`：三篇 Tracker 页面、首页和 11 个相关英雄页的任务入口、两份站点政策、共享统计 / 样式、原有广告单元的新预留容器、线上 sitemap + 2 篇新教程。**没有游戏链接或游戏资源**。
- `game/overlay/`：包含前述内容，增加游戏入口、游戏资源和 sitemap 游戏 URL。
- `rollback/` 与 `production-baseline.json`：本次覆盖的既有页面原文及摘要。新页面和资源的清单在各阶段 `manifest.json`。

首页 / 英雄页采用「线上原文 + 本次入口与统计修改」生成，保留原有线上内容，不把本地旧赛季功能混进包。政策替换 main 正文与必要元数据。Tracker 是本次完整重写。

这些目录是**覆盖包，不是完整站点**。在当前已部署版本的副本中合并相应 overlay，使用原平台原发布流程预览和部署。不能只拿 overlay 当空站点发布。本次最终交付包在 `artifacts/release-2026-12-03-final/`；后续代码有修改时需要重新生成到新目录。

```sh
node scripts/check-release.mjs artifacts/release-2026-12-03-final
```

发布步骤：

1. 保存托管平台上一成功部署，作为完整回退点。检查线上自 snapshot 之后是否发生变化；若有，重新生成，避免覆盖其他人的修改。
2. 先预览 Tracker 覆盖包，检查新路由、旧路由及资源，再发布 Tracker。抓取真实响应，核对 canonical、标题、正文与对应交付物。托管平台可能注入统计脚本，不能只按整页哈希判断内容。
3. Tracker 发布后独立观察。游戏通过真实玩家试玩后，基于当时最新线上再生成 / 审阅 game 包，调整尚未发布的排期，然后发布游戏。不要用过期快照覆盖期间的新编辑。
4. Game 包包含 Tracker，合并时审阅其差异。如果只需发布游戏且 Tracker 已有新编辑，保留已上线 Tracker 的新编辑，只增加游戏入口和资源。
5. 回退优先恢复托管平台上一部署。局部回退需恢复被覆盖的旧页面，并仅移除本次新加且没有其他依赖的页面 / 资源。`rollback/` 是公共 HTML 备份，不是整个托管环境的备份。

原生产 sitemap 61 个 URL；首阶段为 63，游戏阶段为 64。生成器从线上 sitemap 增补，忽略本地 sitemap 中尚未上线的其他新路由。没有执行生产发布。

## 每日题与版本维护

- `static/last-slot/rules-v1.mjs`：规则纯函数；UI 和检查器共用。
- `puzzles-v1.json`：题目、候选英雄、救援英雄与验证解。
- `schedule.json`：明确 UTC 日期 → 题号，首发排期 2026-12-03 至 2026-12-16。
- `session.mjs`：本地存档、UTC / 分享 helpers。
- `app.mjs` / `game.css`：界面与交互。

如果实际发布晚于上述日期，发布前移动**尚未发布**的排期到实际首发日，不要把已发布旧题重命名成新的每日题。跨日不改变正在玩的局面；排期用尽显示练习入口与更新提示，倒计时改称下一 UTC 日。

每周新增 7 题：复制数据结构 → 分配全新 ID 和题号 → 设置坐标、候选与炮台方向 → 写 brief / hint → 运行下面命令填充**缺失**的验证解 → 人工试玩 → 加入未使用日期 → 再校验。

```sh
node scripts/check-last-slot.mjs --write-witnesses
node scripts/check-last-slot.mjs
```

方向：0 上、1 右、2 下、3 左。行列从 1 开始。检查器要求至少 14 道每日题、至少 7 道多解题、有效坐标 / 排期；可继续追加新题。它枚举所有三回合内动作，找到两解后就停止该题搜索，因此报告的“one”是枚举后仅找到一解，“multiple”表示至少两解，不是精确解数。

已发布题号、棋盘、规则模块、验证解不可覆盖。需要规则改变时新增 `rules-v2.mjs` / 对应数据，并在入口按版本分发，保留 v1 模块和存档键兼容；不能把 v2 填进 v1 的 URL。当前 v1 分享链接永久指向 v1，同站点旧题链接无需新索引页。

本地保存不提供防作弊或跨设备同步。存储关闭时仍能玩，但不能保证首次成绩留存。一次尝试从第一个有效动作开始；此前预览和选英雄不计次数。首次开始后主动重开或换英雄记为放弃，首次成绩不被练习覆盖。

## 统计与复盘

统一数据流 `G-9H4TYXV5E9`，相关页只加载一次 `site-analytics.js`。本机预览仅缓冲 `dataLayer`，不向 GA 发送请求；Tracker 预留广告在本机也不加载广告网络。其他未修改旧页面仍可能使用原数据流，后续若迁移必须另行核对。

| 事件 | 用途 |
|---|---|
| `tracker_guide_click` | 任务指南之间的导航 |
| `tracker_tool_open` | 实际打开的外部提供者，`destination` 为工具名 |
| `challenge_entry_click` | 首页 / 英雄页进入小游戏 |
| `challenge_view` / `challenge_referral_open` | 打开题目 / 带分享片段的题目 |
| `challenge_start` | 每次尝试的首个有效动作，刷新恢复不重复发送 |
| `challenge_complete` | `won` / `lost` / `abandoned` 与回合数 |
| `challenge_retry` | 实际开始练习尝试，点击重开本身不计 |
| `challenge_share_click` | 按下分享，不表示成功带来访问 |
| `challenge_guide_click` | 结算页进入英雄攻略 |
| `challenge_next_day_return` | 此浏览器昨天与今天都实际开局；非跨设备人数 |

游戏事件含 `challenge_id`、`challenge_kind`、`rules_version`、`hero`、`practice`、`from_share`。后两项用于区分首次 / 练习、分享进入后实际开局。GA 管理后台需要登记所需自定义维度；代码配置不等于后台已配置或事件已收到。

首轮约 200 名真实开始玩家后，按用户去重观察完成 ≥60%、次日实际开局 ≥15%、完成者点击分享 ≥8%、进入攻略 ≥10%。GA 留存需同一浏览器用户的两天开局分组；`challenge_next_day_return` 只是辅助事件，不是自带完整留存分母。分享获客看 `from_share=true` 的真实 `challenge_start`，不以分享按钮点击量代替。教学、每日与练习应分组报告。

SEO 基线与上线后第 7 / 14 / 28 天检查表见 [基线与增长复盘](tracker-growth-baseline.md)。这些检查由维护者按实际发布日期执行，未创建定时任务。
