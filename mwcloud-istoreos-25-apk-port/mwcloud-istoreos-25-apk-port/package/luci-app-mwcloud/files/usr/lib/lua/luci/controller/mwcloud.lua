module("luci.controller.mwcloud", package.seeall)

-- MWRT 云远程访问(s283)：「服务 -> MWRT 云远程访问」页面的后端接口。
-- 真正干活的是 /usr/sbin/mwcloud；这里只做 POST + CSRF 校验，再把脚本输出的 JSON 原样交回页面。
-- 注册在 admin 子树下，自带登录鉴权；脚本参数写死，不接收任何前端输入。

local BIN = "/usr/sbin/mwcloud"

function index()
	entry({"admin", "services", "mwcloud"}, template("mwcloud/main"), _("MWRT 云远程访问"), 65).dependent = false
	entry({"admin", "services", "mwcloud_api", "status"}, call("action_status")).dependent = false
	entry({"admin", "services", "mwcloud_api", "enable"}, call("action_enable")).dependent = false
	entry({"admin", "services", "mwcloud_api", "disable"}, call("action_disable")).dependent = false
	entry({"admin", "services", "mwcloud_api", "hello"}, call("action_hello")).dependent = false
	entry({"admin", "services", "mwcloud_api", "bind_code"}, call("action_bind_code")).dependent = false
	entry({"admin", "services", "mwcloud_api", "unbind"}, call("action_unbind")).dependent = false
	entry({"admin", "services", "mwcloud_api", "stop_session"}, call("action_stop_session")).dependent = false
end

local function reply(s)
	luci.http.prepare_content("application/json")
	luci.http.header("Cache-Control", "no-store")
	luci.http.write(s)
end

local function run(arg)
	local p = io.popen(BIN .. " " .. arg .. " 2>/dev/null")
	local out = p and p:read("*a") or ""
	if p then p:close() end
	out = out:gsub("%s+$", "")
	if out == "" then out = '{"ok":false,"error":"nobin"}' end
	return out
end

-- 只接 POST + CSRF token(状态查询是只读的，GET 就行)
local function post_only()
	if luci.http.getenv("REQUEST_METHOD") ~= "POST" then
		luci.http.status(405, "Method Not Allowed")
		reply('{"ok":false,"error":"method"}')
		return false
	end
	return require("luci.dispatcher").test_post_security()
end

local function post_run(arg)
	if not post_only() then return end
	reply(run(arg))
end

function action_status() reply(run("status")) end
function action_enable() post_run("enable") end
function action_disable() post_run("disable") end
function action_hello() post_run("hello") end
function action_bind_code() post_run("bind-code") end
function action_unbind() post_run("unbind") end
function action_stop_session() post_run("stop-session") end
