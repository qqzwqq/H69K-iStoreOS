# MWRT 云控 · iStoreOS 25.12 APK 适配源码

本目录由用户上传的 `mwrt-mwcloud_1.0-r2-istore1_aarch64_generic.run` 拆包整理而来，目标是 HINLINK OPC-H69K / iStoreOS 25.12.x（`aarch64_generic`）。

## 适配内容

- 原自解压 `.run` + 旧 IPK 安装方式，改为 OpenWrt 25.12 SDK 构建 APK v3 的三个独立包：
  - `mwcloud`：云控后端、ARM64 FRP/MQTT 客户端、服务脚本和 CA。
  - `luci-app-mwcloud`：LuCI 管理页面。
  - `app-meta-mwcloud`：iStore 应用图标和应用元数据。
- 云控后端增加 `libgcc` 依赖（原 MQTT 二进制动态依赖 `libgcc_s.so.1`）。
- 保留 `/etc/config/mwcloud` 为配置文件，并保留升级保留列表。
- 保留原来的云控关闭默认值 `enabled '0'`。安装时可登记服务自启动，但服务入口受 UCI 开关控制，默认不会发起云连接。
- 安装/卸载脚本由 OpenWrt 25.12 SDK 生成 APK v3 scriptlets 和 conffile 记录。

## 构建方式

需要与目标系统匹配的 iStoreOS/OpenWrt 25.12.6 SDK，并且 SDK 的 host tools 中包含 `apk mkpkg`。

将本目录下三个 `package/` 子目录复制到 SDK 的 `package/` 下，然后执行：

```sh
make package/mwcloud/compile V=s
make package/luci-app-mwcloud/compile V=s
make package/app-meta-mwcloud/compile V=s
```

生成的 APK 位于 `bin/packages/aarch64_generic/` 下，具体 feed 子目录取决于 SDK 配置。

**不要把原 IPK 改名为 APK。** iStoreOS 25.12 使用 APK v3/ADB 格式，和旧版 gzip/tar IPK 容器不是同一种格式。官方 SDK 使用 `apk mkpkg` 生成 APK v3 包。

## 安装前注意

- 当前交付的是适配后的 SDK 源码包，**不是已经构建完成的 `.apk` 二进制包**。必须在匹配的 25.12 SDK 中运行 `apk mkpkg` 才能得到有效 APK v3。
- 如果构建包未使用路由器信任的签名密钥，路由器端可能需要 `apk add --allow-untrusted` 安装；不要对来源不可信的包这样操作。
- 后端包含预编译 ARM64 程序。SDK 会生成 APK 并检查依赖元数据，但仍需在 H69K 设备上做实际运行测试。
- 云控会连接原软件配置的第三方 MWRT 云端。确认信任该服务后再主动打开云控开关。
