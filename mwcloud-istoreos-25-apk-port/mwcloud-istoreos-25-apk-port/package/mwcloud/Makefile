include $(TOPDIR)/rules.mk

PKG_NAME:=mwcloud
PKG_VERSION:=1.0
PKG_RELEASE:=4
PKG_LICENSE:=GPL-2.0
PKG_MAINTAINER:=MWRT / iStoreOS 25.12 port
PKGARCH:=aarch64_generic

include $(INCLUDE_DIR)/package.mk

define Package/mwcloud
  SECTION:=net
  CATEGORY:=Network
  TITLE:=MWRT Cloud Control (Backend + LuCI + iStore)
  DEPENDS:=+libc +libgcc +curl +ca-bundle +uci +luci-base +luci-compat +luci-lua-runtime
endef

define Package/mwcloud/description
 Complete MWRT cloud remote access package for HINLINK OPC-H69K / iStoreOS 25.12.
 Includes ARM64 backend binaries, service scripts, LuCI management page and iStore app metadata/icon.
endef

define Package/mwcloud/conffiles
/etc/config/mwcloud
endef

define Package/mwcloud/install
	$(INSTALL_DIR) $(1)/etc/config $(1)/etc/init.d $(1)/etc/mwrt $(1)/etc/uci-defaults
	$(INSTALL_CONF) ./files/etc/config/mwcloud $(1)/etc/config/mwcloud
	$(INSTALL_BIN) ./files/etc/init.d/mwcloud $(1)/etc/init.d/mwcloud
	$(INSTALL_BIN) ./files/etc/uci-defaults/99-mwcloud $(1)/etc/uci-defaults/99-mwcloud
	$(INSTALL_DATA) ./files/etc/mwrt/ota-ca.pem $(1)/etc/mwrt/ota-ca.pem
	$(INSTALL_DIR) $(1)/lib/upgrade/keep.d
	$(INSTALL_DATA) ./files/lib/upgrade/keep.d/mwcloud $(1)/lib/upgrade/keep.d/mwcloud
	$(INSTALL_DIR) $(1)/usr/bin $(1)/usr/sbin $(1)/usr/libexec/mwrt-cloud
	$(INSTALL_BIN) ./files/usr/bin/frpc $(1)/usr/bin/frpc
	$(INSTALL_BIN) ./files/usr/bin/mosquitto_pub $(1)/usr/bin/mosquitto_pub
	$(INSTALL_BIN) ./files/usr/bin/mosquitto_sub $(1)/usr/bin/mosquitto_sub
	$(INSTALL_BIN) ./files/usr/sbin/mwcloud $(1)/usr/sbin/mwcloud
	$(INSTALL_BIN) ./files/usr/libexec/mwrt-frp $(1)/usr/libexec/mwrt-frp
	$(INSTALL_BIN) ./files/usr/libexec/mwrt-cloud/timeout $(1)/usr/libexec/mwrt-cloud/timeout
	$(INSTALL_DIR) $(1)/usr/lib
	$(CP) ./files/usr/lib/libcares.so* ./files/usr/lib/libcjson.so* ./files/usr/lib/libmosquitto.so* $(1)/usr/lib/
	$(INSTALL_DIR) $(1)/usr/lib/lua/luci/controller $(1)/usr/lib/lua/luci/view/mwcloud
	$(INSTALL_DATA) ./files/usr/lib/lua/luci/controller/mwcloud.lua $(1)/usr/lib/lua/luci/controller/mwcloud.lua
	$(INSTALL_DATA) ./files/usr/lib/lua/luci/view/mwcloud/main.htm $(1)/usr/lib/lua/luci/view/mwcloud/main.htm
	$(INSTALL_DIR) $(1)/www/luci-static/resources/mwcloud
	$(INSTALL_DATA) ./files/www/luci-static/resources/mwcloud/mwqr.js $(1)/www/luci-static/resources/mwcloud/mwqr.js
	$(INSTALL_DIR) $(1)/www/luci-static/resources/app-icons $(1)/lib/apk/meta
	$(INSTALL_DATA) ./files/www/luci-static/resources/app-icons/mwcloud.png $(1)/www/luci-static/resources/app-icons/mwcloud.png
	cat > $(1)/lib/apk/meta/mwcloud.json <<'EOF'
{
  "name": "mwcloud",
  "title": "MWRT 云远程访问",
  "title_en": "MWRT Cloud Remote",
  "entry": "/cgi-bin/luci/admin/services/mwcloud",
  "author": "MWRT",
  "website": "https://www.mwrt.net",
  "version": "1.0",
  "release": 4,
  "arch": ["aarch64_generic"],
  "description": "MWRT 云远程访问管理组件，提供设备绑定、云端状态管理及按需远程访问功能。",
  "description_en": "MWRT cloud remote access management with device binding, cloud status and on-demand remote access.",
  "tags": ["net", "service"],
  "depends": ["curl", "ca-bundle", "uci", "luci-base", "luci-compat", "luci-lua-runtime"]
}
EOF
endef

define Package/mwcloud/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] && exit 0
[ -x /etc/uci-defaults/99-mwcloud ] && /etc/uci-defaults/99-mwcloud || true
rm -rf /tmp/luci-indexcache /tmp/luci-modulecache /tmp/cache/istore/installed.json
exit 0
endef

define Package/mwcloud/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] && exit 0
/etc/init.d/mwcloud stop 2>/dev/null || true
/etc/init.d/mwcloud disable 2>/dev/null || true
/usr/libexec/mwrt-frp stop cloud pkg_remove >/dev/null 2>&1 || true
rm -f /etc/rc.d/S96mwcloud /etc/rc.d/K12mwcloud
rm -rf /tmp/luci-indexcache /tmp/luci-modulecache /tmp/cache/istore/installed.json
exit 0
endef

define Package/mwcloud/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT:-}" ] && exit 0
case "$${{1:-remove}" in
  remove|purge)
    rm -rf /etc/mwcloud /tmp/mwcloud /tmp/mwrt-frp
    rm -f /etc/rc.d/S96mwcloud /etc/rc.d/K12mwcloud
    ;;
esac
exit 0
endef

$(eval $(call BuildPackage,mwcloud))
