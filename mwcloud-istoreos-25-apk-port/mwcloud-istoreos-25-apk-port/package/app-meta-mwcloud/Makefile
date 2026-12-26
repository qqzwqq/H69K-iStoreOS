include $(TOPDIR)/rules.mk

PKG_NAME:=app-meta-mwcloud
PKG_VERSION:=1.0
PKG_RELEASE:=3
PKG_MAINTAINER:=MWRT / iStoreOS 25.12 port
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/app-meta-mwcloud
  SECTION:=meta
  CATEGORY:=iStore
  TITLE:=MWRT cloud remote access app metadata
  DEPENDS:=+libc +mwcloud +luci-app-mwcloud
endef

define Package/app-meta-mwcloud/description
 iStore application metadata and icon for MWRT cloud remote access.
endef

define Package/app-meta-mwcloud/install
	$(INSTALL_DIR) $(1)/usr/lib/opkg/meta $(1)/www/luci-static/resources/app-icons
	$(INSTALL_DATA) ./files/usr/lib/opkg/meta/mwcloud.json $(1)/usr/lib/opkg/meta/mwcloud.json
	$(INSTALL_DATA) ./files/www/luci-static/resources/app-icons/mwcloud.png $(1)/www/luci-static/resources/app-icons/mwcloud.png
endef

define Package/app-meta-mwcloud/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] || rm -f /tmp/cache/istore/installed.json
exit 0
endef

define Package/app-meta-mwcloud/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] || rm -f /tmp/cache/istore/installed.json
exit 0
endef

$(eval $(call BuildPackage,app-meta-mwcloud))
