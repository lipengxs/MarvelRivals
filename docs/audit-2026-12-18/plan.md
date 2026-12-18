# marvelrivals.net 单站优化与发布计划

2026-12-18 · [分析报告](report.html) · [复盘基线](evidence.json) · [完整候选 ZIP](../../artifacts/review-2026-12-18/marvelrivals-20261218.zip) · [包校验记录](../../artifacts/review-2026-12-18/archive-report.json)

**当前进度**　线上取证和第一批本地优化已完成，尚未发布。所有 D+ 天数从实际发布日计算。若错过某项活动，先将相关内容改为过去时再发布。没有向 Google 或 Bing 提交 URL，没有更改 GA4 后台。以下数字为决策门槛，不是流量预测。

## 一、已执行的改动

| 顺序 | 涉及页面 | 处理与验收结果 |
|---|---|---|
| P0 采集 | 全部 78 个 sitemap 页面和目录别名 | 统一加载经 GA4 数据流核对的共享脚本，远程加载只允许正式域名。40 个未检出、3 个其他 ID、2 个旧内联入口并入同一配置。保留 Tracker 原事件。首页和下载页加 official_store_click。 |
| P0 收录 | /heroes 与 /heroes/ | 两份 HTML 保持一致，canonical、社交分享地址、站内链接、站点搜索和 sitemap 改用已收录的 /heroes。两个地址仍可用。没有设置永久跳转，避免静态托管对目录规则产生循环。详情页路径不变。 |
| P0 查询 | /guides/rivals-tracker、/guides/marvel-rivals-match-history | 保留 Tracker 标题、H1、首屏第三方入口、URL 和原核验日期。增加官方英雄数据入口和 hero_data_open。历史教程改为直接说明 Career、Matches、隐私和跨补丁日期排查。从攻略、新闻、美队详情增加入口。 |
| P0 入口 | /、/guides/heroes-guides、/heroes | 首页明确玩家任务和活动日期，修复英雄区裁切。攻略页补 H1，移除封测榜，按选人、配队、赛后组织，修复表格溢出。目录静态显示 51 份档案及角色计数，多角色重复计数。标注五位未收录人物。 |
| P1 有时限内容 | /news、/season/、/heroes/captain-america/ | 新闻首屏为可抓取的日期和任务说明，旧 JS 仅重绘下方档案。新增 event_guide_click、event_source_click，沿用 patch_source_click。美队补丁字段与正文同步。未把旧版全角色数据改称最新数值。 |
| P1 归档 | /play/last-slot/ | 现有 UTC 排期截至 12 月 19 日，补充课程直达和日历到期说明。实测 12 月 20 日可进入第一课。没有追加每日题、改变题号、规则或存档。 |

源文件位于 [构建脚本](../../scripts/build-review-20261218.py) 和 [内容目录](../../content/review-2026-12-18/)。针对与线上相同的发布快照构建。根目录的旧开发稿与线上存在差异，直接上传根目录会混入未发布页面和旧资源。原广告位保留，另一个包含 17 个新增广告位的历史包没有合并。根目录原有已删除的 marvelrivals.zip 和 .DS_Store 改动未处理。

## 二、发布前与发布当天

