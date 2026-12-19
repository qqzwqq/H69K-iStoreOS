# MT5700 上游同步记录

## 同步基线

- 上游仓库：`https://github.com/LianXia233/luci-app-mt5700`
- 上游版本：`v2.2.1`
- 上游 main 提交：`9693ac817aa9b09824dc781264004ec6458ed7dd`
- 本项目卡片版本：`0.1.10`

## 上游架构变化

上游 v2.2.0 起将业务后端迁移为 Rust/Tokio 常驻进程 `mt5700d`，并由
`/usr/share/rpcd/ucode/mt5700.uc` 提供 LuCI/ubus 兼容接口。QuickStart
卡片继续通过 `mt5700` ubus 对象访问上游接口，不直接操作 TTY，也不复制
Rust 后端或其服务文件。

本卡片依赖的接口在 v2.2.1 中仍然存在：

- `mt5700.at`：只读信号查询命令。
- `mt5700.usage`：UsageTracker 累计快照。
- `mt5700.netrate`：当前统计来源的接口计数器。
- `mt5700.usage_ctl`：仅使用白名单动作 `reset`、`persist_on`、
  `persist_off`、`set_reset_day`、`set_source`。

## 本次同步内容

1. 卡片版本从 0.1.8 提升到 0.1.10。
2. 常规信号与流量快照仍每 5 秒刷新。
3. 将较长的 `AT^NRSSBID?` 从常规快照拆出，使用独立 `/ssb` API，
   首次加载立即读取，之后每 15 秒读取一次；与上游网络状态页每三轮
   （约 15 秒）查询 SSB 的节奏一致。
4. 连接时长继续使用 `usage.start_ts / usage.now_ts`，不再依赖额外的
   `AT^DSFLOWQRY`，与上游 UsageTracker 口径一致。
5. 清零和统计来源仍交由上游 `usage_ctl` / `netrate` 管理，不另建统计器。

## 运营商显示

卡片快照通过上游只读 AT 接口执行 `AT+COPS?`，解析当前注册运营商名称并显示在卡片标题副标题中；该命令不触发运营商扫描（不使用耗时的 `AT+COPS=?`）。若模组暂时未返回有效名称，卡片显示“运营商读取中”，信号与流量数据仍正常显示。

## 明确不做的事

- 不把上游 12 个 LuCI 管理页面复制进 QuickStart 卡片。
- 不打包第二份 `mt5700d` Rust 后端、init 脚本或 rpcd ucode 服务。
- 不直接访问模组串口、不启动独立 AT 轮询任务。
- 不更改上游拨号、WAN、防火墙、路由或 UCI 配置。
- 不修改 QuickStart 官方流量卡片；本卡片仍由布局编辑器独立添加/移除。

## 验证状态

源码接口已按上游 v2.2.1 核对；本次提交尚待 CI JS/Lua 检查、iStoreOS 包构建
及 H69K 实机验证。上游版本号同步不等于本卡片已通过设备验收。
