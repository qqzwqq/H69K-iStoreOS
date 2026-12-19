# QuickStart MT5700 独立卡片实现记录

## 已确认的宿主接口

- QuickStart 首页独立卡片 ABI：`quickstart-card-v1`。
- QuickStart 后端扫描：`/usr/share/quickstart/cards.d/*.json`。
- 前端卡片使用 `/luci-static/quickstart/card-runtime-v1.js` 导入宿主 Vue runtime。
- 卡片 API 使用 manifest 的 `apiBase`，并由 LuCI 登录会话和 CSRF token 保护 POST 请求。

因此本项目采用官方支持的**独立卡片**机制，不改官方「流量统计」卡片，也不向其内部注入内容。

## 当前实现文件（0.1.10）

- `root/usr/share/quickstart/cards.d/mt5700.json`：注册 `plugin.mt5700`。
- `root/www/luci-static/quickstart-mt5700/mt5700.0b13cafe.js`：Vue ESM 卡片组件。
- `root/www/luci-static/quickstart-mt5700/mt5700.css`：信号、SSB、流量样式。
- `root/usr/lib/lua/luci/controller/quickstart_mt5700.lua`：读取 MT5700 ubus RPC 和调用原生清零动作。

## 数据源映射

| 显示字段 | MT5700 来源 |
|---|---|
| RSRP / RSRQ / SINR / 制式 / PCI | `mt5700.at` 的 `AT^MONSC`，缺值时才回退 `AT^HCSQ?` |
| SSB 0–7 / 最强波束 / 实测数 | `mt5700.at` 的 `AT^NRSSBID?`，独立 15 秒轮询 |
| 累计 下行 / 上行 / 峰值 / 起始时间 | `mt5700.usage`，Rust UsageTracker |
| 连接时长 | `mt5700.usage` 的 `start_ts / now_ts`，与上游 UsageTracker 统计周期一致 |
| 实时速率 | `mt5700.netrate`，按两次 sysfs 计数器差计算 |
| 清零 | `mt5700.usage_ctl`，动作 `reset` |

## AT 查询与节流

- `AT^MONSC`、`AT^HFREQINFO?`、`AT^HCSQ?` 已在 MT5700 StateCache 白名单中。
- 上游 `LianXia233/luci-app-mt5700` v2.2.1 的网络状态页将 SSB 按每三轮（约 15 秒）节流；本卡片也独立遵循 15 秒请求周期，不依赖上游必须存在 SSB StateCache。
- 另有用户维护的 `qqzwqq/luci-app-mt5700` fork 曾加入 `AT^NRSSBID?` 的 15 秒 StateCache 规则（提交 `1095f7da`，interval=15s、freshness=2、active=2）；若设备安装该 fork 补丁，可额外共享缓存，但不能把它当成上游 v2.2.1 的默认能力。
- QuickStart 卡片核心信号/流量每 5 秒读取；`AT^NRSSBID?` 通过独立 `/ssb` API 每 15 秒读取一次，与上游 `network_status.js` 的 `SSB_POLL_EVERY = 3`（每 3 轮约 15 秒）保持一致。
- 上游 v2.2.0 起采用 Rust/Tokio 常驻后端，rpcd ucode 插件仍保留 `mt5700.at`、`mt5700.usage`、`mt5700.netrate`、`mt5700.usage_ctl` 兼容入口；QuickStart 卡片只调用这些只读/受限动作，不自行连接串口或启动后台守护进程。
- 上游 v2.2.1（main `9693ac817aa9b09824dc781264004ec6458ed7dd`）为短信中心 UI 维护版本，未改变上述卡片依赖的 RPC 方法与 UsageSnapshot 字段。

## 验收条件

1. QuickStart 官方「流量统计」卡片完全不变，新增模块单独显示。
2. 信号指标与 MT5700 原插件同源，缺失值显示「—」，不伪造 0。
3. SSB 0–7 的 ID 按上报 ID 归位，未测量值显示无信号。
4. 实时速率通过物理 WAN 计数器差计算；累计、连接时长、峰值、清零直接使用 UsageTracker。
5. 清零后总流量和峰值立即更新，并尊重现有持久化开关。
6. 桌面/手机和明暗主题下无横向溢出。
7. MT5700 不可用时不影响 QuickStart 官方功能。
