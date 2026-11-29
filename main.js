(function () {
'use strict';
var $ = function (i) { return document.getElementById(i); };
function ld(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function sv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function fmt(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

var isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

var W = 1600, H = 1470, TOTAL = 10, S = 0.04; // toạ độ logic (px) -> mét 3D

/* ================= dữ liệu ================= */
var P = ld('hv_profile', null);
var hasProfile = !!P;
if (!P) P = { role: 'student', gender: 'male', season: 'summer', name: 'Bạn', cls: '', subject: '', year: '', note: '' };
var got = [], elapsed = 0, playing = false, runHold = false, light = false, goals = ld('hv_goals', 0), goalCool = false, emote = null, emIdx = 0;
var prog = ld('hv_progress', null);
if (prog && prog.got) { got = prog.got.filter(function (i) { return i >= 0 && i < TOTAL; }); elapsed = prog.t || 0; }

var notes = [
  [140, 310, 'Mãi nhớ tiếng trống trường mỗi sáng thứ Hai nhé!'],
  [1450, 300, 'Cảm ơn cậu đã cho tớ chép bài suốt năm lớp 10.'],
  [800, 380, 'Bàn cuối lớp là nơi lưu giữ nhiều bí mật nhất.'],
  [330, 560, 'Cây phượng sân trường nở hoa, mình chia tay thật rồi.'],
  [1200, 470, 'Chúc cả lớp thi đỗ đại học mơ ước!'],
  [1480, 600, 'Nhớ những buổi ra chơi chạy ào xuống căng tin.'],
  [160, 620, 'Tuổi học trò, đẹp nhất là lúc cùng nhau cười.'],
  [560, 800, 'Đừng quên nhau nhé, dù mỗi người một ngả.'],
  [1440, 720, 'Thầy cô ơi, tụi em sẽ nhớ mái trường Hùng Vương mãi!'],
  [900, 950, 'Hẹn 10 năm nữa gặp lại ở sân trường này.']
];
var items = notes.map(function (n, i) { return { x: n[0], y: n[1], msg: n[2], ph: i, got: got.indexOf(i) >= 0 }; });

var B = [
  { x: 250, y: 40, w: 1100, h: 260, kind: 'main', hh: 11 },
  { x: 40, y: 360, w: 200, h: 140, n: 'Thư viện', c: '#f2e3c0', r: '#2f5fa8', hh: 5 },
  { x: 1380, y: 380, w: 180, h: 110, n: 'Nhà xe', c: '#e8cf9a', r: '#2f5fa8', hh: 4 },
  { x: 60, y: 700, w: 220, h: 100, n: 'Căng tin', c: '#f2e3c0', r: '#d32f2f', hh: 4 },
  { x: 0, y: 1010, w: 560, h: 90, kind: 'wall', hh: 2.6 },
  { x: 1040, y: 1010, w: 560, h: 90, kind: 'wall', hh: 2.6 },
  { x: 440, y: 930, w: 100, h: 80, kind: 'post', hh: 5 },
  { x: 1060, y: 930, w: 270, h: 80, kind: 'sign', hh: 4.4 },
  { x: 610, y: 455, w: 80, h: 32, kind: 'desk', hh: 0.9 },
  // phố bên ngoài cổng: dãy nhà đối diện
  { x: 0, y: 1420, w: 400, h: 50, n: 'Tạp hóa', c: '#f3d9a4', r: '#2e7d32', hh: 6 },
  { x: 400, y: 1420, w: 400, h: 50, n: 'Hiệu thuốc', c: '#e6f1e0', r: '#1565c0', hh: 6 },
  { x: 800, y: 1420, w: 400, h: 50, n: 'Cà phê', c: '#f2c9b5', r: '#6d4c41', hh: 6 },
  { x: 1200, y: 1420, w: 400, h: 50, n: 'Photocopy', c: '#d8e4f5', r: '#c62828', hh: 6 },
  // xe bánh mì vỉa hè (vùng va chạm, không vẽ)
  { x: 1142, y: 1143, w: 76, h: 34, kind: 'hidden', hh: 1 },
  { x: 1075, y: 1147, w: 46, h: 26, kind: 'hidden', hh: 1 },
  { x: 1234, y: 1148, w: 33, h: 26, kind: 'hidden', hh: 1 },
  { x: 1273, y: 1145, w: 25, h: 30, kind: 'hidden', hh: 1 }
];
var circles = [[800, 520, 9], [400, 560, 12], [1200, 560, 14], [600, 1000, 7], [1010, 1112, 7]];
var trees = [[560, 370, 26], [1040, 370, 26], [340, 420, 28], [1320, 330, 28], [110, 580, 28], [450, 880, 28], [1480, 880, 28], [620, 760, 26], [950, 790, 26], [1500, 760, 26], [180, 960, 26], [1000, 900, 24]];
var SPAWN = { x: 800, y: 930 };

/* ================= cổng trường (trượt đóng / mở) ================= */
var gate = { open: 0, target: 0 };
function gateRects() { var o = gate.open; return [[560 - 240 * o, 1048, 240, 16], [800 + 240 * o, 1048, 240, 16]]; }
function pushOutGate(o, r) {
  if (gate.open > 0.999) return;
  gateRects().forEach(function (g) {
    if (o.x > g[0] - r && o.x < g[0] + g[2] + r && o.y > g[1] - r && o.y < g[1] + g[3] + r) o.y = o.y < g[1] + g[3] / 2 ? g[1] - r - 1 : g[1] + g[3] + r + 1;
  });
}
function blocked(x, y, r) {
  if (x < r || y < r || x > W - r || y > H - r) return true;
  var i;
  for (i = 0; i < B.length; i++) {
    var b = B[i], cx = Math.max(b.x, Math.min(x, b.x + b.w)), cy = Math.max(b.y, Math.min(y, b.y + b.h));
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
  }
  if (gate.open < 0.999) {
    var gr = gateRects();
    for (i = 0; i < 2; i++) {
      var g = gr[i], gx = Math.max(g[0], Math.min(x, g[0] + g[2])), gy = Math.max(g[1], Math.min(y, g[1] + g[3]));
      if ((x - gx) * (x - gx) + (y - gy) * (y - gy) < r * r) return true;
    }
  }
  for (i = 0; i < trees.length; i++) { var t = trees[i], d = r + 7; if ((x - t[0]) * (x - t[0]) + (y - t[1]) * (y - t[1]) < d * d) return true; }
  for (i = 0; i < circles.length; i++) { var c = circles[i], e = r + c[2]; if ((x - c[0]) * (x - c[0]) + (y - c[1]) * (y - c[1]) < e * e) return true; }
  return false;
}

var player = { x: SPAWN.x, y: SPAWN.y, dir: 1, step: 0, head: Math.PI, moving: false, jy: 0, jv: 0 };
var ball = { x: 1250, y: 790, vx: 0, vy: 0, r: 9 };

var NP = [
  { n: 'Đạt', role: 'student', gender: 'male', season: 'summer', x: 700, y: 650, lines: ['Cậu nhặt đủ 10 trang lưu bút chưa?', 'Mình giấu một trang lưu bút gần cây phượng đó.', 'Hôm nay trời đẹp quá, ra sân chơi đi!'] },
  { n: 'Phúc', role: 'student', gender: 'male', season: 'summer', x: 980, y: 600, lines: ['Sân bóng bên kia đó, sút vào gôn là ghi bàn nhé!', 'Chạm vào bóng là sút được, thử đi.', 'Tớ thích nhất giờ ra chơi.'] },
  { n: 'Cô An', role: 'teacher', gender: 'female', season: 'summer', subject: 'Ngữ văn', x: 560, y: 520, lines: ['Các em nhớ giữ gìn sân trường sạch đẹp nhé.', 'Viết lưu bút cho thật chân thành, các em.', 'Ba năm trôi qua nhanh lắm, trân trọng từng ngày.'] },
  { n: 'Thầy Phổ', role: 'teacher', gender: 'male', season: 'summer', x: 1150, y: 720, lines: ['Các em học hành chăm chỉ, đừng để thầy phải nhắc nhé.', 'Tuổi học trò qua nhanh lắm, cố gắng lên các em!', 'Có gì khó khăn cứ đến hỏi thầy.'] },
  { n: 'Phương', role: 'student', gender: 'female', season: 'summer', x: 300, y: 950, lines: ['Cổng trường đẹp lắm, bấm E ở cổng để xem ảnh.', 'Cổng đang đóng thì ra công tắc cạnh cổng bấm E để mở nhé.', 'Mai kiểm tra rồi, tớ chưa học bài...'] },
  { n: 'Diệp', role: 'student', gender: 'female', season: 'summer', x: 380, y: 770, lines: ['Cậu nhớ tìm lưu bút ở gần thư viện nhé.', 'Ra chơi rồi, xuống căng tin hay ra cổng ăn vặt đây?', 'Nhấn 1, 2, 3 để vẫy tay, vỗ tay, nhảy múa nè!'] },
  { n: 'Trưởng', role: 'student', gender: 'male', season: 'summer', x: 1110, y: 1208, box: [1070, 1185, 1300, 1228], lines: ['Bánh mì cô bán ngoài cổng ngon nhất vùng này đó.', 'Tớ đang đợi cô nướng xong ổ bánh mì thịt.', 'Cổng đóng thì bấm E ở công tắc để mở nhé.'] },
  { n: 'Duy', role: 'student', gender: 'male', season: 'summer', x: 1245, y: 1210, box: [1070, 1185, 1300, 1228], lines: ['Cho tớ ổ bánh mì pate, thêm ớt nhé!', 'Giờ ra chơi nào cũng chạy ra quán cô.', 'Nước mía ở đây mát lắm, thử đi!'] },
  { n: 'Cô Tâm', role: 'teacher', gender: 'female', season: 'summer', subject: 'Ngữ văn', x: 1000, y: 450, lines: ['Văn học là nhân học, các em nhớ đọc nhiều vào nhé.', 'Em nào viết lưu bút hay, cô sẽ đọc cho cả lớp nghe.', 'Đừng ăn vặt ngoài cổng nhiều quá, nhớ ăn cơm trưa nhé!'] },
  { n: 'Thầy Lâm', role: 'teacher', gender: 'male', season: 'summer', subject: 'Ngữ văn', x: 1000, y: 450, lines: ['Cùng nhau học code nào các em '] },
  { n: 'Cô bán bánh mì', role: 'vendor', gender: 'female', season: 'summer', x: 1180, y: 1129, still: true, fixed: true, lines: ['Bánh mì nóng giòn đây! Em lấy gì nào?', 'Bánh mì, xúc xích, cá viên chiên, nước mía, trà tắc... đủ cả!', 'Đứng trước quầy bấm E để xem thực đơn nhé.'] }
];
var frSaved = ld('hv_friends_v2', {});
NP.forEach(function (n, i) { n.def = n.n; if (frSaved[i]) n.n = frSaved[i]; });
NP.forEach(function (n) { n.hx = n.x; n.hy = n.y; n.tx = n.x; n.ty = n.y; n.wt = Math.random() * 3; n.step = 0; n.dir = 1; n.head = n.still ? 0 : Math.random() * 6; n.li = 0; });

/* ================= nhân vật 2D (chỉ dùng cho khung xem trước) ================= */
function drawChar(c, x, y, o, sc, t) {
  var bob = Math.sin(t || 0) * 2, fem = o.gender === 'female', teacher = o.role === 'teacher', win = o.season === 'winter';
  var pants = teacher ? '#2e2e3a' : '#2f5fa8';
  var top = teacher ? (win ? '#4a4a58' : '#d6e6f5') : (win ? '#27407a' : '#ffffff');
  var dir = o.dir || 1;
  c.save(); c.translate(x, y); c.scale(sc || 1, sc || 1);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 14, 12, 5, 0, 0, 7); c.fill();
  c.fillStyle = '#1d140e'; if (fem) c.fillRect(-9, -24, 18, 24);
  c.fillStyle = pants; c.fillRect(-6, 3, 5, 10 + bob * .5); c.fillRect(1, 3, 5, 10 - bob * .5);
  c.fillStyle = '#222'; c.fillRect(-7, 12 + bob * .5, 6, 3); c.fillRect(1, 12 - bob * .5, 6, 3);
  c.fillStyle = top; c.fillRect(-8, -12, 16, 17); c.fillRect(-11, -11, 3, 12); c.fillRect(8, -11, 3, 12);
  if (win) { c.fillStyle = '#fff'; c.fillRect(-3, -12, 6, 3); }
  else if (!teacher) { c.strokeStyle = '#d4d4d4'; c.lineWidth = 1; c.strokeRect(-8, -12, 16, 17); }
  if (teacher && !win && !fem) { c.fillStyle = '#b5322a'; c.fillRect(-1, -11, 2, 9); }
  c.fillStyle = '#f6d3b0'; c.fillRect(-11, 0, 3, 3); c.fillRect(8, 0, 3, 3);
  c.beginPath(); c.arc(0, -19, 8, 0, 7); c.fill();
  c.fillStyle = '#1d140e'; c.beginPath(); c.arc(0, -22, 8, Math.PI, 0); c.fill();
  if (fem) { c.fillRect(-8, -22, 3, 11); c.fillRect(5, -22, 3, 11); }
  c.fillStyle = '#222'; c.fillRect(dir * 2 - 3, -20, 2, 2); c.fillRect(dir * 2 + 1, -20, 2, 2);
  c.restore();
}

/* ================= ÂM THANH THPT HÙNG VƯƠNG ================= */

var ac = null;
var musicOn = false;
var mTimer = null;
var mStep = 0;

// Giai điệu mới: nhẹ nhàng, vui tươi
var melody = [
  523.25, 587.33, 659.25, 783.99,
  659.25, 587.33, 523.25, 587.33,
  659.25, 783.99, 880.00, 783.99,
  659.25, 587.33, 523.25, 392.00,
  440.00, 523.25, 587.33, 659.25,
  587.33, 523.25, 440.00, 392.00
];

function ensureAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  } catch (e) {
    return false;
  }
}

function tone(f, t, d, type, vol) {
  var o = ac.createOscillator();
  var g = ac.createGain();

  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t);

  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol || 0.045, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);

  o.connect(g);
  g.connect(ac.destination);

  o.start(t);
  o.stop(t + d + 0.05);
}

