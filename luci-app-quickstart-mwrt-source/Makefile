include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-quickstart-mwrt
PKG_VERSION:=0.1.0
PKG_RELEASE:=1

PKG_LICENSE:=GPL-2.0
PKG_MAINTAINER:=H69K Community

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-quickstart-mwrt
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=QuickStart MWRT System Dashboard
  DEPENDS:=+luci-base +luci-lua-runtime
  PKGARCH:=all
endef

define Package/luci-app-quickstart-mwrt/description
 Independent MWRT-style H69K system dashboard card for iStoreOS QuickStart.
 The dashboard is read-only and does not modify network or firewall settings.
endef

define Build/Compile
endef

define Package/luci-app-quickstart-mwrt/install
	$(INSTALL_DIR) $(1)/usr/share/luci-app-quickstart-mwrt
	$(INSTALL_DATA) ./README.md $(1)/usr/share/luci-app-quickstart-mwrt/README.md
	$(CP) ./root/. $(1)/
endef

$(eval $(call BuildPackage,luci-app-quickstart-mwrt))
