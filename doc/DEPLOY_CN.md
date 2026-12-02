# Shower 本地 Wrangler 部署说明（当前账号）

本文记录把本仓库发布到 **bob 的 Cloudflare 账号**时实际使用的配置和命令，方便以后重新发布或换机器操作。

## 1. 当前线上状态

| 项目 | 值 |
| --- | --- |
| Worker 名称 | `shower` |
| 访问地址 | <https://shower.baibobmail.workers.dev> |
| Cloudflare 账号 | `bob`（`1e8de889ca0a0551ef4f67748ca83b77`） |
| KV 命名空间 | `shower-pb`，ID `21362e760d1541a39dc2ea0c0d7c28d0` |
| R2 存储桶 | `shower-pb` |
| 定时任务 | `0 0 * * *`（每天清理 R2 垃圾对象） |
| 当前版本 ID | `f6106cdd-9488-4258-953b-39fcb1c12678` |
| 部署目录 | `D:\AI\doubao\claudeflare\shower` |

线上首页已验证返回 HTTP 200。

## 2. 本次对仓库做的修改

- `wrangler.toml`
  - `name`: `pb` → `shower`
  - `workers_dev`: `false` → `true`（使用 `workers.dev` 子域名，不再绑定原作者的 `shz.al`）
  - 注释掉原来的 `[[routes]]` / `custom_domain = "shz.al"`
  - KV ID 换成新创建的 `shower-pb`
  - R2 bucket 换成 `shower-pb`
  - `DEPLOY_URL` 设为实际地址 `https://shower.baibobmail.workers.dev`
  - `REPO` / `INDEX_PAGE_TITLE` / `TOS_*` 改为当前项目信息
- `package.json`
  - 增加 `pnpm.onlyBuiltDependencies`，允许 `esbuild` / `msw` / `workerd` 执行安装脚本。

> 注意：`DEPLOY_URL` 必须和真实访问地址一致。前端会把这个地址编译进静态资源，改地址后必须**重新构建前端并重新部署**。

## 3. 一次性准备（新机器或账号）

```bash
# 进入项目目录
cd /d/AI/doubao/claudeflare/shower

# 1. 确认登录 account
pnpm exec wrangler whoami
# 若未登录：
pnpm exec wrangler login

# 2. 创建 KV 和 R2（本账号已创建，下面命令仅换账号/换名字时用）
pnpm exec wrangler kv namespace create shower-pb
pnpm exec wrangler r2 bucket create shower-pb

# 3. 把命令输出的 KV id / bucket name 填入 wrangler.toml
#    binding 必须保持 PB / R2，不要改。

# 4. 安装依赖
pnpm install

# 5. 构建前端
pnpm build:frontend

# 6. 试打包（可选，不会上传）
pnpm build

# 7. 正式发布
pnpm run deploy
```

> **重要**：这里必须用 `pnpm run deploy`，不能用 `pnpm deploy`。  
> pnpm 10 的 `pnpm deploy` 是内置命令，会报 `ERR_PNPM_NOTHING_TO_DEPLOY`。

## 4. 日常更新发布（最常用）

```bash
cd /d/AI/doubao/claudeflare/shower

git pull
pnpm install
pnpm build:frontend
pnpm run deploy
```

如果只改了 Worker 后端（`worker/`、`shared/`），前端没变，理论上可以只执行 `pnpm run deploy`；但本项目前端会注入 `DEPLOY_URL`，保险起见建议每次都跑 `pnpm build:frontend`。

## 5. 本地开发调试

```bash
# 终端 1：构建“开发版前端”，让 API 指向本地 Worker
pnpm build:frontend:dev
pnpm dev
# 打开 http://localhost:8787

# 终端 2：Vite 前端热更新（可选）
pnpm dev:frontend
```

其余常用检查：

```bash
pnpm lint
pnpm typecheck
pnpm test
```

## 6. 绑定自己的域名（可选）

当前使用 `workers.dev` 子域名。若要换成自己的域名（例如 `paste.example.com`，且该域名已托管在 Cloudflare）：

1. 修改 `wrangler.toml`：

```toml
workers_dev = false

[[routes]]
pattern = "paste.example.com"
custom_domain = true

[vars]
DEPLOY_URL = "https://paste.example.com"
```

2. 重新构建并发布：

```bash
pnpm build:frontend
pnpm run deploy
```

3. 确认 DNS 记录已在 Cloudflare 中创建并能访问。

## 7. 运维与排错命令

```bash
# 查看当前登录账号和权限
pnpm exec wrangler whoami

# 查看远端 KV / R2
pnpm exec wrangler kv namespace list
pnpm exec wrangler r2 bucket list

# 查看部署历史
pnpm exec wrangler deployments list

# 实时日志
pnpm exec wrangler tail shower

# 回滚到指定版本
pnpm exec wrangler rollback <version-id>

# 删除某条 paste
pnpm delete-paste <name-of-paste>

# 列出 KV 中所有 paste
pnpm -s wrangler kv key list --binding PB > kv_list.json

# 验证线上站点
curl -I https://shower.baibobmail.workers.dev/
```

常见提示：

- `Proxy environment variables detected`：只是 wrangler 提示检测到代理环境变量，不影响部署。
- `Ignored build scripts`：若前端构建正常可忽略；若 esbuild/workerd 报错，执行 `pnpm approve-builds` 或确认 `package.json` 中的 `pnpm.onlyBuiltDependencies`。
- 部署报路由/域名错误：通常是 `workers_dev = false` 但 `pattern` 指向了不属于当前账号的域名（例如原作者的 `shz.al`）。
- 生成的短链接域名不对：99% 是 `DEPLOY_URL` 与真实地址不一致，改完后重新执行 `pnpm build:frontend && pnpm run deploy`。

## 8. 安全提醒

- 当前 `BASIC_AUTH = {}`，即**所有人都可以上传**。若只想自己上传，可在 `wrangler.toml` 配置 bcrypt 哈希密码，生成方式见 `scripts/bcrypt.js` 和 README 的 Auth 章节。
- KV / R2 的 ID 和 bucket 名不是密钥，但属于环境配置；提交到公开仓库前请确认是否符合你的预期。
- 如需真正保密，请使用项目的客户端加密功能或密码保护粘贴，而不是依赖“没人知道 URL”。
