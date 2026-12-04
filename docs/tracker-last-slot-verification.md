# 交付验收记录

日期：2026-12-03。环境：本机 Node 22、站点静态预览、Codex 内置 Chromium 浏览器。没有发布生产，也没有用模拟测试代替真实玩家试玩。

## 自动化结果

| 检查 | 结果 |
|---|---|
| `node --test tests/*.test.mjs` | 31 / 31 通过 |
| `node scripts/check-last-slot.mjs` | 19 / 19 题验证解可重放；10 / 14 每日题有至少两条不同通关序列 |
| `node scripts/check-release.mjs artifacts/release-2026-12-03-final` | Tracker 21 文件 / 63 sitemap URL；Game 30 文件 / 64 URL；清单、哈希、资源依赖与发布范围一致 |
| `node scripts/check-discovery.mjs --base-url http://127.0.0.1:4173` | 原站关联游戏入口、内容链接、元数据与 sitemap 回归通过 |
| `git diff --check` | 通过 |

规则测试包括 Jeff 转弯 / 折返、不同路径的救援差异、炮台格不可穿过、普通破墙不位移、Hulk 破墙暴露、Invisible Woman 多射线保护与保护到期、Groot 持久遮挡、Magneto 拉人、Rocket 携带召回和出生格阻塞。第三回合仍先结算火力，再判断撤离成功。

## 真实浏览器操作

| 流程 | 观察结果 |
|---|---|
| Strange：传送至 `(3,4)` → 刷新 → 移至 `(2,4)` | 刷新恢复第 1 回合及携带状态；2 回合通关，首次成绩保存 |
| 练习 Hulk：移至 `(5,4)` → Smash & step `(4,4)` | 确认前显示炮台失败警告；确认后失败；首次 Strange 通关成绩不变 |
| 练习撤销 | 从失败回到第 1 回合；重试数不因撤销或重新确认而重复增加 |
| Jeff 第三教学题：键盘选择能力 → 接人 → 撤离 | 箭头 / Enter / C 可完整通关；2 回合完成，结算最多 2 个英雄攻略链接 |
| 游戏 “How to play” 锚点 | 没有切回另一道题或重开当前局面 |
| 损坏存档 | 提示已重置，回到第 0 回合，无白屏 |
| 存储 getter 抛错 | 第 1 回合仍可操作，显示无法保留提示；刷新回到未保存局面 |
| 临时模拟 UTC 跨日 | 当前题与第 1 回合保持不变，提示新 UTC 日；主动点 Today 才切换下一题 |
| 临时模拟排期结束 | 显示没有新题、教学与练习档案仍开放；没有把旧题当新题 |
| 分享片段进入第一教学题 → 首次有效行动 | 仅 1 个 `challenge_start`，含 `from_share=true`；主动重开记首次放弃 |
| Tracker 禁用 JavaScript 后重新加载 | 正文步骤、工具入口、FAQ 与教程链接保留可读 / 可用 |
| 浏览器错误日志 | 游戏 / Tracker 检查时没有应用 error / warning |

日期和存储测试仅临时作用于本机测试文档，随后正常重新加载恢复。清除了本轮创建的几个本机测试成绩，保留一个未开始的每日题作为预览。没有改浏览器长期权限或生产用户数据。

系统分享、取消、权限失败、剪贴板失败的分支通过注入环境的纯函数测试验证；未向他人实际发送内容。没有跨真实设备试玩，跨设备确定性由同规则 / 固定数据的重放测试覆盖，仍需上线前实体手机抽查。

## 响应式

三篇 Tracker 页面和游戏分别检查 360、390、768、1280 像素宽度。页面 `scrollWidth` 等于视口宽度；表格在自身容器内滚动；棋盘 49 格，按钮 / 广告预留容器不造成整页横向溢出。本机没有加载第三方广告，因此没有把真实广告请求行为当作已验证。

原始尺寸记录：`artifacts/screenshots/responsive-checks.json`。

预览截图：

- `artifacts/screenshots/last-slot-desktop.jpg`
- `artifacts/screenshots/last-slot-mobile.jpg`
- `artifacts/screenshots/tracker-desktop.jpg`
- `artifacts/screenshots/tracker-mobile.jpg`

## 发布前仍需真人 / 生产权限完成

- 5–10 人无讲解试玩，记录完成第一教学题的人数、理解目标所需时间与卡点，确认 ≥80% 门槛。尚未执行，不能宣称已达到。
- 在 GSC 导出 Tracker 页面与固定目标查询最近完整 28 天的交叉基线，并进行新 URL Inspection。现有导出只能得到全站 28 天与 Tracker 92 天，详见基线文档。
- 在生产 GA DebugView 确认数据流、事件收件与后台维度配置。相关页本地只有一次自定义事件发送逻辑，不代表生产网络和 GA 后台已经核验。
- 在现有托管平台预览覆盖包，验证真实 clean URL / `.mjs` MIME / 缓存 / 广告，调整尚未发布的每日排期到实际首发日。
- 实际发布后按第 7 / 14 / 28 天复盘；累计真实开始玩家后评估产品目标。当前没有用户增长或留存实验结果。
