/* ============================================================
   PEACE VOUCHER — 선물용 권리증
   단일 파일 · 서버 0원 · 외부 리소스 0개
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 오류 수집(검증용) ---------- */
  window.__pvErrors = [];
  window.addEventListener('error', function (e) {
    window.__pvErrors.push(String((e && e.message) || e));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__pvErrors.push('unhandledrejection: ' + String(e.reason));
  });

  /* ---------- 데이터 ---------- */
  var TYPES = {
    reconcile: {
      key: 'reconcile', emoji: '🤝',
      name: '화해 1회 무조건 통과권',
      short: '화해 통과권',
      sub: '이유 불문 · 즉시 효력 발생',
      kicker: 'RECONCILIATION PASS',
      msg: '어제는 미안했어. 이 권리증 한 장으로 한 번만 봐줘!',
      bg: 'linear-gradient(160deg,#FDF3E1,#F5E2C2)',
      chip: '#FFF7E8', ink: '#7E1330', muted: '#A5776F'
    },
    rest: {
      key: 'rest', emoji: '🛋️',
      name: '아무것도 안 해도 되는 날 면제권',
      short: '아무것도 안 하는 날',
      sub: '오늘 하루, 아무것도 안 해도 괜찮아요',
      kicker: 'DAY OFF COUPON',
      msg: '오늘은 아무것도 안 해도 돼. 그냥 푹 쉬어. 내가 다 할게.',
      bg: 'linear-gradient(160deg,#F3F8F1,#DFEBE1)',
      chip: '#F7FBF5', ink: '#1B3A32', muted: '#7C948A'
    },
    freedom: {
      key: 'freedom', emoji: '🌿',
      name: '주말 3시간 혼자만의 자유권',
      short: '3시간 자유권',
      sub: '3시간 · 간섭 없음 · 완전 자유',
      kicker: 'THREE HOURS OF FREEDOM',
      msg: '토요일 3시간은 온전히 네 거야. 아이도 집안일도 내가 볼게.',
      bg: 'linear-gradient(160deg,#F8F4FD,#EAE0F5)',
      chip: '#FAF6FE', ink: '#3A2A56', muted: '#8B7BA8'
    },
    chores: {
      key: 'chores', emoji: '🧼',
      name: '집안일·설거지 긴급 대타권',
      short: '집안일 대타권',
      sub: '말없이 대신 해 드립니다',
      kicker: 'EMERGENCY STAND-IN',
      msg: '오늘 설거지는 내가 한다. 말 없이, 불평 없이, 깨끗하게.',
      bg: 'linear-gradient(160deg,#FFFAEA,#FAE5BC)',
      chip: '#FFFCF2', ink: '#5A3B1F', muted: '#A98A63'
    },
    side: {
      key: 'side', emoji: '🫶',
      name: '무조건 내 편 들어주기 1회권',
      short: '내 편 들어주기',
      sub: '판단 보류 · 100% 내 편',
      kicker: 'ON MY SIDE',
      msg: '누가 뭐래도 내 편은 너야. 판단은 잠시 내려놓을게.',
      bg: 'linear-gradient(160deg,#F0F8FE,#DAE9FA)',
      chip: '#F4FAFF', ink: '#173A55', muted: '#7895AC'
    }
  };
  var TYPE_ORDER = ['reconcile', 'rest', 'freedom', 'chores', 'side'];

  var GIFTS = [
    { key: 'americano', label: '스타벅스 아메리카노', emoji: '☕', value: '기프티콘 1매' },
    { key: 'chicken', label: '치킨 + 케이크', emoji: '🍗', value: '배달 1회' },
    { key: 'dishes', label: '설거지 3일 대타', emoji: '🧽', value: '3일' },
    { key: 'giftcard', label: '백화점 상품권 5만 원', emoji: '💳', value: '5만 원' },
    { key: 'custom', label: '직접 입력', emoji: '✍️', value: '' }
  ];

  var BGMS = [
    { key: 'musicbox', name: '따뜻한 오르골', emoji: '🎼' },
    { key: 'fanfare', name: '밝은 팡파르', emoji: '🎺' },
    { key: 'piano', name: '잔잔한 피아노', emoji: '🎹' }
  ];

  /* ---------- 상태 ---------- */
  var state = {
    type: 'reconcile',
    giftKey: 'americano',
    giftText: '',
    bgm: 'musicbox',
    to: '',
    from: '',
    msg: ''
  };

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var senderScreen = $('senderScreen');
  var receiverScreen = $('receiverScreen');
  var toastEl = $('toast');
  var modalEl = $('modal');

  /* ---------- 유틸 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function enc(s) {
    try {
      var bytes = new TextEncoder().encode(String(s == null ? '' : s));
      var bin = '';
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return encodeURIComponent(String(s || '')); }
  }
  function dec(s) {
    if (!s) return '';
    try {
      var b = String(s).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      var bin = atob(b);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var out = new TextDecoder().decode(bytes);
      if (out.indexOf('\uFFFD') === -1) return out;
      return out;
    } catch (e) {
      try { return decodeURIComponent(s); } catch (e2) { return ''; }
    }
  }
  function hashStr(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Math.abs(h).toString(36).toUpperCase();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2800);
  }
  function openModal(opt) {
    $('modalEmoji').textContent = opt.emoji || '🎁';
    $('modalTitle').textContent = opt.title || '안내';
    $('modalBody').innerHTML = opt.body || '';
    var acts = $('modalActions');
    acts.innerHTML = '';
    (opt.actions || [{ label: '확인', primary: true }]).forEach(function (a) {
      var el;
      if (a.href) {
        el = document.createElement('a');
        el.href = a.href;
        el.target = '_blank';
        el.rel = 'noopener';
        el.className = 'btn-primary btn-sm';
        el.style.textDecoration = 'none';
        el.style.margin = '0';
        el.textContent = a.label;
      } else {
        el = document.createElement('button');
        el.type = 'button';
        el.className = a.primary ? 'btn-primary btn-sm' : 'btn-ghost';
        el.textContent = a.label;
      }
      el.addEventListener('click', function () {
        closeModal();
        if (typeof a.onClick === 'function') a.onClick();
      });
      acts.appendChild(el);
    });
    modalEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modalEl.classList.add('hidden');
    document.body.style.overflow = '';
  }
  $('modalClose').addEventListener('click', closeModal);
  modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* ============================================================
     Web Audio — 브라우저 내장 멜로디 3종
     ============================================================ */
  var NOTE = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, E6: 1318.51, G6: 1567.98
  };

  var SONGS = {
    musicbox: {
      beat: 0.46, loopDur: 16 * 0.46, wave: 'triangle', gain: 0.16, attack: 0.004,
      notes: [
        [0, 'C5', 0.55], [0.5, 'E5', 0.5], [1, 'G5', 0.6], [1.5, 'E5', 0.45],
        [2, 'B4', 0.55], [2.5, 'D5', 0.5], [3, 'G5', 0.6], [3.5, 'D5', 0.45],
        [4, 'A4', 0.55], [4.5, 'C5', 0.5], [5, 'E5', 0.6], [5.5, 'C5', 0.45],
        [6, 'F4', 0.55], [6.5, 'A4', 0.5], [7, 'C5', 0.6], [7.5, 'A4', 0.45],
        [8, 'C5', 0.55], [8.5, 'E5', 0.5], [9, 'G5', 0.6], [9.5, 'C6', 0.5],
        [10, 'B4', 0.55], [10.5, 'D5', 0.5], [11, 'G5', 0.6], [11.5, 'B5', 0.5],
        [12, 'A4', 0.55], [12.5, 'C5', 0.5], [13, 'E5', 0.6], [13.5, 'A5', 0.5],
        [14, 'F4', 0.55], [14.5, 'A4', 0.5], [15, 'C5', 0.6], [15.5, 'F5', 0.5]
      ],
      bass: [
        [0, 'C3', 1.7], [2, 'G3', 1.7], [4, 'A3', 1.7], [6, 'F3', 1.7],
        [8, 'C3', 1.7], [10, 'G3', 1.7], [12, 'A3', 1.7], [14, 'F3', 1.7]
      ]
    },
    fanfare: {
      beat: 0.30, loopDur: 8 * 0.30, wave: 'sawtooth', gain: 0.11, attack: 0.012, filter: 1900,
      notes: [
        [0, 'G4', 0.28], [0.5, 'C5', 0.28], [1, 'E5', 0.3], [1.5, 'G5', 0.5],
        [2.5, 'E5', 0.25], [3, 'G5', 0.4],
        [4, 'F5', 0.3], [4.5, 'E5', 0.25], [5, 'D5', 0.3], [5.5, 'D5', 0.2],
        [6, 'C5', 0.55], [6.5, 'E5', 0.2], [7, 'G5', 0.45]
      ],
      bass: [
        [0, 'C4', 1.8], [2, 'C4', 0.9], [4, 'F3', 1.8], [6, 'G3', 1.6]
      ]
    },
    piano: {
      beat: 0.62, loopDur: 16 * 0.62, wave: 'sine', gain: 0.13, attack: 0.02, soft: true,
      notes: [
        [0.5, 'E5', 1.4], [2.5, 'D5', 1.4], [4.5, 'C5', 1.4], [6.5, 'B4', 1.6],
        [8.5, 'A4', 1.4], [10.5, 'C5', 1.4], [12.5, 'B4', 1.4], [14.5, 'D5', 1.6]
      ],
      chords: [
        [0, ['C4', 'E4', 'G4'], 3.2],
        [4, ['A3', 'C4', 'E4'], 3.2],
        [8, ['F3', 'A3', 'C4'], 3.2],
        [12, ['G3', 'B3', 'D4'], 3.2]
      ]
    }
  };

  var Audio = {
    ctx: null, master: null, playing: false, type: 'musicbox', timer: null, nextAt: 0,
    init: function () {
      if (this.ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      var comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    },
    tone: function (freq, start, dur, opt) {
      var ctx = this.ctx;
      if (!ctx) return;
      var o = ctx.createOscillator();
      o.type = opt.wave || 'sine';
      o.frequency.value = freq;
      var g = ctx.createGain();
      var peak = opt.gain == null ? 0.15 : opt.gain;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + (opt.attack || 0.01));
      if (opt.soft) {
        g.gain.exponentialRampToValueAtTime(peak * 0.55, start + dur * 0.35);
      }
      g.gain.exponentialRampToValueAtTime(0.00012, start + dur);
      var node = o;
      if (opt.filter) {
        var f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = opt.filter;
        f.Q.value = 0.6;
        o.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(this.master);
      o.start(start);
      o.stop(start + dur + 0.06);
    },
    playCycle: function (def, t0) {
      var b = def.beat;
      def.notes.forEach(function (n) {
        this.tone(NOTE[n[1]], t0 + n[0] * b, n[2] * b + 0.25, {
          wave: def.wave, gain: def.gain, attack: def.attack, filter: def.filter, soft: def.soft
        });
      }, this);
      (def.bass || []).forEach(function (n) {
        this.tone(NOTE[n[1]], t0 + n[0] * b, n[2] * b + 0.3, {
          wave: 'sine', gain: def.gain * 0.55, attack: 0.03
        });
      }, this);
      (def.chords || []).forEach(function (c) {
        c[1].forEach(function (nm, i) {
          this.tone(NOTE[nm], t0 + c[0] * b + i * 0.012, c[2] * b, {
            wave: 'triangle', gain: def.gain * 0.55, attack: 0.04, soft: true
          });
        }, this);
      }, this);
    },
    schedule: function () {
      if (!this.playing) return;
      var def = SONGS[this.type];
      if (!def) return;
      var horizon = this.ctx.currentTime + 1.0;
      var guard = 0;
      while (this.nextAt < horizon && guard < 8) {
        this.playCycle(def, this.nextAt);
        this.nextAt += def.loopDur;
        guard++;
      }
    },
    start: function (type) {
      this.init();
      if (!this.ctx) { toast('이 브라우저에서는 소리를 낼 수 없어요'); return false; }
      if (this.ctx.state === 'suspended') { this.ctx.resume(); }
      this.type = type || this.type;
      this.playing = true;
      var t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(0.9, t + 0.5);
      this.nextAt = t + 0.12;
      clearInterval(this.timer);
      this.schedule();
      this.timer = setInterval(this.schedule.bind(this), 420);
      return true;
    },
    stop: function () {
      if (!this.ctx) return;
      this.playing = false;
      clearInterval(this.timer);
      this.timer = null;
      var t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(0.0001, t + 0.35);
    },
    toggle: function (type) {
      if (this.playing) { this.stop(); return false; }
      return this.start(type);
    },
    chime: function () {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      var t = this.ctx.currentTime + 0.02;
      var seq = [['C5', 0], ['E5', 0.09], ['G5', 0.18], ['C6', 0.27]];
      var self = this;
      var old = this.master.gain.value;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.0001, old), t);
      this.master.gain.linearRampToValueAtTime(0.9, t + 0.05);
      seq.forEach(function (s) {
        self.tone(NOTE[s[0]], t + s[1], 1.5, { wave: 'sine', gain: 0.2, attack: 0.006 });
        self.tone(NOTE[s[0]], t + s[1], 0.9, { wave: 'triangle', gain: 0.08, attack: 0.006 });
      });
      // 도장 소리
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.25);
      if (!this.playing) {
        setTimeout(function () { self.master.gain.setTargetAtTime(0.0001, self.ctx.currentTime, 0.3); }, 1600);
      }
    }
  };

  /* ============================================================
     꽃가루
     ============================================================ */
  function confetti(themeKey) {
    var canvas = $('confetti');
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.display = 'block';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var palettes = {
      reconcile: ['#8C1C3A', '#C9A34E', '#E8C9A0', '#FFF3DC'],
      rest: ['#4E7C64', '#A9C3A2', '#1B3A32', '#F1F7EC'],
      freedom: ['#7A5FAE', '#C9A34E', '#D9CCF0', '#FFF8E6'],
      chores: ['#B5732C', '#D8A24A', '#5A3B1F', '#FFF2D2'],
      side: ['#3C87BC', '#1E4C6E', '#A9D3EE', '#FFFBEF']
    };
    var colors = palettes[themeKey] || palettes.reconcile;

    var parts = [];
    for (var i = 0; i < 140; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 4 + Math.random() * 11;
      parts.push({
        x: W * (0.5 + (Math.random() - 0.5) * 0.24),
        y: H * 0.42 + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 7,
        w: 4 + Math.random() * 7,
        h: 6 + Math.random() * 9,
        a: Math.random() * Math.PI * 2,
        va: (Math.random() - 0.5) * 0.35,
        c: colors[(Math.random() * colors.length) | 0],
        round: Math.random() < 0.28
      });
    }
    var last = performance.now();
    var startTime = last;
    function frame(now) {
      var dt = Math.min((now - last) / 16.67, 2.4);
      last = now;
      ctx.clearRect(0, 0, W, H);
      var alive = 0;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.vy += 0.42 * dt;
        p.vx *= 0.992;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.a += p.va * dt;
        if (p.y < H + 60) alive++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.95;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      if (alive > 0 && now - startTime < 6000) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
        canvas.style.display = 'none';
      }
    }
    requestAnimationFrame(frame);
  }

  /* ============================================================
     권리증 카드 렌더
     ============================================================ */
  function giftOf(d) {
    if (d.giftKey && d.giftKey !== 'custom') {
      for (var i = 0; i < GIFTS.length; i++) {
        if (GIFTS[i].key === d.giftKey) {
          return { emoji: GIFTS[i].emoji, label: GIFTS[i].label, value: GIFTS[i].value };
        }
      }
    }
    return { emoji: '🎁', label: d.giftText || '작은 선물 하나', value: '승인 시 공개' };
  }

  function voucherHTML(d, opts) {
    opts = opts || {};
    var t = TYPES[d.type] || TYPES.reconcile;
    var g = giftOf(d);
    var serial = d.serial || 'PV-' + hashStr(d.type + d.to + d.from);
    var date = d.date || todayStr();
    return '' +
      '<article class="voucher' + (opts.approved ? ' is-approved' : '') + '" data-theme="' + esc(t.key) + '">' +
      '<i class="v-frame"></i><i class="v-notch"></i>' +
      '<div class="v-top">' +
      '<span class="v-brand">PEACE VOUCHER</span>' +
      '<span class="v-serial">No. ' + esc(serial) + '</span>' +
      '</div>' +
      '<div class="v-kicker">' + esc(t.kicker) + '</div>' +
      '<h2 class="v-title">' + esc(t.name) + '</h2>' +
      '<p class="v-sub">' + esc(t.sub) + '</p>' +
      '<div class="v-rule"><span>✦</span></div>' +
      '<div class="v-people">' +
      '<div class="v-person"><span class="v-label">TO · 받는 사람</span><strong>' + esc(d.to || '받는 분') + '</strong></div>' +
      '<span class="v-arrow">→</span>' +
      '<div class="v-person"><span class="v-label">FROM · 보내는 사람</span><strong>' + esc(d.from || '보내는 분') + '</strong></div>' +
      '</div>' +
      (d.msg ? '<blockquote class="v-msg">“' + esc(d.msg) + '”</blockquote>' : '') +
      '<div class="v-gift">' +
      '<span class="v-gift-label">' + (opts.approved ? '열린 약속' : '승인하면 열려요') + '</span>' +
      '<span class="v-gift-value">' + g.emoji + ' ' + esc(g.label) + '</span>' +
      '</div>' +
      '<div class="v-foot"><span>발급일 ' + esc(date) + '</span><span class="v-no">' + esc(t.short) + '</span></div>' +
      '<div class="stamp" aria-hidden="true"><span class="stamp-in">승인<br>완료</span><span class="stamp-date">' + esc(date) + '</span></div>' +
      '</article>';
  }

  /* ============================================================
     보내는 사람 화면
     ============================================================ */
  function renderTypes() {
    var grid = $('typeGrid');
    grid.innerHTML = '';
    TYPE_ORDER.forEach(function (k) {
      var t = TYPES[k];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'type-card';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(state.type === k));
      b.dataset.type = k;
      b.style.setProperty('--tc-bg', t.bg);
      b.style.setProperty('--tc-chip', t.chip);
      b.style.setProperty('--tc-ink', t.ink);
      b.style.setProperty('--tc-muted', t.muted);
      b.innerHTML = '<span class="tc-chip">' + t.emoji + '</span>' +
        '<span class="tc-name">' + esc(t.name) + '</span>' +
        '<span class="tc-sub">' + esc(t.sub) + '</span>';
      b.addEventListener('click', function () {
        state.type = k;
        if (!state.msg || TYPE_ORDER.some(function (x) { return TYPES[x].msg === state.msg; })) {
          state.msg = TYPES[k].msg;
          $('inMsg').value = state.msg;
          updateCount();
        }
        renderTypes();
        syncPreview();
        saveDraft();
      });
      grid.appendChild(b);
    });
  }

  function renderGifts() {
    var row = $('giftChips');
    row.innerHTML = '';
    GIFTS.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('aria-pressed', String(state.giftKey === g.key));
      b.textContent = g.emoji + ' ' + g.label;
      b.addEventListener('click', function () {
        state.giftKey = g.key;
        $('giftCustomWrap').classList.toggle('hidden', g.key !== 'custom');
        if (g.key === 'custom') { setTimeout(function () { $('inGift').focus(); }, 60); }
        renderGifts();
        syncPreview();
        saveDraft();
      });
      row.appendChild(b);
    });
  }

  function renderBgms() {
    var row = $('bgmRow');
    row.innerHTML = '';
    BGMS.forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'bgm-card';
      el.setAttribute('aria-pressed', String(state.bgm === b.key));
      el.innerHTML = '<span class="b-emoji">' + b.emoji + '</span><span class="b-name">' + esc(b.name.replace('따뜻한 ', '').replace('밝은 ', '').replace('잔잔한 ', '')) + '</span>';
      el.addEventListener('click', function () {
        state.bgm = b.key;
        renderBgms();
        saveDraft();
        if (Audio.playing) Audio.start(b.key);
        else previewBgm(b.key);
      });
      row.appendChild(el);
    });
    $('bgmPreviewIcon').textContent = Audio.playing ? '❚❚' : '▶';
    $('bgmPreview').classList.toggle('on', Audio.playing);
    $('bgmPreview').setAttribute('aria-pressed', String(Audio.playing));
  }

  function previewBgm(key) {
    var ok = Audio.start(key || state.bgm);
    renderBgms();
    if (ok) toast('🎵 ' + (BGMS.filter(function (b) { return b.key === (key || state.bgm); })[0] || {}).name + ' 미리듣기');
  }

  $('bgmPreview').addEventListener('click', function () {
    if (Audio.playing) { Audio.stop(); renderBgms(); }
    else previewBgm(state.bgm);
  });

  function updateCount() {
    $('msgCount').textContent = String(($('inMsg').value || '').length);
  }

  function currentData() {
    var g = giftOf({ giftKey: state.giftKey, giftText: state.giftText });
    return {
      type: state.type,
      to: ($('inTo').value || '').trim(),
      from: ($('inFrom').value || '').trim(),
      msg: ($('inMsg').value || '').trim(),
      giftKey: state.giftKey,
      giftText: state.giftKey === 'custom' ? ($('inGift').value || '').trim() : '',
      giftLabel: g.label,
      bgm: state.bgm,
      date: todayStr(),
      serial: 'PV-' + hashStr(state.type + '|' + ($('inTo').value || '') + '|' + ($('inFrom').value || ''))
    };
  }

  function syncPreview() {
    var d = currentData();
    $('previewMount').innerHTML = voucherHTML(d, { preview: true });
  }

  function saveDraft() {
    try {
      sessionStorage.setItem('pv:draft', JSON.stringify({
        type: state.type, giftKey: state.giftKey, bgm: state.bgm,
        to: $('inTo').value, from: $('inFrom').value,
        msg: $('inMsg').value, gift: $('inGift').value
      }));
    } catch (e) { /* 저장 실패는 무시 */ }
  }
  function loadDraft() {
    try {
      var raw = sessionStorage.getItem('pv:draft');
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d) return false;
      state.type = TYPES[d.type] ? d.type : 'reconcile';
      state.giftKey = d.giftKey || 'americano';
      state.bgm = d.bgm || 'musicbox';
      $('inTo').value = d.to || '';
      $('inFrom').value = d.from || '';
      $('inMsg').value = d.msg || '';
      $('inGift').value = d.gift || '';
      $('giftCustomWrap').classList.toggle('hidden', state.giftKey !== 'custom');
      return true;
    } catch (e) { return false; }
  }

  ['inTo', 'inFrom', 'inMsg', 'inGift'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('input', function () {
      if (id === 'inMsg') updateCount();
      if (id === 'inGift') state.giftText = el.value;
      syncPreview();
      saveDraft();
    });
  });

  /* ---------- 링크 생성 ---------- */
  function buildUrl(d) {
    var base = location.origin + location.pathname;
    var q = [
      'v=1',
      'type=' + enc(d.type),
      'to=' + enc(d.to),
      'from=' + enc(d.from),
      'msg=' + enc(d.msg),
      'gift=' + enc(d.giftKey === 'custom' ? ('custom:' + d.giftText) : d.giftKey),
      'bgm=' + enc(d.bgm),
      'd=' + enc(d.date || todayStr()),
      's=' + enc(d.serial || '')
    ];
    return base + '?' + q.join('&');
  }

  $('makeBtn').addEventListener('click', function () {
    var d = currentData();
    var bad = false;
    if (!d.to) { $('inTo').closest('.field').classList.add('invalid'); bad = true; }
    else { $('inTo').closest('.field').classList.remove('invalid'); }
    if (!d.from) { $('inFrom').closest('.field').classList.add('invalid'); bad = true; }
    else { $('inFrom').closest('.field').classList.remove('invalid'); }
    if (bad) {
      toast('받는 분과 보내는 분 이름을 적어 주세요 🙏');
      return;
    }
    if (state.giftKey === 'custom' && !d.giftText) {
      toast('직접 입력을 고르셨다면 약속 내용을 적어 주세요');
      $('inGift').focus();
      return;
    }
    var url = buildUrl(d);
    $('linkOut').value = url;
    $('resultPanel').classList.remove('hidden');
    if (navigator.share) $('shareBtn').classList.remove('hidden');
    $('openReceiverBtn').dataset.url = url;
    setTimeout(function () {
      $('resultPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    toast('권리증 링크가 완성됐어요! 링크를 복사해 카톡에 붙여넣으세요 💌', 3400);
  });

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  $('copyBtn').addEventListener('click', function () {
    var url = $('linkOut').value;
    if (!url) return;
    copyText(url).then(function (ok) {
      if (ok) {
        $('copyBtn').textContent = '복사됨 ✓';
        toast('링크를 복사했어요. 카톡에 붙여넣으면 끝!');
        setTimeout(function () { $('copyBtn').textContent = '링크 복사'; }, 2000);
      } else {
        $('linkOut').select();
        toast('링크를 길게 눌러 직접 복사해 주세요');
      }
    });
  });

  $('shareBtn').addEventListener('click', function () {
    var url = $('linkOut').value;
    if (!url || !navigator.share) return;
    navigator.share({
      title: '권리증이 도착했어요 🎟️',
      text: '마음을 권리로 만들어 보냈어요. 열어서 승인해 주세요!',
      url: url
    }).catch(function () { /* 사용자가 취소 */ });
  });

  $('openReceiverBtn').addEventListener('click', function () {
    var url = this.dataset.url;
    if (url) location.href = url;
  });

  /* ============================================================
     받는 사람 화면
     ============================================================ */
  var RECEIVED = { data: null, approved: false, serial: '' };

  function approvedKey(serial) { return 'pv:approved:' + serial; }

  function isApprovedStored(serial) {
    try { return localStorage.getItem(approvedKey(serial)) === '1'; } catch (e) { return false; }
  }
  function storeApproved(serial) {
    try { localStorage.setItem(approvedKey(serial), '1'); } catch (e) { /* 무시 */ }
  }

  function enterReceiver(d) {
    RECEIVED.data = d;
    var serial = d.serial || ('PV-' + hashStr(d.type + '|' + d.to + '|' + d.from));
    RECEIVED.serial = serial;
    d.serial = serial;

    senderScreen.classList.add('hidden');
    receiverScreen.classList.remove('hidden');
    window.scrollTo(0, 0);
    document.body.dataset.mode = 'receiver';

    document.title = d.from + '님이 보낸 권리증 🎟️';

    $('envFrom').textContent = d.from || '누군가';
    $('voucherMount').innerHTML = voucherHTML(d, { approved: false });

    var already = isApprovedStored(serial) || /approved/.test(location.hash);
    if (already) {
      setTimeout(function () { applyApproved(false, false); }, 320);
    }

    // 음악 버튼
    $('musicBtn').addEventListener('click', function () {
      var on = Audio.playing;
      if (on) {
        Audio.stop();
        $('musicLabel').textContent = '음악 켜기';
        $('musicIcon').textContent = '🎵';
        $('musicBtn').classList.remove('on');
        $('musicBtn').setAttribute('aria-pressed', 'false');
      } else {
        var ok = Audio.start(d.bgm);
        if (ok) {
          $('musicLabel').textContent = '음악 끄기';
          $('musicIcon').textContent = '♪';
          $('musicBtn').classList.add('on');
          $('musicBtn').setAttribute('aria-pressed', 'true');
          toast('🎵 ' + bgmName(d.bgm) + ' 이 흘러요');
        }
      }
    });
  }

  function bgmName(k) {
    for (var i = 0; i < BGMS.length; i++) if (BGMS[i].key === k) return BGMS[i].name;
    return '잔잔한 피아노';
  }

  function applyApproved(celebrate, sound) {
    if (RECEIVED.approved && celebrate) return;
    RECEIVED.approved = true;
    var d = RECEIVED.data;
    var holder = $('voucherMount');
    holder.innerHTML = voucherHTML(d, { approved: true });
    storeApproved(RECEIVED.serial);

    $('approveArea').classList.add('done');
    $('approvedPanel').classList.remove('hidden');
    $('approvedDesc').textContent = '“' + (d.giftLabel || '약속') + '”이(가) 열렸어요. 화면을 캡처해 두면 언제든 증빙이 됩니다.';

    try {
      history.replaceState(null, '', location.pathname + location.search + '#approved');
    } catch (e) { /* 무시 */ }

    if (sound !== false) Audio.chime();
    if (celebrate) {
      confetti(d.type);
      setTimeout(function () {
        $('approvedPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 260);
    }
    $('notifySenderBtn').dataset.msg = (d.from ? d.from + '님, ' : '') + '권리증 승인했어요! 고마워요 🎉';
  }

  $('approveBtn').addEventListener('click', function () {
    if (RECEIVED.approved) return;
    applyApproved(true, true);
    toast('승인 완료! 이제 약속을 받으세요 🎉', 3000);
  });

  var LATER_MSGS = [
    '5분 뒤에 다시 물어볼게요! 선물을 조금 더 올려볼까요? 😅',
    '좋아요, 천천히 생각해 보세요. 그동안 아래 선물 구경하세요 🌸',
    '생각할 시간도 선물이에요. 대신 조금만 더 고민해 주세요 🙃'
  ];
  var laterIdx = 0;
  $('laterBtn').addEventListener('click', function () {
    toast(LATER_MSGS[laterIdx % LATER_MSGS.length], 3200);
    laterIdx++;
    setTimeout(function () {
      $('affiliateSlot').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('affiliateSlot').animate(
        [{ boxShadow: '0 0 0 0 rgba(201,163,78,0)' }, { boxShadow: '0 0 0 4px rgba(201,163,78,.45)' }, { boxShadow: '0 0 0 0 rgba(201,163,78,0)' }],
        { duration: 1400, easing: 'ease-out' }
      );
    }, 900);
  });

  $('notifySenderBtn').addEventListener('click', function () {
    var msg = this.dataset.msg || '권리증 승인했어요! 고마워요 🎉';
    if (navigator.share) {
      navigator.share({ text: msg }).catch(function () { /* 취소 */ });
    } else {
      copyText(msg).then(function (ok) {
        toast(ok ? '복사했어요. 보낸 분께 붙여넣어 주세요 💌' : '메시지를 복사하지 못했어요');
      });
    }
  });

  /* ---------- 광고 슬롯 ---------- */
  var AFF_INFO = {
    '꽃다발': { emoji: '💐', q: '꽃다발', price: '1만 5천원대부터' },
    '케이크': { emoji: '🎂', q: '생일 케이크', price: '2만원대부터' },
    '커피 기프티콘': { emoji: '☕', q: '커피 기프티콘', price: '4천원대부터' }
  };
  Array.prototype.forEach.call(document.querySelectorAll('.aff-card'), function (btn) {
    btn.addEventListener('click', function () {
      var info = AFF_INFO[btn.dataset.aff] || { emoji: '🎁', q: btn.dataset.aff, price: '' };
      openModal({
        emoji: info.emoji,
        title: btn.dataset.aff + ' 선물 보내기',
        body: '<p>지금은 <b>프로토타입 데모</b>예요. 실제 서비스에서는 이 버튼이 <b>쿠팡 파트너스 추적 링크</b>로 연결되고, 구매가 일어나면 수수료가 발생합니다.</p>' +
          '<p>링크만 갈아 끼우면 되도록 버튼을 이렇게 만들어 뒀어요. (현재 예상가: ' + info.price + ')</p>' +
          '<p style="color:#A5937F;font-size:11.5px">아래 버튼은 기능 확인용 쿠팡 검색 링크입니다.</p>',
        actions: [
          { label: '쿠팡에서 ' + info.q + ' 보기', href: 'https://www.coupang.com/np/search?q=' + encodeURIComponent(info.q) },
          { label: '닫기' }
        ]
      });
    });
  });

  $('adInquireBtn').addEventListener('click', function () {
    openModal({
      emoji: '📣',
      title: '여기는 스폰서 배너 자리예요',
      body: '<p>권리증을 연 사람이 <b>가장 오래 머무는 화면</b> 아래에 붙는 배너 자리입니다. 받는 사람 1명당 한 번씩, 정확히 노출돼요.</p>' +
        '<p>지역 혜택·선물·데이트 코스 같은 서비스와 잘 맞습니다. 예시로 <b>창원맘 혜택 레이더</b> 배너를 넣어 두었어요.</p>' +
        '<p>광고 문의는 저장소 이슈로 남겨 주세요.</p>',
      actions: [
        { label: '문의 남기기', href: 'https://github.com/sehoon303-se/peace-voucher/issues/new' },
        { label: '닫기' }
      ]
    });
  });

  $('viralBtn').addEventListener('click', function () {
    location.href = location.origin + location.pathname;
  });

  /* ============================================================
     진입점
     ============================================================ */
  function parseParams() {
    var sp = new URLSearchParams(location.search);
    if (!sp.get('to') && !sp.get('type') && !sp.get('from')) return null;
    var giftRaw = dec(sp.get('gift'));
    var giftKey = giftRaw, giftText = '';
    if (giftRaw.indexOf('custom:') === 0) {
      giftKey = 'custom';
      giftText = giftRaw.slice(7);
    } else if (giftRaw && !GIFTS.some(function (g) { return g.key === giftRaw; })) {
      giftKey = 'custom';
      giftText = giftRaw;
    }
    var typeKey = dec(sp.get('type')) || 'reconcile';
    if (!TYPES[typeKey]) typeKey = 'reconcile';
    var bgm = dec(sp.get('bgm'));
    if (['musicbox', 'fanfare', 'piano'].indexOf(bgm) === -1) bgm = 'musicbox';

    var d = {
      type: typeKey,
      to: dec(sp.get('to')),
      from: dec(sp.get('from')),
      msg: dec(sp.get('msg')),
      giftKey: giftKey || 'giftcard',
      giftText: giftText,
      bgm: bgm,
      date: dec(sp.get('d')) || todayStr(),
      serial: dec(sp.get('s')) || ''
    };
    d.giftLabel = giftOf(d).label;
    return d;
  }

  function boot() {
    var d = parseParams();
    if (d) {
      enterReceiver(d);
      return;
    }
    // 보내는 사람 화면
    loadDraft();
    if (!$('inMsg').value) $('inMsg').value = TYPES[state.type].msg;
    updateCount();
    if (state.giftKey === 'custom') $('giftCustomWrap').classList.remove('hidden');
    renderTypes();
    renderGifts();
    renderBgms();
    syncPreview();
  }

  boot();
})();