// Nhạc nền
function musicTick() {
  if (!ac || !musicOn) return;

  var t = ac.currentTime + 0.05;
  var note = melody[mStep % melody.length];

  // Giai điệu chính
  tone(note, t, 0.42, 'sine', 0.045);

  // Hòa âm
  tone(note * 1.5, t, 0.35, 'triangle', 0.012);

  // Bass nhẹ
  if (mStep % 4 === 0) {
    var bass = [130.81, 146.83, 164.81, 174.61];
    tone(bass[Math.floor(mStep / 4) % 4], t, 1.2, 'sine', 0.055);
  }

  mStep++;
}

function setMusic(on) {
  if (on && !ensureAudio()) {
    toast('Thiết bị không hỗ trợ nhạc');
    return;
  }

  musicOn = on;

  $('musicBtn').setAttribute(
    'aria-pressed',
    on ? 'true' : 'false'
  );

  clearInterval(mTimer);

  if (on) {
    mStep = 0;
    musicTick();
    mTimer = setInterval(musicTick, 480);
  }
}

$('musicBtn').onclick = function () {
  setMusic(!musicOn);
};

// Tiếng chuông trường học
function bell() {
  if (!ensureAudio()) return;

  var t = ac.currentTime;

  for (var i = 0; i < 8; i++) {
    tone(1150, t + i * 0.16, 0.35, 'sine', 0.12);
    tone(1730, t + i * 0.16, 0.25, 'sine', 0.05);
  }
}

// Âm thanh mở cổng
function gateSnd() {
  if (!ensureAudio()) return;

  var t = ac.currentTime;

  tone(100, t, 0.5, 'triangle', 0.08);
  tone(140, t + 0.2, 0.6, 'triangle', 0.06);
  tone(190, t + 0.5, 0.4, 'sine', 0.04);
}

// Tiếng bước chân / tương tác
function drum() {
  if (!ensureAudio()) return;

  var t = ac.currentTime;

  for (var i = 0; i < 4; i++) {
    tone(100 - i * 8, t + i * 0.15, 0.2, 'sine', 0.12);
  }
}

/* ================= UI chung ================= */
var tT;
function toast(s) { var t = $('toast'); t.textContent = s; t.hidden = false; clearTimeout(tT); tT = setTimeout(function () { t.hidden = true; }, 3800); }
var dlgClose = null;
function showDlg(k, t, x, onClose) { $('dlgKicker').textContent = k; $('dlgTitle').textContent = t; $('dlgText').textContent = x; $('dialog').hidden = false; dlgClose = onClose || null; }
function closeDlg() { $('dialog').hidden = true; var f = dlgClose; dlgClose = null; if (f) f(); }
$('dlgClose').onclick = closeDlg;
var OVERLAYS = ['dialog', 'guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard', 'intro'];
function overlayOpen() { return OVERLAYS.some(function (i) { return !$(i).hidden; }); }
function closeTop() {
  if (!$('dialog').hidden) return closeDlg();
  ['guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard'].forEach(function (i) { $(i).hidden = true; });
  if (!$('intro').hidden && $('intro').classList.contains('ingame')) $('intro').hidden = true;
}
$('gbClose').onclick = $('clsClose').onclick = $('galClose').onclick = $('galClose2').onclick = $('lbClose').onclick = $('lbClose2').onclick = $('frClose').onclick = closeTop;
['guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard'].forEach(function (i) { $(i).addEventListener('click', function (e) { if (e.target.id === i) closeTop(); }); });

function infoText() { return P.role === 'teacher' ? 'GV ' + (P.subject || '') : [P.cls, P.year].filter(Boolean).join(' · '); }
function applyHud() { $('hudName').textContent = P.name; $('hudInfo').textContent = infoText(); $('count').textContent = got.length; $('goals').textContent = goals; $('total').textContent = TOTAL; refreshPlayerLabel(); }

/* ================= sổ lưu bút ================= */
var gb = ld('hv_gb', []), lastGb = 0;
function renderGb() {
  $('gbList').innerHTML = gb.length ? gb.slice().reverse().map(function (m) { return '<li><b>' + esc(m.name) + '</b>: ' + esc(m.text) + '<small>' + esc(m.info) + ' · ' + new Date(m.t).toLocaleString('vi-VN') + '</small></li>'; }).join('') : '<li class="empty">Chưa có lời nhắn nào. Hãy là người đầu tiên!</li>';
}
function addGb(text) { gb.push({ name: P.name, info: infoText(), text: text, t: Date.now() }); if (gb.length > 100) gb.shift(); sv('hv_gb', gb); }
function openGuestbook() { renderGb(); $('guestbook').hidden = false; }
$('gbForm').onsubmit = function (e) {
  e.preventDefault(); var v = $('gbInput').value.trim(); if (!v) return;
  var wait = 30000 - (Date.now() - lastGb);
  if (wait > 0) { toast('Đợi thêm ' + Math.ceil(wait / 1000) + ' giây rồi gửi tiếp nhé.'); return; }
  lastGb = Date.now(); addGb(v); $('gbInput').value = ''; renderGb();
};
$('bookBtn').onclick = $('mbBook').onclick = openGuestbook;

/* ================= bảng xếp hạng ================= */
function updBoard() {
  var k = P.name + '|' + infoText(), b = ld('hv_board', {}), e = b[k], n = got.length;
  if (!n) return;
  if (!e || n > e.n || (n === e.n && elapsed < e.t)) { b[k] = { name: P.name, info: infoText(), n: n, t: Math.round(elapsed) }; sv('hv_board', b); }
}
function boardList() { var b = ld('hv_board', {}); return Object.keys(b).map(function (k) { return b[k]; }).sort(function (a, c) { return c.n - a.n || a.t - c.t; }); }
function openLB() {
  var l = boardList();
  $('lbList').innerHTML = l.length ? l.slice(0, 20).map(function (x) { return '<li><b>' + esc(x.name) + '</b> — ' + x.n + '/' + TOTAL + ' trang · ' + fmt(x.t) + '<small>' + esc(x.info) + '</small></li>'; }).join('') : '<li class="empty">Chưa có ai trên bảng. Hãy đi nhặt lưu bút!</li>';
  $('leaderboard').hidden = false;
}
$('bxhBtn').onclick = openLB;

