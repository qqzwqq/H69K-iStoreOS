include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-mwcloud
PKG_VERSION:=1.0
PKG_RELEASE:=3
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=MWRT / iStoreOS 25.12 port
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-mwcloud
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=3. Applications
  TITLE:=LuCI support for MWRT cloud remote access
  DEPENDS:=+libc +luci-base +luci-compat +luci-lua-runtime +mwcloud
endef

define Package/luci-app-mwcloud/description
 LuCI page for enabling, monitoring and binding MWRT cloud remote access.
endef

define Package/luci-app-mwcloud/install
	$(INSTALL_DIR) $(1)/usr/lib/lua/luci/controller $(1)/usr/lib/lua/luci/view/mwcloud
	$(INSTALL_DATA) ./files/usr/lib/lua/luci/controller/mwcloud.lua $(1)/usr/lib/lua/luci/controller/mwcloud.lua
	$(INSTALL_DATA) ./files/usr/lib/lua/luci/view/mwcloud/main.htm $(1)/usr/lib/lua/luci/view/mwcloud/main.htm
	$(INSTALL_DIR) $(1)/www/luci-static/resources/mwcloud
	$(INSTALL_DATA) ./files/www/luci-static/resources/mwcloud/mwqr.js $(1)/www/luci-static/resources/mwcloud/mwqr.js
endef

define Package/luci-app-mwcloud/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] && exit 0
rm -rf /tmp/luci-indexcache /tmp/luci-modulecache /tmp/cache/istore/installed.json
exit 0
endef

define Package/luci-app-mwcloud/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] && exit 0
rm -rf /tmp/luci-indexcache /tmp/luci-modulecache /tmp/cache/istore/installed.json
exit 0
endef

$(eval $(call BuildPackage,luci-app-mwcloud))
