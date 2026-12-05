# 发布到 DSH 插件市场

这个插件已经满足市场收录的硬性条件，剩下的都是"对外发布动作"：建 GitHub 仓库 → 发 npm 包 → 提一个 YAML 文件的 PR。

## 1. 建 GitHub 仓库

```sh
cd "G:\AI PLUGIN DEVELOPMENT\ALIAS PLUGIN\dsh-user-only-chat"
git init -b main
git add -A
git commit -m "feat: fold the conversation down to my own messages"
git remote add origin https://github.com/wavmson316/dsh-user-only-chat.git
git push -u origin main
```

- 仓库要**创建满 1 天**才能过 CI（PR 前几分钟新建的会被自动拒）。
- 给仓库加 `dsh-plugin` topic（Settings → Topics）。
- 把 `package.json` 与 `publish/awesome-entry.yml` 里的 `wavmson316` 全部换成真实 GitHub 用户名。

## 2. 发布到 npm

```sh
npm publish --access public
```

- 包名 `dsh-user-only-chat` 在 npm 上当前未被占用（`registry.npmjs.org` 返回 404），可直接用；想加 scope 就把 `package.json` 的 `name` 改成 `@wavmson316/dsh-user-only-chat` 并同步 `cordis.patch.yml`、`publish/awesome-entry.yml`。
- **`repository` 必须指回同一个 GitHub 仓库**：市场用它把 npm 包映射到仓库以防冒名，指错会导致收录失败。
- 发布前跑一次 `npm pack --dry-run` 核对内容（当前是 12 个文件：`lib`、`locale`、`docs`、`assets`、`cordis.patch.yml`、`icon.svg`、`README.md`）。

## 3. 提 PR 到 awesome-dsh-plugin

这个列表同时就是市场的索引源，所以**上架一次，两个市场都能看到**：

- 官方 Discover：`https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`
  （或 `https://awesome-dsh-plugin.com/index.json`、`https://dshmarket.com/index.json`）
- dsh-market（设置 → 插件市场）

仓库：`https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`

只加**一个文件** `data/plugins/wavmson316__dsh-user-only-chat.yml`，内容就是 `publish/awesome-entry.yml`（文件名由 `url` 推导：`<owner>__<repo>.yml`）。不要改 README，两份 README 由脚本生成。

本地自查（跑的就是 CI 那套校验）：

```sh
npm ci && node scripts/generate-readme.mjs
```

## 会被自动检查 / 会被人工读的

| 自动检查 | 我们的状态 |
| --- | --- |
| 文件名 = `url` 推出的 slug | 提交时对齐 |
| `url` 是 `https://github.com/owner/repo` | 待填 |
| `category` 在允许列表内（这里是 `ui`） | ✅ |
| `description.en` 非空单行（含 `: ` 必须加引号） | ✅ 无冒号 |
| `icon` 必须是 **GitHub 托管的位图**（png/jpg/webp，不收 SVG） | ✅ `assets/icon-180.png` |
| 仓库满 1 天、有 `dsh-plugin` topic | 待办 |

| 人工评审关注 | 我们的状态 |
| --- | --- |
| `package.json` 声明 `dsh.bundle`（最常见被拒原因，只有 `dsh.client` 不算） | ✅ `dsh.bundle.patch` + 同目录 `cordis.patch.yml` |
| 描述与实际功能一致 | ✅ 描述只讲折叠与双击还原，没有夸张 |
| 仓库有真实可用代码 | ✅ |
| 分类贴合 | ✅ `ui`（会话标题栏交互） |

## 4. 收录之后

- 用户在 **插件 → 发现 → 索引源** 加索引 URL 就能看到；dsh-market 用户直接在内置市场里搜到。
- 升级流程：改版本号（`1.0.0` → `1.0.1`）→ `npm publish` → 索引由 CI 每日刷新，通常一天内出现新版本。
- 从 Git 提交安装的副本，市场才能"一键更新"到新提交；从 npm 安装的按注册表更新。