/* ================= lớp học (chạy trên máy) ================= */
var clsKey = null;
function fillYears(sel, role, keep) {
  var y0 = new Date().getFullYear(), h = '';
  for (var y = y0 + 1; y >= 1985; y--) h += '<option>' + (role === 'teacher' ? y : y + '–' + (y + 3)) + '</option>';
  sel.innerHTML = h; if (keep) { sel.value = keep; if (sel.value !== keep) { sel.insertAdjacentHTML('afterbegin', '<option>' + keep + '</option>'); sel.value = keep; } }
}
var cl = ''; for (var g = 10; g <= 12; g++) for (var k = 1; k <= 12; k++) cl += '<option value="' + g + 'A' + k + '">'; $('pfClassList').innerHTML = cl;
function openClass() {
  fillYears($('clsYear'), 'student', P.year && P.role === 'student' ? P.year : null);
  if (P.cls) $('clsName').value = P.cls;
  $('classPanel').hidden = false;
  if (clsKey) showRoom(); else { $('clsSetup').hidden = false; $('clsRoom').hidden = true; }
}
function showRoom() {
  $('clsSetup').hidden = true; $('clsRoom').hidden = false;
  $('clsTitle').textContent = 'Lớp ' + clsKey.name + ' · ' + clsKey.year;
  $('clsMembers').textContent = P.name + ' (chỉ mình bạn)';
  renderCls();
}
function renderCls() {
  var log = ld('hv_cls_' + clsKey.name + '_' + clsKey.year, []);
  $('clsLog').innerHTML = '<li class="sys">Bạn đã vào phòng lớp ' + esc(clsKey.name) + '. Chưa kết nối máy chủ nên chưa có bạn cùng lớp online.</li>' + log.map(function (m) { return '<li class="me"><b>' + esc(m.name) + '</b>: ' + esc(m.text) + '<small>' + new Date(m.t).toLocaleTimeString('vi-VN') + '</small></li>'; }).join('');
  $('clsLog').scrollTop = 1e6;
}
$('clsCreateForm').onsubmit = function (e) {
  e.preventDefault(); var n = $('clsName').value.trim().toUpperCase(); if (n.length < 2) return;
  clsKey = { name: n, year: $('clsYear').value }; P.cls = n; if (P.role === 'student') P.year = clsKey.year; sv('hv_profile', P); applyHud(); showRoom();
};
$('clsMsgForm').onsubmit = function (e) {
  e.preventDefault(); var v = $('clsMsg').value.trim(); if (!v || !clsKey) return;
  var key = 'hv_cls_' + clsKey.name + '_' + clsKey.year, log = ld(key, []); log.push({ name: P.name, text: v, t: Date.now() }); if (log.length > 80) log.shift(); sv(key, log);
  $('clsMsg').value = ''; renderCls();
};
$('clsLeave').onclick = function () { clsKey = null; $('clsRoom').hidden = true; $('clsSetup').hidden = false; };
$('classBtn').onclick = $('mbClass').onclick = openClass;

/* ================= bạn bè: đổi tên ================= */
function openFriends() {
  $('frList').innerHTML = NP.map(function (n, i) { return n.fixed ? '' : '<li><span>' + (n.role === 'teacher' ? 'Giáo viên' : 'Học sinh') + '</span><input data-i="' + i + '" maxlength="16" value="' + esc(n.n) + '"></li>'; }).join('');
  $('friendPanel').hidden = false;
}
$('friendBtn').onclick = openFriends;

/* ================= quán bánh mì vỉa hè ================= */
var MENU = [
  ['Bánh mì', [['Bánh mì pate trứng', 15], ['Bánh mì thịt nướng', 20], ['Bánh mì xúc xích', 15]]],
  ['Ăn vặt', [['Xúc xích nướng', 10], ['Cá viên chiên', 10], ['Bánh tráng trộn', 15], ['Khoai tây chiên', 15]]],
  ['Nước giải khát', [['Nước mía', 10], ['Trà tắc', 8], ['Trà đá', 3], ['Nước ngọt lon', 12]]]
];
var buys = ld('hv_buys', 0);
function openShop() {
  var h = '';
  MENU.forEach(function (sec) {
    h += '<li class="sh-head">' + esc(sec[0]) + '</li>';
    sec[1].forEach(function (it) { h += '<li><button type="button" class="sh-item" data-n="' + esc(it[0]) + '" data-p="' + it[1] + '"><span>' + esc(it[0]) + '</span><b>' + it[1] + 'k</b></button></li>'; });
  });
  $('shopList').innerHTML = h; $('shopPanel').hidden = false;
}
$('shopList').addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('.sh-item') : null; if (!b) return;
  buys++; sv('hv_buys', buys); if (ensureAudio()) tone(660, ac.currentTime, .15, 'sine', .1);
  toast('Cô bán hàng: Của em đây! ' + b.dataset.n + ' (' + b.dataset.p + 'k). Em đã mua ' + buys + ' món 😋');
});
$('shClose').onclick = closeTop;
$('frSave').onclick = function () {
  var m = {}; [].forEach.call($('frList').querySelectorAll('input'), function (inp) { var i = +inp.dataset.i, v = inp.value.trim().slice(0, 16); if (v) { NP[i].n = v; m[i] = v; if (NP[i].obj) setLabel(NP[i].obj, v); } });
  sv('hv_friends_v2', m); $('friendPanel').hidden = true; toast('Đã lưu tên bạn bè');
};
$('frReset').onclick = function () { NP.forEach(function (n) { n.n = n.def; if (n.obj) setLabel(n.obj, n.n); }); sv('hv_friends_v2', {}); openFriends(); };

/* ================= hồ sơ nhân vật ================= */
var radio = function (n) { return document.querySelector('input[name="' + n + '"]:checked').value; };
var SUBJECTS = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lí', 'Hóa học', 'Sinh học', 'Lịch sử', 'Địa lí', 'GDCD', 'Tin học', 'Thể dục', 'Công nghệ', 'GDQP-AN'];
$('pfSubject').innerHTML = SUBJECTS.map(function (s) { return '<option>' + s + '</option>'; }).join('');
function formState() { return { role: radio('pf-role'), gender: radio('pf-gender'), season: radio('pf-season'), name: $('pfName').value.trim(), cls: $('pfClass').value.trim().toUpperCase(), subject: $('pfSubject').value, year: $('pfYear').value, note: $('pfNote').value.trim() }; }
function formValid(s) { return s.name.length >= 2 && (s.role === 'teacher' ? !!s.subject : s.cls.length >= 2); }
function drawPreview() {
  var s = formState(), pc = $('preview').getContext('2d'); pc.clearRect(0, 0, 200, 280);
  drawChar(pc, 100, 150, s, 4.6, 0);
}
function refreshForm(keepYear) {
  var s = formState(), teacher = s.role === 'teacher';
  $('rowClass').hidden = teacher; $('rowSubject').hidden = !teacher;
  $('lblName').textContent = teacher ? 'Họ và tên giáo viên' : 'Họ và tên';
  $('lblYear').textContent = teacher ? 'Về trường từ năm' : 'Niên khóa';
  if (!keepYear) fillYears($('pfYear'), s.role, null);
  var hint = s.season === 'summer' ? 'Đồng phục mùa hè: ' + (teacher ? 'sơ mi sáng màu, quần tối.' : 'áo trắng, quần xanh.') : 'Đồng phục mùa đông: ' + (teacher ? 'áo vest tối màu.' : 'áo khoác xanh đậm.');
  $('pfUniformHint').textContent = hint;
  $('pfNoteCount').textContent = $('pfNote').value.length + '/64';
  s = formState(); var ok = formValid(s);
  $('startBtn').disabled = !ok;
  $('pfSummary').className = 'pf-summary' + (ok ? '' : ' error');
  $('pfSummary').textContent = ok ? (teacher ? 'Giáo viên ' + s.name + ' · ' + s.subject : s.name + ' · lớp ' + s.cls + ' · ' + s.year) : (teacher ? 'Nhập họ tên và chọn bộ môn.' : 'Nhập họ tên và lớp (VD: 12A12).');
  drawPreview();
}
function fillForm() {
  function setR(n, v) { var e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (e) e.checked = true; }
  setR('pf-role', P.role); setR('pf-gender', P.gender); setR('pf-season', P.season);
  $('pfName').value = P.name === 'Bạn' && !hasProfile ? '' : P.name; $('pfClass').value = P.cls || ''; $('pfNote').value = P.note || '';
  fillYears($('pfYear'), P.role, P.year || null); if (P.subject) $('pfSubject').value = P.subject;
  refreshForm(true);
}
document.querySelectorAll('#profileForm input, #profileForm select').forEach(function (el) {
  el.addEventListener('input', function () { refreshForm(el.name === 'pf-role' ? false : true); });
  el.addEventListener('change', function () { refreshForm(el.name === 'pf-role' ? false : true); });
});
function showProfileStep(inGame) {
  $('intro').hidden = false; $('intro').classList.toggle('ingame', !!inGame);
  $('stepWelcome').hidden = true; $('stepProfile').hidden = false;
  $('pfEyebrow').textContent = inGame ? 'Đổi nhân vật' : 'Bước 2/2';
  $('startBtn').textContent = inGame ? 'Lưu' : 'Vào trường';
  fillForm();
}
$('profileBtn').onclick = function () { showProfileStep(true); };
$('nextBtn').onclick = $('newCharBtn').onclick = function () { showProfileStep(false); };
$('backBtn').onclick = function () { $('stepProfile').hidden = true; $('stepWelcome').hidden = false; };
$('resumeBtn').onclick = function () { enter(); };
$('profileForm').onsubmit = function (e) {
  e.preventDefault(); var s = formState(); if (!formValid(s)) return;
  var oldNote = P.note; P = s; hasProfile = true; sv('hv_profile', P);
  if (s.note && s.note !== oldNote) addGb(s.note);
  rebuildPlayer(); $('intro').hidden = true; applyHud(); enter();
};
function enter() {
  $('intro').hidden = true; $('intro').classList.remove('ingame');
  if (!playing) { playing = true; document.body.classList.add('playing'); setMusic(true); }
  applyHud();
}
function showWelcome() {
  $('intro').hidden = false; $('stepWelcome').hidden = false; $('stepProfile').hidden = true;
  if (hasProfile) { $('resumeBlock').hidden = false; $('resumeHello').textContent = 'Chào mừng trở lại, ' + P.name + (infoText() ? ' (' + infoText() + ')' : '') + '!'; }
}

