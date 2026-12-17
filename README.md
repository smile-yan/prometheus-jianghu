# Prometheus 江湖录

武侠风、游戏化的 Prometheus 互动教程：读秘籍残页、拆招式、闯论剑台。现已迁移为 **pnpm 管理的 React + TypeScript 单页应用**，每个页面都有独立 URL。

## 技术栈

- **运行时**：React 19 · React Router 7（History 路由）· Zustand 5
- **构建与语言**：Vite 8 · TypeScript 7（严格模式）
- **工程化**：pnpm 11 · Oxlint · Vitest · Playwright
- **内容规模**：6 章 24 道章节题 + 2 座论剑台 12 道题、15 条兵器谱图鉴（卷三 / 卷四封存中）

## 快速开始

要求 Node.js ≥ 22.12、pnpm 11。

```bash
pnpm install
pnpm dev        # 本地开发：http://localhost:5173
pnpm build      # 类型检查 + 生产构建到 dist/
pnpm preview    # 本地预览生产构建：http://localhost:4173
```

## 常用脚本

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动 Vite 开发服务器 |
| `pnpm build` | `tsc -b` 类型检查并构建生产包 |
| `pnpm preview` | 预览 `dist/` |
| `pnpm lint` | Oxlint 检查（警告即失败） |
| `pnpm typecheck` | 仅做 TypeScript 类型检查 |
| `pnpm test` | Vitest 单元测试（数据完整性、判题、进度、store 状态机） |
| `pnpm test:watch` | 监听模式单测 |
| `pnpm test:e2e` | Playwright 端到端测试（自动构建并启动预览服务） |
| `pnpm check` | 依次执行 lint → typecheck → 单测 → 构建 |

首次运行端到端测试前，如本机没有匹配的浏览器，请执行：

```bash
pnpm exec playwright install chromium
```

## 页面与 URL

| 页面 | URL | 说明 |
| --- | --- | --- |
| 山门（首页） | `/` | 当前境界、四卷入口、下一步指引 |
| 卷 | `/volumes/:volumeId` | 卷内章节与论剑台入口，如 `/volumes/1` |
| 修炼室 | `/chapters/:chapterId` | 讲义 + 拆招，如 `/chapters/1-1` |
| 论剑台 | `/volumes/:volumeId/boss` | 守关人气血与我方气血，如 `/volumes/1/boss` |
| 兵器谱 | `/codex` | 图鉴显影进度 |
| 错题簿 | `/wrong` | 待重修错题与闭关入口 |
| 闭关重修 | `/practice` | 以错题为快照开一局；无错题且无进行中的闭关时回到 `/wrong` |
| 404 | 其余任意路径 | 显示「此路不通」 |

兼容与兜底：

- 旧版 hash 链接（如 `/#/chapter/1-1`、`/#/boss/1`）会自动重定向到对应的真实路径，旧书签继续可用。
- `/home` 重定向到 `/`；无效的卷 / 章节 id 显示 404；尚未解锁或封存中的内容在直达时显示「此页未启封」，不会崩溃或泄露内容。
- 页面标题随路由变化，例如「何为 Prometheus · Prometheus 江湖录」。

## 部署要求

本项目使用 History 路由（真实路径，不是 `#`）。**静态服务器必须把未知路径回退到 `index.html`**，否则刷新 `/chapters/1-1` 会得到服务器 404。

- **Netlify / Cloudflare Pages**：仓库已包含 `public/_redirects`（构建后会复制到 `dist/_redirects`），无需额外配置。
- **Nginx**：

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

- **Vercel**：添加 rewrite，把非静态资源请求重写到 `/index.html`。
- **本地**：`pnpm dev` 与 `pnpm preview` 已内置回退，直接访问或刷新任意深层 URL 均可。
- 若部署在子路径（如 `https://example.com/jianghu/`），需要同时设置 Vite 的 `base` 与 `<BrowserRouter basename>`。

## 持续发布（GitHub Actions）

推送 `v` 开头的版本标签（或手动触发 workflow）会自动执行流水线：先跑 `pnpm check` 与端到端测试，全部通过后把 `dist/` 压缩成 `.tar.gz`，通过**同一把 SSH 私钥**依次上传到多台云服务器并发布到各自指定目录。

```bash
git tag v2.0.1
git push origin v2.0.1   # 自动触发「发版部署」流水线
```

也可以在仓库 **Actions → 发版部署 → Run workflow** 手动运行。

### 首次配置

在仓库 **Settings → Secrets and variables → Actions** 中添加：

**Secrets（密钥）**

