# 发布到 DSH 插件市场

## 已完成（2026-12-05）

| 步骤 | 状态 |
| --- | --- |
| GitHub 仓库 | ✅ https://github.com/wavmson316/dsh-user-only-chat（public，已加 `dsh-plugin` / `dsh` / `deepseek-harness` topic） |
| 市场卡片位图 | ✅ `assets/icon-180.png`（180×180 透明 PNG，GitHub raw 可直接取） |
| 收录 PR | ✅ https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/21268（只加 `data/plugins/wavmson316__dsh-user-only-chat.yml`） |
| npm 包 | ✅ `dsh-user-only-chat@1.0.0`，latest 指向 1.0.0；空目录 `npm i dsh-user-only-chat` 已验过，13 个文件齐全 |
| 发布凭据 | 用一次性 granular token（带 bypass 2FA）发布，**发布后请到 npm 撤销该 token** |

仓库创建时间不满 1 天，CI 会先按「仓库太新」挂起；按贡献指南这个结论是快照，几小时后会自动重跑转绿，不需要推空提交。

## 1. 建 GitHub 仓库（已完成）

```sh
cd "G:\AI PLUGIN DEVELOPMENT\ALIAS PLUGIN\dsh-user-only-chat"
git init -b main
git add -A
git commit -m "feat: fold the conversation down to my own messages"
gh repo create wavmson316/dsh-user-only-chat --public --source=. --remote=origin --push
gh repo edit --add-topic dsh-plugin --add-topic dsh --add-topic deepseek-harness
```

## 2. 发布到 npm（待办）

```sh
npm login          # 这台机器还没有凭据
npm publish --access public
```

- 包名 `dsh-user-only-chat` 在 npm 上当前未被占用（`registry.npmjs.org` 返回 404），可直接用；想加 scope 就把 `package.json` 的 `name` 改成 `@wavmson316/dsh-user-only-chat`，并同步 `cordis.patch.yml` 与 `publish/awesome-entry.yml`。
- **`repository` 必须指回同一个 GitHub 仓库**：市场用它把 npm 包映射到仓库以防冒名，指错会导致收录失败。
- 发布前跑 `npm publish --dry-run` 核对内容（当前 13 个文件、44.9 kB）。
- 不发 npm 也能上架：条目会作为 GitHub-only 收录，市场里需要按命令安装，而不是一键装。

## 3. 提 PR 到 awesome-dsh-plugin（已完成）

只加**一个文件** `data/plugins/wavmson316__dsh-user-only-chat.yml`，内容见同目录 `awesome-entry.yml`。不要改 README——两份 README 由脚本从 `data/plugins/*.yml` 生成。

```sh
gh repo fork awesome-dsh-plugin/awesome-dsh-plugin --clone=false
git clone --depth 1 https://github.com/wavmson316/awesome-dsh-plugin.git _awesome_pr
cd _awesome_pr
git checkout -b add-dsh-user-only-chat
# 写入 data/plugins/wavmson316__dsh-user-only-chat.yml
git add data/plugins/wavmson316__dsh-user-only-chat.yml
git commit -m "Add wavmson316/dsh-user-only-chat"
git push -u origin add-dsh-user-only-chat
gh pr create --repo awesome-dsh-plugin/awesome-dsh-plugin --base main \
  --head wavmson316:add-dsh-user-only-chat --title "Add wavmson316/dsh-user-only-chat"
```

## 会被自动检查 / 会被人工读的

| 自动检查 | 我们的状态 |
| --- | --- |
| 文件名 = `url` 推出的 slug（`owner__repo.yml`） | ✅ `wavmson316__dsh-user-only-chat.yml` |
| `url` 是 `https://github.com/owner/repo` | ✅ |
| `category` 在允许列表内（这里是 `ui`） | ✅ |
| `description.en` 非空单行；含 `: ` 必须加引号 | ✅ 已单引号包裹 |
| `icon` 必须是 **GitHub 托管的位图**（png/jpg/webp，不收 SVG） | ✅ `assets/icon-180.png` |
| 仓库满 1 天 | ⏳ 自动重跑 |
| 仓库有 `dsh-plugin` topic | ✅ |

| 人工评审关注 | 我们的状态 |
| --- | --- |
| `package.json` 声明 `dsh.bundle`（最常见被拒原因，只有 `dsh.client` 不算） | ✅ `dsh.bundle.patch` + 同目录 `cordis.patch.yml` |
| 描述与实际功能一致 | ✅ 只讲折叠与双击还原，未出现「按钮」字样（现在是纯图标） |
| 仓库有真实可用代码 | ✅ |
| 分类贴合 | ✅ `ui`（会话标题栏交互） |

## 4. 收录之后

- 官方 Discover：设置里的索引源加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`（或 `https://awesome-dsh-plugin.com/index.json`）。
- dsh-market：设置 → 插件市场，直接搜到。
- 升级流程：改版本号 → `npm publish`（或打 tag）→ 索引由 CI 每日刷新。
- 新版本要同步 `locale/*.json` 里的 `meta.*`，市场读的是那两行文字，不是 README。
