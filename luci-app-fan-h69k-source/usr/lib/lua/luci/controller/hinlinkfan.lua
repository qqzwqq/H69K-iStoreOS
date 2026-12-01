module("luci.controller.hinlinkfan", package.seeall)

function index()
    entry({"admin", "system", "hinlinkfan"}, cbi("/hinlinkfan"),"风扇调节",100)
end
