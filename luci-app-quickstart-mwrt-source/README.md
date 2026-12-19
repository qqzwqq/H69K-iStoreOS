# QuickStart MWRT Dashboard

独立源码项目：`luci-app-quickstart-mwrt`。

本项目把 MWRT H69K 固件首页的原版视觉与仪表盘体验，移植为 iStoreOS QuickStart 首页中的独立卡片。点击卡片后进入独立 MWRT 仪表盘页面。

## 当前阶段

<badge>源码已收到并完成审计</badge>

已收到 `Mwrt原版首页提取_v1.0.zip`，并核对原版入口、10,527 行 Lua 模板、4 段 CSS、18 段 JS、H69K 机型图、接口字段表、接口清单、布局结构和运行依赖。审计报告见 [docs/ORIGINAL-SOURCE-AUDIT.md](docs/ORIGINAL-SOURCE-AUDIT.md)。

**当前仍处于移植开发阶段，不是可安装版本。** 原版模板依赖 MWRT 的 LuCI 主题壳和多组 Mwrt 专属控制器，不能简单复制后就宣称在 iStoreOS 上可用。接下来会保留原版 DOM/样式/动画和只读状态面板，逐项处理主题路径、Lua 模板变量、H69K 数据接口和缺失控制器。

## 目标与边界

- QuickStart 首页只增加 `plugin.mwrt` 独立卡片；不替换 iStoreOS 原生首页，也不修改官方 QuickStart 内置卡片。
- 卡片添加、移除和位置由 QuickStart 首页布局编辑器管理；移除只隐藏卡片，不卸载插件。
- 点击卡片进入独立 MWRT 仪表盘页面；不占用原版 `admin/modeminfo` 路由。
- 第一阶段只读采集 H69K 系统、网络、存储、负载、内存、温度和可用的 MT5700 状态。
- 不修改网络、防火墙、NAT、WAN、路由、无线或转发配置。
- 不复制 QuickStart 的 Vue runtime；遵守 `quickstart-card-v1` ABI。
- 24.10 与 25.12 分开验证，先以 H69K ARM64 / iStoreOS 25.12 为首个构建目标。

## 已确认的原版首页

- 页面入口：原版 `controller/modem.lua` 第 6 行，`admin/modeminfo` → `template("zmode/modem_info")`。
- 主模板：`modem_info.htm`，约 893 KB；另有去 Lua 标签静态对照版。
- 样式与脚本：4 段内联 CSS、18 段内联 JS，均有原模板行号索引。
- 布局：Hero、设备总览、三组圆环、快捷磁贴、蜂窝区、固件横幅及浮窗。
- 主数据源：`/cgi-bin/router3d-data`，原版每 2.5 秒轮询，服务端缓存 3 秒；只读 `/proc`、`/sys`、UCI、ubus 与缓存，不调用 AT。
- H69K 特殊网口逻辑已存在于原版 CGI：单独枚举 `eth0/eth1/eth2`，兼容 RK3568 GMAC 与 RTL8125 PCIe 网口。

## 目录规划

```text
luci-app-quickstart-mwrt-source/
├── Makefile
├── control
├── README.md
├── docs/
│   ├── PORTING-PLAN.md
│   ├── ACCEPTANCE.md
│   └── ORIGINAL-SOURCE-AUDIT.md
└── root/
    ├── usr/share/quickstart/cards.d/mwrt.json
    ├── usr/lib/lua/luci/controller/mwrt_dashboard.lua
    ├── usr/lib/lua/luci/view/quickstart_mwrt/dashboard.htm
    ├── www/cgi-bin/router3d-data
    └── www/luci-static/quickstart-mwrt/
```

## QuickStart 卡片显示/隐藏

QuickStart 外部卡片通过 `/usr/share/quickstart/cards.d/` 注册。用户从首页「自定义首页 / 添加模块」添加 `MWRT 系统仪表盘`，通过布局编辑器移除即可隐藏。该操作只影响首页布局，不会卸载插件或删除数据；MT5700 卡片与 MWRT 卡片互不影响。

## 构建与验收

正式构建工作流和安装包需在原版模板、只读 CGI、卡片 manifest、Lua 路由及静态资源适配完成后建立。至少通过：

1. JS/Lua/JSON/CGI 静态检查；
2. iStoreOS 25.12 H69K ARM64 APK 构建；
3. 卡片注册、添加、移除与再次添加；
4. 首页仪表盘加载、H69K 整机图、CPU/内存/温度/网口/流量数据刷新；
5. 缺少 MT5700 缓存或 Mwrt 专属服务时，显示空状态而不是报错或伪造数据；
6. 确认没有修改网络/防火墙/WAN/路由配置。

构建和设备验证通过前，不应将其视为可安装正式版本。
