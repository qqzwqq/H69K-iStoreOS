# MWRT 原版首页源码审计与移植边界

审计输入：用户提供的 `Mwrt原版首页提取_v1.0.zip`，对应 MWRT H69K MAX 5.1.1169 r33382 固件。以下结论来自压缩包内原始模板、拆分脚本、接口表、字段表、依赖表和布局表，不把推测当作已验证行为。

## 1. 已确认的原版页面组成

- LuCI 入口：`controller/modem.lua` 第 6 行，`admin/modeminfo` → `template("zmode/modem_info")`。
- 主模板：`modem_info.htm`，10,527 行，约 893 KB；另有去 Lua 标签的静态对照版。
- 内联资源：4 段 CSS（约 380 KB）和 18 段 JS（约 420 KB），各自带原模板行号索引。
- 结构：`#P` → Hero（蜂窝/系统）→ 设备总览 `.dv-card` → CPU/内存/温度圆环 → 快捷磁贴 → 蜂窝模组区 → 固件横幅 → 浮窗。
- 图形：53 个内联 SVG、6 个 canvas、10 个 img、4 张 data-uri 内嵌图；另有 11 张 router3d 机型图（含 H69K 图）。
- 资源包还含 Font Awesome CSS/woff2、主题字体/图标、28 个 LuCI SVG、296 个行为管理应用图标，以及主题皮肤/全局注入文件。

## 2. 主数据通道

原版唯一主数据端点为免鉴权只读 CGI：`GET /cgi-bin/router3d-data`。

- 首页主轮询 2.5 秒；页面隐藏时跳过；XHR 超时 8 秒；未完成请求不排队。
- 服务端缓存 TTL 3 秒，减少重复 fork。
- 数据字段覆盖机型/固件/内核、uptime、CPU、内存、温度、overlay/eMMC、在线设备、连接数、WAN/LAN 地址与流量、网口、USB、默认出口、蜂窝缓存、Wi-Fi、无线桥接、音乐状态、多传感器温度及磁盘。
- 原版 CGI 只读 `/proc`、`/sys`、UCI、ubus 与落盘缓存，不调用 sendat/AT，不写网络配置。
- H69K 适配已在原脚本中包含：按 `eth0/eth1/eth2` 枚举 RK3568/RTL8125 网口，避免通用 OF_NAME/phydev 过滤漏掉 PCIe RTL8125。
- H69K 模组识别支持 Quectel USB ID/QMI 节点及 CSQ 缓存；缺少 Mwrt/QModem 取数缓存时，模组温度、CSQ 等字段应显示“暂无数据”，不能伪造。

## 3. 不可直接照搬的 LuCI 依赖

原始模板不是独立 HTML。它包含 Lua 模板变量和条件判断，并通过 `<%+header%>` / `<%+footer%>` 依赖主题外壳。原版主题壳还注入 cascade/argon/dark/aurora/flat/glass/water 等 CSS/JS。模板自身使用绝对路径 `/fontawesome/all.min.css`。

18 段脚本中，核心系统面板主要依赖 `/cgi-bin/router3d-data`；其他模块还访问 `admin/fancontrol/*`、`admin/modem/*`、`admin/display/*`、`admin/mwrtrepair/*`、`admin/services/mwbehav/topapps`、云服务及两个 Mwrt rpc 对象。iStoreOS/H69K 未提供这些 Mwrt 控制器和服务，不能把原版模板原封不动地部署后就宣称全部功能可用。

## 4. 移植实现约束

1. 保留原版 DOM、CSS、SVG、canvas、动画和设备总览的结构/视觉；只做必要的 LuCI 模板变量、静态资源路径和接口适配。
2. 新入口采用独立 LuCI 路由（计划：`admin/services/quickstart-mwrt/dashboard`），由 QuickStart 的 `plugin.mwrt` 卡片打开；不占用或覆盖 `admin/modeminfo`，不替换 iStoreOS 原生首页。
3. 卡片注册必须使用宿主 `quickstart-card-v1` manifest，添加/移除仍由 QuickStart 首页布局编辑器控制。
4. 第一阶段只启用只读系统状态。所有原版会改变风扇、SIM、Wi-Fi、WAN/LAN、网口、模组、电源/音频等状态的动作均须隐藏、禁用或明确跳转到目标系统已有页面；不得伪造成功响应，也不得复刻 Mwrt 写配置控制器。
5. 原版 2.5 秒主轮询可保留；其他轮询按模块是否真实存在决定启用，避免对缺失接口持续请求。
6. 机型图使用原包中的 `router3d/h69k.png`。主 CGI 返回的模型标识是 `H69K MAX`，模板服务端机型标识是 `H69K`；前端的机型映射会对未知 CGI 型号回退到模板注入型号，移植时必须保留/明确这条回退，避免整机图丢失。
7. H69K 的原版页面在 Lua 预处理阶段按 `/tmp/sysinfo/model` 与 `board_name` 识别机型。iStoreOS 主题不是 Mwrt 主题，因此必须使用 iStoreOS 的 header/footer，不能安装或全局注入整套 Mwrt 主题来“凑效果”。

## 5. 当前验证状态

- 已读取并检查上传 ZIP 的目录与关键文档。
- 原始 `router3d-data` 脚本通过 POSIX `sh -n` 语法检查。
- 资源归属、页面 DOM、接口族、定时器和 H69K 特殊网口处理已核对。
- 尚未把原版模板/资源装入插件、尚未完成 LuCI/QuickStart 适配、尚未运行 iStoreOS 构建、尚未在 H69K 设备验证。因此当前分支仍是开发状态，不是可安装版本。

## 6. 资源来源目录

压缩包内：
- `01_页面入口与模板/`：原模板、静态去 Lua 版、控制器摘录、CSS/JS 与行号索引。
- `02_图标字体图片/`：router3d、Font Awesome、主题图标字体、LuCI SVG、应用图标。
- `03_样式与皮肤/`：主题 CSS、Aurora 等皮肤、注入脚本、主题模板。
- `04_数据接口/`：原版 CGI、字段表、接口清单。
- `05_依赖与布局/`：依赖清单、DOM 布局结构。