| 名称 | 必填 | 说明 |
| --- | --- | --- |
| `DEPLOY_SSH_KEY` | 是 | 部署私钥（PEM / OpenSSH 格式均可），所有服务器共用；对应公钥需写入每台服务器目标用户的 `~/.ssh/authorized_keys` |

**Variables（变量）**

| 名称 | 必填 | 说明 |
| --- | --- | --- |
| `DEPLOY_TARGETS` | 是 | 服务器与目标目录列表，支持 JSON 或多行文本两种写法（见下） |
| `DEPLOY_KNOWN_HOSTS` | 否 | 服务器的 `known_hosts` 内容；不填时首次连接自动接受主机指纹（`StrictHostKeyChecking=accept-new`） |

`DEPLOY_TARGETS` 推荐使用 JSON（可配置在 Variables，也可以放在 Secret 中）：

```json
[
  { "name": "aliyun-hk", "host": "1.2.3.4", "port": 22, "user": "root", "path": "/var/www/prometheus-jianghu" },
  { "name": "tencent-sh", "host": "5.6.7.8", "port": 2222, "user": "deploy", "path": "/srv/www/jianghu" }
]
```

也可写成多行文本，每行一条 `user@host:port:/path`（端口默认 22 可省略，`#` 开头为注释）：

```text
root@1.2.3.4:22:/var/www/prometheus-jianghu
deploy@5.6.7.8:2222:/srv/www/jianghu
```

### 发布行为

- 压缩包命名 `prometheus-jianghu-<时间戳>-<提交短 SHA>.tar.gz`，先 `scp` 到服务器 `/tmp`，再在服务器上解压、切换，发布成功后删除临时压缩包。
- 目标服务器需具备 `bash`、`tar`、`scp`，SSH 用户对目标目录的**父目录**有写权限。
- 首次发布若目标目录已是普通目录，会原样备份为 `.<目录名>-backup-<发布ID>`；之后把目标目录（如 `/var/www/prometheus-jianghu`）变为指向 `.<目录名>-releases/<发布ID>` 的软链接，Nginx 等静态服务器的 `root` 仍填原目标目录即可，存量站点可平滑切换。
- 每次发布保留最近 5 个版本，旧版本自动清理；任一台服务器失败时其他服务器仍会继续发布，最终任务标红并在汇总中列出失败目标。

### 本地手动发布

同一脚本可在本机直接发布：

```bash
pnpm build
DEPLOY_TARGETS='[{"host":"1.2.3.4","user":"root","path":"/var/www/prometheus-jianghu"}]' \
SSH_KEY_PATH=~/.ssh/id_ed25519 \
scripts/deploy.sh dist

# 只校验配置并打包，不连接服务器
DRY_RUN=1 DEPLOY_TARGETS='...' scripts/deploy.sh dist
```

## 目录结构

```text
.
├── index.html                  # Vite 入口
├── public/                     # favicon、_redirects
├── scripts/deploy.sh           # 压缩前端并分发到多台云服务器的部署脚本
├── .github/workflows/deploy.yml # 发版流水线：校验测试 → 构建 → 压缩 → 发布
├── src/
│   ├── main.tsx                # 挂载 React、BrowserRouter、ErrorBoundary、全局样式
│   ├── App.tsx                 # 路由表
│   ├── routes/
│   │   ├── paths.ts            # 集中 URL 生成、旧 hash 映射、拆招路由判定（含单测）
│   │   ├── LegacyHashRedirect.tsx
│   │   └── ScrollToTop.tsx
│   ├── data/                   # 只放内容，不放逻辑
│   │   ├── helpers.ts          # q() 选择/多选、fq() 填空 构造器
│   │   ├── realms.ts / volumes.ts / bosses.ts / codex.ts
│   │   ├── chaptersVol1.ts / chaptersVol2.ts
│   │   ├── chapters.ts         # 汇总所有章节
│   │   └── index.ts
│   ├── domain/                 # 纯函数领域层（不依赖 React / DOM）
│   │   ├── types.ts            # 题目、章节、Boss、卷、图鉴类型
│   │   ├── catalog.ts          # 按 id 安全查题 / 章节 / 卷 / 守关人
│   │   ├── quiz.ts             # 判题与归一化（含单测）
│   │   ├── progress.ts         # 存档清洗、境界、解锁、下一目标（含单测）
│   │   ├── session.ts          # 一局（章节 / 论剑 / 闭关）的状态结构
│   │   └── *.test.ts
│   ├── store/
│   │   ├── gameStore.ts        # Zustand store：答题、连击、结算、音效、重置
│   │   └── gameStore.test.ts   # jsdom 下完整流程单测
│   ├── pages/                  # 七个页面 + 复用 NotFoundView
│   ├── components/
│   │   ├── layout/             # AppLayout、TopBar、SceneBackdrop、FxLayer、Toast、LevelUpOverlay、ErrorBoundary
│   │   ├── home/               # VolumeCard
│   │   ├── chapter/            # LessonView
│   │   ├── duel/               # DuelPanel、QuestionCard、FeedbackPanel、三张结算卡
│   │   └── ui/                 # RichText、LockedView、NotFoundView
│   ├── effects/                # fx.ts（Canvas 特效）、sfx.ts（WebAudio 合成音效）
│   ├── hooks/                  # useDocumentTitle
│   ├── lib/                    # 文案格式化、坐标工具
│   └── styles/                 # tokens / layout / pages / overlays / responsive
├── e2e/app.spec.ts             # 9 条端到端场景
├── playwright.config.ts
├── vite.config.ts / vitest.config.ts
└── tsconfig*.json
```

