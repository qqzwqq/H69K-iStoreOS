import { defineComponent, h, ref, onMounted, onUnmounted, computed } from '/luci-static/quickstart/card-runtime-v1.js';

export const apiVersion = 1;

function lineValue(raw, tag) {
  if (typeof raw !== 'string') return null;
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = raw.match(new RegExp('\\^' + escaped + ':\\s*([^\\r\\n]+)', 'i'));
  return match ? match[1].trim() : null;
}


function parseOperator(result) {
  const raw = typeof result === 'string' ? result
    : result && typeof result.data === 'string' ? result.data
    : result && result.data && typeof result.data.data === 'string' ? result.data.data
    : result && typeof result.response === 'string' ? result.response
    : '';
  if (!raw) return '';
  // COPS may be returned as +COPS: mode,format,"operator",AcT,
  // or as a plain operator name by some modem/ubus wrappers.
  const lineMatch = raw.match(/(?:\+|\^)?COPS\s*:\s*([^\r\n]+)/i);
  let operator = '';
  if (lineMatch) {
    const line = lineMatch[1].trim();
    const quoted = line.match(/"([^"]+)"/);
    if (quoted) {
      operator = quoted[1].trim();
    } else {
      const fields = line.split(',').map(value => value.trim());
      operator = fields.length >= 3 ? fields[2] : (fields[0] || '');
    }
  } else {
    operator = raw.trim().replace(/^["']|["']$/g, '');
  }
  if (!operator) return '';
  const key = operator.toLowerCase().replace(/[\s_-]+/g, '');
  const plmn = {
    '46000':'中国移动','46002':'中国移动','46004':'中国移动','46007':'中国移动','46008':'中国移动',
    '46001':'中国联通','46006':'中国联通','46009':'中国联通','46010':'中国联通',
    '46003':'中国电信','46005':'中国电信','46011':'中国电信','46015':'中国广电'
  };
  if (plmn[operator]) return plmn[operator];
  if (/中国移动|china.?mobile|cmcc|^移动$/.test(key)) return '中国移动';
  if (/中国联通|china.?unicom|chn.?unicom|cucc|^联通$/.test(key)) return '中国联通';
  if (/中国电信|china.?telecom|ctcc|^电信$/.test(key)) return '中国电信';
  if (/中国广电|china.?broadnet|broadnet|cbn|^广电$/.test(key)) return '中国广电';
  return operator;
}
function carrierInfo(name) {
  const value = String(name || '').trim();
    const key = value.toLowerCase().replace(/[\s_-]+/g, '');
  if (/中国移动|china.?mobile|cmcc/i.test(value) || /^(46000|46002|46004|46007|46008)$/.test(key))
    return { short: '移动', className: 'mobile', logo: '/luci-static/quickstart-mt5700/logo/chinamobile.png' };
  if (/中国联通|china.?unicom|chn.?unicom|cucc/i.test(value) || /^(46001|46006|46009|46010)$/.test(key))
    return { short: '联通', className: 'unicom', logo: '/luci-static/quickstart-mt5700/logo/chinaunicom.png' };
  if (/中国电信|china.?telecom|ctcc/i.test(value) || /^(46003|46005|46011)$/.test(key))
    return { short: '电信', className: 'telecom', logo: '/luci-static/quickstart-mt5700/logo/ctc.png' };
  if (/中国广电|广电|broadnet|cbn/i.test(value) || key === '46015')
    return { short: '广电', className: 'broadnet', logo: '/luci-static/quickstart-mt5700/logo/cbn.png' };
  return { short: '运营商', className: 'unknown', logo: '' };
}

function parseSignal(signal) {
  const monsc = signal && signal.monsc && signal.monsc.success ? lineValue(signal.monsc.data, 'MONSC') : null;
  let rat = '', rsrp = null, rsrq = null, sinr = null, pci = null;
  if (monsc) {
    const p = monsc.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    rat = p[0] || '';
    if (rat === 'NR') {
      pci = p[6] || null;
      rsrp = validMeasure(p[8], -1256);
      rsrq = validMeasure(p[9], -348);
      sinr = validMeasure(p[10], -188);
    } else if (rat === 'LTE') {
      pci = p[5] || null;
      rsrp = finite(p[7]);
      rsrq = finite(p[8]);
    }
  }
  if ((rsrp === null || rsrq === null || sinr === null) && signal && signal.hcsq && signal.hcsq.success) {
    const row = lineValue(signal.hcsq.data, 'HCSQ');
    if (row) {
      const p = row.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const mode = p[0] || '';
      if (mode.indexOf('NR') === 0 && rat !== 'NR') rat = 'NR';
      if (mode.indexOf('NR') === 0 && p.length >= 4) {
        if (rsrp === null) rsrp = decodeHcsq(p[1], 'rsrp');
        if (sinr === null) sinr = decodeHcsq(p[2], 'sinr');
        if (rsrq === null) rsrq = decodeHcsq(p[3], 'rsrq');
      }
    }
  }
  const ssbLine = signal && signal.ssb && signal.ssb.success ? lineValue(signal.ssb.data, 'NRSSBID') : null;
  let beams = Array(8).fill(null), ssbPci = null;
  if (ssbLine) {
    const p = ssbLine.split(',').map(v => v.trim());
    if (p.length >= 22) {
      ssbPci = numberOrNull(p[2]);
      for (let i = 0; i < 8; i++) {
        const id = numberOrNull(p[6 + i * 2]);
        const value = numberOrNull(p[7 + i * 2]);
        if (id !== null && id >= 0 && id <= 7 && id !== 255 && value !== null && value !== 32767 && value !== 255)
          beams[id] = value;
      }
    }
  }
  return { rat, connected: rat === 'NR' || rat === 'LTE', rsrp, rsrq, sinr, pci, beams, ssbPci };
}
function finite(v) { if (v == null || String(v).trim() === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function validMeasure(v, invalid) { const n = finite(v); return n === null || n === invalid ? null : n; }
function numberOrNull(v) { if (v == null || String(v).trim() === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function decodeHcsq(v, kind) {
  const n = numberOrNull(v);
  if (n === null || n === 255) return null;
  if (kind === 'rsrp') return n === 0 ? -140 : (n >= 97 ? -44 : -140 + n);
  if (kind === 'rsrq') return n === 0 ? -19.5 : (n >= 34 ? -3 : -19.5 + n * 0.5);
  const value = n === 0 ? -20 : (n >= 251 ? 30 : -20 + n * 0.2);
  return Math.round(Math.min(30, Math.max(-20, value)) * 10) / 10;
}
function tier(v) {
  if (v === null) return { label: '无信号', color: 'var(--mt-muted)' };
  if (v >= -80) return { label: '优', color: '#10b981' };
  if (v >= -90) return { label: '良', color: '#38bdf8' };
  if (v >= -100) return { label: '中', color: '#eab308' };
  if (v >= -110) return { label: '弱', color: '#f97316' };
  return { label: '差', color: '#ef4444' };
}
function fmtBytes(v) {
  let n = Number(v) || 0, units = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return (i ? n.toFixed(2) : Math.round(n)) + ' ' + units[i];
}
function fmtRate(v) { return fmtBytes(v) + '/s'; }
function fmtMbps(v) { return ((Number(v) || 0) * 8 / 1000000).toFixed(2) + ' Mbps'; }
function fmtDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0)), d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (d ? d + '天 ' : '') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}
function signalBars(rsrp) {
  if (rsrp === null) return 0;
  if (rsrp >= -80) return 4;
  if (rsrp >= -90) return 3;
  if (rsrp >= -100) return 2;
  if (rsrp >= -110) return 1;
  return 1;
}
const el = (tag, cls, children, extra = {}) => h(tag, { class: cls, ...extra }, children);

const Card = defineComponent({
  name: 'QuickStartMt5700Card',
  props: { context: { type: Object, required: true } },
  setup(props) {
    const data = ref({ usage: null, rate: null, signal: null, operator: null });
    const rateState = ref(null), down = ref(0), up = ref(0);
    const busy = ref(false), error = ref('');
    let timer = null, alive = true, requestBusy = false;
    const signal = computed(() => parseSignal(data.value.signal || {}));
    const usage = computed(() => data.value.usage || {});
    const sourceLabel = computed(() => usage.value.source === 'modem' ? '模组 AT' : '物理网卡');
    const connectionDuration = computed(() => {
      const start = Number(usage.value.start_ts) || 0;
      const end = Number(usage.value.now_ts) || Number(usage.value.last_ts) || 0;
      return start > 0 && end >= start ? fmtDuration(end - start) : '—';
    });

    async function refresh() {
      if (requestBusy || !alive) return;
      requestBusy = true;
      try {
        const now = Date.now();
        const result = await props.context.request('/snapshot');
        if (!alive) return;
        if (result.usage && result.usage.success !== false) data.value.usage = result.usage;
        const operator = parseOperator(result.operator);
        if (operator) data.value.operator = operator;
        const signalPatch = Object.assign({}, result.signal || {});
        if (!signalPatch.ssb) delete signalPatch.ssb;
        data.value.signal = Object.assign({}, data.value.signal || {}, signalPatch);
        if (result.rate && result.rate.success) {
          const r = result.rate, prev = rateState.value;
          if (prev && prev.device === r.device && r.rx_bytes >= prev.rx && r.tx_bytes >= prev.tx) {
            const dt = Math.max(0.2, (now - prev.at) / 1000);
            down.value = (r.rx_bytes - prev.rx) / dt;
            up.value = (r.tx_bytes - prev.tx) / dt;
          } else { down.value = 0; up.value = 0; }
          rateState.value = { rx: Number(r.rx_bytes) || 0, tx: Number(r.tx_bytes) || 0, device: r.device, at: now };
          data.value.rate = r;
        } else {
          rateState.value = null; down.value = 0; up.value = 0;
        }
        error.value = result.ssb_error || result.usage_error || (result.usage && result.usage.success === false ? result.usage.error : '') || (result.rate && result.rate.success === false ? result.rate.error : '');
      } catch (e) {
        error.value = e && e.message ? e.message : '读取失败';
      } finally {
        requestBusy = false;
      }
    }
    async function toggleUsagePersist() {
      if (busy.value || !alive) return;
      const action = usage.value.persist ? 'persist_off' : 'persist_on';
      busy.value = true;
      error.value = '';
      try {
        const result = await props.context.request('/usage-control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action })
        });
        if (result && result.success && result.usage) {
          data.value.usage = result.usage;
        } else throw new Error(result && result.error || '持久化设置失败');
      } catch (e) { error.value = e.message || '持久化设置失败'; }
      finally { busy.value = false; }
    }
    async function setUsageSource(source) {
      if (busy.value || !alive) return;
      const selected = source === 'modem' ? 'modem' : 'netdev';
      if ((usage.value.source === 'modem' ? 'modem' : 'netdev') === selected) return;
      busy.value = true;
      error.value = '';
      try {
        const result = await props.context.request('/usage-control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'set_source', source: selected })
        });
        if (result && result.success && result.usage) {
          data.value.usage = result.usage;
          rateState.value = null;
          down.value = 0;
          up.value = 0;
        } else throw new Error(result && result.error || '统计来源切换失败');
      } catch (e) {
        error.value = e && e.message ? e.message : '统计来源切换失败';
      } finally {
        busy.value = false;
      }
      refresh();
    }
    async function resetUsage() {
      if (busy.value || !alive) return;
      if (!window.confirm('确定清零 MT5700 本次使用量、峰值速率及持久化记录吗？')) return;
      busy.value = true;
      error.value = '';
      try {
        const result = await props.context.request('/reset', { method: 'POST', body: '{}' });
        if (result && result.success && result.usage) {
          data.value.usage = result.usage;
          rateState.value = null;
          down.value = 0;
          up.value = 0;
        } else throw new Error(result && result.error || '清零失败');
      } catch (e) { error.value = e.message || '清零失败'; }
      finally { busy.value = false; }
    }
    onMounted(() => {
      let styleLink = document.querySelector('link[data-mt5700-quickstart-style]');
      if (!styleLink) {
        styleLink = document.createElement('link');
        styleLink.rel = 'stylesheet';
        styleLink.dataset.mt5700QuickstartStyle = '1';
        document.head.appendChild(styleLink);
      }
      styleLink.href = '/luci-static/quickstart-mt5700/mt5700.css?v=0.1.23';
      refresh();
      timer = setInterval(refresh, 5000);
    });
    onUnmounted(() => {
      alive = false;
      if (timer) clearInterval(timer);
    });
    return () => {
      const s = signal.value, u = usage.value, sig = tier(s.rsrp);
      const bars = signalBars(s.rsrp);
      const ssbValues = s.beams || Array(8).fill(null);
      const measured = ssbValues.filter(v => v !== null).length;
      const best = ssbValues.reduce((acc, v, i) => v !== null && (acc.value === null || v > acc.value) ? { index: i, value: v } : acc, { index: -1, value: null });
      const operatorName = data.value.operator || '';
      const carrier = carrierInfo(operatorName);
      if (props.context.form === 'summary') {
        return el('div', 'mt5700-summary', [
          el('div', 'mt5700-summary-top', [el('strong', '', 'MT5700 · 实时 · ' + sourceLabel.value), el('span', s.connected ? 'mt5700-pill online' : 'mt5700-pill', s.connected ? '5G/蜂窝在线' : '未驻网')]),
          el('div', 'mt5700-summary-metrics', [
            el('span', '', 'RSRP ' + (s.rsrp === null ? '—' : s.rsrp + ' dBm')),
            el('span', '', '下载 ' + fmtRate(down.value)),
            el('span', '', '上传 ' + fmtRate(up.value))
          ])
        ]);
      }
      return el('section', 'mt5700-card', [
        el('header', 'mt5700-head', [
          el('div', 'mt5700-head-title', [el('span', 'mt5700-mark', '5G'), el('div', '', [h('a', { class: 'mt5700-title-link', href: '/cgi-bin/luci/admin/modem/5g/status' }, 'MT5700 网络状态'), el('div', 'mt5700-subtitle-row', [el('small', '', '5G 信号 · 实时 · ' + sourceLabel.value)])])]),
          el('div', 'mt5700-head-right', [el('span', s.connected ? 'mt5700-pill online' : 'mt5700-pill', s.connected ? '已联网' : (s.rat || '未驻网')), operatorName ? el('div', 'mt5700-carrier ' + carrier.className, [carrier.logo ? h('span', { class: 'mt5700-carrier-logo-wrap ' + carrier.className }, [h('img', { class: 'mt5700-carrier-logo', src: carrier.logo, alt: carrier.short + '图标', loading: 'eager' })]) : null, el('span', 'mt5700-carrier-name', operatorName)]) : null])
        ]),
        el('section', 'mt5700-signal', [
          el('div', 'mt5700-section-title', ['信号强度', el('span', 'mt5700-rat', s.rat || '—')]),
          el('div', 'mt5700-signal-main', [
            el('div', 'mt5700-rsrp', [el('strong', '', s.rsrp === null ? '—' : String(s.rsrp)), el('small', '', 'dBm'), el('span', 'mt5700-quality', [el('i', '', ''), sig.label])]),
            h('div', { class: 'mt5700-bars', 'aria-label': '信号格 ' + bars + '/4', style: { '--beam-color': sig.color } }, [1,2,3,4].map(i => el('i', i <= bars ? 'active' : '', '')))
          ]),
          el('div', 'mt5700-submetrics', [
            metric('RSRP', s.rsrp, 'dBm'), metric('RSRQ', s.rsrq, 'dB'), metric('SINR', s.sinr, 'dB')
          ]),
          el('div', 'mt5700-ssb-head', [el('strong', '', 'SSB 波束电平'), el('span', '', 'PCI ' + (s.ssbPci == null ? (s.pci || '—') : s.ssbPci) + ' · 实测 ' + measured + '/8 · 最强 SSB ' + (best.index < 0 ? '—' : best.index))]),
          h('div', { class: 'mt5700-ssb-grid' }, ssbValues.map((v, i) => {
            const t = tier(v);
            return el('div', 'mt5700-ssb-cell', [
              el('div', 'mt5700-ssb-top', [el('span', '', 'SSB ' + i), el('strong', '', v === null ? '—' : v + ' dBm')]),
              el('div', 'mt5700-ssb-bottom', [el('i', '', ''), el('span', '', t.label)])
            ], { style: { '--beam-color': t.color } });
          }))
        ]),
        el('section', 'mt5700-traffic', [
          el('div', 'mt5700-traffic-heading', [
            el('div', 'mt5700-section-title', '流量统计'),
            el('div', 'mt5700-usage-actions', [
              el('button', 'mt5700-usage-action mt5700-persist' + (u.persist ? ' active' : ''), busy.value ? '处理中…' : (u.persist ? '关闭持久化' : '开启持久化'), {
                type: 'button', disabled: busy.value, title: u.persist ? '关闭后只保留本次运行期间的统计，重启后不恢复' : '开启后使用量写入闪存，重启后仍保留',
                onClick: toggleUsagePersist
              }),
              el('button', 'mt5700-usage-action mt5700-reset', busy.value ? '处理中…' : '清零', {
                type: 'button', disabled: busy.value, title: '清零本次使用量、峰值，并同步清理持久化记录',
                onClick: resetUsage
              })
            ])
          ]),
          el('div', 'mt5700-live-rates', [
            el('div', 'mt5700-rate down', [el('small', '', '实时下行'), el('strong', '', fmtRate(down.value))]),
            el('div', 'mt5700-rate up', [el('small', '', '实时上行'), el('strong', '', fmtRate(up.value))])
          ]),
          el('div', 'mt5700-usage-caption', '本次使用量'),
          el('div', 'mt5700-usage-grid', [
            metric('下行', fmtBytes(u.total_rx || 0)), metric('上行', fmtBytes(u.total_tx || 0)), metric('合计', fmtBytes((u.total_rx || 0) + (u.total_tx || 0)))
          ]),
          el('div', 'mt5700-traffic-foot', [
            el('span', 'mt5700-meta-duration', '累计时长 ' + connectionDuration.value),
            el('span', 'mt5700-meta-peak', '峰值 ↓ ' + fmtMbps(u.peak_rx || 0) + ' · ↑ ' + fmtMbps(u.peak_tx || 0)),
            el('span', 'mt5700-meta-source', [
              '统计来源：',
              h('select', {
                class: 'mt5700-source-select',
                value: u.source === 'modem' ? 'modem' : 'netdev',
                disabled: busy.value,
                title: '切换流量统计方式：模组 AT 或物理网卡',
                onChange: event => setUsageSource(event && event.target ? event.target.value : 'netdev')
              }, [
                h('option', { value: 'netdev' }, '物理网卡'),
                h('option', { value: 'modem' }, '模组 AT')
              ]),
              ' · ' + (u.source === 'modem' ? '模组累计' : (u.device || (data.value.rate && data.value.rate.device) || '等待识别')) + ' · 每月 ' + (u.reset_day || 1) + ' 日自动清零 · 持久化' + (u.persist ? '已开启' : '未开启')
            ])
          ])
        ]),
        error.value ? el('div', 'mt5700-error', error.value) : null
      ]);
    };
  }
});
function metric(label, value, unit) {
  return el('div', 'mt5700-metric', [el('small', '', label), el('strong', '', value === null || value === undefined ? '—' : String(value) + (unit ? ' ' + unit : ''))]);
}
export default Card;
