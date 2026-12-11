# 家乡味开发协作规范

状态: 生效
更新时间: 2026-12-12
适用范围: 本仓库所有小程序、后端、数据库、文档和部署相关改动

初始化说明: 本规范首次引入时仓库只有 `main`。该次提交作为分支体系初始化例外，完成后立即创建 `develop` 和 `env-test`，后续严格执行本规范。

## 1. 核心原则

- `main` 始终代表可发布版本。
- `develop` 是日常集成分支。
- `env-test` 是测试环境分支。
- 所有功能、修复和重构都通过临时分支和 Pull Request 进入长期分支。
- 不允许直接向 `main`、`develop`、`env-test` 推送提交。
- 一次提交只解决一个问题。
- 一次 PR 只包含一个可说明、可测试的目标。
- 金额、权限、订单状态、支付、退款和数据库变更必须附带验证证据。

单人开发阶段允许自己创建并合并 PR，但 PR、自动化检查和人工测试步骤不能省略。多人协作后，至少增加一名 Reviewer。

## 2. 长期分支

| 分支 | 用途 | 代码来源 | 部署环境 | 合并目标 |
| --- | --- | --- | --- | --- |
| `main` | 生产稳定版本 | `publish/*` 或 `fix/hotfix-*` | 生产 | 无 |
| `develop` | 日常集成分支 | `feat/*`、`fix/*`、`docs/*`、`refactor/*` | 开发 | `env-test` |
| `env-test` | 测试和验收 | `develop` | 测试 | `publish/*` |

### 2.1 `main`

- 只接受来自 `publish/*` 或 `fix/hotfix-*` 的 PR。
- 每个生产版本必须创建 `vX.Y.Z` 标签。
- 禁止功能分支直接合并到 `main`。
- 禁止在 `main` 上直接修改代码。
- 生产故障时允许创建 `fix/hotfix-*`，但仍然必须走 PR。

### 2.2 `develop`

- 日常开发的主集成分支。
- 功能、修复、文档和重构先合并到 `develop`。
- 合并前必须完成本地构建和对应测试。
- 不稳定的实验代码不得进入 `develop`。

### 2.3 `env-test`

- 只接受来自 `develop` 的 PR。
- 该分支用于测试环境部署和验收。
- 测试中发现的问题在功能分支或 `fix/*` 修复，先回 `develop`，再同步到 `env-test`。
- 禁止在 `env-test` 上直接修改业务代码。
- 发布前必须完成商品编辑、下单、支付、发货和退款的主流程回归。

## 3. 临时分支命名

分支名只使用小写英文字母、数字、点和连字符，不允许中文、空格、下划线和连续连字符。

格式:

```text
<type>/<short-description>
```

高风险或需要关联任务的改动可以使用:

```text
<type>/<ticket-id>-<short-description>
```

| 类型 | 用途 | 基线分支 | 示例 |
| --- | --- | --- | --- |
| `feat/*` | 新功能 | `develop` | `feat/product-editor` |
| `fix/*` | 非紧急缺陷 | `develop` | `fix/order-status-guard` |
| `refactor/*` | 不改变行为的重构 | `develop` | `refactor/product-service` |
| `docs/*` | 文档 | `develop` | `docs/deployment-guide` |
| `chore/*` | 构建、依赖和工具 | `develop` | `chore/ci-build-check` |
| `publish/*` | 上线准备 | `env-test` | `publish/v0.2.0` |
| `fix/hotfix-*` | 生产紧急修复 | `main` | `fix/hotfix-v0.2.1-payment-callback` |

命名要求:

- 描述使用 2 至 5 个英文单词。
- 分支名总长度不超过 60 个字符。
- 分支名描述结果或目标，不使用 `tmp`、`test1`、`new`、`misc` 等模糊名称。
- 合并后删除临时分支。

## 4. 提交规范

采用 Conventional Commits。

格式:

```text
<type>(<scope>): <subject>
```

允许的 `type`:

