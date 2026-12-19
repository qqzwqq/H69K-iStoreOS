# MWRT 首页移植实施计划

## 阶段 1：原版资源提取与审计

**已完成资料核对**

已收到并检查 `Mwrt原版首页提取_v1.0.zip`：
- `modem_info.htm` 原版 Lua LuCI 模板与去 Lua 静态对照版；
- 4 段 CSS、18 段 JS，均有模板行号索引；
- H69K 整机图、Font Awesome、主题字体/图标、SVG 与其它图片；
- `router3d-data` 原始 CGI、字段表、接口清单；
- 依赖清单、首屏资源加载顺序、DOM 布局结构。
- 原始 CGI 已通过 POSIX `sh -n` 语法检查。

详细审计见 [ORIGINAL-SOURCE-AUDIT.md](ORIGINAL-SOURCE-AUDIT.md)。

## 阶段 2：QuickStart 独立卡片

- 注册 ID：`plugin.mwrt`。
- ABI：`quickstart-card-v1`。
- 卡片只作为入口，不在 QuickStart 首页复制整套仪表盘。
- 使用宿主提供的 Vue runtime，不打包第二份 Vue。
- 添加/移除由 QuickStart 布局编辑器管理；移除卡片不卸载插件。
- 点击卡片进入独立 LuCI 仪表盘路由，不占用原版 `admin/modeminfo`。

## 阶段 3：原版页面与只读数据适配

- 保留原版 DOM 结构、主要 CSS、SVG/canvas、设备图、圆环和动画；只修改 LuCI 模板变量、静态资源路径、主题 header/footer 适配点。
- 使用 iStoreOS 自己的 LuCI header/footer；不安装 MWRT 主题，不向全局 `header.ut` 注入 MWRT 皮肤。
- 主状态数据以原版 `router3d-data` 字段契约为准：设备型号、固件、运行时间、CPU、内存、温度、overlay/eMMC、在线终端、连接数、WAN/LAN、网口、USB、出口、Wi-Fi、蜂窝缓存和磁盘。
- 保留原版 2.5 秒前端轮询与 3 秒服务端缓存节奏；页面隐藏时暂停，单次请求未返回时不叠加请求。
- 适配 H69K 特殊网口映射（eth0/eth1/eth2）与 H69K 型号/整机图回退。
- MT5700 状态只复用现有插件已经提供的缓存/ubus 数据；不新增 AT 轮询，不打开串口。
- 缺失的 Mwrt 服务、控制器、rpc 对象必须优雅降级。风扇、SIM、Wi-Fi、WAN/LAN、网口、模组、电源/音频等写操作不移植为伪成功接口；第一阶段隐藏/禁用这些控制入口。
- 原版主 CGI 是免鉴权只读端点；目标包部署时要明确本机访问边界与 LuCI 鉴权方案，不能误把“只读”理解成“没有信息暴露风险”。

## 阶段 4：构建与验证

- 静态检查 JSON、JavaScript、Lua、POSIX shell。
- 在 iStoreOS 25.12 / H69K ARM64 构建 APK。
- 再单独评估 24.10 兼容性。
- 检查 QuickStart 卡片发现、添加、移除、重新添加、点击进入仪表盘。
- 验证 MT5700 卡片和官方首页其它卡片不受影响。
- 实机验证只读权限、刷新、手机/桌面布局和明暗主题。
- 确认不修改网络、防火墙、WAN、路由、无线或转发配置。

## 当前状态

阶段 1 资料审计完成；阶段 2/3 尚未完成代码接入。当前分支仍为开发骨架，不是可安装版本。