/* หน้า "7-Eleven" และ "เปรียบเทียบ 3 แผนก" — ใช้ยอดรายวันจากข้อมูลหลัก (window.DashDays)
 * DashDays[yyyy-mm-dd] = { f:[ลิตร,คัน,บาท], a:[แก้ว,บาท,บิล], s:[คน,บาท] } */
(function () {
  'use strict';
  var MN = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var WD = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'];
  var DEP = {
    oil: { name: 'น้ำมัน', col: '#1246a8', lt: '#9db8ea', baht: ['f', 2], vol: ['f', 0], vu: 'ลิตร' },
    amz: { name: 'Café Amazon', col: '#17803c', lt: '#9bd4ae', baht: ['a', 1], vol: ['a', 0], vu: 'แก้ว' },
    sev: { name: '7-Eleven', col: '#e8590c', lt: '#f6b08a', baht: ['s', 1], vol: ['s', 1], vu: 'บาท' }
  };
  var KEYS = ['oil', 'amz', 'sev'];
  var WARN = { oil: '20 ธ.ค. 68 เป็นวันเปิดปั๊ม (โปรเปิดปั๊ม) ตัวเลขปีก่อนสูงผิดปกติ', amz: 'ธ.ค. 68 มีโปร 1 แถม 1 และโปรแก้ว 2 ลด 50%', sev: 'ช่วงเปิดร้านใหม่ ลูกค้าหนาแน่นกว่าปกติ' };
  var OPEN_END = 0;   // วันที่ (day index) ก่อนหน้านี้ = ช่วงเปิดร้าน

  function n(x, d) { d = d || 0; return (+x || 0).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }); }
  function di(s) { var m = String(s).match(/(\d+)-(\d+)-(\d+)/); return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5); }
  function dt(d) { return new Date(d * 864e5); }
  function iso(d) { var x = dt(d); return x.getUTCFullYear() + '-' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + x.getUTCDate()).slice(-2); }
  function wdOf(d) { return (d + 3) % 7; }
  function sd(d) { var x = dt(d); return x.getUTCDate() + ' ' + MN[x.getUTCMonth()]; }
  function th(d) { var x = dt(d); return x.getUTCDate() + ' ' + MN[x.getUTCMonth()] + ' ' + String((x.getUTCFullYear() + 543) % 100); }
  function shiftY(d) { var x = dt(d); return Math.floor(Date.UTC(x.getUTCFullYear() - 1, x.getUTCMonth(), x.getUTCDate()) / 864e5); }
  function shiftM(d) { var x = dt(d), y = x.getUTCFullYear(), m = x.getUTCMonth() - 1, dd = x.getUTCDate(); if (m < 0) { m = 11; y--; } var dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Math.floor(Date.UTC(y, m, Math.min(dd, dim)) / 864e5); }
  function kf(v) { var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'k' : String(Math.round(v)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nice(v) { if (!(v > 0)) return 1; var e = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
  function pct(a, b) { return b > 0 ? (a - b) / b * 100 : null; }
  function ptag(p) { return p === null ? '<span class="sv-d">–</span>' : '<span class="sv-d ' + (p >= 0 ? 'up' : 'dn') + '">' + (p >= 0 ? '▲ +' : '▼ ') + p.toFixed(1) + '%</span>'; }

  /* ---------- data ---------- */
  var DAY = {}, DIS = [], FIRST = 0, LAST = 0;
  function ingest() {
    DAY = {}; DIS = [];
    var src = window.DashDays || {};
    Object.keys(src).forEach(function (k) { DAY[di(k)] = src[k]; });
    DIS = Object.keys(DAY).map(Number).sort(function (a, b) { return a - b; });
    FIRST = DIS[0] || 0; LAST = DIS.length ? DIS[DIS.length - 1] : 0;
  }
  function has(d, k) { var r = DAY[d]; if (!r) return false; var m = DEP[k][('baht')]; var v = r[m[0]]; return !!v && v[m[1]] != null && (k !== 'sev' || v[1] > 0) && (k !== 'oil' || v[2] > 0) && (k !== 'amz' || v[1] > 0); }
  function val(d, k, unit) { var r = DAY[d]; if (!r) return 0; var m = DEP[k][unit === 'vol' ? 'vol' : 'baht']; return +r[m[0]][m[1]] || 0; }
  function sum(a, b, k, unit) { var t = 0, c = 0; for (var d = a; d <= b; d++) if (has(d, k)) { t += val(d, k, unit); c++; } return { t: t, c: c }; }
  function pairSum(a, b, k, unit) { var c = 0, p = 0, n = 0; for (var d = a; d <= b; d++) { var q = shiftY(d); if (has(d, k) && has(q, k)) { c += val(d, k, unit); p += val(q, k, unit); n++; } } return { c: c, p: p, n: n }; }
  function coverage(a, b, k) { var c = 0; for (var d = a; d <= b; d++) if (has(d, k)) c++; return c; }

  /* ---------- UI helpers ---------- */
  var CSS = '' +
    '#sv{position:fixed;inset:0;z-index:30;background:#e8eefb;overflow:auto;font-family:"Noto Sans Thai","Sarabun",sans-serif;color:#17233a;padding:18px 22px 40px}#sv[hidden]{display:none}' +
    '#sv .in{max-width:1320px;margin:0 auto}#sv .top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}#sv h1{margin:0;font-size:clamp(20px,2.4vw,26px)}' +
    '#sv .back{background:#fff;border:0;border-radius:14px;padding:10px 16px;font:600 14px inherit;font-family:inherit;cursor:pointer}#sv .logo{height:44px;width:44px;object-fit:contain;background:#fff;border-radius:10px;padding:4px}#sv .by{font-size:13px;color:#7a89a3}' +
    '#sv .card{background:#fff;border-radius:20px;padding:16px 20px;box-shadow:0 3px 14px rgba(40,70,130,.1);margin-bottom:12px}#sv h3{margin:0 0 6px;font-size:17px}#sv .sub{font-size:12.5px;color:#7a89a3;font-weight:400;margin-left:6px}' +
    '#sv .f{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13.5px;color:#51607a}#sv .f+.f{margin-top:10px}' +
    '#sv .ch{border:0;border-radius:16px;padding:6px 14px;background:#eef3fb;font:600 13.5px inherit;font-family:inherit;color:#17233a;cursor:pointer}#sv .ch.on{background:#17233a;color:#fff}#sv .ch:disabled{opacity:.4;cursor:default}' +
    '#sv .dc{border:1.5px solid var(--c);color:var(--c);background:#fff;border-radius:16px;padding:4px 12px;font:700 13px inherit;font-family:inherit;cursor:pointer}#sv .dc.on{background:var(--c);color:#fff}' +
    '#sv input[type=date]{border:1px solid #cfdcf0;border-radius:10px;padding:5px 8px;font:13px inherit;font-family:inherit}' +
    '#sv .kp{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:12px}#sv .kp .card{margin:0;border-top:4px solid var(--c);padding:14px 16px}#sv .kp small{color:#7a89a3;font-size:13px}#sv .kp .v{font-size:clamp(22px,2.4vw,30px);font-weight:800;margin:2px 0}#sv .kp .v i{font-size:14px;font-weight:500;font-style:normal;color:#51607a}#sv .kp .s{font-size:12px;color:#8a97ad}' +
    '#sv .up{color:#14804a;font-weight:700;font-size:13px}#sv .dn{color:#d23b32;font-weight:700;font-size:13px}' +
    '#sv .g1{display:grid;grid-template-columns:1.9fr 1fr;gap:12px}#sv .g2{display:grid;grid-template-columns:.9fr .9fr 1.3fr;gap:12px}#sv .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}#sv .g1 .card,#sv .g2 .card{margin:0}' +
    '#sv table{width:100%;border-collapse:collapse;font-size:14px}#sv th{font-weight:600;color:#7a89a3;font-size:12.5px;text-align:right;padding:6px 8px}#sv td{text-align:right;padding:9px 8px;border-top:1px solid #eef2f8}#sv th:first-child,#sv td:first-child{text-align:left}' +
    '#sv .big{font-size:clamp(26px,3vw,36px);font-weight:800}#sv .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}#sv .pair div{background:#f4f7fc;border-radius:12px;padding:10px 12px}#sv .pair small{display:block;color:#7a89a3;font-size:12px}#sv .pair b{font-size:21px}#sv .pair i{font-style:normal;font-size:12px;font-weight:500}' +
    '#sv .bar{height:12px;border-radius:7px;background:#eef2f8;margin:4px 0;overflow:hidden}#sv .bar span{display:block;height:100%;border-radius:7px}' +
    '#sv .warn{background:#fff4d6;color:#8a5a00;border-radius:12px;padding:8px 12px;font-size:12.5px;margin-top:10px;line-height:1.5}#sv .note{font-size:12px;color:#8a97ad;margin-top:6px}' +
    '#sv .ym{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}#sv .ym div{background:#f4f7fc;border-radius:12px;padding:8px 10px}#sv .ym small{display:block;color:#7a89a3;font-size:12px}#sv .ym b{font-size:14.5px}' +
    '#sv .rk div{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eef2f8;font-size:14px}' +
    '#sv .chw{position:relative}#svtip{position:absolute;pointer-events:none;background:#17233a;color:#fff;border-radius:12px;padding:8px 12px;font-size:12.5px;line-height:1.6;z-index:5;white-space:nowrap}#svtip[hidden]{display:none}' +
    '@media(max-width:900px){#sv .kp{grid-template-columns:repeat(2,1fr)}#sv .g1,#sv .g2,#sv .g3{grid-template-columns:1fr}#sv{padding:12px}#sv .chw{overflow-x:auto}#sv .chw svg{min-width:640px}}';

  function chips(list, cur, attr) { return list.map(function (c) { return '<button type="button" class="ch' + (c[0] === cur ? ' on' : '') + '" ' + attr + '="' + c[0] + '">' + c[1] + '</button>'; }).join(''); }
  function svg(w, h, b) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="display:block">' + b + '</svg>'; }
  function barsSvg(vals, labels, o) {
    o = o || {}; var w = o.w || 700, h = o.h || 270, pl = 46, pb = 26, mx = Math.max.apply(0, vals.concat([1])), nn = vals.length, bw = (w - pl) / Math.max(1, nn), s = '', ym = nice(mx * 1.15);
    for (var i = 0; i <= 4; i++) { var y = 10 + (h - pb - 10) * (1 - i / 4); s += '<line x1="' + pl + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#eef2f8"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#8a97ad">' + kf(ym * i / 4) + '</text>'; }
    var every = Math.max(1, Math.ceil(nn / 14));
    vals.forEach(function (v, i) {
      var x = pl + bw * i + bw / 2, bh = (h - pb - 10) * v / ym, y = h - pb - bh;
      s += '<rect x="' + (x - bw * .3) + '" y="' + y + '" width="' + bw * .6 + '" height="' + bh + '" rx="4" fill="' + (o.hi === i ? o.col2 || o.col : o.col) + '"/>';
      if (bw > 44) s += '<text x="' + x + '" y="' + (y - 5) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#17233a">' + kf(v) + '</text>';
      if (i % every === 0) s += '<text x="' + x + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11.5" fill="#51607a">' + labels[i] + '</text>';
    });
    return svg(w, h, s);
  }
  function lineOverlay(s, pts, col, w, h, pl, pb, mx) { return s; }

  /* ---------- state / root ---------- */
  var root = null, page = '', loaded = false;
  var ST = { from: 0, to: 0, pre: '7', cmp: true, cm: 'prev', cf: 0 };
  var CM = [['prev', 'ช่วงก่อนหน้า'], ['month', 'เดือนก่อน'], ['week', 'สัปดาห์ก่อน'], ['year', 'ปีก่อน (YoY)'], ['custom', 'กำหนดเอง']];
  var PRE = [['7', '7 วัน'], ['30', '30 วัน'], ['90', '90 วัน'], ['all', 'ทั้งหมด'], ['custom', 'กำหนดเอง']];
  function setPre(st, p) {
    st.pre = p;
    if (p === 'all') { st.from = FIRST; st.to = LAST; }
    else if (p !== 'custom') { var k = +p; st.to = LAST; st.from = Math.max(FIRST, LAST - k + 1); }
  }
  function prevOf(st) {
    var len = st.to - st.from + 1, cm = st.cm;
    if (cm === 'year') { var f = shiftY(st.from); return { from: f, to: f + len - 1 }; }
    if (cm === 'month') { var g = shiftM(st.from); return { from: g, to: g + len - 1 }; }
    if (cm === 'week') return { from: st.from - 7, to: st.from - 7 + len - 1 };
    if (cm === 'custom' && st.cf) return { from: st.cf, to: st.cf + len - 1 };
    return { from: st.from - len, to: st.from - 1 };
  }
  function ctrl(st, withCmp) {
    var p = prevOf(st), h = '<div class="card"><div class="f">ช่วงเวลา ' + chips(PRE, st.pre, 'data-pre') + ' <input type="date" data-from min="' + iso(FIRST) + '" max="' + iso(LAST) + '" value="' + iso(st.from) + '"> → <input type="date" data-to min="' + iso(FIRST) + '" max="' + iso(LAST) + '" value="' + iso(st.to) + '"></div>';
    if (withCmp) {
      h += '<div class="f">เปรียบเทียบกับ <button type="button" class="ch' + (st.cmp ? ' on' : '') + '" data-cmp>' + (st.cmp ? 'เปิด' : 'ปิด') + '</button>' + (st.cmp ? chips(CM, st.cm, 'data-cm') + (st.cm === 'custom' ? ' เริ่มวันที่ <input type="date" data-cf value="' + iso(st.cf || p.from) + '">' : '') : '') + '</div>';
      if (st.cmp) h += '<div class="f" style="font-size:12.5px">ช่วงที่เลือก <b>' + th(st.from) + ' – ' + th(st.to) + '</b> เทียบกับ <b>' + th(p.from) + ' – ' + th(p.to) + '</b></div>';
    }
    return h + '</div>';
  }
  function wireCtrl(st, rerender) {
    root.querySelectorAll('[data-pre]').forEach(function (b) { b.onclick = function () { setPre(st, b.dataset.pre); rerender(); }; });
    var f = root.querySelector('[data-from]'), t = root.querySelector('[data-to]');
    if (f) f.onchange = function () { if (f.value) { st.pre = 'custom'; st.from = Math.min(LAST, Math.max(FIRST, di(f.value))); if (st.to < st.from) st.to = st.from; rerender(); } };
    if (t) t.onchange = function () { if (t.value) { st.pre = 'custom'; st.to = Math.min(LAST, Math.max(FIRST, di(t.value))); if (st.from > st.to) st.from = st.to; rerender(); } };
    root.querySelectorAll('[data-cm]').forEach(function (b) { b.onclick = function () { st.cm = b.dataset.cm; if (st.cm === 'custom' && !st.cf) st.cf = prevOf(st).from; rerender(); }; });
    var c = root.querySelector('[data-cmp]'); if (c) c.onclick = function () { st.cmp = !st.cmp; rerender(); };
    var cf = root.querySelector('[data-cf]'); if (cf) cf.onchange = function () { if (cf.value) { st.cf = di(cf.value); rerender(); } };
  }

  /* ================= หน้า 7-Eleven ================= */
  function renderSev() {
    var st = ST, k = 'sev', len = st.to - st.from + 1, cur = sum(st.from, st.to, k, 'baht'), cc = null;
    var pv = prevOf(st), usePrev = st.cmp && coverage(pv.from, pv.to, k) > 0, pb = usePrev ? sum(pv.from, pv.to, k, 'baht') : null, pc = null;
    var days = cur.c || 1, dl = function (a, b) { return usePrev ? ptag(pct(a, b)) : ''; };
    var bd = null, wd = null; for (var q = st.from; q <= st.to; q++) if (has(q, k)) { var vq = val(q, k, 'baht'); if (!bd || vq > bd[1]) bd = [q, vq]; if (!wd || vq < wd[1]) wd = [q, vq]; }
    var K = [
      ['ยอดขายรวม', n(cur.t), 'บาท', dl(cur.t, pb && pb.t), '#e8590c', ''],
      ['ยอดขายเฉลี่ย / วัน', n(cur.t / days), 'บาท/วัน', dl(cur.t / days, pb && pb.t / (pb.c || 1)), '#16a5a0', n(cur.t) + ' ÷ ' + days + ' วัน'],
      ['วันที่ขายดีที่สุด', bd ? n(bd[1]) : '–', 'บาท', '', '#6c5ce7', bd ? sd(bd[0]) : ''],
      ['วันที่ขายต่ำสุด', wd ? n(wd[1]) : '–', 'บาท', '', '#e84393', wd ? sd(wd[0]) : ''],
      ['จำนวนวันที่มีข้อมูล', String(days), 'วัน', '', '#f0a500', 'จาก ' + len + ' วันในช่วงที่เลือก']
    ];
    var h = ctrl(st, true) + '<div class="kp">' + K.map(function (x) { return '<div class="card" style="--c:' + x[4] + '"><small>' + x[0] + '</small><div class="v">' + x[1] + ' <i>' + x[2] + '</i></div>' + x[3] + '<div class="s">' + x[5] + '</div></div>'; }).join('') + '</div>';
    if (st.cmp && st.cm === 'year') h += usePrev ? '<div class="warn" style="margin:0 0 12px">⚠ ' + WARN.sev + '</div>' : '<div class="warn" style="margin:0 0 12px">ยังไม่มีข้อมูลปีก่อนในช่วงนี้ (ร้านเปิด 20 ธ.ค. 68 เทียบปีก่อนได้ตั้งแต่ 20 ธ.ค. 69)</div>';
    // daily chart
    var ds = [], lab = [], cs = [];
    for (var d = st.from; d <= st.to; d++) if (has(d, k)) { ds.push(val(d, k, 'baht')); cs.push(val(d, k, 'vol')); lab.push(sd(d)); }
    var w = 760, hh = 290, pl = 46, pbm = 28, mx = nice(Math.max.apply(0, ds.concat([1])) * 1.15), mc = Math.max.apply(0, cs.concat([1])) * 1.2, bw = (w - pl) / Math.max(1, ds.length), s = '', every = Math.max(1, Math.ceil(ds.length / 14));
    for (var i = 0; i <= 4; i++) { var y = 10 + (hh - pbm - 10) * (1 - i / 4); s += '<line x1="' + pl + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#eef2f8"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#8a97ad">' + kf(mx * i / 4) + '</text>'; }
    var pts = [];
    ds.forEach(function (v, i) {
      var x = pl + bw * i + bw / 2, bh = (hh - pbm - 10) * v / mx, y = hh - pbm - bh;
      s += '<rect x="' + (x - bw * .3) + '" y="' + y + '" width="' + bw * .6 + '" height="' + bh + '" rx="5" fill="#ee6c2f"/>';
      if (bw > 52) s += '<text x="' + x + '" y="' + (hh - pbm - 8) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">' + n(v) + '</text>';
      if (i % every === 0) s += '<text x="' + x + '" y="' + (hh - 8) + '" text-anchor="middle" font-size="11.5" fill="#51607a">' + lab[i] + '</text>';
      pts.push([x, hh - pbm - (hh - pbm - 10) * cs[i] / mc, cs[i]]);
    });
    if (false && pts.length) s += '<polyline fill="none" stroke="#6c5ce7" stroke-width="2.5" points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>' + (bw > 52 ? pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#fff" stroke="#6c5ce7" stroke-width="2"/><text x="' + p[0] + '" y="' + (p[1] - 9) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#6c5ce7">' + p[2] + '</text>'; }).join('') : '');
    // weekday
    var wd = [[], [], [], [], [], [], []]; for (var q = Math.max(FIRST, LAST - 119); q <= LAST; q++) if (has(q, k)) wd[wdOf(q)].push(val(q, k, 'baht'));
    var av = wd.map(function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }), top = av.indexOf(Math.max.apply(0, av)), low = av.indexOf(Math.min.apply(0, av.filter(function (v) { return v > 0; }).concat([Infinity])));
    var wdn = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
    // monthly (12 months)
    var M = {}, mk = []; DIS.forEach(function (q) { if (!has(q, k)) return; var x = dt(q), key = x.getUTCFullYear() * 12 + x.getUTCMonth(); if (!M[key]) { M[key] = 0; mk.push(key); } M[key] += val(q, k, 'baht'); });
    mk = mk.slice(-12);
    var ranked = []; for (var r = st.from; r <= st.to; r++) if (has(r, k)) ranked.push([r, val(r, k, 'baht'), val(r, k, 'vol')]); ranked.sort(function (a, b) { return b[1] - a[1]; });
    var rk = function (a, c) { return '<div><span>' + sd(a[0]) + ' · ' + a[2] + ' คน</span><b style="color:' + c + '">' + n(a[1]) + ' บาท</b></div>'; };
    h += '<div class="g1"><div class="card"><h3>ยอดขายรายวัน<span class="sub">บาท</span></h3>' + svg(w, hh, s) + '</div>' +
      '<div class="card"><h3>แต่ละวันในสัปดาห์<span class="sub">เฉลี่ยบาท/วัน · 120 วันล่าสุด</span></h3>' + barsSvg(av, WD, { w: 400, h: 250, col: '#a99cf5', col2: '#6c5ce7', hi: top }) + '<div class="note">📌 ' + wdn[top] + ' ยอดสูงสุด เฉลี่ย ' + n(av[top]) + ' บาท' + (isFinite(av[low]) ? ' · ต่ำสุดวัน' + wdn[low] + ' ' + n(av[low]) : '') + '</div></div></div>' +
      '<div style="height:12px"></div><div class="g2"><div class="card"><h3>รายเดือน<span class="sub">ยอดขายรวม (บาท)</span></h3>' + barsSvg(mk.map(function (x) { return M[x]; }), mk.map(function (x) { return MN[x % 12]; }), { w: 420, h: 230, col: '#f6b08a', col2: '#ee6c2f', hi: mk.length - 1 }) + '</div>' +
      '<div class="card"><h3>วันเด่น / วันซบ<span class="sub">ในช่วงที่เลือก</span></h3><div class="rk"><div style="color:#14804a;font-weight:700;border:0">▲ ยอดสูงสุด</div>' + ranked.slice(0, 3).map(function (a) { return rk(a, '#14804a'); }).join('') + '<div style="color:#d23b32;font-weight:700;border:0;padding-top:10px">▼ ยอดต่ำสุด</div>' + ranked.slice(-3).reverse().map(function (a) { return rk(a, '#d23b32'); }).join('') + '</div></div>' +
      '<div class="card" id="svytd"></div></div>';
    root.querySelector('.in .body').innerHTML = h;
    ytdCard(root.querySelector('#svytd'), k, 'baht', 'บาท');
    wireCtrl(st, renderSev);
  }
  function ytdCard(el, k, unit, uname) {
    var y = dt(LAST).getUTCFullYear(), a = Math.floor(Date.UTC(y, 0, 1) / 864e5), cur = sum(a, LAST, k, unit), M = {}, ks = [], best = null, bestD = null;
    for (var d = a; d <= LAST; d++) if (has(d, k)) { var m = dt(d).getUTCMonth(), v = val(d, k, unit); if (M[m] === undefined) { M[m] = 0; ks.push(m); } M[m] += v; if (!bestD || v > bestD[1]) bestD = [d, v]; }
    ks.forEach(function (m) { if (!best || M[m] > M[best]) best = m; });
    var cum = 0, pts = []; ks.forEach(function (m) { cum += M[m]; pts.push(cum); });
    var w = 420, h = 150, mxc = cum * 1.05 || 1, mxm = Math.max.apply(0, ks.map(function (m) { return M[m]; }).concat([1])) * 1.1, bw = (w - 8) / Math.max(1, ks.length), s = '';
    ks.forEach(function (m, i) { var x = 4 + bw * i + bw / 2, bh = (h - 38) * M[m] / mxm; s += '<rect x="' + (x - bw * .28) + '" y="' + (h - 22 - bh) + '" width="' + bw * .56 + '" height="' + bh + '" rx="4" fill="' + (m === best ? DEP[k].col : DEP[k].lt) + '"/><text x="' + x + '" y="' + (h - 6) + '" text-anchor="middle" font-size="10.5" fill="#51607a">' + MN[m] + '</text>'; });
    var line = pts.map(function (v, i) { return (4 + bw * i + bw / 2) + ',' + (h - 22 - (h - 38) * v / mxc); }); if (line.length) s += '<polyline fill="none" stroke="#17233a" stroke-width="2" stroke-dasharray="5 3" points="' + line.join(' ') + '"/>';
    el.innerHTML = '<h3>YTD ตั้งแต่ต้นปี ' + (y + 543) + '<span class="sub">1 ม.ค. – ' + sd(LAST) + ' · ' + cur.c + ' วัน</span></h3><div class="big" style="color:' + DEP[k].col + '">' + n(cur.t) + ' <i style="font-size:15px;font-weight:500;font-style:normal;color:#51607a">' + uname + '</i></div>' +
      '<div class="ym"><div><small>เฉลี่ย / วัน</small><b>' + n(cur.c ? cur.t / cur.c : 0) + '</b></div><div><small>เดือนที่ดีที่สุด</small><b>' + (best !== null ? MN[best] + ' ' + n(M[best]) : '–') + '</b></div><div><small>วันที่ดีที่สุด</small><b>' + (bestD ? sd(bestD[0]) + ' · ' + n(bestD[1]) : '–') + '</b></div></div>' + svg(w, h, s) + '<div class="note">แท่ง = รายเดือน · เส้นประ = ยอดสะสม</div>';
  }

  /* ================= หน้าเปรียบเทียบ 3 แผนก ================= */
  var CP = { view: 'yoy', from: 0, to: 0, pre: 'ytd', deps: { oil: true, amz: true, sev: true }, unit: 'baht', real: true, group: 'month', type: 'line', cum: false, cmp: true, cm: 'year', cf: 0, day: 0 };
  var VIEWS = [['yoy', 'YoY'], ['ytd', 'YTD'], ['mon', 'รายเดือน'], ['custom', 'กำหนดเอง']];
  var CPRE = [['30', '1ด.'], ['90', '3ด.'], ['180', '6ด.'], ['ytd', 'YTD'], ['all', 'ทั้งหมด'], ['custom', 'กำหนดเอง']];
  var CPRE_Y = [['day', 'วันเดียว (เทียบวันต่อวัน)']].concat(CPRE);
  function setCPre(p) {
    CP.pre = p;
    if (p === 'day') { if (!CP.day || CP.day > LAST || CP.day < FIRST) CP.day = LAST; CP.from = CP.to = CP.day; return; }
    if (p === 'all') { CP.from = FIRST; CP.to = LAST; }
    else if (p === 'ytd') { CP.to = LAST; CP.from = Math.max(FIRST, Math.floor(Date.UTC(dt(LAST).getUTCFullYear(), 0, 1) / 864e5)); }
    else if (p !== 'custom') { CP.to = LAST; CP.from = Math.max(FIRST, LAST - (+p) + 1); }
  }
  function bucket(d, g) { if (g === 'day') return d; if (g === 'week') return d - wdOf(d); var x = dt(d); return Math.floor(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), 1) / 864e5); }
  function blabel(b, g) { var x = dt(b); return g === 'month' ? MN[x.getUTCMonth()] + ' ' + String((x.getUTCFullYear() + 543) % 100) : sd(b); }
  function series(k, unit, a, b, g, cum) {
    var M = {}, order = [];
    for (var d = a; d <= b; d++) if (has(d, k)) { var key = bucket(d, g); if (M[key] === undefined) { M[key] = 0; order.push(key); } M[key] += val(d, k, unit); }
    var run = 0; return order.map(function (key) { run += M[key]; return [key, cum ? run : M[key]]; });
  }
  function cpHeader() {
    var h = '<div class="card"><div class="f">มุมมอง ' + chips(VIEWS, CP.view, 'data-view') + ' &nbsp; ช่วง ' + chips(CP.view === 'yoy' ? CPRE_Y : CPRE, CP.pre, 'data-cpre') + (CP.pre === 'day' ? ' <button type="button" class="ch" data-dstep="-1">◀</button> <input type="date" data-day min="' + iso(FIRST) + '" max="' + iso(LAST) + '" value="' + iso(CP.day) + '"> <button type="button" class="ch" data-dstep="1">▶</button>' : '') + (CP.pre === 'custom' ? ' <input type="date" data-from min="' + iso(FIRST) + '" max="' + iso(LAST) + '" value="' + iso(CP.from) + '"> → <input type="date" data-to min="' + iso(FIRST) + '" max="' + iso(LAST) + '" value="' + iso(CP.to) + '">' : '') +
      ' &nbsp; แผนก ' + KEYS.map(function (k) { return '<button type="button" class="dc' + (CP.deps[k] ? ' on' : '') + '" style="--c:' + DEP[k].col + '" data-dep="' + k + '">' + DEP[k].name + '</button>'; }).join('') + '</div>';
    h += '<div class="f">หน่วย ' + chips([['baht', 'บาท'], ['vol', 'ปริมาณ (ลิตร/แก้ว/คน)']], CP.unit, 'data-unit');
    if (CP.view === 'mon' || CP.view === 'custom') h += ' &nbsp; แสดงเป็น ' + chips([['real', 'ค่าจริง'], ['pct', '% เปลี่ยนแปลง (เริ่มที่ 0)']], CP.real ? 'real' : 'pct', 'data-sc');
    if (CP.view === 'custom') h += ' &nbsp; จัดกลุ่ม ' + chips([['day', 'รายวัน'], ['week', 'รายสัปดาห์'], ['month', 'รายเดือน']], CP.group, 'data-grp') + ' &nbsp; ชนิดกราฟ ' + chips([['line', 'เส้น'], ['bar', 'แท่ง']], CP.type, 'data-typ') + ' &nbsp; ' + '<button type="button" class="ch' + (CP.cum ? ' on' : '') + '" data-cum>ยอดสะสม</button>';
    return h + '</div></div>';
  }
  function renderCmp() {
    if (CP.unit === 'vol' && (CP.view === 'mon' || CP.view === 'custom') && KEYS.filter(function (k) { return CP.deps[k]; }).length > 1) CP.real = false;
    var h = cpHeader(), act = KEYS.filter(function (k) { return CP.deps[k]; });
    if (!act.length) h += '<div class="card">เลือกอย่างน้อย 1 แผนกครับ</div>';
    else if (CP.view === 'yoy') h += yoyHtml(act);
    else if (CP.view === 'ytd') h += ytdHtml(act);
    else h += chartHtml(act);
    root.querySelector('.in .body').innerHTML = h;
    var b = root.querySelector('.in .body');
    b.querySelectorAll('[data-view]').forEach(function (x) { x.onclick = function () { CP.view = x.dataset.view; if (CP.view === 'mon') { CP.group = 'month'; CP.type = 'line'; CP.cum = false; CP.real = false; if (CP.pre === '30' || CP.pre === '90') setCPre('all'); } if (CP.view === 'ytd') { CP.real = true; setCPre('ytd'); } if (CP.view === 'yoy') setCPre('day'); else if (CP.pre === 'day') setCPre('30'); renderCmp(); }; });
    b.querySelectorAll('[data-cpre]').forEach(function (x) { x.onclick = function () { setCPre(x.dataset.cpre); renderCmp(); }; });
    b.querySelectorAll('[data-dep]').forEach(function (x) { x.onclick = function () { CP.deps[x.dataset.dep] = !CP.deps[x.dataset.dep]; renderCmp(); }; });
    b.querySelectorAll('[data-unit]').forEach(function (x) { x.onclick = function () { CP.unit = x.dataset.unit; renderCmp(); }; });
    b.querySelectorAll('[data-sc]').forEach(function (x) { x.onclick = function () { CP.real = x.dataset.sc === 'real'; renderCmp(); }; });
    b.querySelectorAll('[data-grp]').forEach(function (x) { x.onclick = function () { CP.group = x.dataset.grp; renderCmp(); }; });
    b.querySelectorAll('[data-typ]').forEach(function (x) { x.onclick = function () { CP.type = x.dataset.typ; renderCmp(); }; });
    var cm = b.querySelector('[data-cum]'); if (cm) cm.onclick = function () { CP.cum = !CP.cum; renderCmp(); };
    var dd = b.querySelector('[data-day]'); if (dd) dd.onchange = function () { if (dd.value) { CP.day = di(dd.value); setCPre('day'); renderCmp(); } };
    b.querySelectorAll('[data-dstep]').forEach(function (x) { x.onclick = function () { CP.day = Math.max(FIRST, Math.min(LAST, CP.day + (+x.dataset.dstep))); setCPre('day'); renderCmp(); }; });
    var f = b.querySelector('[data-from]'), t = b.querySelector('[data-to]');
    if (f) f.onchange = function () { if (f.value) { CP.from = Math.min(LAST, Math.max(FIRST, di(f.value))); if (CP.to < CP.from) CP.to = CP.from; renderCmp(); } };
    if (t) t.onchange = function () { if (t.value) { CP.to = Math.min(LAST, Math.max(FIRST, di(t.value))); if (CP.from > CP.to) CP.from = CP.to; renderCmp(); } };
    var sv = b.querySelector('#svch'); if (sv) wireTip(sv);
    var yb = b.querySelector('[data-yoyfirst]'); if (yb) yb.onclick = function () { CP.pre = 'custom'; CP.from = yb.dataset.yoyfirst | 0; CP.to = LAST; renderCmp(); };
  }
  function uname(k, unit) { return unit === 'vol' ? DEP[k].vu : 'บาท'; }
  function yoyHtml(act) {
    var a = CP.from, b = CP.to, pa = shiftY(a), pb = shiftY(b), len = b - a + 1, h = '', any = false;
    var firstPair = 0; for (var d = a; d <= b; d++) { if (act.some(function (k) { return has(d, k) && has(shiftY(d), k); })) { firstPair = d; break; } }
    h += '<div class="g3">' + act.map(function (k) {
      var ps = pairSum(a, b, k, CP.unit), c = { t: ps.c, c: ps.n }, p = { t: ps.p, c: ps.n }, ok = ps.n > 0; if (ok) any = true;
      var v = ok ? pct(c.t, p.t) : null, mx = Math.max(c.t, p.t, 1), partial = ok && ps.n < len;
      return '<div class="card" style="margin:0"><h3 style="color:' + DEP[k].col + '">' + DEP[k].name + '<span class="sub">YoY · ' + sd(a) + (len > 1 ? '–' + sd(b) : '') + '</span></h3>' + (ok ? '<div class="big ' + (v >= 0 ? 'up' : 'dn') + '" style="font-size:34px">' + (v >= 0 ? '▲ +' : '▼ ') + Math.abs(v).toFixed(1) + '%</div>' +
        '<div class="pair"><div><small>' + (len === 1 ? sd(a) + ' ' + String((dt(a).getUTCFullYear() + 543) % 100) + ' (' + WD[wdOf(a)] + ')' : 'ปีนี้ (' + String((dt(a).getUTCFullYear() + 543) % 100) + ')') + '</small><b>' + n(c.t) + ' <i>' + uname(k, CP.unit) + '</i></b></div><div><small>' + (len === 1 ? sd(pa) + ' ' + String((dt(pa).getUTCFullYear() + 543) % 100) + ' (' + WD[wdOf(pa)] + ')' : 'ปีก่อน (' + String((dt(pa).getUTCFullYear() + 543) % 100) + ')') + '</small><b>' + n(p.t) + ' <i>' + uname(k, CP.unit) + '</i></b></div></div>' +
        (partial ? '<div class="note" style="margin:6px 0">เทียบเฉพาะวันที่มีข้อมูลทั้งสองปี ' + ps.n + ' จาก ' + len + ' วัน</div>' : '') + '<div class="bar"><span style="width:' + (c.t / mx * 100) + '%;background:' + DEP[k].col + '"></span></div><div class="bar"><span style="width:' + (p.t / mx * 100) + '%;background:' + DEP[k].lt + '"></span></div><div class="warn">⚠ ' + WARN[k] + '</div>'
        : '<div class="warn" style="margin-top:14px">ยังไม่มีข้อมูลปีก่อนของช่วงนี้<br>ร้านเปิด 20 ธ.ค. 68 เทียบปีก่อนได้ตั้งแต่ 20 ธ.ค. 69</div>') + '</div>';
    }).join('') + '</div>';
    if (!any) {
      h += '<div class="card" style="margin-top:12px">ช่วงที่เลือกยังไม่มีข้อมูลปีก่อนให้เทียบ ' + (firstPair ? '<button type="button" class="ch on" data-yoyfirst="' + firstPair + '">ไปที่ช่วงที่เทียบได้ (' + th(firstPair) + ' – ' + th(LAST) + ')</button>' : '') + '</div>';
      return h;
    }
    var daily = len <= 31, rows = [];
    if (daily) for (var q = a; q <= b; q++) rows.push([q, q, shiftY(q), shiftY(q), sd(q) + ' (' + WD[wdOf(q)] + ' → ' + WD[wdOf(shiftY(q))] + ')']);
    else { var seen = {}; for (var q2 = a; q2 <= b; q2++) { var bk = bucket(q2, 'month'); if (seen[bk]) continue; seen[bk] = 1; var e = Math.min(b, bucket(q2, 'month') + 31 - (dt(bucket(q2, 'month')).getUTCDate() - 1)); var x = dt(bk); var last = Math.min(b, Math.floor(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0) / 864e5)); rows.push([Math.max(a, bk), last, shiftY(Math.max(a, bk)), shiftY(last), MN[x.getUTCMonth()] + ' ' + String((x.getUTCFullYear() + 543) % 100)]); } }
    h += '<div class="card" style="margin-top:12px"><h3>วันเดียวกัน เทียบกับปีก่อน<span class="sub">' + (daily ? 'แต่ละวัน' : 'รายเดือน') + ' · ' + (CP.unit === 'vol' ? 'ปริมาณ' : 'บาท') + '</span></h3><table><tr><th rowspan="2">' + (daily ? 'วันที่' : 'เดือน') + '</th>' + act.map(function (k) { return '<th colspan="3" style="text-align:center;color:' + DEP[k].col + '">' + DEP[k].name + ' (' + uname(k, CP.unit) + ')</th>'; }).join('') + '</tr><tr>' + act.map(function () { return '<th>ปีนี้</th><th>ปีก่อน</th><th>%</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr><td>' + r[4] + '</td>' + act.map(function (k) { var c = sum(r[0], r[1], k, CP.unit), p = sum(r[2], r[3], k, CP.unit), pp = pairSum(r[0], r[1], k, CP.unit); if (!c.c || !p.c || !pp.n) return '<td>' + (c.c ? n(c.t) : '–') + '</td><td>' + (p.c ? n(p.t) : '–') + '</td><td>–</td>'; var v = pct(pp.c, pp.p); return '<td>' + n(c.t) + '</td><td>' + n(p.t) + '</td><td class="' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '▲ +' : '▼ ') + Math.abs(v).toFixed(1) + '%</td>'; }).join('') + '</tr>'; }).join('') + '</table>' + (daily ? '<div class="note">วันในสัปดาห์อาจไม่ตรงกันเมื่อเทียบวันที่เดียวกัน (ดูวงเล็บหลังวันที่)</div>' : '') + '</div>';
    return h;
  }
  function ytdHtml(act) {
    var y = dt(LAST).getUTCFullYear(), a = Math.floor(Date.UTC(y, 0, 1) / 864e5), cards = '', rows = '';
    act.forEach(function (k) {
      var s = series(k, CP.unit, a, LAST, 'month', true), tot = s.length ? s[s.length - 1][1] : 0, cur = sum(a, LAST, k, CP.unit), mo = series(k, CP.unit, a, LAST, 'month', false), best = mo.reduce(function (z, r) { return !z || r[1] > z[1] ? r : z; }, null), lastm = mo.length ? mo[mo.length - 1][1] : 0, prevm = mo.length > 1 ? mo[mo.length - 2][1] : 0;
      var w = 380, h = 170, mx = tot * 1.08 || 1, xy = s.map(function (r, i) { return [40 + (w - 50) * (s.length > 1 ? i / (s.length - 1) : .5), h - 26 - (h - 38) * r[1] / mx]; }), P = xy.map(function (p) { return p.join(','); }).join(' '), g = '';
      for (var i = 0; i <= 3; i++) { var yy = 12 + (h - 40) * (1 - i / 3); g += '<line x1="40" x2="' + w + '" y1="' + yy + '" y2="' + yy + '" stroke="#eef2f8"/><text x="36" y="' + (yy + 4) + '" text-anchor="end" font-size="10" fill="#8a97ad">' + kf(mx * i / 3) + '</text>'; }
      if (xy.length) g += '<polygon fill="' + DEP[k].col + '" opacity=".12" points="40,' + (h - 26) + ' ' + P + ' ' + xy[xy.length - 1][0] + ',' + (h - 26) + '"/><polyline fill="none" stroke="' + DEP[k].col + '" stroke-width="3" points="' + P + '"/><circle cx="' + xy[xy.length - 1][0] + '" cy="' + xy[xy.length - 1][1] + '" r="5" fill="' + DEP[k].col + '"/>';
      s.forEach(function (r, i) { g += '<text x="' + xy[i][0] + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10.5" fill="#51607a">' + MN[dt(r[0]).getUTCMonth()] + '</text>'; });
      cards += '<div class="card" style="margin:0"><h3 style="color:' + DEP[k].col + '">' + DEP[k].name + '<span class="sub">ยอดสะสม (' + uname(k, CP.unit) + ')</span></h3><div class="big">' + n(cur.c ? cur.t / cur.c : 0) + ' <i style="font-size:14px;font-style:normal;color:#7a89a3">' + uname(k, CP.unit) + '/วัน</i></div><div class="note" style="margin:0 0 4px">เฉลี่ยต่อวัน · ยอดสะสม ' + n(tot) + ' ' + uname(k, CP.unit) + '</div>' + svg(w, h, g) + '</div>';
      var v = pct(lastm, prevm);
      rows += '<tr><td><b style="color:' + DEP[k].col + '">● ' + DEP[k].name + '</b></td><td>' + n(tot) + '</td><td>' + n(lastm) + '</td><td>' + (v === null ? '–' : '<span class="' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '▲ +' : '▼ ') + Math.abs(v).toFixed(1) + '%</span>') + '</td><td>' + (best ? MN[dt(best[0]).getUTCMonth()] + ' · ' + n(best[1]) : '–') + '</td></tr>';
    });
    return '<div class="g3">' + cards + '</div><div class="card" style="margin-top:12px"><h3>สรุปตั้งแต่ต้นปี ' + (y + 543) + '</h3><table><tr><th>แผนก</th><th>ยอดสะสม YTD</th><th>เดือนล่าสุด</th><th>เทียบเดือนก่อน</th><th>เดือนที่ดีที่สุด</th></tr>' + rows + '</table><div class="note">เดือนล่าสุดอาจยังไม่ครบเดือน</div></div>';
  }
  var CHART = null;
  function chartHtml(act) {
    var g = CP.view === 'mon' ? 'month' : CP.group, bars = CP.view === 'custom' && CP.type === 'bar', cum = CP.view === 'custom' && CP.cum, S = act.map(function (k) { return { k: k, d: series(k, CP.unit, CP.from, CP.to, g, cum) }; });
    var keys = {}; S.forEach(function (s) { s.d.forEach(function (r) { keys[r[0]] = 1; }); });
    var xs = Object.keys(keys).map(Number).sort(function (a, b) { return a - b; });
    if (!xs.length) return '<div class="card">ไม่มีข้อมูลในช่วงนี้</div>';
    S.forEach(function (s) { var m = {}; s.d.forEach(function (r) { m[r[0]] = r[1]; }); s.v = xs.map(function (x) { return m[x] === undefined ? null : m[x]; }); var base = null; s.v.forEach(function (v) { if (base === null && v) base = v; }); s.p = s.v.map(function (v) { return v === null || !base ? null : (v / base - 1) * 100; }); });
    var real = CP.real, vals = function (s) { return real ? s.v : s.p; }, w = 1240, h = 340, pl = 56, pr = 20, pt = 14, pb = 34, all = [];
    S.forEach(function (s) { vals(s).forEach(function (v) { if (v !== null) all.push(v); }); });
    var lo = Math.min.apply(0, all.concat(real ? [0] : [0])), hi = Math.max.apply(0, all.concat([1]));
    var step = real ? nice((hi - lo) / 4) : nice((hi - lo) / 5); lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step; if (hi === lo) hi = lo + step;
    var X = function (i) { return pl + (w - pl - pr) * (xs.length > 1 ? i / (xs.length - 1) : .5); }, Y = function (v) { return pt + (h - pt - pb) * (1 - (v - lo) / (hi - lo)); }, s = '';
    var bx = (w - pl - pr) / xs.length;
    if (bars) X = function (i) { return pl + bx * i + bx / 2; };
    for (var v = lo; v <= hi + 1e-9; v += step) { s += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (v === 0 ? '#b8c4da' : '#eef2f8') + '"/><text x="' + (pl - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#8a97ad">' + (real ? kf(v) : (v > 0 ? '+' : '') + Math.round(v) + '%') + '</text>'; }
    var every = Math.max(1, Math.ceil(xs.length / 12)); xs.forEach(function (x, i) { if (i % every === 0) s += '<text x="' + X(i) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="11.5" fill="#51607a">' + blabel(x, g) + '</text>'; });
    S.forEach(function (sr, si) {
      var vv = vals(sr), c = DEP[sr.k].col;
      if (bars) { var bw = bx / (S.length + .6); vv.forEach(function (val2, i) { if (val2 === null) return; var y0 = Y(0), y1 = Y(val2); s += '<rect x="' + (X(i) - bx * .4 + bw * si) + '" y="' + Math.min(y0, y1) + '" width="' + bw * .9 + '" height="' + Math.abs(y0 - y1) + '" rx="3" fill="' + c + '"/>'; }); }
      else { var pts = []; vv.forEach(function (val2, i) { if (val2 !== null) pts.push(X(i) + ',' + Y(val2)); }); s += '<polyline fill="none" stroke="' + c + '" stroke-width="3" points="' + pts.join(' ') + '"/>' + (xs.length <= 40 ? vv.map(function (val2, i) { return val2 === null ? '' : '<circle cx="' + X(i) + '" cy="' + Y(val2) + '" r="3.5" fill="#fff" stroke="' + c + '" stroke-width="2"/>'; }).join('') : ''); }
    });
    s += '<line id="svcx" x1="0" x2="0" y1="' + pt + '" y2="' + (h - pb) + '" stroke="#17233a" stroke-dasharray="4 3" visibility="hidden"/>';
    CHART = { xs: xs, S: S, real: real, w: w, h: h, X: X, g: g, unit: CP.unit };
    var title = CP.view === 'mon' ? 'การเปลี่ยนแปลงรายเดือน' : 'กราฟกำหนดเอง';
    return '<div class="card"><h3>' + title + '<span class="sub">' + (real ? 'ค่าจริง' : '% เทียบจุดแรกของช่วง = 0') + (cum ? ' · ยอดสะสม' : '') + ' · เอาเมาส์ชี้เพื่อดูค่าทุกแผนกพร้อมกัน</span></h3><div class="chw" id="svch">' + svg(w, h, s) + '<div id="svtip" hidden></div></div>' +
      (CP.unit === 'vol' && S.length > 1 ? '<div class="note">หน่วยต่างกัน (ลิตร/แก้ว/คน) จึงแสดงเป็น % เปลี่ยนแปลงเพื่อเทียบกันได้</div>' : '') + '</div>' + chartTable(S, xs, g);
  }
  function chartTable(S, xs, g) {
    if (xs.length > 40) return '';
    return '<div class="card"><table><tr><th>ช่วง</th>' + S.map(function (s) { return '<th style="color:' + DEP[s.k].col + '">' + DEP[s.k].name + ' (' + uname(s.k, CP.unit) + ')</th>'; }).join('') + '</tr>' + xs.map(function (x, i) { return '<tr><td>' + blabel(x, g) + '</td>' + S.map(function (s) { return '<td>' + (s.v[i] === null ? '–' : n(s.v[i])) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
  }
  function wireTip(el) {
    var tip = el.querySelector('#svtip'), cx = el.querySelector('#svcx'), C = CHART; if (!C) return;
    el.onmousemove = function (e) {
      var sv = el.querySelector('svg'), r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * C.w, best = 0, bd = 1e9;
      C.xs.forEach(function (_, i) { var dd = Math.abs(C.X(i) - x); if (dd < bd) { bd = dd; best = i; } });
      cx.setAttribute('x1', C.X(best)); cx.setAttribute('x2', C.X(best)); cx.setAttribute('visibility', 'visible');
      tip.innerHTML = '<b>' + blabel(C.xs[best], C.g) + '</b><br>' + C.S.map(function (s) { var v = s.v[best], p = s.p[best]; return '<span style="color:' + (s.k === 'oil' ? '#8fb2ff' : s.k === 'amz' ? '#7fdca0' : '#ffb27d') + '">●</span> ' + DEP[s.k].name + '  ' + (v === null ? '–' : n(v) + ' ' + uname(s.k, C.unit)) + (C.real || p === null ? '' : '  (' + (p >= 0 ? '+' : '') + p.toFixed(1) + '%)'); }).join('<br>');
      tip.hidden = false; var tw = tip.offsetWidth, lx = e.clientX - el.getBoundingClientRect().left + 14; if (lx + tw > el.clientWidth) lx -= tw + 28; tip.style.left = lx + 'px'; tip.style.top = '20px';
    };
    el.onmouseleave = function () { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); };
  }

  /* ---------- open / close ---------- */
  function shell(title, logo) {
    if (!document.getElementById('svcss')) { var s = document.createElement('style'); s.id = 'svcss'; s.textContent = CSS; document.head.appendChild(s); }
    if (!root) { root = document.createElement('div'); root.id = 'sv'; root.hidden = true; document.body.appendChild(root); document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root && !root.hidden) close(); }); }
    root.innerHTML = '<div class="in"><div class="top"><button type="button" class="back" id="svBack">← ภาพรวม</button>' + (logo ? '<img class="logo" src="' + logo + '" alt="" onerror="this.style.display=\'none\'">' : '') + '<h1>' + title + '</h1><span class="by" id="svBy"></span></div><div class="body"></div></div>';
    root.querySelector('#svBack').onclick = close;
  }
  function open(p) {
    ingest();
    if (!DIS.length) { toast('ยังไม่มีข้อมูลรายวัน (ต้องเชื่อม Apps Script และ deploy Code.gs ตัวล่าสุด)'); return; }
    page = p; root && (root.hidden = false);
    if (p === 'sev') { shell('ยอดขาย 7-Eleven', 'sev7.png'); if (!ST.to) setPre(ST, '7'); else { ST.to = Math.min(ST.to, LAST); } root.querySelector('#svBy').textContent = 'ข้อมูลถึง ' + th(LAST); root.hidden = false; renderSev(); }
    else { shell('เปรียบเทียบ 3 แผนก', ''); if (!CP.to) setCPre(CP.view === 'yoy' ? 'day' : 'ytd'); else CP.to = Math.min(CP.to, LAST); root.querySelector('#svBy').textContent = 'ข้อมูลถึง ' + th(LAST); root.hidden = false; renderCmp(); }
    document.body.style.overflow = 'hidden';
  }
  function toast(t) { var el = document.getElementById('toast'); if (el) { el.textContent = t; el.hidden = false; setTimeout(function () { el.hidden = true; }, 3200); } }
  function close() { if (root) root.hidden = true; document.body.style.overflow = ''; var t = document.querySelector('.tab[data-k="ov"]'); if (t) t.click(); }
  window.SevPage = { open: open, close: close };
  document.addEventListener('DOMContentLoaded', function () {
    var tabs = document.getElementById('tabs'); if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.tab'); if (!b) return;
      if (b.dataset.k === 'sev') open('sev');
      else if (b.dataset.k === 'cmp') open('cmp');
      else if (root && !root.hidden) { root.hidden = true; document.body.style.overflow = ''; }
    }, true);
  });
})();
