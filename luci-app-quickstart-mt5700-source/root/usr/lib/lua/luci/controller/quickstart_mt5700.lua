module("luci.controller.quickstart_mt5700", package.seeall)

local http = require "luci.http"
local ubus = require "ubus"

local function call_ubus(conn, object, method, args)
	local ok, result = pcall(function()
		return conn:call(object, method, args or {})
	end)
	if not ok or type(result) ~= "table" then
		return nil, "ubus_call_failed"
	end
	if result.success == false then
		return result, result.error or "backend_error"
	end
	return result
end

local function at(conn, command)
	return call_ubus(conn, "mt5700", "at", { cmd = command })
end

local function write_json(value, status)
	http.status(status or 200, status == 200 and "OK" or "Service Unavailable")
	http.prepare_content("application/json")
	http.write_json(value)
end

function index()
	entry({"admin", "services", "quickstart-mt5700", "card", "snapshot"},
		call("snapshot"), nil).leaf = true
	entry({"admin", "services", "quickstart-mt5700", "card", "reset"},
		call("reset"), nil).leaf = true
end

function snapshot()
	if http.getenv("REQUEST_METHOD") ~= "GET" then
		return write_json({ success = false, error = "method_not_allowed" }, 405)
	end

	local conn = ubus.connect()
	if not conn then
		return write_json({ success = false, error = "ubus_unavailable" }, 503)
	end

	local usage, usage_err = call_ubus(conn, "mt5700", "usage", {})
	local rate, rate_err = call_ubus(conn, "mt5700", "netrate", { device = "" })
	local monsc = at(conn, "AT^MONSC")
	local hfreq = at(conn, "AT^HFREQINFO?")
	local hcsq = nil
	if not (monsc and type(monsc.data) == "string" and monsc.data:find("%^MONSC:%s*NR")) then
		hcsq = at(conn, "AT^HCSQ?")
	end

	local ssb = nil
	if http.formvalue("ssb") == "1" then
		ssb = at(conn, "AT^NRSSBID?")
	end

	conn:close()
	return write_json({
		success = true,
		usage = usage,
		usage_error = usage_err,
		rate = rate,
		rate_error = rate_err,
		signal = {
			monsc = monsc,
			hfreq = hfreq,
			hcsq = hcsq,
			ssb = ssb
		}
	})
end

function reset()
	if http.getenv("REQUEST_METHOD") ~= "POST" then
		return write_json({ success = false, error = "method_not_allowed" }, 405)
	end

	local conn = ubus.connect()
	if not conn then
		return write_json({ success = false, error = "ubus_unavailable" }, 503)
	end
	local result, err = call_ubus(conn, "mt5700", "usage_ctl", { action = "reset" })
	conn:close()
	if not result then
		return write_json({ success = false, error = err or "reset_failed" }, 503)
	end
	return write_json({ success = true, usage = result })
end
