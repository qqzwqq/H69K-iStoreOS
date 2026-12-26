include $(TOPDIR)/rules.mk

PKG_VERSION:=1.0
PKG_RELEASE:=3

META_TITLE:=MWRT 云远程访问
META_TITLE.en:=MWRT Cloud Remote
META_DESCRIPTION:=MWRT 云远程访问管理组件，提供设备绑定、云端状态管理及按需远程访问功能。
META_DESCRIPTION.en:=MWRT cloud remote access management with device binding, cloud status and on-demand remote access.
META_AUTHOR:=MWRT
META_TAGS:=net service
META_DEPENDS:=+mwcloud +luci-app-mwcloud
META_LUCI_ENTRY:=/cgi-bin/luci/admin/services/mwcloud
META_WEBSITE:=https://www.mwrt.net

# iStoreOS 25.12 meta.mk selects lib/apk/meta when CONFIG_USE_APK is enabled.
include $(TOPDIR)/package/meta.mk