/* ================= tương tác ================= */
var HS = [
  { x: 800, y: 985, t: 'Xem ảnh thật cổng trường', f: function () { $('galleryView').hidden = false; } },
  { x: 650, y: 505, t: 'Viết / đọc sổ lưu bút chung', f: openGuestbook },
  { x: 400, y: 588, t: 'Đánh kẻng ra chơi', f: function () { bell(); showDlg('Giờ ra chơi', 'Kẻng ra chơi', 'Keng... keng... keng! Giờ ra chơi bắt đầu, cả sân trường rộn ràng.'); } },
  { x: 1200, y: 590, t: 'Đánh trống vào lớp', f: function () { drum(); showDlg('Vào lớp', 'Trống trường', 'Tùng... tùng... tùng! Hết giờ ra chơi, các em nhanh chóng vào lớp nhé.'); } },
  { x: 800, y: 548, t: 'Chào cờ Tổ quốc', f: function () { showDlg('Cột cờ', 'Lá cờ Tổ quốc', 'Lá cờ đỏ sao vàng bay trước sân trường THPT Hùng Vương. Mỗi sáng thứ Hai, cả trường đứng chào cờ ở đây.'); } }
];
function gateToggle() { gate.target = gate.target ? 0 : 1; gateSnd(); toast(gate.target ? 'Cổng trường đang mở…' : 'Cổng trường đang đóng…'); }
function gateText() { return gate.target ? 'Đóng cổng trường' : 'Mở cổng trường'; }
HS.push(
  { x: 600, y: 978, t: gateText, f: gateToggle },
  { x: 1010, y: 1136, t: gateText, f: gateToggle },
  { x: 1100, y: 1200, t: 'Mua đồ ăn vặt', f: openShop },
  { x: 1180, y: 1200, t: 'Mua bánh mì', f: openShop },
  { x: 1260, y: 1200, t: 'Mua nước giải khát', f: openShop }
);
var cand = null;
function findCand() {
  var best = null, bd = 1e9;
  HS.forEach(function (h) { var d = Math.hypot(player.x - h.x, player.y - h.y); if (d < 60 && d < bd) { bd = d; best = { t: typeof h.t === 'function' ? h.t() : h.t, f: h.f }; } });
  NP.forEach(function (n) { var d = Math.hypot(player.x - n.x, player.y - n.y); if (d < 55 && d < bd) { bd = d; best = { t: 'Trò chuyện với ' + n.n, f: function () { n.li = (n.li + 1) % n.lines.length; showDlg(n.role === 'teacher' ? 'Giáo viên' + (n.subject ? ' · ' + n.subject : '') : n.role === 'vendor' ? 'Quán bánh mì vỉa hè' : 'Học sinh', n.n, n.lines[n.li]); } }; } });
  return best;
}
function interact() { if (!playing || overlayOpen()) { if (!$('dialog').hidden) closeDlg(); return; } if (cand) cand.f(); }

/* ================= điều khiển ================= */
var keys = {};
addEventListener('keydown', function (e) {
  var tag = (document.activeElement && document.activeElement.tagName) || '';
  if (e.key === 'Escape') { closeTop(); return; }
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  var k = e.key.toLowerCase(); keys[k] = true;
  if (e.key.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
  if (e.repeat) return;
  if (k === 'e') interact();
  else if (!overlayOpen() && playing) {
    if (k === 'm') $('minimap').hidden = !$('minimap').hidden;
    else if (k === 'l') { light = !light; toast(light ? 'Đã bật đèn pin' : 'Đã tắt đèn pin'); }
    else if (k === 'c') openClass();
    else if (k === ' ') jump();
    else if (k === '1') doEmote('wave');
    else if (k === '2' || k === 'v') doEmote('clap');
    else if (k === '3') doEmote('dance');
  }
});
addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', function () { keys = {}; });
$('mbMap').onclick = function () { $('minimap').hidden = !$('minimap').hidden; };
$('btnUse').addEventListener('click', interact);
function jump() { if (playing && !overlayOpen() && player.jy <= 0) { player.jv = 7; player.jy = 0.001; emote = null; } }
function doEmote(k) { if (playing && !overlayOpen() && !player.moving) emote = { k: k, t: 0 }; }
$('btnJump').addEventListener('click', jump);
$('mbEmote').onclick = function () { doEmote(['wave', 'clap', 'dance'][emIdx++ % 3]); };
['touchstart', 'mousedown'].forEach(function (ev) { $('btnRun').addEventListener(ev, function (e) { runHold = true; e.preventDefault(); }, { passive: false }); });
['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (ev) { $('btnRun').addEventListener(ev, function () { runHold = false; }); });

var joy = { x: 0, y: 0 }, joyEl = $('joy'), knob = $('knob'), joyId = null;
function joyMove(t) {
  var r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = t.clientX - cx, dy = t.clientY - cy, d = Math.hypot(dx, dy), m = r.width / 2;
  if (d > m) { dx *= m / d; dy *= m / d; }
  joy.x = dx / m; joy.y = dy / m; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
}
function joyEnd() { joyId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
joyEl.addEventListener('touchstart', function (e) { e.preventDefault(); joyId = e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); }, { passive: false });
joyEl.addEventListener('touchmove', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === joyId) joyMove(e.changedTouches[i]); }, { passive: false });
joyEl.addEventListener('touchend', joyEnd); joyEl.addEventListener('touchcancel', joyEnd);

/* ================= giờ Việt Nam ================= */
function vnTime() { var d = new Date(), u = d.getTime() + d.getTimezoneOffset() * 60000, v = new Date(u + 7 * 3600000); return { h: v.getHours(), m: v.getMinutes(), f: v.getHours() + v.getMinutes() / 60 }; }
function daylight(f) { if (f >= 6.5 && f <= 17) return 1; if (f > 17 && f < 19.5) return 1 - (f - 17) / 2.5; if (f >= 5 && f < 6.5) return (f - 5) / 1.5; return 0; }
function updClock() { var v = vnTime(); $('clock').textContent = (v.h < 10 ? '0' : '') + v.h + ':' + (v.m < 10 ? '0' : '') + v.m + ' ' + (v.f >= 5.5 && v.f < 18 ? '☀' : '☾'); }
updClock(); setInterval(updClock, 20000);

/* ================= minimap 2D ================= */
function drawMini() {
  var m = $('minimap'); if (m.hidden) return;
  var c = m.getContext('2d'), sc = Math.min(m.width / W, m.height / H), ox = (m.width - W * sc) / 2, oy = (m.height - H * sc) / 2;
  c.clearRect(0, 0, m.width, m.height); c.fillStyle = '#7fb468'; c.fillRect(0, 0, m.width, m.height);
  c.fillStyle = '#d9bb98'; c.fillRect(ox, oy + 300 * sc, W * sc, 710 * sc);
  c.fillRect(ox + 560 * sc, oy + 1010 * sc, 480 * sc, 90 * sc);
  c.fillStyle = '#cfcac0'; c.fillRect(ox, oy + 1100 * sc, W * sc, 140 * sc);
  c.fillStyle = '#666a70'; c.fillRect(ox, oy + 1240 * sc, W * sc, 180 * sc);
  B.forEach(function (b) { c.fillStyle = b.kind === 'hidden' ? '#e8832a' : b.kind === 'main' ? '#f4c430' : b.kind === 'wall' || b.kind === 'post' ? '#f3f1ea' : b.kind === 'sign' ? '#1647a8' : '#c9a57f'; c.fillRect(ox + b.x * sc, oy + b.y * sc, b.w * sc, b.h * sc); });
  c.fillStyle = gate.open > 0.98 ? '#3fae5a' : '#7b868c';
  gateRects().forEach(function (r) { c.fillRect(ox + r[0] * sc, oy + (r[1] - 3) * sc, r[2] * sc, 8 * sc); });
  items.forEach(function (it) { if (!it.got) { c.fillStyle = '#ff9800'; c.beginPath(); c.arc(ox + it.x * sc, oy + it.y * sc, 3, 0, 7); c.fill(); } });
  NP.forEach(function (n) { c.fillStyle = '#1f4fa0'; c.beginPath(); c.arc(ox + n.x * sc, oy + n.y * sc, 2, 0, 7); c.fill(); });
  var px = ox + player.x * sc, py = oy + player.y * sc;
  c.fillStyle = '#e53935'; c.beginPath(); c.arc(px, py, 4, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = '#e53935'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(player.head) * 9, py + Math.cos(player.head) * 9); c.stroke();
}

/* ================= 3D ================= */
if (!window.THREE) {
  $('toast').hidden = false; $('toast').textContent = 'Không tải được thư viện 3D (three.js). Hãy kiểm tra kết nối mạng rồi tải lại trang.';
  showWelcome(); applyHudSafe(); return;
}
function applyHudSafe() { try { $('hudName').textContent = P.name; } catch (e) {} }

var renderer = new THREE.WebGLRenderer({ antialias: !isTouch });
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
if (!isTouch) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
$('app').appendChild(renderer.domElement);
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc8f0);
scene.fog = new THREE.Fog(0x8fc8f0, 40, 220);
var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
var ambient = new THREE.AmbientLight(0xffffff, 0.7); scene.add(ambient);
var sun = new THREE.DirectionalLight(0xfff2d0, 0.9);
sun.castShadow = !isTouch; sun.shadow.mapSize.set(1024, 1024);
var sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 160; sun.shadow.bias = -0.0005;
scene.add(sun); scene.add(sun.target);
var torch = new THREE.SpotLight(0xfff2cc, 0, 45, 0.55, 0.5, 1); scene.add(torch); scene.add(torch.target);
var sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false })); scene.add(sunDisc);
var starGeo = new THREE.BufferGeometry(), sp = [];
for (var si = 0; si < 400; si++) { var th = Math.random() * 6.283, ph = Math.random() * 1.3 + 0.1, rr = 300; sp.push(Math.cos(th) * Math.sin(ph) * rr, Math.cos(ph) * rr, Math.sin(th) * Math.sin(ph) * rr); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars);

function M(color, o) { var p = { color: color, roughness: 0.9, metalness: 0 }; if (o) for (var k in o) p[k] = o[k]; return new THREE.MeshStandardMaterial(p); }
function cTex(w, h, fn, rep) {
  var cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; fn(cvs.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(cvs); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function addMesh(geo, mat, x, y, z, shadow) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow !== false) { m.castShadow = !isTouch; m.receiveShadow = true; } scene.add(m); return m; }
