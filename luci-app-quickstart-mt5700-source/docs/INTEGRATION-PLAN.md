# QuickStart MT5700 独立卡片实现记录

## 已确认的宿主接口

- QuickStart 首页独立卡片 ABI：`quickstart-card-v1`。
- QuickStart 后端扫描：`/usr/share/quickstart/cards.d/*.json`。
- 前端卡片使用 `/luci-static/quickstart/card-runtime-v1.js` 导入宿主 Vue runtime。
- 卡片 API 使用 manifest 的 `apiBase`，并由 LuCI 登录会话和 CSRF token 保护 POST 请求。

因此本项目采用官方支持的**独立卡片**机制，不改官方「流量统计」卡片，也不向其内部注入内容。

## 已实现的第一版文件

- `root/usr/share/quickstart/cards.d/mt5700.json`：注册 `plugin.mt5700`。
- `root/www/luci-static/quickstart-mt5700/mt5700.8d31a7f2.js`：Vue ESM 卡片组件。
- `root/www/luci-static/quickstart-mt5700/mt5700.css`：信号、SSB、流量样式。
- `root/usr/lib/lua/luci/controller/quickstart_mt5700.lua`：读取 MT5700 ubus RPC 和调用原生清零动作。

## 数据源映射

| 显示字段 | MT5700 来源 |
|---|---|
| RSRP / RSRQ / SINR / 制式 / PCI | `mt5700.at` 的 `AT^MONSC`，必要时 `AT^HCSQ?` |
| SSB 0–7 / 最强波束 / 实测数 | `mt5700.at` 的 `AT^NRSSBID?` |
| 累计 Down / Up / 峰值 / 起始时间 | `mt5700.usage`，Rust UsageTracker |
| 实时速率 | `mt5700.netrate`，按两次 sysfs 计数器差计算 |
| 清零 | `mt5700.usage_ctl`，动作 `reset` |

## AT 查询与节流

- `AT^MONSC`、`AT^HFREQINFO?`、`AT^HCSQ?` 已在 MT5700 StateCache 白名单中。
- 当前上游 `AT^NRSSBID?` 尚未进入 StateCache；仅靠前端 15 秒定时器不能保证与 MT5700 状态页共享缓存。
- 下一步需在 MT5700 fork 的 `state_cfg.rs` 为 `AT^NRSSBID?` 增加 15 秒刷新规则，设置 freshness/active 窗口，并同步更新缓存规则数量单测。
- 不能让 QuickStart 自己启动常驻 AT 轮询；卡片只在显示刷新时读取已有缓存。

## 验收条件

1. QuickStart 官方「流量统计」卡片完全不变，新增模块单独显示。
2. 信号指标与 MT5700 原插件同源，缺失值显示「—」，不伪造 0。
3. SSB 0–7 的 ID 按上报 ID 归位，未测量值显示无信号。
4. 实时速率通过物理 WAN 计数器差计算；累计、连接时长、峰值、清零直接使用 UsageTracker。
5. 清零后总流量和峰值立即更新，并尊重现有持久化开关。
6. 桌面/手机和明暗主题下无横向溢出。
7. MT5700 不可用时不影响 QuickStart 官方功能。
