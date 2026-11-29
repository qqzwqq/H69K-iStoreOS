import { defineComponent, h, ref, onMounted, onUnmounted, computed } from '/luci-static/quickstart/card-runtime-v1.js';

export const apiVersion = 1;

function lineValue(raw, tag) {
  if (typeof raw !== 'string') return null;
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = raw.match(new RegExp('\\^' + escaped + ':\\s*([^\\r\\n]+)', 'i'));
  return match ? match[1].trim() : null;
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
    if (p.length >= 23) {
      ssbPci = numberOrNull(p[2]);
      for (let i = 0; i < 8; i++) {
        const id = numberOrNull(p[6 + i * 2]);
        const value = numberOrNull(p[7 + i * 2]);
        if (id !== null && id >= 0 && id <= 7 && id !== 255 && value !== 32767)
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
    const data = ref({ usage: null, rate: null, signal: null });
    const rateState = ref(null), down = ref(0), up = ref(0);
    const busy = ref(false), controlBusy = ref(false), error = ref(''), lastSsb = ref(0), resetDay = ref(1), editingDay = ref(false);
    let timer = null, alive = true, requestBusy = false;
    const signal = computed(() => parseSignal(data.value.signal || {}));
    const usage = computed(() => data.value.usage || {});
    const connectionDuration = computed(() => {
      const raw = data.value.signal && data.value.signal.flow && data.value.signal.flow.success
        ? lineValue(data.value.signal.flow.data, 'DSFLOWQRY') : null;
      if (!raw) return '—';
      const seconds = parseInt(raw.split(',')[0].trim(), 16);
      return Number.isFinite(seconds) && seconds >= 0 ? fmtDuration(seconds) : '—';
    });

    async function refresh() {
      if (requestBusy || !alive) return;
      requestBusy = true;
      try {
        const now = Date.now();
        const includeSsb = now - lastSsb >= 15000;
        const result = await props.context.request('/snapshot' + (includeSsb ? '?ssb=1' : ''));
        if (!alive) return;
        if (result.usage && result.usage.success !== false) data.value.usage = result.usage;
        if (!editingDay.value && data.value.usage && data.value.usage.reset_day) resetDay.value = Number(data.value.usage.reset_day);
        const signalPatch = Object.assign({}, result.signal || {});
        if (!signalPatch.ssb) delete signalPatch.ssb;
        data.value.signal = Object.assign({}, data.value.signal || {}, signalPatch);
        if (result.signal && result.signal.ssb) lastSsb = now;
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
        error.value = result.usage_error || (result.usage && result.usage.success === false ? result.usage.error : '') || (result.rate && result.rate.success === false ? result.rate.error : '');
      } catch (e) {
        error.value = e && e.message ? e.message : '读取失败';
      } finally {
        requestBusy = false;
      }
    }
    async function usageControl(action, extra = {}) {
      if (controlBusy.value || !alive) return;
      controlBusy.value = true;
      try {
        const result = await props.context.request('/usage-control', {
          method: 'POST', body: JSON.stringify(Object.assign({ action }, extra))
        });
        if (result && result.success && result.usage) {
          data.value.usage = result.usage;
          if (result.usage.reset_day) resetDay.value = Number(result.usage.reset_day);
          error.value = '';
        } else throw new Error(result && result.error || '设置失败');
      } catch (e) { error.value = e.message || '设置失败'; }
      finally { controlBusy.value = false; }
    }
    async function changeSource(event) {
      const source = event && event.target ? event.target.value : 'netdev';
      await usageControl('set_source', { source });
    }
    async function togglePersist() {
      await usageControl(usage.value.persist ? 'persist_off' : 'persist_on');
    }
    async function saveResetDay() {
      const day = Number(resetDay.value);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        error.value = '每月清零日必须是 1–31';
        return;
      }
      await usageControl('set_reset_day', { day });
      editingDay.value = false;
    }
    async function resetUsage() {
      if (busy.value || !alive) return;
      if (!window.confirm('确定清零 MT5700 本次使用量和峰值速率吗？')) return;
      busy.value = true;
      try {
        const result = await props.context.request('/reset', { method: 'POST', body: '{}' });
        if (result && result.success) {
          data.value.usage = result.usage;
          rateState.value = null; down.value = 0; up.value = 0;
        } else throw new Error(result && result.error || '清零失败');
      } catch (e) { error.value = e.message || '清零失败'; }
      finally { busy.value = false; }
    }
    let styleLink = null;
    onMounted(() => {
      if (!document.querySelector('link[data-mt5700-quickstart-style]')) {
        styleLink = document.createElement('link');
        styleLink.rel = 'stylesheet';
        styleLink.href = '/luci-static/quickstart-mt5700/mt5700.css?v=0.1.3';
        styleLink.dataset.mt5700QuickstartStyle = '1';
        document.head.appendChild(styleLink);
      }
      refresh(); timer = setInterval(refresh, 5000);
    });
    onUnmounted(() => { alive = false; if (timer) clearInterval(timer); if (styleLink) styleLink.remove(); });
    return () => {
      const s = signal.value, u = usage.value, sig = tier(s.rsrp);
      const bars = signalBars(s.rsrp);
      const ssbValues = s.beams || Array(8).fill(null);
      const measured = ssbValues.filter(v => v !== null).length;
      const best = ssbValues.reduce((acc, v, i) => v !== null && (acc.value === null || v > acc.value) ? { index: i, value: v } : acc, { index: -1, value: null });
      if (props.context.form === 'summary') {
        return el('div', 'mt5700-summary', [
          el('div', 'mt5700-summary-top', [el('strong', '', 'MT5700'), el('span', s.connected ? 'mt5700-pill online' : 'mt5700-pill', s.connected ? '5G/蜂窝在线' : '未驻网')]),
          el('div', 'mt5700-summary-metrics', [
            el('span', '', 'RSRP ' + (s.rsrp === null ? '—' : s.rsrp + ' dBm')),
            el('span', '', '下载 ' + fmtRate(down.value)),
            el('span', '', '上传 ' + fmtRate(up.value))
          ])
        ]);
      }
      return el('section', 'mt5700-card', [
        el('header', 'mt5700-head', [
          el('div', 'mt5700-head-title', [el('span', 'mt5700-mark', '5G'), el('div', '', [el('strong', '', 'MT5700 网络状态'), el('small', '', '5G 信号 · 实时流量')])]),
          el('span', s.connected ? 'mt5700-pill online' : 'mt5700-pill', s.connected ? '已连接' : (s.rat || '未驻网'))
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
          el('div', 'mt5700-section-title', ['流量统计', el('button', 'mt5700-reset', busy.value ? '清零中…' : '持久化清零', { type: 'button', disabled: busy.value, onClick: resetUsage })]),
          el('div', 'mt5700-live-rates', [
            el('div', 'mt5700-rate down', [el('small', '', '实时下行'), el('strong', '', fmtRate(down.value))]),
            el('div', 'mt5700-rate up', [el('small', '', '实时上行'), el('strong', '', fmtRate(up.value))])
          ]),
          el('div', 'mt5700-usage-caption', '本次使用量'),
          el('div', 'mt5700-usage-grid', [
            metric('Down', fmtBytes(u.total_rx || 0)), metric('Up', fmtBytes(u.total_tx || 0)), metric('Total', fmtBytes((u.total_rx || 0) + (u.total_tx || 0)))
          ]),
          el('div', 'mt5700-traffic-foot', [
            el('span', '', '连接时长 ' + connectionDuration.value),
            el('span', '', '峰值 ↓ ' + fmtRate(u.peak_rx || 0)),
            el('span', '', '峰值 ↑ ' + fmtRate(u.peak_tx || 0))
          ]),
          h('div', { class: 'mt5700-usage-controls' }, [
            h('label', { class: 'mt5700-control-field' }, [
              h('span', {}, '统计来源'),
              h('select', { value: u.source || 'netdev', disabled: controlBusy.value, onChange: changeSource }, [
                h('option', { value: 'netdev' }, '物理网卡'),
                h('option', { value: 'modem' }, '模组 AT')
              ])
            ]),
            h('button', { class: 'mt5700-reset mt5700-persist', type: 'button', disabled: controlBusy.value, onClick: togglePersist },
              (u.persist ? '关闭持久化' : '开启持久化')),
            h('label', { class: 'mt5700-control-field' }, [
              h('span', {}, '每月清零日'),
              h('input', { type: 'number', min: 1, max: 31, value: resetDay.value, disabled: controlBusy.value,
                onFocus: () => { editingDay.value = true; },
                onBlur: () => { editingDay.value = false; },
                onInput: e => { resetDay.value = e.target.value; } })
            ]),
            h('button', { class: 'mt5700-reset mt5700-save-day', type: 'button', disabled: controlBusy.value, onClick: saveResetDay }, '保存')
          ]),
          el('div', 'mt5700-device', '统计接口：' + (u.device || (data.value.rate && data.value.rate.device) || '等待识别') + ' · 每月 ' + (u.reset_day || 1) + ' 日自动清零 · 持久化' + (u.persist ? '已开启' : '未开启'))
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
