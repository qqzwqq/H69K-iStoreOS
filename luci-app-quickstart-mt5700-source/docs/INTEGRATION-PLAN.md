# QuickStart / MT5700 集成调查与实现计划

## 宿主约束

- QuickStart 首页现有卡片运行时 ABI：`quickstart-card-v1`。
- QuickStart 后端可发现 `/usr/share/quickstart/cards.d/` 下的独立卡片定义。
- 独立卡片注册能力不等于能够扩展内置流量统计卡片；本项目禁止退化为单独增加一张卡片。
- 下一步必须从 QuickStart 0.17.1 对应源码确认内置流量卡片是否暴露 slot/hook/extension registry。

## MT5700 数据来源

优先复用已安装 `luci-app-mt5700` 的现有读取结果和后端缓存。禁止在 QuickStart 前端直接打开串口或自行建立 AT 轮询。

目标字段：
- 网络注册/连接状态
- RSRP、RSRQ、SINR
- SSB PCI 与 0–7 波束质量
- 已测波束数量、最强波束

特别注意：`AT^NRSSBID?` 现有页面有节流行为；集成时必须保留该节流，不得因首页刷新而增加 AT 命令频率。

## 验收条件

1. QuickStart 原「流量统计」仍是同一张卡片，原字段与操作完整保留。
2. 5G 信号区位于该卡片内部，可折叠。
3. 首页显示刷新不超过每 5 秒一次；SSB 遵循原有缓存/节流策略。
4. MT5700 不可用时不影响流量卡片。
5. 桌面/手机布局和深色主题正常。
6. 不改变 modem0/eth3、拨号、路由、流量采集或月度清零逻辑。