function labelSprite(text, size, color) {
  var t = cTex(512, 128, function (c, w, h) {
    c.font = 'bold ' + (size || 52) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.65)'; c.strokeText(text, w / 2, h / 2); c.fillStyle = color || '#fff'; c.fillText(text, w / 2, h / 2);
  });
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(4, 1, 1); return s;
}

// nền
var gW = W * S, gH = H * S;
var ground = addMesh(new THREE.PlaneGeometry(gW + 200, gH + 200), M(0x5fa044), gW / 2, 0, gH / 2, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
var tile = cTex(64, 64, function (c) { c.fillStyle = '#d9bb98'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#c9a57f'; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.fillStyle = 'rgba(160,110,70,.12)'; c.fillRect(4, 4, 56, 56); }, [W / 60, 710 / 60]);
var plaza = addMesh(new THREE.PlaneGeometry(gW, 710 * S), M(0xffffff, { map: tile }), gW / 2, 0.02, (300 + 355) * S, false); plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true;
// vỉa hè, đường phố, lối vào cổng
var walkTex = cTex(64, 64, function (c) { c.fillStyle = '#cfcac0'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#b8b2a6'; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(4, 4, 56, 56); }, [W / 50, 140 / 50]);
var sidewalk = addMesh(new THREE.PlaneGeometry(gW, 140 * S), M(0xffffff, { map: walkTex }), gW / 2, 0.03, 1170 * S, false); sidewalk.rotation.x = -Math.PI / 2; sidewalk.receiveShadow = true;
var gwTex = cTex(64, 64, function (c) { c.fillStyle = '#d9bb98'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#c9a57f'; c.lineWidth = 2; c.strokeRect(0, 0, 64, 64); c.fillStyle = 'rgba(160,110,70,.12)'; c.fillRect(4, 4, 56, 56); }, [480 / 60, 90 / 60]);
var gway = addMesh(new THREE.PlaneGeometry(480 * S, 90 * S), M(0xffffff, { map: gwTex }), 800 * S, 0.025, 1055 * S, false); gway.rotation.x = -Math.PI / 2; gway.receiveShadow = true;
var roadTex = cTex(256, 256, function (c, w, h) {
  c.fillStyle = '#4b4e54'; c.fillRect(0, 0, w, h);
  for (var i = 0; i < 600; i++) { c.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '0,0,0') + ',.06)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  c.fillStyle = '#f1e9a0'; c.fillRect(20, h / 2 - 3, 150, 6);
  c.fillStyle = '#ffffff'; c.fillRect(0, 4, w, 4); c.fillRect(0, h - 8, w, 4);
}, [W / 180, 1]);
var road = addMesh(new THREE.PlaneGeometry(gW, 180 * S), M(0xffffff, { map: roadTex }), gW / 2, 0.03, 1330 * S, false); road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
addMesh(new THREE.BoxGeometry(gW, 0.18, 0.3), M(0xbab5a9), gW / 2, 0.09, 1240 * S, false);
var fieldTex = cTex(512, 288, function (c, w, h) {
  c.fillStyle = '#4f9a45'; c.fillRect(0, 0, w, h);
  for (var i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; c.fillRect(i * w / 8, 0, w / 8, h); }
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20);
  c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w / 2, h - 10); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 40, 0, 7); c.stroke();
  c.strokeRect(10, h / 2 - 55, 55, 110); c.strokeRect(w - 65, h / 2 - 55, 55, 110);
});
var field = addMesh(new THREE.PlaneGeometry(490 * S, 280 * S), M(0xffffff, { map: fieldTex }), 1255 * S, 0.04, 790 * S, false); field.rotation.x = -Math.PI / 2; field.receiveShadow = true;

(function () {
  var wm = M(0xffffff);
  [1010, 1500].forEach(function (gx, ix) {
    var x = gx * S;
    [735, 845].forEach(function (gy) { addMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), wm, x, 1.1, gy * S); });
    var bar = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), wm, x, 2.2, 790 * S); bar.rotation.x = Math.PI / 2;
    var net = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2, 8, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 }));
    net.position.set(x + (ix ? 1 : -1) * 0.9, 1.1, 790 * S); net.rotation.y = Math.PI / 2; scene.add(net);
  });
})();

// texture mặt tiền
var facadeMats = [];
function facadeMat(map) { var m = M(0xffffff, { map: map, emissive: 0xffe8a0, emissiveMap: map, emissiveIntensity: 0 }); facadeMats.push(m); return m; }
var mainTex = cTex(2048, 512, function (c, w, h) {
  c.fillStyle = '#f2c230'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f9d65a'; c.fillRect(0, 0, w, 78);
  c.fillStyle = '#c62828'; c.font = 'bold 54px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TRƯỜNG TRUNG HỌC PHỔ THÔNG HÙNG VƯƠNG', w / 2, 42);
  var bays = 8, bw = w / bays, f, i;
  for (f = 0; f < 3; f++) {
    var fy = 96 + f * 138;
    c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, fy + 118, w, 6);
    for (i = 0; i < bays; i++) {
      var wx = i * bw + 38;
      c.fillStyle = '#a6dcc8'; c.fillRect(wx, fy + 14, bw - 76, 74);
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(wx, fy + 14, bw - 76, 74);
      c.beginPath(); c.moveTo(wx + (bw - 76) / 2, fy + 14); c.lineTo(wx + (bw - 76) / 2, fy + 88); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(wx - 6, fy + 94, bw - 64, 10);
    }
  }
  c.fillStyle = '#e0a21a'; for (i = 0; i <= bays; i++) c.fillRect(i * bw - 9, 78, 18, h - 78);
  c.fillStyle = '#5b3a1e'; c.fillRect(w / 2 - 70, h - 90, 140, 90);
  c.fillStyle = '#c62828'; c.fillRect(w / 2 - 42, 300, 84, 54); c.fillStyle = '#ffde00'; c.font = '44px Arial'; c.fillText('★', w / 2, 330);
  c.fillStyle = '#1f56b5'; c.beginPath(); c.moveTo(w / 2 - 300, h); c.quadraticCurveTo(w / 2, h - 130, w / 2 + 300, h); c.fill();
});
function sideTex(name, body, roof, rows) {
  return cTex(512, 256, function (c, w, h) {
    c.fillStyle = body; c.fillRect(0, 0, w, h); c.fillStyle = roof; c.fillRect(0, 0, w, 60);
    c.fillStyle = '#fff'; c.font = 'bold 36px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, 32);
    for (var r = 0; r < rows; r++) for (var x = 24; x < w - 60; x += 78) { c.fillStyle = '#9fd3e6'; c.fillRect(x, 84 + r * 80, 50, 50); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(x, 84 + r * 80, 50, 50); }
  });
}
var signTex = cTex(1024, 420, function (c, w, h) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1647a8'; c.fillRect(24, 24, w - 48, h - 48);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = 'bold 34px Arial'; c.fillText('SỞ GIÁO DỤC VÀ ĐÀO TẠO HẢI PHÒNG', w / 2, 82);
  c.fillStyle = '#ffd400'; c.font = 'bold 84px Arial'; c.fillText('TRƯỜNG THPT', w / 2, 175); c.fillText('HÙNG VƯƠNG', w / 2, 275);
  c.fillStyle = '#fff'; c.font = '28px Arial'; c.fillText('Thôn Tân Linh, xã Kiến Minh, TP. Hải Phòng', w / 2, 352);
});
var gateTex = cTex(512, 128, function (c, w, h) {
  c.fillStyle = '#dfe3e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8c969c'; c.lineWidth = 4;
  for (var x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 24, h); c.moveTo(x + 24, 0); c.lineTo(x, h); c.stroke(); }
});

B.forEach(function (b) {
  var w3 = b.w * S, d3 = b.h * S, cx = (b.x + b.w / 2) * S, cz = (b.y + b.h / 2) * S, h3 = b.hh, geo = new THREE.BoxGeometry(w3, h3, d3), mesh;
  if (b.kind === 'main') {
    var fm = facadeMat(mainTex), plain = M(0xf2c230), roof = M(0x8a8a8a);
    mesh = addMesh(geo, [plain, plain, roof, roof, fm, plain], cx, h3 / 2, cz);
  } else if (b.kind === 'wall') {
    mesh = addMesh(geo, M(0xf3f1ea), cx, h3 / 2, cz);
    addMesh(new THREE.BoxGeometry(w3 + 0.02, 0.3, d3 + 0.02), M(0xf4c430), cx, 1.7, cz, false);
  } else if (b.kind === 'gate') {
    var gm = M(0xffffff, { map: gateTex }); mesh = addMesh(geo, [gm, gm, gm, gm, gm, gm], cx, h3 / 2, cz);
  } else if (b.kind === 'post') {
    mesh = addMesh(geo, M(0xffffff), cx, h3 / 2, cz);
    addMesh(new THREE.BoxGeometry(0.5, h3, d3 + 0.02), M(0xf4c430), cx + w3 / 2 - 0.9, h3 / 2, cz, false);
  } else if (b.kind === 'sign') {
    var white = M(0xffffff), sg = M(0xffffff, { map: signTex });
    mesh = addMesh(geo, [white, white, white, white, white, sg], cx, h3 / 2, cz);
  } else if (b.kind === 'desk') {
    mesh = addMesh(geo, M(0x7a5230), cx, h3 / 2, cz);
    addMesh(new THREE.BoxGeometry(1.2, 0.12, 0.8), M(0xb5322a), cx, h3 + 0.06, cz, false);
    addMesh(new THREE.BoxGeometry(1.0, 0.04, 0.65), M(0xfff6d6), cx, h3 + 0.14, cz, false);
    var dl = labelSprite('SỔ LƯU BÚT', 56, '#ffd166'); dl.position.set(cx, 2.4, cz); dl.scale.set(3.2, 0.8, 1); scene.add(dl);
  } else if (b.kind === 'hidden') {
    /* vùng va chạm của quầy bánh mì, không vẽ */
  } else {
    var st = sideTex(b.n, b.c, b.r, b.hh > 4 ? 2 : 1), sm = M(0xffffff, { map: st }), rf = M(0x777777);
    mesh = addMesh(geo, [sm, sm, rf, rf, sm, sm], cx, h3 / 2, cz);
  }
});

