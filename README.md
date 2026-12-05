# dsh-user-only-chat

给 DeepSeek Harness 的对话区加一个「只看我的输入」开关：一键把整个会话折叠成你说过的那些话，
双击任意一句就恢复完整对话，并滚动到那一轮。

## 用法

- 位置：会话标题行最右侧的工具区（「…」左边），一个 28×28 的图标按钮：圆角消息框里一条横线。
  未折叠是描边；折叠后同一形状变成品牌色 + 淡填充 + 浅底，悬停微放大，按下回弹。没有文字标签，
  说明走 `title` / `aria-label`。
- **单击**：折叠 / 恢复。折叠后只保留你的发言（含中途插话、对提问的回答、斜杠命令输入），
  助手回复、工具调用、过程分组、思考行全部隐藏。
- **悬停**：折叠状态下鼠标划过任意一句，该行浮现 5% 品牌色底 + 22% 内描边环，
  右上角跟一枚白药丸 `◉ 双击展开这一轮`，明确告诉你这一行能双击。
- **双击**折叠状态下的任意一句：立刻恢复完整对话、滚动到这一轮并淡入高亮。
- 折叠偏好记在 `localStorage`（键 `dsh-user-only-chat:folded`），刷新页面、切换会话都保持。

![图标与悬停提示](docs/preview-icon.png)

## 实现要点

| 需要 | 做法 |
| --- | --- |
| 折叠行 | 折叠时给 `<html>` 加 `data-dsh-fold-mine`，样式表按 `[data-chat-flow-kind]` 隐藏非本人行；对话树、Turn 机制、分页缓存都不动 |
| 过程分组 | ui-chat 会把一次 Turn 的过程行包进 `[data-step-process]`，它的标题会残留；折叠时逐个打上 `data-dsh-fold-mine-hide-group`（`MutationObserver` 跟随流式新增的行） |
| 悬停提示 | 折叠态监听 `pointermove`（rAF 合并），用同一套 `elementsFromPoint` 命中行，把 body 上一枚复用的药丸定位到该行右上；滚动/缩放/展开即隐藏。药丸是本插件自己的 fixed 元素，不进 React 树 |
| 双击 | 走 `pointerdown` 自己判两次点击：第一次按下会弹出文本选区浮层，第二次如果落在浮层上，`dblclick` 就永远到不了消息本身。判定用行上的 `data-chat-node-key`，不用元素引用（首次点击会重渲染） |
| 命中 | `document.elementsFromPoint` 遍历整条栈，被浮层盖住的行仍能找到 |
| 跳转 | 展开后把该行按滚动容器重新摆位：先退折叠，两帧后测量，把该轮起点对齐到视口上方留白处，再重测最多 5 次（间隔 110ms）直到写入生效——展开会连续改变高度，且回答还在流式增长时会不断把位置写回尾部，单次 `scrollIntoView` 会被覆盖。落点用几何读回校验，不依赖元素引用存活 |

样式只用 `--dsw-alias-*` 主题 token，跟随明暗主题；按钮尺寸 28×28、图标 15px，与标题行其它工具一致。

## 文件

- `lib/index.js` — Host 半侧，只有插件标识（逻辑全在 Client）
- `lib/client.js` — Client 半侧：样式、折叠状态、双击手势、悬停提示、标题行按钮
- `cordis.patch.yml` — 加载行（`id`/`name` 同名，`config: {}`）
- `icon.svg` — 36×36 插件图标（气泡 + 两条消息线，自包含 SVG）
- `locale/en.json`、`locale/zh.json` — 插件管理器的标题、描述与详情页指向
- `docs/DETAIL.md`、`docs/DETAIL.zh.md`、`docs/preview.svg` — 详情页的单图说明与配图

## 安装

已作为正式 bundle 安装到 `desktop` profile：

- `pnpm` 以 link 方式装在本机（`link:G:\AI PLUGIN DEVELOPMENT\ALIAS PLUGIN\dsh-user-only-chat`），
  装完即生效，插件管理器里能看到「只看我的 / Only mine」、描述、图标和详情页配图。
- 卸载：插件管理器里移除该 bundle，或 `plugin_manager` `remove_bundle`。
- 链接安装意味着改动源目录即为改动插件。改了 `lib/client.js` 后需要重启 DSH 才会重新加载前端模块；
  `lib/index.js` 的 Host 部分由 HMR 处理。

## 上架市场

DSH 没有独立的"提交入口"：官方 Discover 和 dsh-market 读的都是索引源，而当前社区索引就是
`awesome-dsh-plugin` 列表。所以上架 = 往那个仓库提一个 YAML 文件，合并后两个市场同时可见。

发布步骤、会被自动检查的字段、以及人工评审关注点都写在 [publish/PUBLISH.md](publish/PUBLISH.md)，
PR 要加的那一个文件是 [publish/awesome-entry.yml](publish/awesome-entry.yml)。

已具备的硬条件：`dsh.bundle.patch` + 同目录 `cordis.patch.yml`（最常见的被拒原因）、真实可用代码、
`engines.dsh`、npm 包名未被占用、`npm pack` 内容完整、36×36 SVG 图标与 180×180 位图市场图。

## 已知边界

- 折叠是纯呈现层：会话日志、轨迹、上下文视图都不受影响。
- 「正在运行 / 思考中」这类状态行会保留，这样折叠时也知道助手还在跑；要连它一起隐藏，
  在样式表里补一条 `[data-chat-running]` 类选择器即可。
- 折叠是全局偏好，不是逐会话记忆。
