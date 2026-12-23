# 揽月集 · lanyueji

揽月集静态站源仓库。`index.html` 为入口页（20 张卡片 · 6 栏），14 个站内子站各占一个目录。

**部署**：Oracle Cloud SRV-002 `baobai-ubuntu`（`129.146.43.128`，编号重排前为 SRV-033）每 30 分钟主动拉取本公开仓库，由 Caddy 发布到 `https://moonlights.ccwu.cc/`。仓库为 public，拉取端**不需要 SSH 密钥**。

## 目录结构

| 路径 | 内容 |
|---|---|
| `index.html` | 入口页，放站点根目录 |
| `ru/` `fo/` `dao/` `mingzhu/` `zhouyi/` | 儒 / 释 / 道 / 四大名著 / 易·一卦 |
| `math/` `physics/` `chemistry/` `biology/` `medicine/` | 数理化生 · 医学自学 |
| `travel/` `drama/` `games/` `lightvela/` | 行旅中国 / 美剧志 / 小游戏 / 机器人指令源 |
| `assets/` `pwa/` `sw.js` `manifest.webmanifest` | 共享资源与 PWA |
| `lightvela-site/` | LightVela 海外媒体站本地副本（额外备份） |
| `_external/` | 外部依赖副本 |
| `备份说明.md` `_manifest.txt` `serve.py` 等 | 本地备份说明与工具，不影响静态发布 |

## 更新流程

在本目录改文件 → `git add -A` → `git commit -m "..."` → `git push` → 最多 30 分钟后线上生效。

> 源目录原先在 `local-backup/`，本仓库即该目录的 Git 化版本；入口页和子站链接均为**相对路径**，直接放到站点根目录即可运行。