// =====================================
// MÁI CHE CỔNG TRƯỜNG THPT HÙNG VƯƠNG
// =====================================
(function () {

  var blue = M(0x164b9b);
  var darkBlue = M(0x10366f);
  var white = M(0xffffff);
  var silver = M(0x9aa3a8);

  // Hai phần mái che
  var roof = addMesh(
    new THREE.BoxGeometry(20, 0.3, 3.2),
    blue, 32, 5.1, 40.1
  );

  // Viền mái phía trước
  addMesh(
    new THREE.BoxGeometry(20, 0.18, 0.18),
    darkBlue, 32, 4.88, 41.7
  );

  // Viền mái phía sau
  addMesh(
    new THREE.BoxGeometry(20, 0.18, 0.18),
    darkBlue, 32, 4.88, 38.5
  );

  // Trụ đỡ mái
  [22.2, 41.8].forEach(function (x) {

    addMesh(
      new THREE.CylinderGeometry(0.16, 0.16, 4.6, 12),
      silver, x, 2.3, 40.1
    );

  });

  // Bảng tên phía trước mái
  var sign = addMesh(
    new THREE.BoxGeometry(14, 1.1, 0.2),
    darkBlue, 32, 5.9, 41.85
  );

  // Chữ THPT HÙNG VƯƠNG
  var canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 180;

  var ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = "bold 105px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("THPT HÙNG VƯƠNG", 700, 90);

  var texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  var textMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide
  });

  var text = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 0.95),
    textMaterial
  );

  text.position.set(32, 5.9, 41.97);
  scene.add(text);

})();

// ===== cổng trượt đóng / mở =====
var leafTex = cTex(256, 128, function (c, w, h) {
  c.clearRect(0, 0, w, h); c.fillStyle = '#e9eef0'; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); c.fillRect(0, h / 2 - 3, w, 6);
  for (var x = 4; x < w; x += 8) c.fillRect(x - 1.5, 0, 3, h);
  c.fillStyle = '#9aa5ab'; c.fillRect(0, 8, w, 2); c.fillRect(0, h - 10, w, 2);
});
var gateLeaves = [0, 1].map(function () {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(240 * S, 2.4), M(0xffffff, { map: leafTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.position.set(0, 1.3, 1056 * S); scene.add(m); return m;
});
var gateLamps = [];
function makeSwitch(x, y) {
  addMesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), M(0x455a64), x * S, 0.55, y * S);
  var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe53935 })); lamp.position.set(x * S, 1.25, y * S); scene.add(lamp); gateLamps.push(lamp);
  var lb = labelSprite('CÔNG TẮC CỔNG', 44, '#ffd166'); lb.position.set(x * S, 2.0, y * S); lb.scale.set(3.0, 0.75, 1); scene.add(lb);
}
makeSwitch(600, 1000); makeSwitch(1010, 1112);

// ===== xe bánh mì vỉa hè =====
var stallLight = null;
(function () {
  var g = new THREE.Group(); g.position.set(1180 * S, 0, 1160 * S); scene.add(g);
  function bx(w, h, d, col, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col)); m.position.set(x, y, z); m.castShadow = !isTouch; m.receiveShadow = true; g.add(m); return m; }
  function cy(r, h, col, x, y, z, rx) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), M(col)); m.position.set(x, y, z); if (rx) m.rotation.x = rx; m.castShadow = !isTouch; g.add(m); return m; }
  var umbTex = cTex(256, 16, function (c, w, h) { for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e53935'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
  var signTex2 = cTex(1024, 256, function (c, w, h) {
    c.fillStyle = '#c62828'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd54f'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = '#ffd54f'; c.font = 'bold 120px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BÁNH MÌ', w / 2, 98);
    c.fillStyle = '#ffffff'; c.font = 'bold 54px Arial'; c.fillText('ĂN VẶT · NƯỚC GIẢI KHÁT', w / 2, 196);
  });
  function umbrella(x) {
    cy(0.05, 3.2, 0xbdbdbd, x, 1.6, -0.85);
    var cn = new THREE.Mesh(new THREE.ConeGeometry(2.4, 0.8, 12), M(0xffffff, { map: umbTex, side: THREE.DoubleSide })); cn.position.set(x, 3.3, -0.85); cn.castShadow = !isTouch; g.add(cn);
  }
  function tag(text, x, y, z) { var l = labelSprite(text, 52, '#ffd166'); l.position.set(x, y, z); l.scale.set(2.4, 0.6, 1); g.add(l); }
  // xe đẩy + tủ kính
  bx(3.0, 0.9, 1.3, 0x9aa3a8, 0, 0.45, 0);
  bx(3.06, 0.07, 1.36, 0xc58b4e, 0, 0.93, 0);
  [-1.0, 1.0].forEach(function (x) { [-0.7, 0.7].forEach(function (z) { cy(0.3, 0.1, 0x222222, x, 0.3, z, Math.PI / 2); }); });
  var gc = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 1.1), M(0xcfeaf5, { transparent: true, opacity: 0.3, roughness: 0.1 })); gc.position.set(0, 1.41, 0); g.add(gc);
  bx(2.76, 0.08, 1.16, 0xd32f2f, 0, 1.9, 0);
  for (var r = 0; r < 2; r++) for (var k = 0; k < 4; k++) bx(0.55, 0.14, 0.2, 0xe3a857, -1.0 + k * 0.62, 1.07 + r * 0.38, -0.25);
  [[-0.9, 0xd98b6a], [0, 0x7ab648], [0.9, 0xf5e6a8]].forEach(function (t) { bx(0.6, 0.1, 0.35, t[1], t[0], 1.03, 0.25); });
  var sm = M(0xffffff, { map: signTex2 }), dk = M(0x5a1a14);
  var sign = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.75, 0.06), [dk, dk, dk, dk, sm, sm]); sign.position.set(0, 2.4, 0.66); sign.castShadow = !isTouch; g.add(sign);
  cy(0.035, 0.9, 0x555555, -1.4, 2.0, 0.66); cy(0.035, 0.9, 0x555555, 1.4, 2.0, 0.66);
  var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1b0 })); bulb.position.set(0, 1.98, 0.55); g.add(bulb);
  stallLight = new THREE.PointLight(0xffd27a, 0, 12, 2); stallLight.position.set(0, 2.3, 1.0); g.add(stallLight);
  // bàn đồ ăn vặt (bên trái)
  var SX = -3.3;
  bx(1.8, 0.8, 1.0, 0x8a5a34, SX, 0.4, 0); bx(1.86, 0.05, 1.06, 0xf4e3c1, SX, 0.82, 0);
  [0xffb300, 0xe53935, 0x43a047, 0x1e88e5, 0xfdd835, 0x8e24aa].forEach(function (col, k) { bx(0.2, 0.3, 0.08, col, SX - 0.75 + k * 0.3, 1.0, -0.3); });
  bx(0.6, 0.08, 0.4, 0xcfd8dc, SX - 0.3, 0.89, 0.2);
  for (var b = 0; b < 6; b++) { var ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(0xd9a066)); ball.position.set(SX - 0.5 + (b % 3) * 0.2, 0.97, 0.12 + Math.floor(b / 3) * 0.16); g.add(ball); }
  cy(0.17, 0.35, 0xffffff, SX + 0.5, 1.02, 0.15); cy(0.18, 0.06, 0xe53935, SX + 0.5, 1.22, 0.15); cy(0.14, 0.4, 0xe3f2fd, SX + 0.75, 1.03, -0.25);
  tag('ĂN VẶT', SX, 1.9, 0); umbrella(SX);
  // nước giải khát (bên phải)
  bx(1.3, 0.8, 0.8, 0x1e88e5, 2.8, 0.4, 0.1); bx(1.34, 0.08, 0.84, 0xffffff, 2.8, 0.84, 0.1);
  [0xff9800, 0x4caf50, 0xe53935, 0xffeb3b, 0x03a9f4].forEach(function (col, i) { var bt = cy(0.07, 0.3, col, 2.35 + i * 0.22, 1.03, 0.1); });
  bx(0.6, 1.4, 0.7, 0xcfd8dc, 4.3, 0.7, -0.05); bx(0.7, 0.2, 0.8, 0x90a4ae, 4.3, 1.5, -0.05);
  for (var q = 0; q < 3; q++) { var cane = cy(0.04, 1.5, 0x8fbf4a, 4.75, 0.8, 0.15 + q * 0.12); cane.rotation.z = 0.12; }
  tag('NƯỚC', 2.8, 1.9, 0.1); umbrella(3.55);
  // ghế nhựa
  [[-1.6, 1.55, 0xe53935], [-0.4, 2.0, 0x1e88e5], [4.2, 1.6, 0xe53935]].forEach(function (t) { cy(0.22, 0.42, t[2], t[0], 0.21, t[1]); });
})();

// ===== xe máy chạy ngoài đường =====
var bikes = [];
function makeBike(col, rcol) {
  var g = new THREE.Group();
  function part(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; }
  part(0.3, 0.32, 1.1, M(col), 0, 0.5, 0); part(0.28, 0.08, 0.5, M(0x222222), 0, 0.72, -0.2); part(0.62, 0.06, 0.06, M(0x333333), 0, 0.98, 0.45);
  [-0.6, 0.6].forEach(function (z) { var w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 12), M(0x1b1b1b)); w.rotation.z = Math.PI / 2; w.position.set(0, 0.28, z); g.add(w); });
  part(0.4, 0.6, 0.3, M(rcol), 0, 1.05, -0.1);
  var hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M(0xf6d3b0)); hd.position.set(0, 1.55, -0.05); g.add(hd);
  var hm = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, 0, 6.283, 0, 1.6), M(rcol === 0xffffff ? 0xe53935 : 0xffffff)); hm.position.set(0, 1.58, -0.05); g.add(hm);
  return g;
}
[[-3, 51.6, 6.5, 0xd32f2f, 0x1e88e5], [20, 51.6, 5.2, 0x1565c0, 0xffb300], [45, 51.6, 7.2, 0x2e7d32, 0xffffff], [60, 54.6, -6.0, 0xf9a825, 0x8e24aa], [15, 54.6, -5.5, 0x455a64, 0xe53935]].forEach(function (d) {
  var b = makeBike(d[3], d[4]); b.rotation.y = d[2] > 0 ? Math.PI / 2 : -Math.PI / 2; b.position.set(d[0], 0, d[1]); scene.add(b); bikes.push({ g: b, v: d[2] });
});

