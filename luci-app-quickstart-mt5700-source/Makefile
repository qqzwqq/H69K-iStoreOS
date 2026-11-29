include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-quickstart-mt5700
PKG_VERSION:=0.1.0
PKG_RELEASE:=1

PKG_LICENSE:=GPL-2.0
PKG_MAINTAINER:=H69K Community

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-quickstart-mt5700
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=QuickStart MT5700 5G Signal Integration
  DEPENDS:=+luci-base
  PKGARCH:=all
endef

define Package/luci-app-quickstart-mt5700/description
 Read-only MT5700 5G signal integration for the existing QuickStart
 traffic statistics card. Does not create a separate homepage card.
endef

define Build/Compile
endef

define Package/luci-app-quickstart-mt5700/install
	$(INSTALL_DIR) $(1)/usr/share/luci-app-quickstart-mt5700
	$(INSTALL_DATA) ./README.md $(1)/usr/share/luci-app-quickstart-mt5700/README.md
endef

$(eval $(call BuildPackage,luci-app-quickstart-mt5700))
