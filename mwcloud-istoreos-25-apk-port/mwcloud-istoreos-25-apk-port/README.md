# MWRT 云控 · iStoreOS 25.12 单 APK 适配源码

本目录由用户上传的 `mwrt-mwcloud_1.0-r2-istore1_aarch64_generic.run` 拆包整理而来，目标为 HINLINK OPC-H69K / iStoreOS 25.12.x（`aarch64_generic`）。

## 单包方案

最终只生成一个 `mwcloud` APK，包内合并以下内容：

- 云控后端：ARM64 FRP/MQTT 客户端、服务脚本、配置和 CA。
- LuCI 管理页面：控制器、页面模板和二维码脚本。
- iStore 应用入口、元数据和图标。

该 APK 自身声明所需的系统依赖，由 iStoreOS 25.12 APK 包管理器处理。云控开关默认关闭，不会在安装后主动连接云端。

## 构建方式

使用本仓库的 GitHub Actions 工作流 **Build MWRT Cloud Control Single APK**。工作流会拉取 iStoreOS 25.12 源码，组装单包内容并针对 HINLINK OPC-H69K / `aarch64_generic` 构建 APK v3。

也可在匹配的 iStoreOS 25.12 SDK 中执行：

```sh
make package/mwcloud/compile V=s
```

生成文件位于 `bin/packages/` 对应架构/feed 目录中，文件名形如 `mwcloud-1.0-r4-aarch64_generic.apk`。

**不要把原 IPK 改名为 APK。** iStoreOS 25.12 使用 APK v3，必须由目标 SDK 的 APK 打包流程生成。

## 安装前注意

- 本目录是适配源码，不是已经构建完成的 APK 二进制文件。
- 如果构建包未使用路由器信任的签名密钥，路由器端可能需要按设备策略允许安装未签名包；只对可信来源的包操作。
- 后端包含预编译 ARM64 程序。构建通过不代表云端连接已验证，仍需在 H69K 设备上测试。
- 云控会连接原软件配置的 MWRT 云端。确认信任该服务后，再主动打开云控开关。