// cột cờ
var flagGeo = new THREE.PlaneGeometry(2, 1.3, 14, 1), flagMesh;
(function () {
  var fx = 800 * S, fz = 520 * S;
  addMesh(new THREE.CylinderGeometry(0.07, 0.09, 8, 8), M(0xcccccc), fx, 4, fz);
  addMesh(new THREE.CylinderGeometry(0.4, 0.5, 0.35, 12), M(0x888888), fx, 0.18, fz);
  var ft = cTex(256, 170, function (c, w, h) { c.fillStyle = '#da251d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; c.font = '130px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', w / 2, h / 2 + 6); });
  flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide })); flagMesh.position.set(fx + 1.05, 6.9, fz); scene.add(flagMesh);
  var kx = 400 * S, kz = 560 * S;
  addMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), M(0x6b4a2b), kx - 0.6, 1.3, kz); addMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), M(0x6b4a2b), kx + 0.6, 1.3, kz);
  addMesh(new THREE.BoxGeometry(1.3, 0.1, 0.1), M(0x6b4a2b), kx, 2.55, kz);
  var ring = addMesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), M(0xa8a8a8, { metalness: 0.6, roughness: 0.4 }), kx, 1.8, kz); ring.rotation.y = 0;
  var kl = labelSprite('KẺNG', 56, '#fff'); kl.position.set(kx, 3.3, kz); kl.scale.set(2.4, 0.6, 1); scene.add(kl);
  var tx = 1200 * S, tz = 560 * S;
  addMesh(new THREE.CylinderGeometry(0.62, 0.55, 1.1, 16), M(0x8a3a22), tx, 0.55, tz);
  addMesh(new THREE.CylinderGeometry(0.64, 0.64, 0.08, 16), M(0xe3b57a), tx, 1.12, tz);
  var tl = labelSprite('TRỐNG', 56, '#fff'); tl.position.set(tx, 2.1, tz); tl.scale.set(2.4, 0.6, 1); scene.add(tl);
})();


// nhân vật khối
function makeChar(o) {
  var fem = o.gender === 'female', teacher = o.role === 'teacher', win = o.season === 'winter', vend = o.role === 'vendor';
  var pantsC = vend ? 0x3b3b3b : teacher ? 0x2e2e3a : 0x2f5fa8, topC = vend ? 0xe07a8a : teacher ? (win ? 0x4a4a58 : 0xd6e6f5) : (win ? 0x27407a : 0xffffff);
  var g = new THREE.Group(), skin = M(0xf6d3b0), hair = M(0x1d140e), top = M(topC), pants = M(pantsC), shoe = M(0x222222);
  function part(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = !isTouch; return m; }
  function limb(w, h, d, mat, x, y, z) { var piv = new THREE.Group(); piv.position.set(x, y, z); var m = part(w, h, d, mat, 0, -h / 2, 0); piv.add(m); g.add(piv); return piv; }
  var legL = limb(0.26, 0.82, 0.28, pants, -0.17, 0.85, 0), legR = limb(0.26, 0.82, 0.28, pants, 0.17, 0.85, 0);
  [legL, legR].forEach(function (l) { l.add(part(0.28, 0.12, 0.38, shoe, 0, -0.8, 0.05)); });
  g.add(part(0.62, 0.72, 0.34, top, 0, 1.22, 0));
  if (win) g.add(part(0.3, 0.1, 0.36, M(0xffffff), 0, 1.54, 0.01));
  if (teacher && !win && !fem) g.add(part(0.08, 0.5, 0.02, M(0xb5322a), 0, 1.25, 0.18));
  if (!teacher && !win && !vend) g.add(part(0.64, 0.06, 0.36, M(0xdddddd), 0, 1.5, 0));
  var armL = limb(0.16, 0.66, 0.2, top, -0.4, 1.55, 0), armR = limb(0.16, 0.66, 0.2, top, 0.4, 1.55, 0);
  [armL, armR].forEach(function (a) { a.add(part(0.15, 0.14, 0.18, skin, 0, -0.7, 0)); });
  g.add(part(0.2, 0.12, 0.2, skin, 0, 1.64, 0));
  g.add(part(0.46, 0.46, 0.46, skin, 0, 1.9, 0));
  g.add(part(0.5, 0.2, 0.5, hair, 0, 2.14, -0.02));
  g.add(part(0.5, 0.36, 0.1, hair, 0, 1.98, -0.22));
  if (fem) { g.add(part(0.5, 0.7, 0.1, hair, 0, 1.7, -0.24)); g.add(part(0.08, 0.5, 0.3, hair, -0.26, 1.82, -0.05)); g.add(part(0.08, 0.5, 0.3, hair, 0.26, 1.82, -0.05)); }
  g.add(part(0.07, 0.07, 0.03, shoe, -0.11, 1.92, 0.235)); g.add(part(0.07, 0.07, 0.03, shoe, 0.11, 1.92, 0.235));
  if (vend) { g.add(part(0.5, 0.5, 0.03, M(0xfff3e0), 0, 1.0, 0.19)); var hat = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.32, 14), M(0xe8d28b)); hat.position.set(0, 2.36, 0); hat.castShadow = !isTouch; g.add(hat); }
  g.userData = { legL: legL, legR: legR, armL: armL, armR: armR };
  scene.add(g); return g;
}
function setLabel(g, text) {
  if (g.userData.lab) { g.remove(g.userData.lab); g.userData.lab.material.map.dispose(); g.userData.lab.material.dispose(); }
  var s = labelSprite(text, 54, '#fff'); s.position.set(0, 2.9, 0); s.scale.set(3.4, 0.85, 1); g.add(s); g.userData.lab = s;
}
function animChar(g, step, moving, em, et, jy) {
  var u = g.userData, a = moving ? Math.sin(step) * 0.75 : 0, y = (moving ? Math.abs(Math.sin(step)) * 0.06 : 0) + (jy || 0);
  u.legL.rotation.x = a; u.legR.rotation.x = -a; u.armL.rotation.x = -a * 0.8; u.armR.rotation.x = a * 0.8; u.armL.rotation.z = 0; u.armR.rotation.z = 0;
  if (em && !moving) {
    if (em === 'wave') { u.armR.rotation.x = 0; u.armR.rotation.z = 2.5 + Math.sin(et * 12) * 0.35; }
    else if (em === 'clap') { u.armL.rotation.x = u.armR.rotation.x = -1.35; var c = 0.45 * (0.5 + 0.5 * Math.sin(et * 14)); u.armL.rotation.z = c; u.armR.rotation.z = -c; }
    else if (em === 'dance') { var w = Math.sin(et * 8); u.armL.rotation.x = u.armR.rotation.x = 0; u.armL.rotation.z = -(1.9 + w * 0.4); u.armR.rotation.z = 1.9 - w * 0.4; u.legL.rotation.x = w * 0.5; u.legR.rotation.x = -w * 0.5; y += Math.abs(w) * 0.18; }
  }
  g.position.y = y;
}
var playerObj = null;
function rebuildPlayer() { if (playerObj) scene.remove(playerObj); playerObj = makeChar(P); setLabel(playerObj, P.name); }
function refreshPlayerLabel() { if (playerObj && playerObj.userData.lab && playerObj.userData.labText !== P.name) { setLabel(playerObj, P.name); playerObj.userData.labText = P.name; } }
rebuildPlayer();
NP.forEach(function (n) { n.obj = makeChar(n); setLabel(n.obj, n.n); });

// lưu bút 3D
var glowTex = cTex(128, 128, function (c, w, h) { var g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,229,138,1)'); g.addColorStop(1, 'rgba(255,229,138,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
items.forEach(function (it) {
  var g = new THREE.Group(); g.position.set(it.x * S, 1.2, it.y * S);
  var cover = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.14), M(0xb5453a, { emissive: 0x552010 })); g.add(cover);
  var pages = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.16), M(0xfff6d6, { emissive: 0x665a33 })); pages.position.x = 0.03; g.add(pages);
  var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); glow.scale.set(3, 3, 1); g.add(glow);
  scene.add(g); it.obj = g;
});

// bóng
var ballObj = addMesh(new THREE.SphereGeometry(ball.r * S, 16, 12), M(0xffffff, { map: cTex(128, 64, function (c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(i * 22 + 10, 20 + (i % 2) * 24, 9, 0, 7); c.fill(); } }) }), ball.x * S, ball.r * S, ball.y * S);

/* ================= camera & kéo xoay ================= */
var cam = { yaw: 0, pitch: 0.38, dist: 7.5 };
var ptrs = {}, pinch0 = 0;
var el = renderer.domElement;
el.addEventListener('pointerdown', function (e) { ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (x) {} var ks = Object.keys(ptrs); if (ks.length === 2) pinch0 = Math.hypot(ptrs[ks[0]].x - ptrs[ks[1]].x, ptrs[ks[0]].y - ptrs[ks[1]].y); });
el.addEventListener('pointermove', function (e) {
  var p = ptrs[e.pointerId]; if (!p) return; var ks = Object.keys(ptrs);
  if (ks.length === 1) { cam.yaw += (e.clientX - p.x) * 0.006; cam.pitch = Math.max(0.05, Math.min(1.2, cam.pitch + (e.clientY - p.y) * 0.004)); }
  p.x = e.clientX; p.y = e.clientY;
  if (ks.length === 2) { var d = Math.hypot(ptrs[ks[0]].x - ptrs[ks[1]].x, ptrs[ks[0]].y - ptrs[ks[1]].y); cam.dist = Math.max(3.5, Math.min(18, cam.dist * (pinch0 / (d || 1)))); pinch0 = d; }
});
function pEnd(e) { delete ptrs[e.pointerId]; }
el.addEventListener('pointerup', pEnd); el.addEventListener('pointercancel', pEnd);
el.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = Math.max(3.5, Math.min(18, cam.dist * (1 + e.deltaY * 0.001))); }, { passive: false });

