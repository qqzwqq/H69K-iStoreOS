# MWRT 固件资源提取说明

## 输入固件

目标文件：`mwrt-h69k-max-5.1.1169-r33382-squashfs-sysupgrade.img.gz`

## 环境

建议在 Ubuntu / Debian / WSL2 中执行：

```bash
sudo apt update
sudo apt install -y squashfs-tools gzip python3 coreutils
```

## 执行

在仓库根目录运行：

```bash
bash luci-app-quickstart-mwrt-source/tools/extract-mwrt-firmware.sh \
  /path/to/mwrt-h69k-max-5.1.1169-r33382-squashfs-sysupgrade.img.gz \
  ./mwrt-extracted
```

脚本会自动解压 gzip、扫描 SquashFS 的 `hsqs` 魔数并确定真实偏移，不把某个固件偏移写死；然后解出完整 rootfs、复制 `/www` 前端资源，并生成 SHA-256 清单。

## 输出

- `mwrt-extracted/rootfs/`：完整固件 rootfs，用于追踪 LuCI 路由、后端接口和资源依赖。
- `mwrt-extracted/frontend-assets/`：原始 `/www` 资源目录。
- `mwrt-extracted/frontend-assets.sha256`：前端文件哈希清单。
- `mwrt-extracted/EXTRACTION-INFO.txt`：固件文件名、SquashFS 偏移和提取环境记录。

## 上传给项目继续移植

提取完成后，优先把以下内容打包上传到本对话：

```bash
tar -czf mwrt-frontend-assets.tar.gz -C mwrt-extracted frontend-assets frontend-assets.sha256 EXTRACTION-INFO.txt
```

如果需要分析原版首页调用的 Lua/CGI 后端，再额外提供 rootfs 中相关的 `/www`、`/usr/lib/lua/luci`、`/usr/share` 内容。不要把整个 1GB rootfs 直接提交到 Git 仓库。

## 注意

- 该脚本只解包和复制文件，不会修改或刷写设备。
- 原始前端资源先保留原样，分析后再决定哪些资源可直接复用、哪些需要适配 LuCI/QuickStart。
- 字体、图标、JS/CSS 的授权与来源需要随资源清单记录。
