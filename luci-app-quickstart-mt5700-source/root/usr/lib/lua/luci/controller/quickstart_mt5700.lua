module("luci.controller.quickstart_mt5700", package.seeall)

local http = require "luci.http"
local ubus = require "ubus"
local jsonc = require "luci.jsonc"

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
	local code = status or 200
	local messages = {
		[200] = "OK",
		[400] = "Bad Request",
		[405] = "Method Not Allowed",
		[503] = "Service Unavailable"
	}
	http.status(code, messages[code] or "Error")
	http.prepare_content("application/json")
	http.write_json(value)
end

function index()
	entry({"admin", "services", "quickstart-mt5700", "card", "snapshot"},
		call("snapshot"), nil).leaf = true
	entry({"admin", "services", "quickstart-mt5700", "card", "ssb"},
		call("ssb"), nil).leaf = true
	entry({"admin", "services", "quickstart-mt5700", "card", "reset"},
		call("reset"), nil).leaf = true
	entry({"admin", "services", "quickstart-mt5700", "card", "usage-control"},
		call("usage_control"), nil).leaf = true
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
	local operator = at(conn, "AT+COPS?")
	local hcsq = nil
	local has_nr_metrics = false
	if monsc and type(monsc.data) == "string" then
		local nr_line = monsc.data:match("%^MONSC:%s*NR,([^\r\n]+)")
		if nr_line then
			local fields = {}
			for value in (nr_line .. ","):gmatch("(.-),") do fields[#fields + 1] = value end
			local rsrp = tonumber(fields[8] or "")
			local rsrq = tonumber(fields[9] or "")
			local sinr = tonumber(fields[10] or "")
			has_nr_metrics = rsrp ~= nil and rsrq ~= nil and sinr ~= nil
				and rsrp ~= -1256 and rsrq ~= -348 and sinr ~= -188
		end
	end
	if not has_nr_metrics then
		hcsq = at(conn, "AT^HCSQ?")
	end

	-- Keep SSB in the regular snapshot. QuickStart runtimes can normalize request URLs;
	-- the v0.1.6 snapshot path was the known-good polling implementation.
	local ssb, ssb_err = at(conn, "AT^NRSSBID?")

	conn:close()
	return write_json({
		success = true,
		usage = usage,
		usage_error = usage_err,
		rate = rate,
		rate_error = rate_err,
		operator = operator,
		ssb_error = ssb_err,
		signal = {
			monsc = monsc,
			hcsq = hcsq,
			ssb = ssb
		}
	})
end

-- 与上游 MT5700 网络状态页保持一致：NRSSBID 是较长的遥测应答，
-- 独立按 15 秒周期读取，不跟随 5 秒的常规快照轮询。
function ssb()
	if http.getenv("REQUEST_METHOD") ~= "GET" then
		return write_json({ success = false, error = "method_not_allowed" }, 405)
	end

	local conn = ubus.connect()
	if not conn then
		return write_json({ success = false, error = "ubus_unavailable" }, 503)
	end

	local result, err = at(conn, "AT^NRSSBID?")
	conn:close()
	if not result or result.success == false then
		return write_json({
			success = false,
			error = err or (result and result.error) or "ssb_unavailable"
		}, 503)
	end
	return write_json({ success = true, ssb = result })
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
	if not result or result.success == false then
		return write_json({ success = false, error = err or (result and result.error) or "reset_failed" }, 503)
	end
	return write_json({ success = true, usage = result })
end

function usage_control()
	if http.getenv("REQUEST_METHOD") ~= "POST" then
		return write_json({ success = false, error = "method_not_allowed" }, 405)
	end
	local body = jsonc.parse(http.content() or "{}") or {}
	local action = body.action
	local allowed = {
		persist_on = true,
		persist_off = true,
		set_reset_day = true,
		set_source = true
	}
	if type(action) ~= "string" or not allowed[action] then
		return write_json({ success = false, error = "invalid_action" }, 400)
	end
	local args = { action = action }
	if action == "set_reset_day" then
		local day = tonumber(body.day)
		if not day or day < 1 or day > 31 or day % 1 ~= 0 then
			return write_json({ success = false, error = "invalid_reset_day" }, 400)
		end
		args.day = day
	elseif action == "set_source" then
		if body.source ~= "netdev" and body.source ~= "modem" then
			return write_json({ success = false, error = "invalid_source" }, 400)
		end
		args.source = body.source
	end
	local conn = ubus.connect()
	if not conn then
		return write_json({ success = false, error = "ubus_unavailable" }, 503)
	end
	local result, err = call_ubus(conn, "mt5700", "usage_ctl", args)
	conn:close()
	if not result or result.success == false then
		return write_json({ success = false, error = err or (result and result.error) or "usage_control_failed" }, 503)
	end
	return write_json({ success = true, usage = result })
end