function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ================= logic cập nhật ================= */
function collect(it, i) {
  it.got = true; got.push(i); sv('hv_progress', { got: got, t: elapsed }); updBoard(); applyHud();
  toast('📖 ' + it.msg + '  (' + got.length + '/' + TOTAL + ')');
  if (got.length === TOTAL) setTimeout(finish, 1200);
}
function finish() {
  updBoard();
  var l = boardList(), rank = 1 + l.findIndex(function (x) { return x.name === P.name && x.info === infoText(); });
  showDlg('Hoàn thành!', 'Bạn đã gom đủ ' + TOTAL + ' trang lưu bút', 'Thời gian: ' + fmt(elapsed) + '. Hạng hiện tại: #' + rank + '. Nhấn Đóng để chơi lại từ đầu, kết quả vẫn lưu trên bảng xếp hạng.', function () {
    got = []; elapsed = 0; items.forEach(function (it) { it.got = false; }); sv('hv_progress', { got: [], t: 0 });
    player.x = SPAWN.x; player.y = SPAWN.y; applyHud();
  });
}
function update(dt) {
  var ax = 0, ay = 0;
  if (keys.arrowleft || keys.a) ax -= 1; if (keys.arrowright || keys.d) ax += 1;
  if (keys.arrowup || keys.w) ay -= 1; if (keys.arrowdown || keys.s) ay += 1;
  ax += joy.x; ay += joy.y;
  var m = Math.hypot(ax, ay); if (m > 1) { ax /= m; ay /= m; }
  var run = keys.shift || runHold, sp2 = run ? 270 : 180;
  var fx = Math.sin(cam.yaw), fy = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), ry = Math.sin(cam.yaw);
  var vx = rx * ax + fx * (-ay), vy = ry * ax + fy * (-ay);
  var mx = vx * sp2 * dt, my = vy * sp2 * dt;
  player.moving = m > .05;
  if (player.moving) emote = null; else if (emote) { emote.t += dt; if (emote.t > (emote.k === 'dance' ? 5 : emote.k === 'clap' ? 3 : 2.5)) emote = null; }
  if (player.jy > 0) { player.jv -= 24 * dt; player.jy += player.jv * dt; if (player.jy <= 0) { player.jy = 0; player.jv = 0; } }
  if (player.moving) { player.step += dt * (run ? 14 : 10); player.head = Math.atan2(vx, vy); }
  if (!blocked(player.x + mx, player.y, 13)) player.x += mx;
  if (!blocked(player.x, player.y + my, 13)) player.y += my;
  pushOutGate(player, 13); NP.forEach(function (n) { pushOutGate(n, 12); }); pushOutGate(ball, ball.r);
  elapsed += dt;
  for (var i = 0; i < items.length; i++) { var it = items[i]; if (!it.got && Math.hypot(player.x - it.x, player.y - it.y) < 30) collect(it, i); }
  NP.forEach(function (n) {
    n.wt -= dt; n.moving = false; if (n.still) return;
    if (n.wt <= 0) { n.tx = n.hx + (Math.random() - .5) * 160; n.ty = n.hy + (Math.random() - .5) * 120; n.wt = 2 + Math.random() * 4; if (n.box) { n.tx = Math.max(n.box[0], Math.min(n.box[2], n.tx)); n.ty = Math.max(n.box[1], Math.min(n.box[3], n.ty)); } }
    var dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d > 4 && Math.hypot(player.x - n.x, player.y - n.y) > 40) {
      var sx = dx / d * 40 * dt, sy = dy / d * 40 * dt;
      if (!blocked(n.x + sx, n.y, 12)) n.x += sx; else n.wt = 0;
      if (!blocked(n.x, n.y + sy, 12)) n.y += sy;
      n.step += dt * 8; n.head = Math.atan2(dx, dy); n.moving = true;
    }
  });
  var bdx = ball.x - player.x, bdy = ball.y - player.y, bd = Math.hypot(bdx, bdy);
  if (bd < ball.r + 16 && bd > 0) { var pw = (run ? 330 : 240) + m * 80; ball.vx = bdx / bd * pw; ball.vy = bdy / bd * pw; }
  var nx = ball.x + ball.vx * dt, ny = ball.y + ball.vy * dt;
  if (blocked(nx, ball.y, ball.r)) ball.vx *= -.6; else ball.x = nx;
  if (blocked(ball.x, ny, ball.r)) ball.vy *= -.6; else ball.y = ny;
  var fr = Math.pow(.5, dt * 1.6); ball.vx *= fr; ball.vy *= fr; if (Math.abs(ball.vx) < 2) ball.vx = 0; if (Math.abs(ball.vy) < 2) ball.vy = 0;
  if (!goalCool && ball.y > 735 && ball.y < 845 && (ball.x < 1012 || ball.x > 1498)) {
    goalCool = true; goals++; sv('hv_goals', goals); $('goals').textContent = goals; toast('⚽ VÀO!!! Tổng số bàn thắng: ' + goals);
    setTimeout(function () { ball.x = 1250; ball.y = 790; ball.vx = ball.vy = 0; goalCool = false; }, 1500);
  }
  cand = findCand(); $('prompt').hidden = !cand; if (cand) $('promptText').textContent = cand.t;
}

/* ================= dựng khung hình ================= */
function lerpAngle(a, b, t) { var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
var cA = new THREE.Color(), cDay = new THREE.Color(0x8fc8f0), cNight = new THREE.Color(0x070b24), cDusk = new THREE.Color(0xe58a62), lastLight = 0;
function updLighting() {
  var v = vnTime(), dl = daylight(v.f), tw = Math.sin((1 - dl) * Math.PI) * (dl > 0 && dl < 1 ? 0.8 : 0);
  cA.copy(cDay).lerp(cNight, 1 - dl).lerp(cDusk, tw);
  scene.background.copy(cA); scene.fog.color.copy(cA); scene.fog.far = 90 + dl * 130;
  ambient.intensity = 0.3 + 0.5 * dl; sun.intensity = 0.08 + 0.95 * dl;
  var ang = Math.max(0, Math.min(1, (v.f - 6) / 12)) * Math.PI;
  sun.userData.dir = new THREE.Vector3(-Math.cos(ang) * 40, Math.sin(ang) * 50 + 8, 22);
  sunDisc.visible = dl > 0.25; sunDisc.material.color.setHex(tw > 0.3 ? 0xff9a55 : 0xffe9a8);
  stars.material.opacity = Math.max(0, 1 - dl * 1.6);
  facadeMats.forEach(function (m) { m.emissiveIntensity = (1 - dl) * 0.55; });
  if (stallLight) stallLight.intensity = (1 - dl) * 1.4;
  scene.userData.dl = dl;
}
function render(now, dt) {
  var s = now / 1000, px = player.x * S, pz = player.y * S;
  var gd = gate.target - gate.open; if (gd) gate.open += Math.max(-dt * 0.45, Math.min(dt * 0.45, gd));
  gateLeaves[0].position.x = (560 - 240 * gate.open + 120) * S; gateLeaves[1].position.x = (800 + 240 * gate.open + 120) * S;
  gateLamps.forEach(function (l) { l.material.color.setHex(gate.target ? 0x2ecc71 : 0xe53935); });
  bikes.forEach(function (b) { b.g.position.x += b.v * dt; if (b.v > 0 && b.g.position.x > 70) b.g.position.x = -6; else if (b.v < 0 && b.g.position.x < -6) b.g.position.x = 70; });
  if (!playing) cam.yaw += dt * 0.12;
  if (now - lastLight > 1000 || !sun.userData.dir) { updLighting(); lastLight = now; }
  var dl = scene.userData.dl;
  playerObj.position.x = px; playerObj.position.z = pz; playerObj.rotation.y = lerpAngle(playerObj.rotation.y, player.head, Math.min(1, dt * 12));
  if (emote && emote.k === 'dance') player.head += dt * 3;
  animChar(playerObj, player.step, player.moving && playing, emote ? emote.k : null, emote ? emote.t : 0, player.jy);
  NP.forEach(function (n) { n.obj.position.x = n.x * S; n.obj.position.z = n.y * S; n.obj.rotation.y = lerpAngle(n.obj.rotation.y, n.head, Math.min(1, dt * 8)); animChar(n.obj, n.step, n.moving, null, 0, 0); });
  items.forEach(function (it) { it.obj.visible = !it.got; it.obj.position.y = 1.2 + Math.sin(s * 3 + it.ph) * 0.12; it.obj.rotation.y = s * 1.6 + it.ph; });
  ballObj.position.x = ball.x * S; ballObj.position.z = ball.y * S; ballObj.rotation.z -= ball.vx * S * dt / (ball.r * S); ballObj.rotation.x += ball.vy * S * dt / (ball.r * S);
  var pos = flagGeo.attributes.position;
  for (var i = 0; i < pos.count; i++) { var x = pos.getX(i); pos.setZ(i, Math.sin(x * 3 - s * 4) * 0.14 * (x + 1) / 2); }
  pos.needsUpdate = true;
  var d = sun.userData.dir;
  sun.position.set(px + d.x, d.y, pz + d.z); sun.target.position.set(px, 0, pz);
  sunDisc.position.set(px + d.x * 3.2, d.y * 3.2, pz + d.z * 3.2);
  stars.position.set(px, 0, pz);
  var on = light && dl < 0.6;
  torch.intensity = on ? 2.6 : 0; torch.position.set(px, 2.4, pz);
  torch.target.position.set(px + Math.sin(player.head) * 8, 0.5, pz + Math.cos(player.head) * 8);
  // camera
  var tx = px, ty = 1.5, tz = pz, cp = Math.cos(cam.pitch), spch = Math.sin(cam.pitch);
  var fxx = Math.sin(cam.yaw), fzz = -Math.cos(cam.yaw);
  var wx = tx - fxx * cam.dist * cp, wy = Math.max(0.5, ty + cam.dist * spch), wz = tz - fzz * cam.dist * cp;
  camera.position.x += (wx - camera.position.x) * Math.min(1, dt * 10); camera.position.y += (wy - camera.position.y) * Math.min(1, dt * 10); camera.position.z += (wz - camera.position.z) * Math.min(1, dt * 10);
  camera.lookAt(tx, ty, tz);
  renderer.render(scene, camera);
  drawMini();
}

var last = performance.now();
function loop(now) {
  var dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing && !overlayOpen()) update(dt); else { player.moving = false; if (playing) $('prompt').hidden = true; }
  render(now, dt); requestAnimationFrame(loop);
}

/* ================= khởi động ================= */
sv('hv_progress', { got: got, t: elapsed });
applyHud(); showWelcome(); renderGb(); fillYears($('pfYear'), 'student', null); fillYears($('clsYear'), 'student', null);
$('minimap').hidden = false;
camera.position.set(SPAWN.x * S, 4, SPAWN.y * S + 8);
requestAnimationFrame(loop);
setInterval(function () { if (playing) sv('hv_progress', { got: got, t: Math.round(elapsed) }); }, 5000);
})();
