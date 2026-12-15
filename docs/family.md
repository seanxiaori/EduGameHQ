# Family shelf · 主站家庭游戏架

接入候选版。入口在英语 /family/ 及其他语言 /{lang}/family/。账号功能依赖 Cloudflare Pages Functions，单机游戏继续免登录。用户任选登录方式。首次验证创建成人账号，后续用同一种方式登录，邮箱和 Google 不自动合并。页面使用独立布局，不引入主站广告和统计脚本。葡萄牙语尚未覆盖的详情页回到英文。

## 数据边界

- 游玩记录、普通收藏沿用本站 localStorage。每日算术只保存当前日期、轮数和答对的题数。再次游玩不扣星，换日重新出题。登录时不上传本机历史、题目答案、单机存档或儿童资料。手动保存最多 100 个游戏链接，收藏和学习记录独立操作。家长手动勾选当天的练习项目和答对总数后点击同步，默认不选。保留最近 30 个有记录的日期，同日游戏取并集，答对数取较大值。可按日删除后重新选择。不会自动导入游玩历史。
- D1 保存带命名空间的成人身份 HMAC、会话摘要、手动同步的收藏与学习摘要、验证及限频数据。Resend 收到收件地址和邮件内容。Google 只请求 openid email，用服务端换回的令牌读取 UserInfo 核验身份，不读 Gmail。凭证及提供商返回值不写业务日志。不要在转发层记录请求体或回调查询串。
- 登录码在发起浏览器使用，10 分钟有效、最多 5 次。每邮箱每自然分钟 1 次、每小时 5 次，每 IP 每小时 20 次起登，全站每小时最多 15 次、每天 80 次发信，需与同一 Resend 账号其他项目共享额度。会话有效期 30 天。退出只撤销当前会话，删除账号会删除全部会话、云端游戏列表和学习记录。本地收藏和历史仍保留。过期记录不再有效，后续登录时清理。没有新增定时任务。
- 18 岁勾选只是自我声明。对低龄受众，公开前需复核各市场适用的年龄与监护人流程、数据保留、隐私告知、删除和第三方脚本隔离。不能把勾选当作已验证的监护人同意。美国场景可参考 [FTC 儿童隐私问答](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)。

## 联调前的外部配置

按环境核对配置。在生产前测试两条真实登录路径。不要把任何密钥加入仓库、客户端变量或聊天。

1. 复核 [Resend 域名](https://resend.com/domains) 所列 login.edugamehq.com 的记录，配置 DNS 并验证。保持追踪关闭。只给该域名配置发送权限。服务端 RESEND_API_KEY 使用安全的密钥绑定，发件地址为 login@login.edugamehq.com。[Resend 发送接口](https://resend.com/docs/api-reference/emails/send-email)
2. 在 [Cloudflare Pages 绑定](https://developers.cloudflare.com/pages/functions/bindings/) 中为预览环境使用单独的 D1，依次执行 migrations/0001_family.sql 和 migrations/0002_learning_profiles.sql（旧环境首次确认同步新游戏时会自动补上缺失的 activities 列，已有该列时请跳过 0002），绑定 FAMILY_DB。FAMILY_ORIGIN 必须等于固定 HTTPS 站点来源，不带路径和尾斜杠。FAMILY_SECRET 使用高熵随机值，至少 32 字符。它用于派生账户标识，轮换前需要迁移方案。
3. 按 [Google Web 应用授权流程](https://developers.google.com/identity/protocols/oauth2/web-server) 配置 Web 客户端、测试用户和精确回调地址。服务端绑定 GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET。回调为 FAMILY_ORIGIN 后接 /api/family/callback。生产如使用 www 主域，地址为 https://www.edugamehq.com/api/family/callback 。预览凭据与生产隔离。
4. 实际联调需经授权使用测试地址、测试账号。检查取消、拒绝、过期、重放、重登、跨设备保存与删除、同语言回跳和无凭据降级。复核广告隔离及同源脚本权限，完善公开隐私政策。没有配置时登录区停用，游戏架仍可使用。测试通过且具备对应发布授权后才可上线。回退可先关闭登录入口与凭据绑定并恢复旧版静态站，保留数据库。

只有 /api/family/* 使用家庭账号接口。游戏详情请求单独核对已发布清单，现有游戏继续读取静态页面，下架地址直接返回多语言 404。

## 本地测试

Node 23 下运行。模拟接口不发送邮件，不需要真实登录或密钥。Astro 本地服务器只提供页面。浏览器脚本用本机 Chrome，测试时拦截 API 和站外请求。

```sh
node scripts/test-family.mjs
npm run build
node_modules/.bin/astro dev --host 127.0.0.1 --port 4417
# 在另一终端运行
node scripts/test-family-browser.mjs
```

可选的 Cloudflare 本地运行时测试使用临时依赖目录，不更改项目锁文件。

```sh
FAMILY_TEST_TOOLS="$(mktemp -d)"
export FAMILY_TEST_TOOLS
npm install --prefix "$FAMILY_TEST_TOOLS" --ignore-scripts --no-audit --no-fund miniflare@4.20260730.0
node scripts/test-family-runtime.mjs
```