1. **发布负责人**　保留上一个托管版本。核对当前线上是否仍匹配 12 月 18 日基线。78 个 HTML、sitemap、21 个 static 代码及数据资源、robots、sw.js 在本次核验时均匹配 12 月 6 日 unified-arcade-final 包。没有逐一核对线上全部图片。若有新部署，先在新快照上合并修改，不能直接覆盖。
2. **运营与数据负责人**　确认另外一个 GA4 ID 是否还用于独立报表。候选包将新闻、下载和视频页改发主数据流，旧报表可能断开。检查隐私说明及正式环境的同意设置。复核历史 sw.js 的第三方脚本用途和实际注册范围，未证实在用户设备上生效，保留原文件。Epic 商店自动请求遇到 403，人工浏览器复核后再决定是否换链接。
3. **编辑**　核对 [12 月 17 日补丁](https://www.marvelrivals.com/gameupdate/20261216/41548_1323098.html)、[11.5 公告](https://www.marvelrivals.com/gameupdate/20261209/41548_1322474.html)、[平衡说明](https://www.marvelrivals.com/balancepost/20261208/41667_1322307.html) 与 [赛事更正](https://www.marvelrivals.com/announcements/20261210/40955_1322608.html)。不承诺未核实的观看时长、奖励领取条件或实时统计。保留 Tracker 工具核验日期 12 月 3 日，直到重新用浏览器核验第三方平台。
4. **工程**　按原 Cloudflare Pages 流程先预览完整 ZIP。ZIP 根目录有 index.html，750 个文件、22.61 MiB，包含原包全部 749 个路径。预览检查首页、新闻、Tracker、比赛历史、两种英雄目录、下载、美队和小游戏。正式版本检查 200、H1、canonical、每次导航仅一次 page_view、无预览数据上报。若重要路径出现 404、错误 canonical、无法打开工具或重复统计，立即回滚至上个托管版本。
5. **搜索负责人**　确认发布内容可用后检查 GSC sitemap 的 1 个警告。验证 /heroes 与 /guides/marvel-rivals-match-history 实时测试后再请求索引。Bing 优先复查 Tracker 和比赛历史，更新站点地图后只提交实质变更 URL。避免重复提交全站。查看 GSC 抓取结果、Google 所选 canonical、Bing 抓取日和文档大小。

### 可复现核验

在 MarvelRivals 目录运行。构建程序读取已校验且未跟踪的本机历史发布包，输出目录必须是新路径。历史包是本机依赖，交付 ZIP 可独立使用。

```sh
node --test tests/*.test.mjs
python3 scripts/build-review-20261218.py artifacts/review-2026-12-18-rebuild
```

[49 项原有测试](../../artifacts/review-2026-12-18/test-results.txt)通过。[浏览器检查明细](../../artifacts/review-2026-12-18/browser-checks.json)中的 over 表示横向溢出像素数，ga 表示主数据流配置次数。打包检查文件哈希、ZIP CRC、内部 href/src、导航、游戏模块与日历。候选包用 Chrome 检查 360px 下的 78 条路由及目录别名，另在 390、768、1280px 各检查 10 张重点页，共 109 组，无文档横向溢出、H1/统计配置/canonical 异常或本地资源错误。第三方网络请求被拦截，5 类按钮各触发一次本地事件，包含 tracker_tool_open、hero_data_open、official_store_click、event_source_click、event_guide_click。真实 GA 收件、广告、托管重写和生产性能需上线复核。报告页另在 390、1280px 验证筛选。

## 三、发布后按次序执行

| 时间与责任 | 操作 | 成功条件或转向条件 |
|---|---|---|
| D+1 至 D+3 · 数据 | GA4 DebugView 验证 5 个按钮和 team_composer_submit。抽看缺失统计的英雄页、新闻和下载页。记录 source_page、destination，不传 UID 或玩家名。 | 主域名每页仅一个配置，正常点击只发一次。将 tracker_tool_open 和 official_store_click 作为候选关键事件，按会话比较，保留调整日期。若暂未配置，继续用事件名计算。 |
| D+7 · SEO | 复查三个 Google 未识别页、/heroes、/heroes/ 及 15 个抓取未收录英雄。优先比赛历史。按页检查 sitemap、渲染、内部来源和索引日期。 | 目标为比赛历史被发现且可抓取，/heroes 继续有曝光。若仍未识别，优先排查实际 Googlebot 响应与重写，避免再加近似页。 |
| D+7 · 编辑 | 每周复查 Tracker 的浏览器搜索、私密记录、平台覆盖与链接。在 Player Stats 原页补经核验的 UID 找不到、重复昵称和平台切换说明。 | 近 7 天三页合计 117 次 Google 点击，主 Tracker 99 次。若主页面跌超 15%，先分解查询、排名、国家和设备，保留原入口。 |
| D+14 · 编辑 | 从黑猫 2/705、Gambit 1/520、Wolverine 0/192 中先改黑猫和 Wolverine。逐项核对版本、技能、可实践的对局选择与反例。再做 Thor、Winter Soldier 两个未收录页的节日关联，避免复用模板。 | 比较各自曝光与收录，记录是否被重新抓取。若只有内链变化而收录不变，停止批量加链，检查相似正文和过时数值。 |
| D+14 · 增长 | 按周标签看 Bing Tracker 与首页，检查实际竞争页面及标题。对照新闻页基线 0 / 159 和活动外链。 | 活动内容若在两周内没有获得相关曝光或点击，仅保留日期索引与来源，暂停拆分单独活动页。 |
| D+28 · 负责人 | 比较等长完整窗口。主 Tracker 311 点击、三页 329、四个固定查询 141 / 6,042、两个 data 查询 15 / 10,325。分开统计 Google、Bing 与 GA4。 | 三页目标至少 362 次点击，主 Tracker 低于 265 次先诊断。四词排名稳定在 ±1 且设备构成相近时比较 CTR。data 词测试门槛 0.30%。每项均为内部实验阈值。 |
| D+28 · 产品 | 主 Tracker 入口触发工具打开的会话占比参考 47 / 174。玩家统计 8 / 25 样本小。GA4 修复后另建首个完整窗口。 | 累计 200 个主 Tracker 落地会话后再判断 27% 是否改善，显示分子和分母。小游戏先累计 100 个有效入口会话再判断开局与完成率。没有样本前不扩品类。 |

固定词为 marvel rivals tracker、rivals tracker、marvelrivals tracker、marvel rivals stat tracker。两个 data 词为 rivals data 与 marvel rivals data。比较均固定 Tracker 页面和 Web 搜索，按日及国家、设备复查。条款和隐私页单列，Google 站点总量使用日期表。GA4 以 hostName 等于 marvelrivals.net 过滤，工具打开率使用 landingPage 与 eventName 交叉中的 sessions 除以相同入口总 sessions。密切观察新加坡短会话，按来源和时间诊断，不直接排除地区。

## 四、内容到期日

- 2026-12-19 至 20 日检查 MRC 淘汰赛与 Last Slot 归档。赛事时间以官方更正为准。
- 2027-01-03 决赛后核实结果并归档赛程，不预写胜者。
- 2027-01-08 09:00 UTC 后撤下 Thor 掉宝参与提示。
- 2027-01-14 09:00 UTC 后将冬季活动、Path to Doomsday 改为已结束，保留独立的夜行者任务截止时间。
- 2027-01-28 09:00 UTC 后移除首页活动入口，新闻页保留历史日期和来源。所有提示为静态内容，需要随发布更新。