- `feat`: 新功能。
- `fix`: 缺陷修复。
- `refactor`: 不改变行为的重构。
- `test`: 测试。
- `docs`: 文档。
- `chore`: 工具、依赖和仓库维护。
- `perf`: 性能优化。
- `build`: 构建系统。
- `ci`: 持续集成。

常用 `scope`:

- `client`
- `server`
- `admin`
- `product`
- `order`
- `payment`
- `refund`
- `db`
- `docs`
- `infra`

示例:

```text
feat(admin): 增加商品编辑和上下架
fix(order): 禁止未发货订单确认收货
test(product): 覆盖商品更新字段白名单
docs: 补充开发协作规范
```

提交要求:

- subject 使用祈使语气，简洁说明结果。
- 一个提交只做一类改动。
- 不提交生成物、真实密钥、个人配置和调试日志。
- 修改依赖时同时提交对应的 `package-lock.json`。
- 禁止使用 `update`、`fix bug`、`changes` 之类无法说明内容的提交信息。

## 5. 标准开发流程

```mermaid
flowchart LR
  A[develop] --> B[feat/fix/docs branch]
  B --> C[本地构建和测试]
  C --> D[Push and PR to develop]
  D --> E[develop]
  E --> F[PR to env-test]
  F --> G[env-test regression]
  G --> H[publish branch]
  H --> I[PR to main and tag]
```

### 5.1 开始开发

```bash
git fetch --prune origin
git switch develop
git pull --ff-only origin develop
git switch -c feat/product-editor
```

要求:

- 必须从最新的目标基线创建分支。
- 不使用隐藏的本地旧分支作为基线。
- 不使用 `git pull` 产生未审查的合并提交。

### 5.2 本地开发与检查

每次提交前至少执行:

```bash
git diff --check
git status --short
```

后端改动:

```bash
cd server
npm ci
npm run build
```

小程序改动:

```bash
cd client
npm ci
npm run build:weapp
```

涉及页面交互、商品编辑、订单、支付或退款时，还必须完成对应的人工流程验证，并在 PR 中写明步骤和结果。

后端测试命令建立后，所有后端 PR 必须运行 `npm test`。订单、支付、退款、权限和商品状态机改动必须有自动化测试，不能只依赖编译通过。

### 5.3 提交与推送

```bash
git add <changed-files>
git commit -m "feat(admin): 增加商品编辑和上下架"
git push -u origin HEAD
```

禁止:

- `git add .` 后不检查暂存内容。
- 提交 `server/.env`。
- 提交 `node_modules`、`dist`、`.swc`、`uploads` 或开发者工具私有配置。
- 在共享分支上使用 `git push --force`。

### 5.4 创建 Pull Request

功能分支 PR 合并目标默认为 `develop`。

PR 标题使用与主要提交一致的 Conventional Commit 格式。

PR 描述必须包含:

```text
## 目标
本次改动解决什么问题。

## 改动
- 关键实现点
- 数据库或配置变化

## 验证
- [ ] 后端构建
- [ ] 小程序构建
- [ ] 自动化测试
- [ ] 人工流程

## 风险
- 可能影响的模块
- 回滚方式
```

涉及界面时附截图或短录屏。涉及接口时附请求和响应示例。涉及数据库时写明迁移、备份和回滚方案。

### 5.5 合并

- `feat/* -> develop`: Squash Merge。
- `fix/* -> develop`: Squash Merge。
- `docs/* -> develop`: Squash Merge。
- `develop -> env-test`: Merge Commit，保留集成链路。
- `publish/* -> main`: Merge Commit，并创建版本标签。
- `fix/hotfix-* -> main`: Merge Commit，并创建补丁版本标签。

合并前要求:

- 分支与目标分支无冲突。
- 必需检查通过。
- PR 描述中的验证项已完成。
- 没有未处理的 Review 问题。
- 暂存内容和工作区状态已经确认。

