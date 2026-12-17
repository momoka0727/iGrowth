# iGrowth 成长手账

iGrowth 是一个本地优先的中文手账 PWA。首页的像素伙伴会陪你完成任务，日历可以安排未来的学习与生活，统计页显示最近七天的专注和累计完成情况。

## 先试用

```sh
# 本项目在 Node 24 上开发，pnpm 版本由 package.json 固定
pnpm install --frozen-lockfile
pnpm dev
```

打开终端中显示的地址。开发模式使用热更新。测试安装与断网访问时用生产预览。

```sh
pnpm check
pnpm build
pnpm preview --ip 127.0.0.1 --port 8787
```

在本机浏览器打开 [生产预览](http://127.0.0.1:8787)。再次构建前先用 Ctrl+C 停止预览，构建后重新启动，让 Wrangler 读取新的静态文件清单。

- **开始自己的手账**　首次打开有旅行倒计时、五条任务和一条专注示例。可在右上角的「设置 → 清除示例数据」一次移除。保存过编辑的任务会作为正式内容保留。
- **安排计划**　点首页旗帜编辑倒计时。点日期打开日历，选中一天再添加任务。可连续安排 7 天、30 天或 4 周。重复任务按日期独立存储，能单独改时间、勾选或删除，也可一起删除本组后续未完成项。
- **专注**　时间轴右侧的播放键关联该任务。专注页支持自由计时和 1 至 120 分钟倒计时。切换页面、锁屏或关闭后按时间戳恢复，回到应用时会补记到期的专注，按实际结束日期计入。提前停止时可以选择保存或放弃。计时结束不会自动勾选任务。
- **成长**　完成任务或保存专注可累积连续天数。日历彩点对应任务分类，小旗标记倒计时目标日。

## 安装与私用

使用 [Next.js 静态导出](https://nextjs.org/docs/app/guides/static-exports) 和 [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)。Workers 提供静态界面，无数据库绑定。没有内建账号系统。发布到可公开访问的地址会让其他人也能打开一份独立的空白应用。若要限制访问，请在自己的 Cloudflare 账号中配置访问控制，留意同时开放的 workers.dev 域名和预览链接。

```sh
# 仅在准备发布到自己的 Cloudflare 账户时使用
pnpm exec wrangler login
pnpm run deploy
```

手机使用部署后的 HTTPS 域名。iPhone 上在 Safari 点「分享 → 添加到主屏幕」，再从主屏幕打开一次，保持联网直到首页资源加载完成。支持安装的桌面和 Android 浏览器可用其安装菜单。首次安装和版本更新需要联网。首页出现「新版本可用」时，先保存未提交的表单，再点刷新。开发模式不注册离线缓存。

**请固定使用同一入口。** 端口、域名、浏览器、设备以及部分独立安装环境的存档各自独立。换入口之前在设置中导出 JSON，再在新入口确认恢复。手账使用 IndexedDB，浏览器清理网站数据、私密浏览结束或设备空间不足都可能造成数据丢失。请定期导出，并妥善保管明文备份。恢复前会校验格式和版本并提示覆盖，备份不含 Google 登录信息和同步配对。

## 角色制作

1. 在「伙伴 → 添加伙伴」描述伙伴，选择猫兔模板或自定义像素帧。
2. 复制页面生成的完整提示词，交给能输出 JSON 的工具，例如 ChatGPT。iGrowth 不会上传你的描述或调用生成接口。
3. 选择生成的 JSON 文件，或粘贴内容。确认预览后导入。两个初始伙伴也占槽位，可以先导出再删除。最多同时保存 5 个，至少保留 1 个。

可直接导入五帧动画示例 [青团](docs/mochi.json)，或复制下面的模板到角色文档输入框。

```json
{
  "version": 1,
  "name": "小杏",
  "shape": "cat",
  "coat": "#FFD890",
  "scarf": "#8AC9E3",
  "idle": "今天想先做什么？",
  "happy": "又攒下一颗星星！",
  "focus": "我在旁边等你"
}
```

可选的 `sprite` 包含 `palette` 和 `frames`。色板将单个英文字母或数字映射到六位十六进制颜色。每帧用字符串数组表示，点号代表透明，所有帧尺寸相同，宽高各为 8 至 48 像素，共 1 至 6 帧。角色上限 128 KB。导入只解析数据，不运行脚本。完整字段和生成提示词在 [lib/pets.ts](lib/pets.ts)。横幅使用内置 imagegen 生成，[美术说明](docs/art.md)保存了提示词。

## 系统日历

### 只用本地文件

「日历 → 同步日历」可以导出或导入 `.ics`。用系统日历打开导出的文件，或在系统日历里导出后选入 iGrowth。每次只交换文件中的定时任务。iGrowth 会按 UID 匹配重复日程，先预览变更，再确认导入。文件最大 5 MB。跳过全天、重复规则、超过 24 小时、缺少可解析时区或其他不支持的日程。导出包含示例任务，正式使用前建议清除示例。

### 通过 Google 日历双向同步

PWA 使用独立的 iGrowth 日历。同步由你在应用内发起，Google 账号可接入手机或电脑的系统日历。Apple 用户可参考[将 Google 日历活动添加到 Apple 日历](https://support.google.com/calendar/answer/99358?hl=zh-Hans)。应用不会直接访问设备的其他日历或 iCloud 数据。

1. 在自己的 Google Cloud 项目中启用 Calendar API，配置 OAuth 同意界面和测试用户。创建「网页应用」客户端，在「已获授权的 JavaScript 来源」加入使用的完整来源，例如 `http://127.0.0.1:8787` 或部署后的 HTTPS 域名。请勿在前端填写客户端密钥。
2. 在「系统日历同步 → 通过 Google 日历双向同步」粘贴客户端 ID，或在构建前通过 `NEXT_PUBLIC_GOOGLE_CLIENT_ID` 设置。点击「加载 Google 登录」，再授权新建专用日历。只请求 [calendar.app.created](https://developers.google.com/workspace/calendar/api/auth) 权限。应用按需加载 [Google Identity Services](https://developers.google.com/identity/oauth2/web/guides/use-token-model)，访问令牌只保留在内存。
3. 在系统日历启用相同 Google 账号并勾选 iGrowth。要从系统日历回写，请把日程放进这本日历。在同一浏览器、同一来源使用最初的客户端 ID 和账号再次授权，预览变更，确认同步。
4. 同步仅交换正式任务的标题、时间和匹配标识。完成状态、分类、角色、倒计时、专注记录和示例不会通过 Google 同步。仅处理有起止时间、不超过 24 小时、无受邀者的单次事件。删除需要单独确认。两端都修改的条目会保留并提示冲突。网络中断后重新预览，核对已经写入的条目。跨设备或清除浏览器数据后，原同步配对不会随手账 JSON 恢复，首次连接将建立新的专用日历。

## 维护

| 位置 | 用途 |
| --- | --- |
| `app/page.tsx`、`components/` | 页面导航、计时生命周期、各个功能面板 |
| `lib/model.ts`、`lib/store.ts` | 存档结构、日期任务、统计、IndexedDB 和多窗口版本检测 |
| `lib/ical.ts`、`lib/google.ts` | 文件交换、同步预览和日历 API |
| `lib/pixels.ts`、`lib/pets.ts` | 像素图标与角色定义，改图标后执行 `pnpm icons` |
| `scripts/offline.mjs`、`scripts/worker.js` | 根据产物生成带版本号的离线缓存 |
| `tests/` | 日期边界、重复安排、计时、角色、备份、日历往返和模拟同步 |

存档和角色格式当前均为版本 1。修改存档时先添加旧版到新版的迁移及回归测试，再更新读取和导入路径。发布前运行 `pnpm check` 和 `pnpm build`，用生产预览验证恢复备份、断网重开和应用更新。