## 架构说明

- **内容与逻辑分离**：加题、改讲义只动 `src/data/`；判题、解锁、存档清洗在 `src/domain/`，全部是纯函数，可独立单测。
- **单一状态源**：`gameStore` 统一管理持久化进度（`progress`）、当前一局（`run`）、连击、破境弹层与提示条。答题、扣血、结算奖励、写入存档都在 store 内一次完成，UI 只负责呈现。
- **运行时健壮性**：
  - 存档键沿用 `prom-jianghu-v1`，旧进度可直接继承。
  - 读档时按白名单清洗：只保留题库中真实存在的题目 / 章节 / 卷，去重错题，忽略未知字段与原型污染字段；坏 JSON、禁用 Storage、写入配额异常都不会让页面崩溃。
  - 判题对非法作答（非数组、非字符串、越界下标等）一律安全判错，不抛异常。
  - 富文本 `RichText` 直接产出 React 节点，不再拼接 `innerHTML`，天然免疫 XSS。
  - 顶层 `ErrorBoundary` 在未预期渲染异常时给出可恢复页面，避免整页白屏。
  - 背景画卷、浮尘、Canvas 特效、全局监听、计时器均在 React 生命周期内正确清理，兼容 StrictMode 双挂载。
- **离开拆招页面即弃局**：章节 / 论剑 / 闭关之外的页面会自动清空当前局但保留已保存进度，与原版一致。
- **无障碍与输入细节**：历史卡片使用原生链接 / 按钮；弹层支持 `Esc` 关闭；填空支持输入法组词回车不误提交；`prefers-reduced-motion` 下关闭动效。

## 新增内容的方法

1. 在 `src/data/chaptersVol*.ts` 中新增一章，使用 `q(...)` 写选择 / 多选、`fq(...)` 写填空；若开新卷，在 `src/data/chapters.ts` 汇总。
2. 在 `src/data/volumes.ts` 把章节 id 加进对应卷的 `chapters`；新增守关人写入 `src/data/bosses.ts`，并在卷的 `boss` 字段引用。
3. 新增图鉴条目到 `src/data/codex.ts`，`from` 指向解锁它的章节 id。
4. 运行 `pnpm test`：`curriculum.test.ts` 会校验题目 id 唯一、答案下标合法、填空有可接受答案、卷 / 章 / Boss / 图鉴引用一致、Boss 题量足够、境界递增等。若新增了内容，记得同步更新测试中的内容规模断言。

## 测试覆盖

- **单元测试（48 条）**
  - `curriculum.test.ts`：36 道题、6 章、2 座论剑台、15 条图鉴、4 卷、6 重境界的完整性与引用一致性。
  - `quiz.test.ts`：单选 / 多选 / 填空判题、NFKC 与空白 / 引号 / 括号宽松匹配、各种非法输入。
  - `progress.test.ts`：存档清洗、坏 JSON / 存储异常兜底、原型污染防护、境界阈值、解锁与通关、下一目标。
  - `paths.test.ts`：URL 生成、旧 hash 映射、拆招路由判定。
  - `gameStore.test.ts`：开局守卫、章节全对 / 部分正确 / 重战 / 连击 / 全通赏、跨境界弹层延迟、闭关划错题、论剑胜负、重复挑战不重复发赏、音效与重置。
- **端到端测试（9 条）**：真实浏览器下验证深链刷新、旧 hash 重定向、404 / 未解锁、章节全流程、多选勾选、填空空答与回车提交、错题闭环、论剑得胜解锁卷二、论剑惜败重整、音效与重置持久化；每个场景同时断言控制台无报错、无未捕获异常。