单人阶段不强制人工 Approval，但必须保留 PR 和验证记录。多人阶段要求至少一名 Reviewer。

## 6. 测试与发布

### 6.1 开发环境

- `develop` 合并后部署到开发环境。
- 开发环境可使用 mock 支付。
- 数据库可重置，但不得包含真实用户数据。

### 6.2 测试环境

1. 从 `develop` 创建 PR 到 `env-test`。
2. 合并后在测试环境部署。
3. 执行主流程回归。
4. 记录通过项和遗留问题。
5. 未通过时回到 `develop` 修复，不允许在 `env-test` 分支直接修复。

测试环境最低回归:

- 管理员新增商品。
- 管理员编辑商品。
- 管理员上架和下架商品。
- 用户只能看到已上架商品。
- 用户下单和支付。
- 管理员填写物流并发货。
- 用户查看物流和确认收货。
- 管理员处理退款。
- 普通用户无法访问管理员接口。

### 6.3 生产发布

```bash
git fetch --prune origin
git switch -c publish/v0.2.0 origin/env-test
git push -u origin HEAD
```

随后创建 `publish/v0.2.0 -> main` 的 PR。

发布前检查:

- `env-test` 已完成验收。
- 数据库备份可用。
- 环境变量和支付配置已核对。
- 小程序构建产物已确认。
- 后端迁移可回滚。
- 支付和退款使用真实小额订单验证。

发布后:

```bash
git switch main
git pull --ff-only origin main
git tag -a v0.2.0 -m "release v0.2.0"
git push origin v0.2.0
```

版本号遵循 Semantic Versioning:

- `MAJOR`: 不兼容的数据或接口变化。
- `MINOR`: 向后兼容的新功能。
- `PATCH`: 向后兼容的修复。

发布完成后，将 `main` 同步回 `develop` 和 `env-test`，避免分支漂移。

## 7. 紧急修复

生产事故从 `main` 创建热修复分支:

```bash
git fetch --prune origin
git switch main
git pull --ff-only origin main
git switch -c fix/hotfix-v0.2.1-payment-callback
```

流程:

1. 编写最小修复。
2. 增加失败复现和修复验证。
3. 创建 `fix/hotfix-* -> main` PR。
4. 合并后立即发布补丁版本。
5. 将 `main` 合并回 `develop` 和 `env-test`。

紧急不等于跳过验证。无法自动化验证的步骤必须在 PR 中写明人工证据和执行者。

## 8. 数据库与配置变更

- 数据库结构变更必须同时提供迁移方案和回滚方案。
- 生产迁移前必须备份。
- 不删除已有订单、支付和退款数据。
- API 变更优先保持向后兼容。
- 新环境变量必须同步更新 `server/.env.example`。
- 真实密钥只能存放在本机 `.env` 或服务器 Secret 中。
- `.env`、证书、私钥和微信支付密钥禁止进入 Git。

## 9. 分支保护

GitHub 上应为 `main`、`develop`、`env-test` 启用以下保护:

- 禁止直接 Push。
- 必须通过 Pull Request。
- 合并前分支必须与目标分支同步。
- 必需检查通过后才能合并。
- 禁止强推。
- 禁止删除长期分支。
- `main` 只允许 `publish/*` 和 `fix/hotfix-*`。
- `env-test` 只允许 `develop` 合并。

单人阶段不强制 Reviewer Approval。多人阶段要求至少一名 Approval 并解决全部会话。

## 10. 快速参考

```text
长期分支: main / develop / env-test
功能分支: feat/<short-description>
修复分支: fix/<short-description>
上线分支: publish/vX.Y.Z
热修分支: fix/hotfix-vX.Y.Z-short-description

功能 -> develop
develop -> env-test
env-test -> publish/vX.Y.Z
publish/vX.Y.Z -> main
main -> tag vX.Y.Z

禁止直接推送长期分支
禁止提交真实密钥
禁止跳过构建和验证
禁止在 env-test 上直接修代码
```
