# QuickStart MWRT Dashboard

独立源码项目：`luci-app-quickstart-mwrt`。

本项目用于把 MWRT H69K 固件的首页视觉与仪表盘体验，移植为 iStoreOS QuickStart 首页中的一张独立卡片。点击卡片后进入完整 MWRT 风格仪表盘。

## 当前阶段

**正在进行固件资源提取准备；原版前端资源尚未进入仓库，当前仍不是可安装版本。**

目标固件为 `mwrt-h69k-max-5.1.1169-r33382-squashfs-sysupgrade.img.gz`。提取脚本位于 `tools/extract-mwrt-firmware.sh`，可自动定位 SquashFS 偏移、解出 rootfs、收集 `/www` 资源并生成 SHA-256 清单。实际资源分析仍需以成功解包的固件为准。

## 目标与边界

- QuickStart 首页只增加 `plugin.mwrt` 独立卡片；不替换 iStoreOS 原生首页，不修改官方 QuickStart 内置卡片。
- 卡片的添加、移除和位置由 QuickStart 首页布局编辑器管理；从首页移除卡片不卸载插件。重新添加即可恢复。
- 点击卡片进入独立 MWRT 风格完整仪表盘。
- 只读采集 H69K 系统、网络、存储、负载、内存、温度及 MT5700 状态。
- 不修改网络、防火墙、NAT、WAN、路由、无线或转发配置。
- 不复制 QuickStart 的 Vue runtime；遵守 `quickstart-card-v1` ABI。
- 24.10 与 25.12 分开验证，先以 H69K ARM64 / iStoreOS 25.12 包构建为首个目标。

## 目录规划

```text
luci-app-quickstart-mwrt-source/
├── Makefile
├── control
├── README.md
├── docs/
│   ├── PORTING-PLAN.md
│   └── ACCEPTANCE.md
└── root/
    ├── usr/share/quickstart/cards.d/mwrt.json
    ├── usr/lib/lua/luci/controller/mwrt_dashboard.lua
    └── www/luci-static/quickstart-mwrt/
        ├── mwrt.<content-hash>.js
        └── mwrt.css
```

## QuickStart 卡片显示/隐藏

QuickStart 外部卡片是独立目录项。用户通过首页「自定义首页 / 添加模块」添加 `MWRT 系统仪表盘`，通过布局编辑器移除即可隐藏。该操作只影响首页布局，不会卸载插件或删除数据；MT5700 卡片与 MWRT 卡片互不影响。此行为遵循 QuickStart 外部卡片协议，不另造一个无法被宿主识别的伪开关。

## 构建

当前尚未建立正式构建工作流；待原版资源和数据接口适配完成后，再补充 H69K ARM64 构建流程。正式构建与设备验证通过前，不应将其视为可安装正式版本。
