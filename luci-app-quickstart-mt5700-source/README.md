# QuickStart MT5700 独立显示模块

独立源码项目：`luci-app-quickstart-mt5700`

当前版本：`0.1.22`。

本插件在 iStoreOS QuickStart 首页注册一张独立的 MT5700 显示卡片，完整展示 MT5700 插件里的 5G 信号与流量统计信息。

**重要：不修改、不嵌入、不替换官方 QuickStart「流量统计」卡片。** 官方卡片继续保持原样，本项目只新增自己的独立模块。

## 显示内容

### 信号显示
- 5G/蜂窝网络状态与制式角标
- 四格信号强度、RSRP、RSRQ、SINR
- SSB 0–7 波束矩阵
- 波束质量分级、实测数量、最强 SSB

### 流量显示
- 实时下行与上行速率
- 下行 / 上行 / 合计累计流量
- 与 MT5700 官方页面一致的累计时长（UsageTracker start_ts / now_ts）
- 峰值下行 / 上行速率（Mbps）
- 累计时长、峰值上下行速率和统计来源信息横向合并为一行，项目间留有间距；窄卡片可横向滑动查看，避免挤压换行
- 当前统计来源（实时 · 模组 AT / 物理网卡）、统计接口、每月自动清零日及持久化状态
- 使用 MT5700 后端原生清零操作，包含持久化数据
- 直接读取 MT5700 后台共享配置；在官方 `luci-app-mt5700` 修改统计来源、持久化和每月清零日后，QuickStart 卡片每 5 秒自动同步显示，不再提供重复设置控件。

## 运营商显示

- 卡片标题栏同步显示当前注册运营商，读取上游 MT5700 只读命令 `AT+COPS?`；无有效响应时显示“运营商读取中”，不阻断信号和流量信息。
- 兼容模组返回的 `CHN-UNICOM` / `CHN-UNiCOM` 等运营商别名，统一显示“中国联通”并加载联通图标；同时识别常见 PLMN 数字码及中英文运营商名称。

## 首页快捷入口

- 点击卡片标题「MT5700 网络状态」直接进入官方 `luci-app-mt5700` 的「移动网络 → 5G 模组管理 → 网络状态」页面（`/cgi-bin/luci/admin/modem/5g/status`）。
- 入口仅负责页面跳转，不复制官方页面，也不改动官方插件的数据与功能。

## 数据与安全边界

- 依赖已安装并正常运行的 `luci-app-mt5700`。
- 使用 MT5700 现有 ubus RPC、状态缓存和常驻 UsageTracker。
- 不直接访问串口，不启动独立 AT 后台任务，不改变拨号、WAN、路由或统计口径。
- 常规信号与流量每 5 秒刷新；较长的 `AT^NRSSBID?` 独立每 15 秒请求一次，与上游网络状态页的 SSB 节流周期一致。SSB 请求失败不会影响核心信号和流量显示。
- 实时速率通过 MT5700 `netrate` RPC 读取，与后台 `UsageTracker` 使用完全相同的 `netdev / modem` 来源；来源切换后下一轮刷新自动跟随。
- 不再单独发起 `AT^DSFLOWQRY` 读取连接时长，累计时长改用官方 UsageTracker 返回的 `start_ts / now_ts`，减少重复 AT 请求。
- 清零按钮只调用 MT5700 自带的 `usage_ctl reset`，不自行改写统计文件。
- MT5700 不可用时，卡片显示错误状态，不影响官方 QuickStart 卡片。

## QuickStart 兼容性

QuickStart 的 `quickstart-card-v1` 独立卡片 ABI 和 `/usr/share/quickstart/cards.d/` 注册目录已确认。插件通过 manifest 注册自己的卡片，使用宿主提供的 Vue runtime，不复制打包另一份 Vue。

### 首页尺寸与高度

- 标准模式最小宽度调整为 260px，避免首页多列布局被 300px 的旧限制卡住；最小高度保持 360px，确保完整信号矩阵和流量统计不被挤压。
- 紧凑模式保持 240×150px，可在首页紧凑/堆叠布局中使用。
- 卡片根容器跟随首页分配的高度（`height: 100%`），允许首页布局调整行高时卡片背景和内容容器同步拉伸。
- 实际宽度、行高和卡片位置仍由 QuickStart 首页布局编辑器管理；插件声明最小尺寸，不绕过宿主布局或自行保存另一份布局配置。

当前支持的目标版本为提供 `quickstart-card-v1` runtime 的 QuickStart 0.17.1 或更新兼容版本。

## 目录结构

- `root/usr/share/quickstart/cards.d/mt5700.json`：独立卡片注册清单。
- `root/usr/lib/lua/luci/controller/quickstart_mt5700.lua`：只读数据与清零 API。
- `root/www/luci-static/quickstart-mt5700/`：卡片 JS 和样式。
- `Makefile` / `control`：OpenWrt/iStoreOS 包构建定义。
- `docs/`：接口、缓存和验收记录。

## 构建状态

已同步对照上游 `LianXia233/luci-app-mt5700` v2.2.1（上游 main 提交 `9693ac817aa9b09824dc781264004ec6458ed7dd`），QuickStart 卡片版本提升至 0.1.22。适配仍通过上游兼容 ubus 对象 `mt5700` 的 `at`、`usage`、`netrate`、`usage_ctl` 方法，不复制或替换上游 Rust 后端；SSB 改为独立 15 秒轮询。接下来仍需通过 JS/Lua 静态检查、APK 构建，并在 H69K 上验证卡片注册、信号数据、清零及流量统计。**在构建和设备验证通过前，不应视为可安装正式版本。**


## 0.1.22 运营商显示优化

- 放大标题栏运营商图标与中文名称，统一视觉比例。
- 强制清除图标容器、图片元素和运营商名称上的背景、边框、圆角及阴影，保持透明、无底色的图标 + 名称布局。
- 窄屏自动缩小到适配尺寸，避免挤压连接状态。
