# 提交说明（存档，未提交）

- 单：make.fun「Make the best curling game」
  https://make.fun/bounty/best-curling-game-20261228-2125
  $100 / 50 名，截止 2027-01-05 05:25 北京时间（2027-01-04 21:25 UTC）。
- 状态：作品已在本地完成并验证（见下），**未提交、未发帖、未建公开仓库、未签名**，等王王确认。

## 已完成

- 完整原创冰壶游戏 Frostline Curling：`game/` 静态离线、键盘+鼠标、
  红黄两队 8 局×每队 4 壶、hammer、AI 对手、刷冰轨迹、计分表、音效合成。
- `main.ts`（根目录，Node 22）、`vendor/makefun-game.ts`（kit 原样复制）、
  `LICENSE`（MIT）、`serve.ts`、`shots.json`。
- `screenshots/` 4 张真实渲染图（游戏自身代码 + `?shot=` 场景渲染，
  每张 ≤256KiB，第一张封面含俯视冰道/house/两队冰壶/刷冰轨迹/end/hammer/比分）。
- 本地 git 仓库已 init 并 commit（竞赛开始后建，符合要求；未推送）。
- `MAKEFUN_OUTPUT_DIR=out node main.ts` 验证 dossier 生成无拒绝。

## 还差（需王王确认后做）

1. 建**公开** GitHub 仓库并推送（或改用 source bundle）。
2. 准备 AI 会话记录 bundle（transcript，竞赛开始后会话）。
3. 在 make.fun 用钱包签名提交（最多 10 次/UTC 日、20 次总计，最后一次为准；
   提交前再核对截图与 dossier）。
