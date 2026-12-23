(function () {
  'use strict';

  function boot() {
    var $ = function (i) { return document.getElementById(i); };
    function on(id, ev, fn, opts) { var el = $(id); if (el) el.addEventListener(ev, fn, opts || false); }
    function ld(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
    function sv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function fmt(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

    var isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
    if (isTouch) document.body.classList.add('touch');

    var W = 2000, H = 2350, TOTAL = 10, S = 0.04;

    /* ================= HỒ SƠ & TRẠNG THÁI ================= */
    var P = ld('hv_profile', null);
    var hasProfile = !!P;
    if (!P) P = { role: 'student', gender: 'male', season: 'summer', name: 'Bạn', cls: '', subject: '', year: '', note: '', aoDai: '#e85d88' };
    if (!P.aoDai) P.aoDai = '#e85d88';

    var got = [], elapsed = 0, playing = false, runHold = false, light = false;
    var emote = null, emIdx = 0;

    var prog = ld('hv_progress', null);
    if (prog && Array.isArray(prog.got)) {
      got = prog.got.filter(function (i) { return i >= 0 && i < TOTAL; });
      elapsed = prog.t || 0;
    }

    var notes = [
      [340, 380, 'Mãi nhớ tiếng trống trường mỗi sáng thứ Hai nhé!'],
      [1480, 380, 'Cảm ơn cậu đã cho tớ chép bài suốt năm lớp 10.'],
      [900, 460, 'Bàn cuối lớp là nơi lưu giữ nhiều bí mật nhất.'],
      [420, 740, 'Cây phượng sân trường nở hoa, mình chia tay thật rồi.'],
      [1300, 580, 'Chúc cả lớp thi đỗ đại học mơ ước!'],
      [1720, 790, 'Nhớ những buổi ra chơi ghé qua nhà xe giáo viên.'],
      [320, 860, 'Tuổi học trò, đẹp nhất là lúc cùng nhau cười.'],
      [760, 980, 'Đừng quên nhau nhé, dù mỗi người một ngả.'],
      [1480, 920, 'Thầy cô ơi, tụi em sẽ nhớ mái trường Hùng Vương mãi!'],
      [1060, 1140, 'Hẹn 10 năm nữa gặp lại ở sân trường này.']
    ];
    var items = notes.map(function (n, i) { return { x: n[0], y: n[1], msg: n[2], ph: i, got: got.indexOf(i) >= 0 }; });

    /* ================= TƯỜNG CỔNG & VẬT CẢN ================= */
    var B = [
      { x: 0, y: 1210, w: 760, h: 90, kind: 'wall', hh: 2.6 },
      { x: 1240, y: 1210, w: 760, h: 90, kind: 'wall', hh: 2.6 },
      { x: 1950, y: 40, w: 50, h: 1170, kind: 'wall', hh: 2.6 },
      { x: 640, y: 1130, w: 100, h: 80, kind: 'post', hh: 5 },
      { x: 1320, y: 1320, w: 280, h: 60, kind: 'sign', hh: 4.4 },
      { x: 700, y: 520, w: 80, h: 32, kind: 'desk', hh: 0.9 },
      { x: 462, y: 1343, w: 76, h: 34, kind: 'hidden', hh: 1 },
      { x: 395, y: 1347, w: 46, h: 26, kind: 'hidden', hh: 1 },
      { x: 554, y: 1348, w: 33, h: 26, kind: 'hidden', hh: 1 },
      { x: 593, y: 1345, w: 25, h: 30, kind: 'hidden', hh: 1 }
    ];

    /* ================= HỆ THỐNG TẦNG & CẦU THANG Ở GIỮA ĐỐI XỨNG ================= */
    var FLOOR_H = 3.6;
    var WALLS_3D = [];
    var SEATS = [];

    var FLOORS = [
      { x: 180, y: 270, w: 1370, h: 70, z: 3.6 },
      { x: 250, y: 40, w: 560, h: 230, z: 3.6 },
      { x: 990, y: 40, w: 560, h: 230, z: 3.6 },
      { x: 810, y: 40, w: 180, h: 70, z: 3.6 },
      { x: 180, y: 340, w: 70, h: 870, z: 3.6 },
      { x: 70, y: 340, w: 110, h: 870, z: 3.6 },
      { x: 180, y: 270, w: 1370, h: 70, z: 7.2 },
      { x: 250, y: 40, w: 560, h: 230, z: 7.2 },
      { x: 990, y: 40, w: 560, h: 230, z: 7.2 },
      { x: 810, y: 40, w: 180, h: 70, z: 7.2 },
      { x: 180, y: 340, w: 70, h: 870, z: 7.2 },
      { x: 70, y: 340, w: 110, h: 870, z: 7.2 }
    ];

    var STAIRS = [
      { x: 815, y: 110, w: 80, h: 160, axis: 'y', dir: -1, z0: 0, z1: 3.6 },
      { x: 905, y: 110, w: 80, h: 160, axis: 'y', dir: 1, z0: 3.6, z1: 7.2 }
    ];

    WALLS_3D.push(
      { x: 250, y: 40, w: 1300, h: 14, z0: 0, z1: 11 },
      { x: 1550, y: 40, w: 14, h: 300, z0: 0, z1: 11 },
      { x: 70, y: 40, w: 14, h: 1170, z0: 0, z1: 11 },
      { x: 70, y: 40, w: 180, h: 14, z0: 0, z1: 11 },
      { x: 180, y: 1200, w: 70, h: 10, z0: 0, z1: 11 },
      { x: 250, y: 334, w: 1300, h: 6, z0: 3.5, z1: 4.8 },
      { x: 244, y: 340, w: 6, h: 870, z0: 3.5, z1: 4.8 },
      { x: 180, y: 266, w: 70, h: 6, z0: 3.5, z1: 4.8 },
      { x: 176, y: 270, w: 6, h: 70, z0: 3.5, z1: 4.8 },
      { x: 810, y: 264, w: 180, h: 6, z0: 3.5, z1: 4.8 },
      { x: 250, y: 334, w: 1300, h: 6, z0: 7.1, z1: 8.4 },
      { x: 244, y: 340, w: 6, h: 870, z0: 7.1, z1: 8.4 },
      { x: 180, y: 266, w: 70, h: 6, z0: 7.1, z1: 8.4 },
      { x: 176, y: 270, w: 6, h: 70, z0: 7.1, z1: 8.4 },
      { x: 810, y: 264, w: 95, h: 6, z0: 7.1, z1: 8.4 }
    );

    function getGroundZ(x, y, curZ) {
      var i, st, p, tz, fl, best = 0;
      for (i = 0; i < STAIRS.length; i++) {
        st = STAIRS[i];
        if (x >= st.x - 10 && x <= st.x + st.w + 10 && y >= st.y - 12 && y <= st.y + st.h + 12) {
          p = st.axis === 'x' ? (x - st.x) / st.w : (y - st.y) / st.h;
          if (st.dir < 0) p = 1 - p;
          tz = st.z0 + (st.z1 - st.z0) * Math.max(0, Math.min(1, p));
          if (Math.abs(curZ - tz) < 2.2) return tz;
        }
      }
      for (i = 0; i < FLOORS.length; i++) {
        fl = FLOORS[i];
        if (x >= fl.x - 8 && x <= fl.x + fl.w + 8 && y >= fl.y - 8 && y <= fl.y + fl.h + 8) {
          if (curZ >= fl.z - 1.2 && fl.z > best) best = fl.z;
        }
      }
      return best;
    }

    var circles = [[1000, 620, 9], [800, 1200, 7], [1210, 1312, 7]];
    var trees = [[420, 960, 26], [1560, 960, 26]];
    var SPAWN = { x: 900, y: 1120 };

    /* ================= CỔNG TRƯỜNG ================= */
    var gate = { open: 0, target: 0 };
    function gateRects() {
      var o = gate.open;
      return [[760 - 240 * o, 1248, 240, 16], [1000 + 240 * o, 1248, 240, 16]];
    }
    function pushOutGate(o, r) {
      if (gate.open > 0.999) return;
      gateRects().forEach(function (g) {
        if (o.x > g[0] - r && o.x < g[0] + g[2] + r && o.y > g[1] - r && o.y < g[1] + g[3] + r) {
          var ny = o.y < g[1] + g[3] / 2 ? g[1] - r - 1 : g[1] + g[3] + r + 1;
          if (!blocked(o.x, ny, r, o.z || 0)) o.y = ny;
        }
      });
    }
    function blocked(x, y, r, z) {
      z = z || 0;
      if (x < r || y < r || x > W - r || y > H - r) return true;
      var i, b, cx, cy;
      if (z < 2.2) {
        for (i = 0; i < B.length; i++) {
          b = B[i];
          cx = Math.max(b.x, Math.min(x, b.x + b.w));
          cy = Math.max(b.y, Math.min(y, b.y + b.h));
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
        }
        if (gate.open < 0.999) {
          var gr = gateRects();
          for (i = 0; i < 2; i++) {
            b = gr[i];
            cx = Math.max(b[0], Math.min(x, b[0] + b[2]));
            cy = Math.max(b[1], Math.min(y, b[1] + b[3]));
            if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
          }
        }
        for (i = 0; i < trees.length; i++) {
          var t = trees[i], d = r + 7;
          if ((x - t[0]) * (x - t[0]) + (y - t[1]) * (y - t[1]) < d * d) return true;
        }
        for (i = 0; i < circles.length; i++) {
          var c = circles[i], e = r + c[2];
          if ((x - c[0]) * (x - c[0]) + (y - c[1]) * (y - c[1]) < e * e) return true;
        }
      }
      for (i = 0; i < WALLS_3D.length; i++) {
        b = WALLS_3D[i];
        if (z + 1.4 > b.z0 && z + 0.15 < b.z1) {
          cx = Math.max(b.x, Math.min(x, b.x + b.w));
          cy = Math.max(b.y, Math.min(y, b.y + b.h));
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
        }
      }
      return false;
    }

    var player = { x: SPAWN.x, y: SPAWN.y, z: 0, step: 0, head: 0, moving: false, jy: 0, jv: 0, sitting: false };

    var NP = [
      { n: 'Đạt', role: 'student', gender: 'male', season: 'summer', x: 860, y: 760, lines: ['Cầu thang nằm ngay giữa dãy nhà rồi, đi lên tầng 2 & 3 cực dễ!', 'Hai bên cánh phòng học rộng thênh thang luôn.', 'Nhớ nhặt đủ 10 trang lưu bút nhé!'] },
      { n: 'Phúc', role: 'student', gender: 'male', season: 'summer', x: 1180, y: 720, lines: ['Không còn khoảng trống nào nữa rồi, sân trường quá đẹp!', 'Tớ thích nhất giờ ra chơi.', 'Thử vào lớp ngồi bàn học xem sao!'] },
      { n: 'Cô An', role: 'teacher', gender: 'female', season: 'summer', subject: 'Ngữ văn', aoDai: '#e85d88', x: 700, y: 600, lines: ['Các em nhớ giữ gìn bàn ghế phòng học sạch sẽ nhé.', 'Viết lưu bút cho thật chân thành, các em.', 'Ba năm trôi qua nhanh lắm, trân trọng từng ngày.'] },
      { n: 'Thầy Phổ', role: 'teacher', gender: 'male', season: 'summer', x: 1320, y: 820, lines: ['Các em học hành chăm chỉ, đừng để thầy phải nhắc nhé.', 'Tuổi học trò qua nhanh lắm, cố gắng lên các em!', 'Có gì khó khăn cứ đến hỏi thầy.'] },
      { n: 'Phương', role: 'student', gender: 'female', season: 'summer', x: 680, y: 1100, lines: ['Cổng trường đẹp lắm, bấm E ở cổng để xem ảnh.', 'Cổng đang đóng thì ra công tắc cạnh cổng bấm E để mở nhé.', 'Mai kiểm tra rồi, tớ chưa học bài...'] },
      { n: 'Diệp', role: 'student', gender: 'female', season: 'summer', x: 520, y: 880, lines: ['Cậu nhớ tìm lưu bút gần nhà xe giáo viên nhé.', 'Ra chơi rồi, ra cổng mua bánh mì ăn vặt đây?', 'Nhấn 1, 2, 3 để vẫy tay, vỗ tay, nhảy múa nè!'] },
      { n: 'Trưởng', role: 'student', gender: 'male', season: 'summer', x: 430, y: 1408, box: [390, 1385, 620, 1428], lines: ['Bánh mì cô bán ngoài cổng ngon nhất vùng này đó.', 'Tớ đang đợi cô nướng xong ổ bánh mì thịt.'] },
      { n: 'Duy', role: 'student', gender: 'male', season: 'summer', x: 565, y: 1410, box: [390, 1385, 620, 1428], lines: ['Cho tớ ổ bánh mì pate, thêm ớt nhé!', 'Nước mía ở đây mát lắm, thử đi!'] },
      { n: 'Cô Tâm', role: 'teacher', gender: 'female', season: 'summer', subject: 'Ngữ văn', aoDai: '#3b82f6', x: 1200, y: 520, lines: ['Văn học là nhân học, các em nhớ đọc nhiều vào nhé.', 'Em nào viết lưu bút hay, cô sẽ đọc cho cả lớp nghe.'] },
      { n: 'Thầy Lâm', role: 'teacher', gender: 'male', season: 'summer', subject: 'Tin học', x: 1280, y: 520, lines: ['Cùng nhau học code nào các em!'] },
      { n: 'Cô bán bánh mì', role: 'vendor', gender: 'female', season: 'summer', x: 500, y: 1329, still: true, fixed: true, lines: ['Bánh mì nóng giòn đây! Em lấy gì nào?', 'Bánh mì, xúc xích, cá viên chiên, nước mía, trà tắc... đủ cả!'] }
    ];
    var frSaved = ld('hv_friends_v2', {});
    NP.forEach(function (n, i) {
      n.def = n.n; if (frSaved[i]) n.n = frSaved[i];
      n.hx = n.x; n.hy = n.y; n.tx = n.x; n.ty = n.y;
      n.wt = Math.random() * 3; n.step = 0; n.head = n.still ? 0 : Math.random() * 6; n.li = 0;
    });

    /* ================= NHÂN VẬT 2D XEM TRƯỚC ================= */
    function drawChar(c, x, y, o, sc, t) {
      var bob = Math.sin(t || 0) * 2, fem = o.gender === 'female', teacher = o.role === 'teacher', win = o.season === 'winter';
      var pants = teacher ? (fem ? '#f5f5f5' : '#2e2e3a') : '#222831';
      var top = teacher ? (fem ? (o.aoDai || '#e85d88') : (win ? '#4a4a58' : '#ffffff')) : (win ? '#27407a' : '#ffffff');
      c.save(); c.translate(x, y); c.scale(sc || 1, sc || 1);
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 14, 12, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d140e'; if (fem) { c.beginPath(); c.arc(0, -16, 10, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = pants; c.fillRect(-5, 3, 4.5, 10 + bob * 0.5); c.fillRect(0.5, 3, 4.5, 10 - bob * 0.5);
      c.fillStyle = '#1a1a1a'; c.fillRect(-6, 12 + bob * 0.5, 5.5, 3); c.fillRect(0.5, 12 - bob * 0.5, 5.5, 3);
      c.fillStyle = top;
      if (teacher && fem) c.fillRect(-7, -11, 14, 22); else c.fillRect(-7, -11, 14, 15);
      c.fillRect(-10, -10, 3, 11); c.fillRect(7, -10, 3, 11);
      if (teacher && !win && !fem) { c.fillStyle = '#b5322a'; c.fillRect(-1, -10, 2, 8); }
      c.fillStyle = '#f6d3b0'; c.beginPath(); c.arc(0, -19, 7.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d140e'; c.beginPath(); c.arc(0, -21, 7.8, Math.PI, 0); c.fill();
      c.fillStyle = '#222'; c.fillRect(-3.5, -19.5, 1.8, 1.8); c.fillRect(1.8, -19.5, 1.8, 1.8);
      c.fillStyle = '#d48d72'; c.fillRect(-0.8, -17.5, 1.6, 2);
      c.strokeStyle = '#a34c42'; c.lineWidth = 1; c.beginPath(); c.arc(0, -15.5, 2.5, 0.2, Math.PI - 0.2); c.stroke();
      c.restore();
    }

    /* ================= ÂM THANH ================= */
    var ac = null, musicOn = false, mTimer = null, mStep = 0;
    var melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 392.00];
    var bassNotes = [130.81, 146.83, 164.81, 174.61];
    function ensureAudio() {
      try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return true; }
      catch (e) { return false; }
    }
    function tone(f, t, d, type, vol) {
      if (!ac) return;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.045, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(ac.destination);
      o.onended = function () { o.disconnect(); g.disconnect(); };
      o.start(t); o.stop(t + d + 0.05);
    }
    function musicTick() {
      if (!ac || !musicOn) return;
      var t = ac.currentTime + 0.05, note = melody[mStep % melody.length];
      tone(note, t, 0.42, 'sine', 0.045);
      if (mStep % 4 === 0) tone(bassNotes[Math.floor(mStep / 4) % 4], t, 1.2, 'sine', 0.055);
      mStep++;
    }
    function setMusic(onState) {
      if (onState && !ensureAudio()) { toast('Thiết bị không hỗ trợ nhạc'); return; }
      musicOn = onState; if ($('musicBtn')) $('musicBtn').setAttribute('aria-pressed', onState ? 'true' : 'false');
      clearInterval(mTimer); if (onState) { mStep = 0; musicTick(); mTimer = setInterval(musicTick, 480); }
    }
    on('musicBtn', 'click', function () { setMusic(!musicOn); });
    function gateSnd() { if (!ensureAudio() || !ac) return; var t = ac.currentTime; tone(100, t, 0.5, 'triangle', 0.08); tone(140, t + 0.2, 0.6, 'triangle', 0.06); }

    /* ================= UI CHUNG ================= */
    var tT;
    function toast(s) { var t = $('toast'); if (!t) return; t.textContent = s; t.hidden = false; clearTimeout(tT); tT = setTimeout(function () { t.hidden = true; }, 3800); }
    var dlgClose = null;
    function showDlg(k, t, x, onClose) { $('dlgKicker').textContent = k; $('dlgTitle').textContent = t; $('dlgText').textContent = x; $('dialog').hidden = false; dlgClose = onClose || null; }
    function closeDlg() { $('dialog').hidden = true; var f = dlgClose; dlgClose = null; if (f) f(); }
    on('dlgClose', 'click', closeDlg);

    var OVERLAYS = ['dialog', 'guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard', 'intro'];
    function overlayOpen() { return OVERLAYS.some(function (i) { var el = $(i); return el && !el.hidden; }); }
    function closeTop() {
      if ($('dialog') && !$('dialog').hidden) return closeDlg();
      ['guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard'].forEach(function (i) { if ($(i)) $(i).hidden = true; });
      if ($('intro') && !$('intro').hidden && $('intro').classList.contains('ingame')) $('intro').hidden = true;
    }
    ['gbClose', 'clsClose', 'galClose', 'galClose2', 'lbClose', 'lbClose2', 'frClose', 'shClose'].forEach(function (id) { on(id, 'click', closeTop); });
    ['guestbook', 'classPanel', 'friendPanel', 'shopPanel', 'galleryView', 'leaderboard'].forEach(function (i) { on(i, 'click', function (e) { if (e.target.id === i) closeTop(); }); });

    var playerObj = null;
    function refreshPlayerLabel() { if (playerObj && playerObj.userData.labText !== P.name) setLabel(playerObj, P.name); }
    function infoText() { return P.role === 'teacher' ? 'GV ' + (P.subject || '') : [P.cls, P.year].filter(Boolean).join(' · '); }
    function applyHud() {
      if ($('hudName')) $('hudName').textContent = P.name;
      if ($('hudInfo')) $('hudInfo').textContent = infoText();
      if ($('count')) $('count').textContent = got.length;
      if ($('total')) $('total').textContent = TOTAL;
      refreshPlayerLabel();
    }

    /* ================= SỔ LƯU BÚT, BXH, LỚP HỌC, BẠN BÈ, QUÁN ================= */
    var gb = ld('hv_gb', []), lastGb = 0;
    function renderGb() {
      if (!$('gbList')) return;
      $('gbList').innerHTML = gb.length ? gb.slice().reverse().map(function (m) { return '<li><b>' + esc(m.name) + '</b>: ' + esc(m.text) + '<small>' + esc(m.info) + ' · ' + new Date(m.t).toLocaleString('vi-VN') + '</small></li>'; }).join('') : '<li class="empty">Chưa có lời nhắn nào.</li>';
    }
    function addGb(text) { gb.push({ name: P.name, info: infoText(), text: text, t: Date.now() }); if (gb.length > 100) gb.shift(); sv('hv_gb', gb); }
    function openGuestbook() { renderGb(); $('guestbook').hidden = false; }
    on('gbForm', 'submit', function (e) {
      e.preventDefault(); var v = $('gbInput').value.trim(); if (!v) return;
      var wait = 30000 - (Date.now() - lastGb); if (wait > 0) { toast('Đợi thêm ' + Math.ceil(wait / 1000) + ' giây nữa nhé.'); return; }
      lastGb = Date.now(); addGb(v); $('gbInput').value = ''; renderGb();
    });
    on('bookBtn', 'click', openGuestbook); on('mbBook', 'click', openGuestbook);

    function updBoard() {
      var k = P.name + '|' + infoText(), b = ld('hv_board', {}), e = b[k], n = got.length;
      if (!n) return;
      if (!e || n > e.n || (n === e.n && elapsed < e.t)) { b[k] = { name: P.name, info: infoText(), n: n, t: Math.round(elapsed) }; sv('hv_board', b); }
    }
    function boardList() { var b = ld('hv_board', {}); return Object.keys(b).map(function (k) { return b[k]; }).sort(function (a, c) { return c.n - a.n || a.t - c.t; }); }
    function openLB() {
      var l = boardList();
      $('lbList').innerHTML = l.length ? l.slice(0, 20).map(function (x) { return '<li><b>' + esc(x.name) + '</b> — ' + x.n + '/' + TOTAL + ' · ' + fmt(x.t) + '<small>' + esc(x.info) + '</small></li>'; }).join('') : '<li class="empty">Chưa có ai trên bảng.</li>';
      $('leaderboard').hidden = false;
    }
    on('bxhBtn', 'click', openLB);

    var clsKey = null;
    function fillYears(sel, role, keep) {
      if (!sel) return; var y0 = new Date().getFullYear(), h = '';
      for (var y = y0 + 1; y >= 1985; y--) h += '<option>' + (role === 'teacher' ? y : y + '–' + (y + 3)) + '</option>';
      sel.innerHTML = h; if (keep) { sel.value = keep; if (sel.value !== keep) { sel.insertAdjacentHTML('afterbegin', '<option>' + esc(keep) + '</option>'); sel.value = keep; } }
    }
    var cl = '';
    [10, 11, 12].forEach(function (g) { ['A', 'B', 'C'].forEach(function (ltr) { for (var k = 1; k <= 6; k++) cl += '<option value="' + g + ltr + k + '">'; }); });
    if ($('pfClassList')) $('pfClassList').innerHTML = cl;

    function openClass() { fillYears($('clsYear'), 'student', P.year && P.role === 'student' ? P.year : null); if (P.cls) $('clsName').value = P.cls; $('classPanel').hidden = false; if (clsKey) showRoom(); else { $('clsSetup').hidden = false; $('clsRoom').hidden = true; } }
    function showRoom() { $('clsSetup').hidden = true; $('clsRoom').hidden = false; $('clsTitle').textContent = 'Lớp ' + clsKey.name + ' · ' + clsKey.year; $('clsMembers').textContent = P.name; renderCls(); }
    function renderCls() {
      var log = ld('hv_cls_' + clsKey.name + '_' + clsKey.year, []);
      $('clsLog').innerHTML = '<li class="sys">Phòng lớp ' + esc(clsKey.name) + '.</li>' + log.map(function (m) { return '<li class="me"><b>' + esc(m.name) + '</b>: ' + esc(m.text) + '<small>' + new Date(m.t).toLocaleTimeString('vi-VN') + '</small></li>'; }).join('');
      $('clsLog').scrollTop = 1e6;
    }
    on('clsCreateForm', 'submit', function (e) {
      e.preventDefault(); var n = $('clsName').value.trim().toUpperCase();
      if (!/^(10|11|12)[ABC][1-6]$/.test(n)) { toast('Chỉ hỗ trợ lớp 10/11/12, A/B/C, 1–6 (VD: 10A6).'); return; }
      clsKey = { name: n, year: $('clsYear').value }; P.cls = n; if (P.role === 'student') P.year = clsKey.year; sv('hv_profile', P); applyHud(); showRoom();
    });
    on('clsMsgForm', 'submit', function (e) {
      e.preventDefault(); var v = $('clsMsg').value.trim(); if (!v || !clsKey) return;
      var key = 'hv_cls_' + clsKey.name + '_' + clsKey.year, log = ld(key, []);
      log.push({ name: P.name, text: v, t: Date.now() }); if (log.length > 80) log.shift(); sv(key, log); $('clsMsg').value = ''; renderCls();
    });
    on('clsLeave', 'click', function () { clsKey = null; $('clsRoom').hidden = true; $('clsSetup').hidden = false; });
    on('classBtn', 'click', openClass); on('mbClass', 'click', openClass);

    function openFriends() {
      $('frList').innerHTML = NP.map(function (n, i) { return n.fixed ? '' : '<li><span>' + (n.role === 'teacher' ? 'GV' : 'HS') + '</span><input data-i="' + i + '" maxlength="16" value="' + esc(n.n) + '"></li>'; }).join('');
      $('friendPanel').hidden = false;
    }
    on('friendBtn', 'click', openFriends);
    on('frSave', 'click', function () {
      var m = {}; [].forEach.call($('frList').querySelectorAll('input'), function (inp) { var i = +inp.dataset.i, v = inp.value.trim().slice(0, 16); if (v) { NP[i].n = v; m[i] = v; if (NP[i].obj) setLabel(NP[i].obj, v); } });
      sv('hv_friends_v2', m); $('friendPanel').hidden = true; toast('Đã lưu tên bạn bè');
    });
    on('frReset', 'click', function () { NP.forEach(function (n) { n.n = n.def; if (n.obj) setLabel(n.obj, n.n); }); sv('hv_friends_v2', {}); openFriends(); });

    var MENU = [['Bánh mì', [['Bánh mì pate trứng', 15], ['Bánh mì thịt nướng', 20]]], ['Ăn vặt', [['Xúc xích nướng', 10], ['Cá viên chiên', 10]]], ['Nước', [['Nước mía', 10], ['Trà tắc', 8]]]];
    var buys = ld('hv_buys', 0);
    function openShop() {
      var h = ''; MENU.forEach(function (sec) { h += '<li class="sh-head">' + esc(sec[0]) + '</li>'; sec[1].forEach(function (it) { h += '<li><button type="button" class="sh-item" data-n="' + esc(it[0]) + '" data-p="' + it[1] + '"><span>' + esc(it[0]) + '</span><b>' + it[1] + 'k</b></button></li>'; }); });
      $('shopList').innerHTML = h; $('shopPanel').hidden = false;
    }
    on('shopList', 'click', function (e) {
      var b = e.target.closest ? e.target.closest('.sh-item') : null; if (!b) return;
      buys++; sv('hv_buys', buys); if (ensureAudio() && ac) tone(660, ac.currentTime, 0.15, 'sine', 0.1);
      toast('Cô bán hàng: Của em đây! ' + b.dataset.n + ' (' + b.dataset.p + 'k).');
    });

    /* ================= HỒ SƠ NHÂN VẬT ================= */
    function radio(n) { var el = document.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; }
    var SUBJECTS = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lí', 'Hóa học', 'Sinh học', 'Lịch sử', 'Địa lí', 'GDCD', 'Tin học', 'Thể dục', 'Công nghệ', 'GDQP-AN'];
    if ($('pfSubject')) $('pfSubject').innerHTML = SUBJECTS.map(function (s) { return '<option>' + s + '</option>'; }).join('');
    function formState() { return { role: radio('pf-role') || 'student', gender: radio('pf-gender') || 'male', season: radio('pf-season') || 'summer', name: $('pfName').value.trim(), cls: $('pfClass').value.trim().toUpperCase(), subject: $('pfSubject').value, year: $('pfYear').value, note: $('pfNote').value.trim(), aoDai: P.aoDai || '#e85d88' }; }
    function formValid(s) { return s.name.length >= 2 && (s.role === 'teacher' ? !!s.subject : /^(10|11|12)[ABC][1-6]$/.test(s.cls)); }
    function drawPreview() { var cvs = $('preview'); if (!cvs) return; var s = formState(), pc = cvs.getContext('2d'); pc.clearRect(0, 0, 200, 280); drawChar(pc, 100, 150, s, 4.6, 0); }
    function refreshForm(keepYear) {
      var s = formState(), teacher = s.role === 'teacher';
      $('rowClass').hidden = teacher; $('rowSubject').hidden = !teacher;
      $('lblName').textContent = teacher ? 'Họ và tên giáo viên' : 'Họ và tên';
      $('lblYear').textContent = teacher ? 'Về trường từ năm' : 'Niên khóa';
      if (!keepYear) fillYears($('pfYear'), s.role, null);
      $('pfUniformHint').textContent = teacher ? (s.gender === 'female' ? 'Trang phục giáo viên nữ: áo dài.' : 'Trang phục giáo viên nam: sơ mi/vest.') : 'Đồng phục học sinh: áo trắng, quần đen.';
      $('pfNoteCount').textContent = $('pfNote').value.length + '/64';
      var ok = formValid(s); $('startBtn').disabled = !ok;
      $('pfSummary').className = 'pf-summary' + (ok ? '' : ' error');
      $('pfSummary').textContent = ok ? (teacher ? 'GV ' + s.name + ' · ' + s.subject : s.name + ' · ' + s.cls) : 'Nhập họ tên và lớp hợp lệ (10/11/12, A/B/C, 1–6).';
      drawPreview();
    }
    function fillForm() {
      function setR(n, v) { var e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (e) e.checked = true; }
      setR('pf-role', P.role); setR('pf-gender', P.gender); setR('pf-season', P.season);
      $('pfName').value = P.name === 'Bạn' && !hasProfile ? '' : P.name; $('pfClass').value = P.cls || ''; $('pfNote').value = P.note || '';
      fillYears($('pfYear'), P.role, P.year || null); if (P.subject) $('pfSubject').value = P.subject; refreshForm(true);
    }
    document.querySelectorAll('#profileForm input, #profileForm select').forEach(function (el) { el.addEventListener((el.tagName === 'SELECT' || el.type === 'radio') ? 'change' : 'input', function () { refreshForm(el.name !== 'pf-role'); }); });
    function showProfileStep(inGame) { $('intro').hidden = false; $('intro').classList.toggle('ingame', !!inGame); $('stepWelcome').hidden = true; $('stepProfile').hidden = false; $('pfEyebrow').textContent = inGame ? 'Đổi nhân vật' : 'Bước 2/2'; $('startBtn').textContent = inGame ? 'Lưu' : 'Vào trường'; fillForm(); }
    on('profileBtn', 'click', function () { showProfileStep(true); }); on('nextBtn', 'click', function () { showProfileStep(false); }); on('newCharBtn', 'click', function () { showProfileStep(false); }); on('backBtn', 'click', function () { $('stepProfile').hidden = true; $('stepWelcome').hidden = false; }); on('resumeBtn', 'click', enter);
    on('profileForm', 'submit', function (e) { e.preventDefault(); var s = formState(); if (!formValid(s)) return; var oldNote = P.note; P = s; hasProfile = true; sv('hv_profile', P); if (s.note && s.note !== oldNote) addGb(s.note); if (window.THREE && typeof rebuildPlayer === 'function') rebuildPlayer(); $('intro').hidden = true; applyHud(); enter(); });
    function enter() { $('intro').hidden = true; $('intro').classList.remove('ingame'); if (!playing) { playing = true; document.body.classList.add('playing'); setMusic(true); } applyHud(); }
    function showWelcome() { if ($('intro')) $('intro').hidden = false; if ($('stepWelcome')) $('stepWelcome').hidden = false; if ($('stepProfile')) $('stepProfile').hidden = true; if (hasProfile && $('resumeBlock')) { $('resumeBlock').hidden = false; $('resumeHello').textContent = 'Chào mừng trở lại, ' + P.name + '!'; } }

    /* ================= TƯƠNG TÁC ================= */
    function gateToggle() { gate.target = gate.target ? 0 : 1; gateSnd(); toast(gate.target ? 'Cổng trường đang mở…' : 'Cổng trường đang đóng…'); }
    function gateText() { return gate.target ? 'Đóng cổng trường' : 'Mở cổng trường'; }
    var HS = [
      { x: 1000, y: 1185, t: 'Xem ảnh thật cổng trường', f: function () { $('galleryView').hidden = false; } },
      { x: 740, y: 560, t: 'Viết / đọc sổ lưu bút chung', f: openGuestbook },
      { x: 1000, y: 650, t: 'Chào cờ Tổ quốc', f: function () { showDlg('Cột cờ', 'Lá cờ Tổ quốc', 'Lá cờ đỏ sao vàng bay trước sân trường THPT Hùng Vương.'); } },
      { x: 800, y: 1178, t: gateText, f: gateToggle },
      { x: 1210, y: 1336, t: gateText, f: gateToggle },
      { x: 420, y: 1400, t: 'Mua đồ ăn vặt', f: openShop },
      { x: 500, y: 1400, t: 'Mua bánh mì', f: openShop },
      { x: 580, y: 1400, t: 'Mua nước giải khát', f: openShop }
    ];
    var cand = null;
    function findCand() {
      if (player.sitting) return { t: 'Đứng dậy (E)', f: function () { player.sitting = false; player.jy = 0; player.jv = 0; } };
      var best = null, bd = 1e9;
      SEATS.forEach(function (st) {
        if (Math.abs(player.z - st.z) < 0.8) {
          var d = Math.hypot(player.x - st.x, player.y - st.y);
          if (d < 26 && d < bd) {
            bd = d;
            best = { t: st.label, f: function () { player.x = st.x; player.y = st.y; player.z = st.z; player.head = st.rot; player.sitting = true; player.moving = false; player.jy = 0; player.jv = 0; emote = null; } };
          }
        }
      });
      if (player.z <= 1.5) {
        HS.forEach(function (h) { var d = Math.hypot(player.x - h.x, player.y - h.y); if (d < 60 && d < bd) { bd = d; best = { t: typeof h.t === 'function' ? h.t() : h.t, f: h.f }; } });
        NP.forEach(function (n) { var d = Math.hypot(player.x - n.x, player.y - n.y); if (d < 55 && d < bd) { bd = d; best = { t: 'Trò chuyện với ' + n.n, f: function () { n.li = (n.li + 1) % n.lines.length; showDlg(n.role === 'teacher' ? 'Giáo viên' : 'Học sinh', n.n, n.lines[n.li]); } }; } });
      }
      return best;
    }
    function interact() { if (!playing || overlayOpen()) { if ($('dialog') && !$('dialog').hidden) closeDlg(); return; } if (cand) cand.f(); }

    /* ================= ĐIỀU KHIỂN ================= */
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
        if (k === 'm' && $('minimap')) $('minimap').hidden = !$('minimap').hidden;
        else if (k === 'l') { light = !light; toast(light ? 'Đã bật đèn pin' : 'Đã tắt đèn pin'); }
        else if (k === 'c') openClass();
        else if (k === ' ') jump();
        else if (k === '1') doEmote('wave'); else if (k === '2' || k === 'v') doEmote('clap'); else if (k === '3') doEmote('dance');
      }
    });
    addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', function () { keys = {}; runHold = false; });
    on('mbMap', 'click', function () { if ($('minimap')) $('minimap').hidden = !$('minimap').hidden; });
    on('btnUse', 'click', interact);
    function jump() { if (playing && !overlayOpen() && !player.sitting && player.jy <= 0) { player.jv = 7; player.jy = 0.001; emote = null; } }
    function doEmote(k) { if (playing && !overlayOpen() && !player.moving && !player.sitting) emote = { k: k, t: 0 }; }
    on('btnJump', 'click', jump); on('mbEmote', 'click', function () { doEmote(['wave', 'clap', 'dance'][emIdx++ % 3]); });
    ['touchstart', 'mousedown'].forEach(function (ev) { on('btnRun', ev, function (e) { runHold = true; e.preventDefault(); }, { passive: false }); });
    ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(function (ev) { on('btnRun', ev, function () { runHold = false; }); });

    var joy = { x: 0, y: 0 }, joyEl = $('joy'), knob = $('knob'), joyId = null;
    function joyMove(t) { var r = joyEl.getBoundingClientRect(), dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), m = r.width / 2; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function joyEnd() { joyId = null; joy.x = joy.y = 0; if (knob) knob.style.transform = ''; }
    if (joyEl) { joyEl.addEventListener('touchstart', function (e) { e.preventDefault(); joyId = e.changedTouches[0].identifier; joyMove(e.changedTouches[0]); }, { passive: false }); joyEl.addEventListener('touchmove', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === joyId) joyMove(e.changedTouches[i]); }, { passive: false }); joyEl.addEventListener('touchend', joyEnd); joyEl.addEventListener('touchcancel', joyEnd); }

    /* ================= GIỜ VIỆT NAM & MINIMAP ================= */
    function vnTime() { var d = new Date(), v = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 7 * 3600000); return { h: v.getHours(), m: v.getMinutes(), f: v.getHours() + v.getMinutes() / 60 }; }
    function daylight(f) { if (f >= 6.5 && f <= 17) return 1; if (f > 17 && f < 19.5) return 1 - (f - 17) / 2.5; if (f >= 5 && f < 6.5) return (f - 5) / 1.5; return 0; }
    function updClock() { if (!$('clock')) return; var v = vnTime(); $('clock').textContent = (v.h < 10 ? '0' : '') + v.h + ':' + (v.m < 10 ? '0' : '') + v.m + ' ' + (v.f >= 5.5 && v.f < 18 ? '☀' : '☾'); }
    updClock(); setInterval(updClock, 20000);

    function drawMini() {
      var m = $('minimap'); if (!m || m.hidden) return;
      var c = m.getContext('2d'), sc = Math.min(m.width / W, m.height / H), ox = (m.width - W * sc) / 2, oy = (m.height - H * sc) / 2;
      c.clearRect(0, 0, m.width, m.height); c.fillStyle = '#7fb468'; c.fillRect(0, 0, m.width, m.height);
      c.fillStyle = '#e6cca8'; c.fillRect(ox, oy + 340 * sc, W * sc, 870 * sc); c.fillRect(ox + 760 * sc, oy + 1210 * sc, 480 * sc, 90 * sc);
      c.fillStyle = '#cfcac0'; c.fillRect(ox, oy + 1300 * sc, W * sc, 140 * sc); c.fillStyle = '#666a70'; c.fillRect(ox, oy + 1440 * sc, W * sc, 180 * sc);
      c.fillStyle = '#f4c430';
      c.fillRect(ox + 250 * sc, oy + 40 * sc, 560 * sc, 300 * sc);
      c.fillRect(ox + 990 * sc, oy + 40 * sc, 560 * sc, 300 * sc);
      c.fillRect(ox + 70 * sc, oy + 40 * sc, 180 * sc, 1170 * sc);
      c.fillStyle = '#ff9800';
      c.fillRect(ox + 810 * sc, oy + 40 * sc, 180 * sc, 230 * sc);
      c.fillStyle = '#2f5fa8'; c.fillRect(ox + 1566 * sc, oy + 52 * sc, 384 * sc, 300 * sc);
      B.forEach(function (b) { c.fillStyle = b.kind === 'hidden' ? '#e8832a' : (b.kind === 'wall' || b.kind === 'post') ? '#f3f1ea' : '#1647a8'; c.fillRect(ox + b.x * sc, oy + b.y * sc, b.w * sc, b.h * sc); });
      var px = ox + player.x * sc, py = oy + player.y * sc;
      c.fillStyle = '#e53935'; c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fill();
    }

    /* ================= 3D (THREE.JS) ================= */
    if (!window.THREE) { toast('Không tải được thư viện 3D.'); showWelcome(); applyHud(); return; }
    var appEl = $('app') || document.body;
    function applySRGB(tex) { if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; else if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding; }

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isTouch;
    if (!isTouch) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    appEl.appendChild(renderer.domElement);

    var maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;

    var scene = new THREE.Scene(); scene.background = new THREE.Color(0x82c4f8); scene.fog = new THREE.Fog(0x9cd2fa, 55, 290);
    var camera = new THREE.PerspectiveCamera(52, 1, 0.5, 600);
    var ambient = new THREE.AmbientLight(0xffffff, 0.78); scene.add(ambient);
    var sun = new THREE.DirectionalLight(0xfff4d6, 0.95); sun.castShadow = !isTouch; sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 180; sun.shadow.bias = -0.0005;
    scene.add(sun); scene.add(sun.target);
    var torch = new THREE.SpotLight(0xfff2cc, 0, 45, 0.55, 0.5, 1); scene.add(torch); scene.add(torch.target);
    var sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false })); scene.add(sunDisc);
    sunDisc.scale.setScalar(3);
    var skyDay = new THREE.Color(0x82c4f8), skyNight = new THREE.Color(0x0b1430);

    function M(color, o) { var p = { color: color, roughness: 0.78, metalness: 0.04 }; if (o) for (var k in o) p[k] = o[k]; return new THREE.MeshStandardMaterial(p); }
    function cTex(w, h, fn, rep) {
      var cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; fn(cvs.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(cvs); applySRGB(t);
      t.anisotropy = maxAniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
      return t;
    }
    function addMesh(geo, mat, x, y, z, shadow) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow !== false) { m.castShadow = !isTouch; m.receiveShadow = true; } scene.add(m); return m; }
    function labelSprite(text, size, color) {
      var t = cTex(1024, 256, function (c, w, h) {
        c.clearRect(0, 0, w, h);
        c.font = 'bold ' + ((size || 52) * 2) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 14; c.strokeStyle = 'rgba(0,0,0,.72)'; c.strokeText(text, w / 2, h / 2);
        c.fillStyle = color || '#fff'; c.fillText(text, w / 2, h / 2);
      });
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(4, 1, 1); return s;
    }

    // Nền & sân trường
    var gW = W * S, gH = H * S;
    var ground = addMesh(new THREE.PlaneGeometry(gW + 240, gH + 240), M(0x5fa044), gW / 2, 0, gH / 2, false); ground.rotation.x = -Math.PI / 2;
    var tile = cTex(128, 128, function (c) { c.fillStyle = '#e8cda8'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#d4b387'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); }, [W / 60, 870 / 60]);
    var plaza = addMesh(new THREE.PlaneGeometry(gW, 870 * S), M(0xffffff, { map: tile }), gW / 2, 0.02, (340 + 435) * S, false); plaza.rotation.x = -Math.PI / 2;
    var walkTex = cTex(128, 128, function (c) { c.fillStyle = '#d6d2c9'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#bbb5aa'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); }, [W / 50, 140 / 50]);
/* ================= ĐƯỜNG & VỈA HÈ TRƯỚC CỔNG TRƯỜNG ================= */
    var sidewalk = addMesh(new THREE.PlaneGeometry(gW, 140 * S), M(0xffffff, { map: walkTex }), gW / 2, 0.03, 1370 * S, false);
    sidewalk.rotation.x = -Math.PI / 2;
    var gway = addMesh(new THREE.PlaneGeometry(480 * S, 90 * S), M(0xe8cda8), 1000 * S, 0.025, 1255 * S, false);
    gway.rotation.x = -Math.PI / 2;

    // Vỉa hè đối diện bên kia đường
    var oppWalk = addMesh(new THREE.PlaneGeometry(gW, 110 * S), M(0xffffff, { map: walkTex }), gW / 2, 0.03, 1675 * S, false);
    oppWalk.rotation.x = -Math.PI / 2;

    // Mặt đường nhựa có hạt & vạch kẻ
    var roadTex = cTex(512, 256, function (c, w, h) {
      c.fillStyle = '#3f444a';
      c.fillRect(0, 0, w, h);
      // Tạo hạt nhựa đường
      for (var i = 0; i < 1600; i++) {
        c.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      // Vạch trắng liền ở 2 mép đường
      c.fillStyle = 'rgba(245,245,245,0.85)';
      c.fillRect(0, 10, w, 6);
      c.fillRect(0, h - 16, w, 6);
      // Vạch đứt nét ở tim đường
      c.fillRect(0, h / 2 - 4, w * 0.45, 8);
      c.fillRect(w * 0.55, h / 2 - 4, w * 0.45, 8);
    }, [10, 1]);

    var road = addMesh(new THREE.PlaneGeometry(gW, 180 * S), M(0xffffff, { map: roadTex, roughness: 0.92 }), gW / 2, 0.035, 1530 * S, false);
    road.rotation.x = -Math.PI / 2;

    // Vạch qua đường (zebra crossing) trước cổng trường
    var zebraMat = M(0xf5f5f5, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    for (var zi = 0; zi < 7; zi++) {
      var stripe = addMesh(new THREE.PlaneGeometry(4.2, 0.42), zebraMat, 1000 * S, 0.042, (1458 + zi * 24) * S, false);
      stripe.rotation.x = -Math.PI / 2;
    }

    // Gờ giảm tốc màu vàng 2 bên vạch qua đường
    var bumpMat = M(0xfbc02d, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    [820, 845, 1155, 1180].forEach(function (bx) {
      var bump = addMesh(new THREE.PlaneGeometry(0.45, 172 * S), bumpMat, bx * S, 0.042, 1530 * S, false);
      bump.rotation.x = -Math.PI / 2;
    });

    // Bó vỉa (lề đường) sơn xen kẽ trắng - đen
    var curbTex = cTex(128, 32, function (c, w, h) {
      c.fillStyle = '#f0f0f0'; c.fillRect(0, 0, w / 2, h);
      c.fillStyle = '#2d3136'; c.fillRect(w / 2, 0, w / 2, h);
    }, [32, 1]);
    var curbMat = M(0xffffff, { map: curbTex });
    addMesh(new THREE.BoxGeometry(gW, 0.14, 0.35), curbMat, gW / 2, 0.07, 1440 * S, false);
    addMesh(new THREE.BoxGeometry(gW, 0.14, 0.35), curbMat, gW / 2, 0.07, 1620 * S, false);

    // Hàng đèn đường dọc vỉa hè
    var streetPoleMat = M(0x455a64, { metalness: 0.6, roughness: 0.4 });
    var lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    [220, 620, 1380, 1780].forEach(function (lx) {
      var px = lx * S, pz = 1432 * S;
      addMesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8), streetPoleMat, px, 2.2, pz);
      var arm = addMesh(new THREE.BoxGeometry(0.1, 0.1, 1.3), streetPoleMat, px, 4.35, pz + 0.6);
      var lamp = addMesh(new THREE.BoxGeometry(0.28, 0.1, 0.45), lampBulbMat, px, 4.28, pz + 1.15, false);
    });

    var signTex = cTex(1024, 420, function (c, w, h) {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1647a8'; c.fillRect(24, 24, w - 48, h - 48);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = 'bold 34px Arial'; c.fillText('SỞ GIÁO DỤC VÀ ĐÀO TẠO HẢI PHÒNG', w / 2, 82);
      c.fillStyle = '#ffd400'; c.font = 'bold 84px Arial'; c.fillText('TRƯỜNG THPT', w / 2, 175); c.fillText('HÙNG VƯƠNG', w / 2, 275);
      c.fillStyle = '#fff'; c.font = '28px Arial'; c.fillText('Thôn Tân Linh, xã Kiến Minh, TP. Hải Phòng', w / 2, 352);
    });

    B.forEach(function (b) {
      if (b.kind === 'hidden') return;
      var w3 = b.w * S, d3 = b.h * S, cx = (b.x + b.w / 2) * S, cz = (b.y + b.h / 2) * S, h3 = b.hh, geo = new THREE.BoxGeometry(w3, h3, d3);
      if (b.kind === 'wall') {
        addMesh(geo, M(0xf5f3ec), cx, h3 / 2, cz);
        addMesh(new THREE.BoxGeometry(w3 + 0.08, 0.35, d3 + 0.08), M(0x9e9e9e), cx, 0.175, cz, false);
        addMesh(new THREE.BoxGeometry(w3 + 0.04, 0.28, d3 + 0.04), M(0xf4c430), cx, 1.75, cz, false);
        addMesh(new THREE.BoxGeometry(w3 + 0.16, 0.16, d3 + 0.16), M(0xdcd8ce), cx, h3 + 0.08, cz, false);
      } else if (b.kind === 'post') {
        addMesh(geo, M(0xffffff), cx, h3 / 2, cz);
        addMesh(new THREE.BoxGeometry(w3 + 0.2, 0.25, d3 + 0.2), M(0xdcd8ce), cx, h3 + 0.125, cz, false);
      } else if (b.kind === 'sign') {
        var white = M(0xffffff), sg = M(0xffffff, { map: signTex });
        addMesh(geo, [white, white, white, white, sg, white], cx, h3 / 2, cz);
      } else if (b.kind === 'desk') {
        addMesh(geo, M(0x7a5230), cx, h3 / 2, cz);
        var dl = labelSprite('SỔ LƯU BÚT', 56, '#ffd166'); dl.position.set(cx, 2.2, cz); dl.scale.set(3.2, 0.8, 1); scene.add(dl);
      }
    });

    /* ================= SÂN BÓNG MINI BÊN KIA ĐƯỜNG ================= */
    (function () {
      // Vị trí sân bóng đối diện cổng trường (bên kia vỉa hè oppWalk z=1675 -> bắt đầu từ z=1760)
      var fx = 550, fz = 1760, fw = 900, fd = 480;
      var x = fx * S, z = fz * S, w = fw * S, d = fd * S;
      var cx = x + w / 2, cz = z + d / 2;

      // Texture mặt cỏ sọc & vạch kẻ trắng
      var pitchTex = cTex(1024, 512, function (c, tw, th) {
        // Nền cỏ sọc xanh đậm - nhạt
        var stripes = 10, sw = tw / stripes;
        for (var i = 0; i < stripes; i++) {
          c.fillStyle = i % 2 === 0 ? '#2e7d32' : '#388e3c';
          c.fillRect(i * sw, 0, sw, th);
        }
        // Vạch kẻ sân màu trắng
        c.strokeStyle = 'rgba(255,255,255,0.92)';
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.lineWidth = 6;
        var pad = 22;
        // Viền ngoài sân
        c.strokeRect(pad, pad, tw - pad * 2, th - pad * 2);
        // Đường giữa sân
        c.beginPath(); c.moveTo(tw / 2, pad); c.lineTo(tw / 2, th - pad); c.stroke();
        // Vòng tròn giữa sân
        c.beginPath(); c.arc(tw / 2, th / 2, 62, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(tw / 2, th / 2, 6, 0, Math.PI * 2); c.fill();
        // Khu vực vòng cấm 2 bên
        var bw = 115, bh = 230;
        c.strokeRect(pad, (th - bh) / 2, bw, bh);
        c.strokeRect(tw - pad - bw, (th - bh) / 2, bw, bh);
        // Chấm phạt đền
        c.beginPath(); c.arc(pad + 82, th / 2, 5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(tw - pad - 82, th / 2, 5, 0, Math.PI * 2); c.fill();
      });

      var pitch = addMesh(
        new THREE.PlaneGeometry(w, d),
        M(0xffffff, { map: pitchTex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
        cx, 0.03, cz, false
      );
      pitch.rotation.x = -Math.PI / 2;

      // 2 khung thành (gôn) + lưới mờ
      var postMat = M(0xffffff, { roughness: 0.4, metalness: 0.2 });
      var netMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
      var gw = 1.6, gh = 2.2, gspan = 5.4; // Chiều sâu, chiều cao, bề ngang khung thành

      [-1, 1].forEach(function (side) {
        var gx = cx + side * (w / 2 - 0.95);
        var backX = gx + side * gw;
        // 2 cột dọc trước
        addMesh(new THREE.CylinderGeometry(0.07, 0.07, gh, 8), postMat, gx, gh / 2, cz - gspan / 2);
        addMesh(new THREE.CylinderGeometry(0.07, 0.07, gh, 8), postMat, gx, gh / 2, cz + gspan / 2);
        // Xà ngang trước
        var bar = addMesh(new THREE.CylinderGeometry(0.07, 0.07, gspan, 8), postMat, gx, gh, cz);
        bar.rotation.x = Math.PI / 2;
        // Lưới sau & 2 bên
        var netBack = addMesh(new THREE.PlaneGeometry(gspan, gh), netMat, backX, gh / 2, cz, false);
        netBack.rotation.y = Math.PI / 2;
        addMesh(new THREE.PlaneGeometry(gw, gh), netMat, (gx + backX) / 2, gh / 2, cz - gspan / 2, false);
        addMesh(new THREE.PlaneGeometry(gw, gh), netMat, (gx + backX) / 2, gh / 2, cz + gspan / 2, false);
        var netTop = addMesh(new THREE.PlaneGeometry(gw, gspan), netMat, (gx + backX) / 2, gh, cz, false);
        netTop.rotation.x = Math.PI / 2;
      });

      // Quả bóng đặt giữa sân
      addMesh(new THREE.SphereGeometry(0.28, 14, 12), M(0xffffff, { roughness: 0.5 }), cx, 0.28, cz);

      // Hàng rào lưới B40 cao quanh 2 cạnh sau và 2 đầu sân
      var fenceMat = new THREE.MeshBasicMaterial({ color: 0x37474f, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
      var fPoleMat = M(0x455a64, { metalness: 0.5, roughness: 0.5 });
      var fh = 3.2;

      // Rào sau sân (xa đường)
      addMesh(new THREE.PlaneGeometry(w, fh), fenceMat, cx, fh / 2, z + d, false);
      // Rào 2 bên trái/phải
      [-1, 1].forEach(function (side) {
        var fxEdge = cx + side * w / 2;
        var fSide = addMesh(new THREE.PlaneGeometry(d, fh), fenceMat, fxEdge, fh / 2, cz, false);
        fSide.rotation.y = Math.PI / 2;
        // 3 cột đèn sân bóng mỗi bên
        [z + 0.5, cz, z + d - 0.5].forEach(function (pz) {
          addMesh(new THREE.CylinderGeometry(0.09, 0.12, fh + 2.6, 8), fPoleMat, fxEdge, (fh + 2.6) / 2, pz);
          addMesh(new THREE.BoxGeometry(0.45, 0.2, 0.65), new THREE.MeshBasicMaterial({ color: 0xfff8e1 }), fxEdge - side * 0.25, fh + 2.6, pz, false);
        });
      });

      // Biển tên sân bóng
      var lb = labelSprite('SÂN BÓNG MINI', 50, '#a5d6a7');
      lb.position.set(cx, 4.4, z + 0.5);
      lb.scale.set(5.2, 1.3, 1);
      scene.add(lb);
    })();

    /* ================= CÂY XANH & GHẾ ĐÁ ================= */
    (function () {
      var barkMat = M(0x6b4423), leafMat = M(0x2e7d32);
      trees.forEach(function (t) {
        var tg = new THREE.Group(); tg.position.set(t[0] * S, 0, t[1] * S);
        var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 14), barkMat); trunk.position.y = 1.6; trunk.castShadow = !isTouch; tg.add(trunk);
        var c1 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 14), leafMat); c1.position.set(0, 3.9, 0); c1.scale.set(1.15, 0.78, 1.15); c1.castShadow = !isTouch; tg.add(c1);
        scene.add(tg);
      });
      var benchMat = M(0xd7ccc8), legMat = M(0x9e9e9e);
      [[540, 960], [1440, 960]].forEach(function (bp) {
        var bg = new THREE.Group(); bg.position.set(bp[0] * S, 0, bp[1] * S);
        var seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.65), benchMat); seat.position.y = 0.52; bg.add(seat);
        var back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 0.12), benchMat); back.position.set(0, 0.85, -0.26); back.rotation.x = -0.15; bg.add(back);
        [-0.8, 0.8].forEach(function (lx) { var leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.58), legMat); leg.position.set(lx, 0.25, 0); bg.add(leg); });
        scene.add(bg);
      });
    })();

    /* ================= NHÀ XE GIÁO VIÊN (SÁT NHÀ CHÍNH & TƯỜNG, MÁI TAM GIÁC + TƯỜNG SAU) ================= */
    (function () {
      var gx = 1566, gz = 52, gw = 384, gd = 300;
      var x = gx * S, z = gz * S, w = gw * S, d = gd * S;
      var cx = x + w / 2, cz = z + d / 2;

      addMesh(new THREE.BoxGeometry(w, 0.12, d), M(0xbdbdbd), cx, 0.06, cz, false);

      var backWallH = 2.6, backWallD = 0.5, backZ = z + backWallD / 2;
      addMesh(new THREE.BoxGeometry(w, backWallH, backWallD), M(0xf5f3ec), cx, backWallH / 2, backZ);
      addMesh(new THREE.BoxGeometry(w, 0.35, backWallD + 0.08), M(0x9e9e9e), cx, 0.175, backZ, false);
      addMesh(new THREE.BoxGeometry(w, 0.28, backWallD + 0.04), M(0xf4c430), cx, 1.75, backZ, false);
      addMesh(new THREE.BoxGeometry(w, 0.16, backWallD + 0.16), M(0xdcd8ce), cx, backWallH + 0.08, backZ, false);
      WALLS_3D.push({ x: gx, y: gz, w: gw, h: Math.round(backWallD / S), z0: 0, z1: backWallH + 0.5 });

      var poleMat = M(0x455a64, { metalness: 0.6, roughness: 0.4 });
      [x + 0.35, cx, x + w - 0.35].forEach(function (px) {
        [z + 0.55, z + d - 0.35].forEach(function (pz) {
          addMesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 10), poleMat, px, 1.6, pz);
        });
      });

      var roofH = 1.6;
      var shape = new THREE.Shape();
      shape.moveTo(-d / 2 - 0.4, 0);
      shape.lineTo(0, roofH);
      shape.lineTo(d / 2 + 0.4, 0);
      shape.closePath();

      var roofGeo = new THREE.ExtrudeGeometry(shape, { depth: w + 0.2, bevelEnabled: false });
      roofGeo.translate(0, 0, -(w + 0.2) / 2);
      roofGeo.rotateY(Math.PI / 2);

      var roofMat = M(0x1e5aa8, { roughness: 0.55, metalness: 0.2 });
      addMesh(roofGeo, roofMat, cx, 3.2, cz);

      var lb = labelSprite('NHÀ XE GIÁO VIÊN', 48, '#ffd54f');
      lb.position.set(cx, 3.2 + roofH + 0.55, z + d + 0.1);
      lb.scale.set(4.5, 1.1, 1);
      scene.add(lb);
    })();

    /* ================= HÀM DỰNG PHÒNG HỌC (ĐÃ FIX Z-FIGHTING) ================= */
    var wallMat = M(0xf5c842);
    var wallInnerMat = M(0xf9e9b6, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    var floorMat = M(0xeee8d5, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    var boardMat = M(0x1b4332), deskMat = M(0xb07d4f), chairMat = M(0x8d5b32), roofMat = M(0x757575), doorFrameMat = M(0x5c3a21);

    function roomSign(name) {
      var t = cTex(512, 160, function (c, w, h) {
        c.fillStyle = '#144499'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffd54f'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
        c.fillStyle = '#ffeb3b'; c.font = 'bold 76px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(name, w / 2, h / 2 + 4);
      });
      return new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshBasicMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2 }));
    }

    function buildClassroomMain(x0, x1, floorIdx, roomName, closeEast) {
      var zBase = floorIdx * FLOOR_H, cx = (x0 + x1) / 2, w = x1 - x0, HH = FLOOR_H - 2.35;
      var doorL = cx - 40, doorR = cx + 40, top = zBase + FLOOR_H - 0.1;
      addMesh(new THREE.BoxGeometry((w - 2) * S, 0.14, 210 * S), floorMat, cx * S, zBase + 0.08, 160 * S, false);
      addMesh(new THREE.BoxGeometry(7.5 * S, FLOOR_H - 0.02, 208 * S), wallInnerMat, (x0 + 0.5) * S, zBase + FLOOR_H / 2, 159 * S);
      WALLS_3D.push({ x: x0 - 4, y: 54, w: 8, h: 216, z0: zBase, z1: top });
      if (closeEast) {
        addMesh(new THREE.BoxGeometry(7.5 * S, FLOOR_H - 0.02, 208 * S), wallInnerMat, (x1 - 0.5) * S, zBase + FLOOR_H / 2, 159 * S);
        WALLS_3D.push({ x: x1 - 4, y: 54, w: 8, h: 216, z0: zBase, z1: top });
      }
      addMesh(new THREE.BoxGeometry((doorL - x0 - 1) * S, FLOOR_H, 8 * S), wallMat, ((x0 + doorL) / 2) * S, zBase + FLOOR_H / 2, 266 * S);
      addMesh(new THREE.BoxGeometry((x1 - doorR - 1) * S, FLOOR_H, 8 * S), wallMat, ((doorR + x1) / 2) * S, zBase + FLOOR_H / 2, 266 * S);
      addMesh(new THREE.BoxGeometry(80 * S, HH, 8 * S), wallMat, cx * S, zBase + 2.35 + HH / 2, 266 * S);
      addMesh(new THREE.BoxGeometry(80 * S, 0.25, 10.5 * S), doorFrameMat, cx * S, zBase + 2.35, 266 * S);
      addMesh(new THREE.BoxGeometry(0.18, 2.35, 10.5 * S), doorFrameMat, doorL * S, zBase + 1.175, 266 * S);
      addMesh(new THREE.BoxGeometry(0.18, 2.35, 10.5 * S), doorFrameMat, doorR * S, zBase + 1.175, 266 * S);
      var rs = roomSign(roomName); rs.position.set(cx * S, zBase + 2.95, 271.2 * S); scene.add(rs);
      WALLS_3D.push({ x: x0, y: 262, w: doorL - x0, h: 8, z0: zBase, z1: top });
      WALLS_3D.push({ x: doorR, y: 262, w: x1 - doorR, h: 8, z0: zBase, z1: top });

      addMesh(new THREE.BoxGeometry(w * 0.55 * S, 1.3, 0.12), boardMat, cx * S, zBase + 1.8, 57 * S, false);
      addMesh(new THREE.BoxGeometry(1.5, 0.76, 0.8), deskMat, cx * S, zBase + 0.44, 102 * S, false);
      addMesh(new THREE.BoxGeometry(0.6, 0.44, 0.5), chairMat, cx * S, zBase + 0.22, 118 * S, false);
      SEATS.push({ x: cx, y: 118, z: zBase, rot: 0, label: 'Ngồi ghế GV (' + roomName + ')' });
      [cx - w * 0.24, cx + w * 0.24].forEach(function (sx) {
        [160, 198, 232].forEach(function (sy) {
          addMesh(new THREE.BoxGeometry(1.6, 0.7, 0.6), deskMat, sx * S, zBase + 0.35, (sy - 14) * S, false);
          addMesh(new THREE.BoxGeometry(1.3, 0.42, 0.38), chairMat, sx * S, zBase + 0.21, sy * S, false);
          SEATS.push({ x: sx, y: sy, z: zBase, rot: Math.PI, label: 'Ngồi học (' + roomName + ')' });
        });
      });
    }

    function buildClassroomLeft(y0, y1, floorIdx, roomName, closeSouth) {
      var zBase = floorIdx * FLOOR_H, cy = (y0 + y1) / 2, h = y1 - y0, HH = FLOOR_H - 2.35, top = zBase + FLOOR_H - 0.1;
      addMesh(new THREE.BoxGeometry(106 * S, 0.14, (h - 2) * S), floorMat, 126 * S, zBase + 0.08, cy * S, false);
      addMesh(new THREE.BoxGeometry(100 * S, FLOOR_H - 0.02, 7.5 * S), wallInnerMat, 125 * S, zBase + FLOOR_H / 2, (y0 + 0.5) * S);
      WALLS_3D.push({ x: 70, y: y0 - 4, w: 110, h: 8, z0: zBase, z1: top });
      if (closeSouth) {
        addMesh(new THREE.BoxGeometry(100 * S, FLOOR_H - 0.02, 7.5 * S), wallInnerMat, 125 * S, zBase + FLOOR_H / 2, (y1 - 0.5) * S);
        WALLS_3D.push({ x: 70, y: y1 - 4, w: 110, h: 8, z0: zBase, z1: top });
      }
      var doorT = cy - 32, doorB = cy + 32;
      addMesh(new THREE.BoxGeometry(8 * S, FLOOR_H, (doorT - y0 - 1) * S), wallMat, 178 * S, zBase + FLOOR_H / 2, ((y0 + doorT) / 2) * S);
      addMesh(new THREE.BoxGeometry(8 * S, FLOOR_H, (y1 - doorB - 1) * S), wallMat, 178 * S, zBase + FLOOR_H / 2, ((doorB + y1) / 2) * S);
      addMesh(new THREE.BoxGeometry(8 * S, HH, 64 * S), wallMat, 178 * S, zBase + 2.35 + HH / 2, cy * S);
      addMesh(new THREE.BoxGeometry(10.5 * S, 0.25, 64 * S), doorFrameMat, 178 * S, zBase + 2.35, cy * S);
      var rs = roomSign(roomName); rs.rotation.y = Math.PI / 2; rs.position.set(183.2 * S, zBase + 2.95, cy * S); scene.add(rs);
      WALLS_3D.push({ x: 174, y: y0, w: 8, h: doorT - y0, z0: zBase, z1: top });
      WALLS_3D.push({ x: 174, y: doorB, w: 8, h: y1 - doorB, z0: zBase, z1: top });
      addMesh(new THREE.BoxGeometry(0.12, 1.3, h * 0.5 * S), boardMat, 86 * S, zBase + 1.8, cy * S, false);
      [cy - 36, cy + 36].forEach(function (sy) {
        addMesh(new THREE.BoxGeometry(0.6, 0.7, 1.5), deskMat, 128 * S, zBase + 0.35, sy * S, false);
        addMesh(new THREE.BoxGeometry(0.38, 0.42, 1.2), chairMat, 144 * S, zBase + 0.21, sy * S, false);
        SEATS.push({ x: 144, y: sy, z: zBase, rot: -Math.PI / 2, label: 'Ngồi học (' + roomName + ')' });
      });
    }

    /* ================= DỰNG 2 CÁNH NHÀ & CẦU THANG Ở GIỮA ================= */
    (function buildSchoolBuildings() {
      var railMat = M(0x546e7a), pillarMat = M(0xdca019), stepMat = M(0x90a4ae);

      addMesh(new THREE.BoxGeometry(1300 * S, 11, 14 * S), wallMat, (250 + 650) * S, 5.5, 45 * S);
      addMesh(new THREE.BoxGeometry(14 * S, 11, 300 * S), wallMat, 1559 * S, 5.5, (40 + 150) * S);
      addMesh(new THREE.BoxGeometry(14 * S, 11, 1170 * S), wallMat, 75 * S, 5.5, (40 + 585) * S);
      addMesh(new THREE.BoxGeometry(180 * S, 11, 14 * S), wallMat, 160 * S, 5.5, 45 * S);

      var leftWingRooms = [['10A1', '10A2'], ['11A1', '11A2'], ['12A1', '12A2']];
      var rightWingRooms = [['10A3', '10B1'], ['11A3', '11B1'], ['12A3', '12B1']];
      var f, i;

      var gf = M(0xe8cda8, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      addMesh(new THREE.BoxGeometry(1370 * S, 0.06, 70 * S), gf, 865 * S, 0.05, 305 * S, false);
      addMesh(new THREE.BoxGeometry(180 * S, 0.06, 214 * S), gf, 900 * S, 0.05, 162 * S, false);

      for (f = 0; f < 3; f++) {
        for (i = 0; i < 2; i++) {
          buildClassroomMain(250 + i * 280, 250 + (i + 1) * 280, f, leftWingRooms[f][i], i === 1);
          buildClassroomMain(990 + i * 280, 990 + (i + 1) * 280, f, rightWingRooms[f][i], false);
        }
      }

      var leftRooms = [
        ['10A4', '10A5', '10A6', '10C6'],
        ['11A4', '11A5', '11A6', '11C6'],
        ['12A4', '12A5', '12A6', '12C6']
      ];
      for (f = 0; f < 3; f++) for (i = 0; i < 4; i++) buildClassroomLeft(340 + i * 215, 340 + (i + 1) * 215, f, leftRooms[f][i], i === 3);

      function addRailingX(x1, x2, yPos, zPos) {
        var len = (x2 - x1) * S, cx = ((x1 + x2) / 2) * S, z = zPos * S;
        addMesh(new THREE.BoxGeometry(len, 0.08, 0.14), railMat, cx, yPos + 0.92, z);
        addMesh(new THREE.BoxGeometry(len, 0.08, 0.1), railMat, cx, yPos + 0.18, z);
        for (var rx = x1 + 16; rx < x2; rx += 32) addMesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), railMat, rx * S, yPos + 0.45, z, false);
      }
      function addRailingZ(z1, z2, yPos, xPos) {
        var len = (z2 - z1) * S, cz = ((z1 + z2) / 2) * S, x = xPos * S;
        addMesh(new THREE.BoxGeometry(0.14, 0.08, len), railMat, x, yPos + 0.92, cz);
        addMesh(new THREE.BoxGeometry(0.1, 0.08, len), railMat, x, yPos + 0.18, cz);
        for (var rz = z1 + 16; rz < z2; rz += 34) addMesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), railMat, x, yPos + 0.45, rz * S, false);
      }

      [3.6, 7.2, 10.8].forEach(function (h, idx) {
        var mat = idx === 2 ? roofMat : floorMat;
        if (idx === 2) {
          addMesh(new THREE.BoxGeometry(1372 * S, 0.3, 308 * S), mat, (180 + 685) * S, h - 0.13, (40 + 153) * S);
          addMesh(new THREE.BoxGeometry(182 * S, 0.3, 870 * S), mat, (70 + 90) * S, h - 0.13, (340 + 435) * S);
        } else {
          addMesh(new THREE.BoxGeometry(1370 * S, 0.24, 70 * S), mat, (180 + 685) * S, h - 0.12, (270 + 35) * S);
          addMesh(new THREE.BoxGeometry(180 * S, 0.24, 70 * S), mat, (810 + 90) * S, h - 0.12, (40 + 35) * S);
          addMesh(new THREE.BoxGeometry(70 * S, 0.24, 870 * S), mat, (180 + 35) * S, h - 0.12, (340 + 435) * S);
          addRailingX(250, 1550, h, 338);
          addRailingZ(340, 1210, h, 248);
          addRailingX(180, 250, h, 272);
          addRailingZ(270, 340, h, 180);
          addRailingX(810, idx === 0 ? 990 : 905, h, 268);
        }
      });

      [250, 530, 810, 990, 1270, 1550].forEach(function (px) {
        addMesh(new THREE.BoxGeometry(0.42, 10.8, 0.42), pillarMat, px * S, 5.4, 338.5 * S);
      });
      for (var pz = 420; pz <= 1210; pz += 158) addMesh(new THREE.BoxGeometry(0.38, 10.8, 0.38), pillarMat, 248.5 * S, 5.4, pz * S);

      var stairLb = labelSprite('CẦU THANG GIỮA', 40, '#ffd54f');
      stairLb.position.set(900 * S, 3.3, 342 * S); stairLb.scale.set(3.2, 0.8, 1); scene.add(stairLb);
      STAIRS.forEach(function (st) {
        var steps = 16, sd = (st.h * S) / steps, sh = (st.z1 - st.z0) / steps, sw = st.w * S;
        for (var i = 0; i < steps; i++) {
          var stepIdx = st.dir < 0 ? (steps - 1 - i) : i, stepTop = st.z0 + (stepIdx + 1) * sh;
          addMesh(new THREE.BoxGeometry(sw, stepTop, sd + 0.02), stepMat, (st.x + st.w / 2) * S, stepTop / 2, st.y * S + (i + 0.5) * sd);
        }
      });

      var roofSignTex = cTex(2048, 220, function (c, w, h) {
        c.fillStyle = '#c62828'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd54f'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#ffeb3b'; c.font = 'bold 74px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('TRƯỜNG TRUNG HỌC PHỔ THÔNG HÙNG VƯƠNG', w / 2, h / 2);
      });
      var roofBoardMat = M(0xffffff, { map: roofSignTex, emissive: 0xffd54f, emissiveMap: roofSignTex, emissiveIntensity: 0.25 });
      addMesh(new THREE.BoxGeometry(38, 1.6, 0.35), [M(0xb71c1c), M(0xb71c1c), M(0xb71c1c), M(0xb71c1c), roofBoardMat, M(0xb71c1c)], 900 * S, 11.8, 340 * S);
    })();

    // Mái che cổng & cổng trượt
    (function () {
      var blue = M(0x164b9b), darkBlue = M(0x10366f), silver = M(0x9aa3a8);
      addMesh(new THREE.BoxGeometry(20, 0.3, 3.2), blue, 40, 5.1, 48.1);
      [30.2, 49.8].forEach(function (x) { addMesh(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 12), silver, x, 2.3, 48.1); });
      addMesh(new THREE.BoxGeometry(14, 1.1, 0.2), darkBlue, 40, 5.9, 49.85);
      var tex = cTex(1400, 180, function (ctx, w, h) { ctx.font = 'bold 105px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText('THPT HÙNG VƯƠNG', w / 2, h / 2); });
      var textMesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 0.95), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
      textMesh.position.set(40, 5.9, 50.0); scene.add(textMesh);
    })();
    var leafTex = cTex(256, 128, function (c, w, h) { c.clearRect(0, 0, w, h); c.fillStyle = '#e9eef0'; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); for (var x = 4; x < w; x += 8) c.fillRect(x - 1.5, 0, 3, h); });
    var gateLeaves = [0, 1].map(function () { var m = new THREE.Mesh(new THREE.PlaneGeometry(240 * S, 2.4), M(0xffffff, { map: leafTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); m.position.set(0, 1.3, 1256 * S); scene.add(m); return m; });
    var gateLamps = [];
    function makeSwitch(x, y) { addMesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), M(0x455a64), x * S, 0.55, y * S); var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe53935 })); lamp.position.set(x * S, 1.25, y * S); scene.add(lamp); gateLamps.push(lamp); }
    makeSwitch(800, 1200); makeSwitch(1210, 1312);

    // Quán bánh mì (Nâng cấp xe đẩy chi tiết & ghế nhựa)
    var stallLight = null;
    (function () {
      var g = new THREE.Group();
      g.position.set(500 * S, 0, 1360 * S);
      scene.add(g);

      var inox = M(0xcfd8dc, { metalness: 0.65, roughness: 0.25 });
      var red = M(0xd32f2f, { roughness: 0.55 });
      var yellow = M(0xfbc02d, { roughness: 0.5 });
      var dark = M(0x263238, { roughness: 0.7 });
      var glass = new THREE.MeshStandardMaterial({
        color: 0xe0f7fa, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1
      });

      // 4 bánh xe đẩy
      [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach(function (wp) {
        var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 14), dark);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wp[0], 0.18, wp[1]);
        g.add(wh);
        var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), inox);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wp[0], 0.18, wp[1]);
        g.add(hub);
      });

      // Thân xe inox + viền trang trí đỏ/vàng
      var body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.2), inox);
      body.position.y = 0.68; body.castShadow = !isTouch; body.receiveShadow = true; g.add(body);
      var bandRed = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.36, 1.24), red);
      bandRed.position.y = 0.58; g.add(bandRed);
      var bandYel = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.1, 1.26), yellow);
      bandYel.position.y = 0.82; g.add(bandYel);

      // Mặt bàn quầy nhô nhẹ
      var counter = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 1.36), inox);
      counter.position.y = 1.12; g.add(counter);

      // Tay đẩy xe bên hông phải
      var handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), inox);
      handleBar.rotation.x = Math.PI / 2; handleBar.position.set(1.58, 1.05, 0); g.add(handleBar);
      [-0.4, 0.4].forEach(function (hz) {
        var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), inox);
        arm.rotation.z = Math.PI / 2; arm.position.set(1.46, 1.05, hz); g.add(arm);
      });

      // Khung tủ kính trưng bày bên trái
      var caseW = 1.6, caseH = 0.68, caseD = 0.95;
      var caseGlass = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD), glass);
      caseGlass.position.set(-0.5, 1.16 + caseH / 2, 0.05); g.add(caseGlass);
      [[-0.5 - caseW / 2, -caseD / 2], [-0.5 + caseW / 2, -caseD / 2], [-0.5 - caseW / 2, caseD / 2], [-0.5 + caseW / 2, caseD / 2]].forEach(function (cp) {
        var frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, caseH, 0.05), inox);
        frame.position.set(cp[0], 1.16 + caseH / 2, cp[1] + 0.05); g.add(frame);
      });

      // Ổ bánh mì bên trong tủ kính
      var breadMat = M(0xd99142, { roughness: 0.85 });
      for (var bi = 0; bi < 4; bi++) {
        var bread = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), breadMat);
        bread.scale.set(1.6, 0.65, 0.75);
        bread.position.set(-1.0 + bi * 0.32, 1.24, 0.12);
        bread.rotation.y = (bi % 2 ? 0.15 : -0.1);
        g.add(bread);
      }

      // Khay & chai tương ớt / nước ngọt bên phải quầy
      var bottleRed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 10), red);
      bottleRed.position.set(0.65, 1.3, 0.2); g.add(bottleRed);
      var bottleYel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), yellow);
      bottleYel.position.set(0.85, 1.28, 0.22); g.add(bottleYel);
      var jug = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), M(0x0288d1, { roughness: 0.4 }));
      jug.position.set(1.12, 1.37, -0.05); g.add(jug);

      // 4 cột chống mái che
      [[-1.32, -0.52], [1.32, -0.52], [-1.32, 0.52], [1.32, 0.52]].forEach(function (pp) {
        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 8), inox);
        pole.position.set(pp[0], 1.12 + 0.725, pp[1]); g.add(pole);
      });

      // Mái bạt sọc đỏ - trắng dốc nhẹ
      var awningTex = cTex(512, 128, function (c, w, h) {
        for (var i = 0; i < 8; i++) {
          c.fillStyle = i % 2 === 0 ? '#d32f2f' : '#ffffff';
          c.fillRect(i * (w / 8), 0, w / 8, h);
        }
      });
      var awning = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 1.75), M(0xffffff, { map: awningTex, roughness: 0.7 }));
      awning.position.set(0, 2.58, 0.06);
      awning.rotation.x = 0.1;
      awning.castShadow = !isTouch;
      g.add(awning);

      // Biển hiệu treo trước mái che
      var boardTex = cTex(512, 128, function (c, w, h) {
        c.fillStyle = '#b71c1c'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffeb3b'; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#ffeb3b'; c.font = 'bold 52px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('Đồ ăn cổng trường', w / 2, h / 2 + 2);
      });
      var board = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.52, 0.08), [
        red, red, red, red, M(0xffffff, { map: boardTex }), red
      ]);
      board.position.set(0, 2.86, 0.65);
      g.add(board);

      // Bóng đèn vàng treo dưới mái + ánh sáng buổi tối
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe082 }));
      bulb.position.set(0, 2.38, 0.35); g.add(bulb);
      stallLight = new THREE.PointLight(0xffd27a, 0, 14, 2);
      stallLight.position.set(0, 2.3, 0.9);
      g.add(stallLight);

      // Bộ bàn ghế nhựa lùn ngồi ăn vặt cạnh xe
      var stoolBlue = M(0x1565c0, { roughness: 0.5 }), stoolRed = M(0xc62828, { roughness: 0.5 });
      var tbl = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.6), stoolBlue);
      tbl.position.set(-2.35, 0.5, 0.25); g.add(tbl);
      [[-2.68, 0.04], [-2.02, 0.04], [-2.68, 0.46], [-2.02, 0.46]].forEach(function (lp) {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), stoolBlue);
        leg.position.set(lp[0], 0.25, lp[1]); g.add(leg);
      });
      [[-2.95, 0.25], [-1.75, 0.25]].forEach(function (sp) {
        var st = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), stoolRed);
        st.position.set(sp[0], 0.15, sp[1]); g.add(st);
      });
    })();
    var flagGeo = new THREE.PlaneGeometry(2, 1.3, 14, 1);
    (function () {
      var fx = 1000 * S, fz = 620 * S;
      addMesh(new THREE.CylinderGeometry(0.06, 0.1, 8, 12), M(0xdcdcdc, { metalness: 0.5, roughness: 0.3 }), fx, 4, fz);
      addMesh(new THREE.CylinderGeometry(0.42, 0.52, 0.35, 16), M(0x888888), fx, 0.18, fz);
      var ft = cTex(256, 170, function (c, w, h) { c.fillStyle = '#da251d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; c.font = '130px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', w / 2, h / 2 + 6); });
      var flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide }));
      flagMesh.position.set(fx + 1.05, 7.1, fz); scene.add(flagMesh);
    })();

    /* ================= NHÂN VẬT 3D ================= */
    function makeChar(o) {
      var fem = o.gender === 'female', teacher = o.role === 'teacher', win = o.season === 'winter', vend = o.role === 'vendor';
      var pantsC = vend ? 0x3b3b3b : teacher ? (fem ? 0xf5f5f5 : 0x22262e) : 0x1f242d;
      var topC = vend ? 0xe07a8a : teacher ? (fem ? (o.aoDai || '#e85d88') : (win ? 0x3c414d : 0xffffff)) : (win ? 0x27407a : 0xffffff);
      var g = new THREE.Group();
      var skin = M(0xf8d5b5, { roughness: 0.55 });
      var hair = M(0x231811, { roughness: 0.85 });
      var top = M(topC, { roughness: 0.65 });
      var pants = M(pantsC, { roughness: 0.7 });
      var shoe = M(0x1a1a1a, { roughness: 0.5 });

      function limb(rT, rB, len, mat, x, y, z) {
        var piv = new THREE.Group(); piv.position.set(x, y, z);
        var jnt = new THREE.Mesh(new THREE.SphereGeometry(rT * 1.02, 12, 12), mat); piv.add(jnt);
        var m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, len, 14), mat);
        m.position.y = -len / 2; piv.add(m); g.add(piv); return piv;
      }

      var legL = limb(0.1, 0.08, 0.76, pants, -0.125, 0.8, 0);
      var legR = limb(0.1, 0.08, 0.76, pants, 0.125, 0.8, 0);
      [legL, legR].forEach(function (l) {
        var s = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), shoe);
        s.scale.set(1, 0.62, 1.45); s.position.set(0, -0.76, 0.045); l.add(s);
      });

      var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, (teacher && fem) ? 1.15 : 0.72, 20), top);
      torso.scale.set(1.18, 1, 0.76); torso.position.y = (teacher && fem) ? 1.02 : 1.2; g.add(torso);
      if (teacher && !win && !fem) {
        var tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.02), M(0xb5322a));
        tie.position.set(0, 1.22, 0.165); g.add(tie);
      }

      var armL = limb(0.072, 0.058, 0.56, top, -0.285, 1.48, 0);
      var armR = limb(0.072, 0.058, 0.56, top, 0.285, 1.48, 0);
      [armL, armR].forEach(function (a) {
        var hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skin);
        hand.position.y = -0.58; a.add(hand);
      });

      var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.14, 12), skin);
      neck.position.y = 1.61; g.add(neck);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 22), skin);
      head.position.y = 1.88; head.scale.set(0.98, 1.0, 0.96); g.add(head);

      [-0.23, 0.23].forEach(function (ex) {
        var ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skin);
        ear.position.set(ex, 1.87, -0.01); ear.scale.set(0.55, 1.0, 0.8); g.add(ear);
      });

      var blushMat = new THREE.MeshBasicMaterial({ color: 0xf4a09a, transparent: true, opacity: 0.45 });
      [-0.125, 0.125].forEach(function (bx) {
        var blush = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), blushMat);
        blush.scale.set(1.2, 0.65, 0.3); blush.position.set(bx, 1.82, 0.21); g.add(blush);
      });

      var eyeBlack = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
      var eyeShine = new THREE.MeshBasicMaterial({ color: 0xffffff });
      [-0.078, 0.078].forEach(function (ex) {
        var eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), eyeBlack);
        eye.position.set(ex, 1.89, 0.22); g.add(eye);
        var shine = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), eyeShine);
        shine.position.set(ex + 0.009, 1.9, 0.244); g.add(shine);
        var brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.011, 0.015), hair);
        brow.position.set(ex, 1.94, 0.232); brow.rotation.z = ex < 0 ? 0.08 : -0.08; g.add(brow);
      });

      var nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), M(0xecb992));
      nose.position.set(0, 1.845, 0.242); g.add(nose);
      var mouth = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 14, Math.PI), M(0xb84c42));
      mouth.rotation.x = Math.PI; mouth.position.set(0, 1.805, 0.222); g.add(mouth);

      var hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair);
      hairTop.position.set(0, 1.93, -0.045); g.add(hairTop);
      var hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.252, 20, 16), hair);
      hairBack.position.set(0, 1.89, -0.04); hairBack.scale.set(0.98, 0.96, 0.9); g.add(hairBack);
      if (fem) {
        var longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.54, 16), hair);
        longHair.position.set(0, 1.65, -0.17); longHair.scale.set(1.1, 1, 0.55); g.add(longHair);
      }
      if (vend) {
        var hat = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.28, 22), M(0xe8d28b));
        hat.position.set(0, 2.25, 0); g.add(hat);
      }
      g.userData = { legL: legL, legR: legR, armL: armL, armR: armR };
      scene.add(g); return g;
    }

    function setLabel(g, text) { if (g.userData.lab) { g.remove(g.userData.lab); } var s = labelSprite(text, 44, '#fff'); s.position.set(0, 2.65, 0); s.scale.set(2.8, 0.7, 1); g.add(s); g.userData.lab = s; g.userData.labText = text; }
    function animChar(g, step, moving, em, et, jy, sitting) {
      var u = g.userData, y = jy || 0;
      if (sitting) { u.legL.rotation.x = -1.45; u.legR.rotation.x = -1.45; u.armL.rotation.x = -0.35; u.armR.rotation.x = -0.35; g.position.y = y - 0.28; return; }
      var a = moving ? Math.sin(step) * 0.72 : 0; y += moving ? Math.abs(Math.sin(step)) * 0.05 : 0;
      u.legL.rotation.x = a; u.legR.rotation.x = -a; u.armL.rotation.x = -a * 0.72; u.armR.rotation.x = a * 0.72; u.armL.rotation.z = 0; u.armR.rotation.z = 0;
      if (em && !moving) {
        if (em === 'wave') { u.armR.rotation.x = 0; u.armR.rotation.z = 2.5 + Math.sin(et * 12) * 0.35; }
        else if (em === 'clap') { u.armL.rotation.x = u.armR.rotation.x = -1.35; var c = 0.45 * (0.5 + 0.5 * Math.sin(et * 14)); u.armL.rotation.z = c; u.armR.rotation.z = -c; }
        else if (em === 'dance') { var w = Math.sin(et * 8); u.armL.rotation.x = u.armR.rotation.x = 0; u.armL.rotation.z = -(1.9 + w * 0.4); u.armR.rotation.z = 1.9 - w * 0.4; u.legL.rotation.x = w * 0.45; u.legR.rotation.x = -w * 0.45; y += Math.abs(w) * 0.16; }
      }
      g.position.y = y;
    }
    function rebuildPlayer() { if (playerObj) scene.remove(playerObj); playerObj = makeChar(P); setLabel(playerObj, P.name); }
    rebuildPlayer(); NP.forEach(function (n) { n.obj = makeChar(n); setLabel(n.obj, n.n); });

    // Lưu bút 3D
    var glowTex = cTex(128, 128, function (c, w, h) { var g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,229,138,1)'); g.addColorStop(1, 'rgba(255,229,138,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    items.forEach(function (it) {
      var g = new THREE.Group(); g.position.set(it.x * S, 1.2, it.y * S);
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.14), M(0xb5453a, { emissive: 0x552010 })));
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); glow.scale.set(3, 3, 1); g.add(glow);
      scene.add(g); it.obj = g;
    });

    /* ================= CAMERA, UPDATE & RENDER ================= */
    var cam = { yaw: 0, pitch: 0.36, dist: 7.2 }, ptrs = {}, pinch0 = 0, el = renderer.domElement;
    el.addEventListener('pointerdown', function (e) { ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (x) {} var ks = Object.keys(ptrs); if (ks.length === 2) pinch0 = Math.hypot(ptrs[ks[0]].x - ptrs[ks[1]].x, ptrs[ks[0]].y - ptrs[ks[1]].y); });
    el.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p) return; var ks = Object.keys(ptrs);
      if (ks.length === 1) { cam.yaw += (e.clientX - p.x) * 0.006; cam.pitch = Math.max(0.05, Math.min(1.2, cam.pitch + (e.clientY - p.y) * 0.004)); }
      p.x = e.clientX; p.y = e.clientY;
      if (ks.length === 2) { var d = Math.hypot(ptrs[ks[0]].x - ptrs[ks[1]].x, ptrs[ks[0]].y - ptrs[ks[1]].y); cam.dist = Math.max(3.5, Math.min(18, cam.dist * (pinch0 / (d || 1)))); pinch0 = d; }
    });
    function pEnd(e) { delete ptrs[e.pointerId]; } el.addEventListener('pointerup', pEnd); el.addEventListener('pointercancel', pEnd);
    el.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = Math.max(3.5, Math.min(18, cam.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
    function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } addEventListener('resize', resize); resize();

    function collect(it, i) { it.got = true; got.push(i); sv('hv_progress', { got: got, t: Math.round(elapsed) }); updBoard(); applyHud(); toast('📖 ' + it.msg + '  (' + got.length + '/' + TOTAL + ')'); }
    function update(dt) {
      var ax = 0, ay = 0; if (keys.arrowleft || keys.a) ax -= 1; if (keys.arrowright || keys.d) ax += 1; if (keys.arrowup || keys.w) ay -= 1; if (keys.arrowdown || keys.s) ay += 1;
      ax += joy.x; ay += joy.y; var m = Math.hypot(ax, ay); if (m > 1) { ax /= m; ay /= m; }
      if (m > 0.1 && player.sitting) { player.sitting = false; player.jy = 0; player.jv = 0; }
      if (!player.sitting) {
        var run = keys.shift || runHold, sp2 = run ? 270 : 180;
        var fx = Math.sin(cam.yaw), fy = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), ry = Math.sin(cam.yaw);
        var vx = rx * ax + fx * (-ay), vy = ry * ax + fy * (-ay), mx = vx * sp2 * dt, my = vy * sp2 * dt;
        player.moving = m > 0.05; if (player.moving) emote = null; else if (emote) { emote.t += dt; if (emote.t > 4) emote = null; }
        if (player.jy > 0) { player.jv -= 24 * dt; player.jy += player.jv * dt; if (player.jy <= 0) { player.jy = 0; player.jv = 0; } }
        if (player.moving) { player.step += dt * (run ? 14 : 10); player.head = Math.atan2(vx, vy); }
        if (!blocked(player.x + mx, player.y, 13, player.z)) player.x += mx;
        if (!blocked(player.x, player.y + my, 13, player.z)) player.y += my;
        player.z = getGroundZ(player.x, player.y, player.z); pushOutGate(player, 13);
      }
      elapsed += dt;
      if (player.z < 1.5) { for (var i = 0; i < items.length; i++) { var it = items[i]; if (!it.got && Math.hypot(player.x - it.x, player.y - it.y) < 30) collect(it, i); } }
      NP.forEach(function (n) {
        n.wt -= dt; n.moving = false; if (n.still) return;
        if (n.wt <= 0) {
          n.tx = n.hx + (Math.random() - 0.5) * 140; n.ty = n.hy + (Math.random() - 0.5) * 100; n.wt = 2 + Math.random() * 4;
          if (n.box) { n.tx = Math.max(n.box[0], Math.min(n.box[2], n.tx)); n.ty = Math.max(n.box[1], Math.min(n.box[3], n.ty)); }
        }
        var dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
        if (d > 4 && Math.hypot(player.x - n.x, player.y - n.y) > 40) { var sx = dx / d * 40 * dt, sy = dy / d * 40 * dt; if (!blocked(n.x + sx, n.y, 12, 0)) n.x += sx; else n.wt = 0; if (!blocked(n.x, n.y + sy, 12, 0)) n.y += sy; n.step += dt * 8; n.head = Math.atan2(dx, dy); n.moving = true; }
      });
      cand = findCand(); if ($('prompt')) $('prompt').hidden = !cand; if (cand && $('promptText')) $('promptText').textContent = cand.t;
    }

    function lerpAngle(a, b, t) { var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
    var lastLight = 0;
    function updLighting() {
      var v = vnTime(), dl = daylight(v.f);
      ambient.intensity = 0.35 + 0.45 * dl; sun.intensity = 0.08 + 0.95 * dl;
      var ang = Math.max(0, Math.min(1, (v.f - 6) / 12)) * Math.PI;
      sun.userData.dir = new THREE.Vector3(-Math.cos(ang) * 40, Math.sin(ang) * 50 + 8, 22);
      if (stallLight) stallLight.intensity = (1 - dl) * 1.4; scene.userData.dl = dl;
      scene.background.copy(skyDay).lerp(skyNight, 1 - dl); scene.fog.color.copy(scene.background);
      sunDisc.visible = dl > 0.05;
    }

    function render(now, dt) {
      var s = now / 1000, px = player.x * S, pz = player.y * S;
      var gd = gate.target - gate.open; if (gd) gate.open += Math.max(-dt * 0.45, Math.min(dt * 0.45, gd));
      gateLeaves[0].position.x = (760 - 240 * gate.open + 120) * S; gateLeaves[1].position.x = (1000 + 240 * gate.open + 120) * S;
      gateLamps.forEach(function (l) { l.material.color.setHex(gate.target ? 0x2ecc71 : 0xe53935); });
      if (!playing) cam.yaw += dt * 0.12;
      if (now - lastLight > 1000 || !sun.userData.dir) { updLighting(); lastLight = now; }

      playerObj.position.x = px; playerObj.position.z = pz; playerObj.rotation.y = lerpAngle(playerObj.rotation.y, player.head, Math.min(1, dt * 12));
      animChar(playerObj, player.step, player.moving && playing, emote ? emote.k : null, emote ? emote.t : 0, player.z + player.jy, player.sitting);
      NP.forEach(function (n) { n.obj.position.x = n.x * S; n.obj.position.z = n.y * S; n.obj.rotation.y = lerpAngle(n.obj.rotation.y, n.head, Math.min(1, dt * 8)); animChar(n.obj, n.step, n.moving, null, 0, 0, false); });
      items.forEach(function (it) { it.obj.visible = !it.got; it.obj.position.y = 1.2 + Math.sin(s * 3 + it.ph) * 0.12; it.obj.rotation.y = s * 1.6 + it.ph; });

      var pos = flagGeo.attributes.position; for (var i = 0; i < pos.count; i++) { var x = pos.getX(i); pos.setZ(i, Math.sin(x * 3 - s * 4) * 0.14 * (x + 1) / 2); } pos.needsUpdate = true;
      var d = sun.userData.dir; sun.position.set(px + d.x, d.y, pz + d.z); sun.target.position.set(px, player.z, pz);
      sunDisc.position.set(px + d.x * 4, d.y * 4, pz + d.z * 4);
      var onTorch = light && scene.userData.dl < 0.6; torch.intensity = onTorch ? 2.6 : 0; torch.position.set(px, player.z + 2.4, pz); torch.target.position.set(px + Math.sin(player.head) * 8, player.z + 0.5, pz + Math.cos(player.head) * 8);

      var tx = px, ty = player.z + 1.5, tz = pz, cp = Math.cos(cam.pitch), spch = Math.sin(cam.pitch);
      var wx = tx - Math.sin(cam.yaw) * cam.dist * cp, wy = Math.max(player.z + 0.5, ty + cam.dist * spch), wz = tz + Math.cos(cam.yaw) * cam.dist * cp;
      var inBld = (player.y < 340 && player.x > 70 && player.x < 1560) || (player.x < 250 && player.y >= 340 && player.y < 1210);
      if (inBld) wy = Math.min(wy, (Math.round(player.z / FLOOR_H) + 1) * FLOOR_H - 0.45);
      camera.position.x += (wx - camera.position.x) * Math.min(1, dt * 10); camera.position.y += (wy - camera.position.y) * Math.min(1, dt * 10); camera.position.z += (wz - camera.position.z) * Math.min(1, dt * 10);
      camera.lookAt(tx, ty, tz);
      renderer.render(scene, camera); drawMini();
    }

    var last = performance.now();
    function loop(now) { var dt = Math.min(0.05, (now - last) / 1000); last = now; if (playing && !overlayOpen()) update(dt); else player.moving = false; render(now, dt); requestAnimationFrame(loop); }
    applyHud(); showWelcome(); renderGb(); fillYears($('pfYear'), 'student', null); fillYears($('clsYear'), 'student', null);
    if ($('minimap')) $('minimap').hidden = false; camera.position.set(SPAWN.x * S, 4, SPAWN.y * S + 8); requestAnimationFrame(loop);
    setInterval(function () { if (playing) sv('hv_progress', { got: got, t: Math.round(elapsed) }); }, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
