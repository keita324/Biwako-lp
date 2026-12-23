(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------
     ヒーローの登場
     ------------------------------------------------------------------ */
  var hero = $('.hero');
  if (hero) {
    requestAnimationFrame(function () { hero.classList.add('is-loaded'); });
  }

  /* ------------------------------------------------------------------
     背景写真の切り替え
     ------------------------------------------------------------------ */
  (function slides() {
    var items = $$('.stage__slide');
    var dots = $$('.side__dots i');
    if (items.length < 2) return;

    // 2枚目以降はページ表示後に読み込む
    window.addEventListener('load', function () {
      items.forEach(function (el) {
        var img = $('img', el);
        if (img && img.dataset.src) { img.src = img.dataset.src; }
      });
    });

    if (reduceMotion) return;
    var index = 0;
    setInterval(function () {
      if (document.hidden) return;
      var next = (index + 1) % items.length;
      var nextImg = $('img', items[next]);
      if (!nextImg || !nextImg.complete || !nextImg.naturalWidth) return;

      var current = items[index];
      current.classList.add('is-leaving');
      current.classList.remove('is-active');
      items[next].classList.add('is-active');
      setTimeout(function () { current.classList.remove('is-leaving'); }, 2600);

      if (dots.length) {
        dots[index].classList.remove('is-active');
        dots[next].classList.add('is-active');
      }
      index = next;
    }, 8000);
  })();

  /* ------------------------------------------------------------------
     火の粉（花火の残り火のような光の粒）
     ------------------------------------------------------------------ */
  (function embers() {
    var canvas = $('.stage__embers');
    if (!canvas || reduceMotion || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, parts = [], running = true;
    var colors = ['255,228,170', '255,205,140', '255,244,220', '190,225,255'];

    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(70, Math.max(26, w / 22)));
      parts = [];
      for (var i = 0; i < count; i++) parts.push(make(true));
    }
    function make(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: Math.random() * 1.3 + 0.4,
        vy: Math.random() * 0.35 + 0.12,
        vx: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008,
        color: colors[(Math.random() * colors.length) | 0]
      };
    }
    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy; p.x += p.vx + Math.sin(p.phase) * 0.12; p.phase += p.speed;
        if (p.y > h + 10) parts[i] = p = make(false);
        var alpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(p.phase * 3));
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + p.color + ',' + alpha.toFixed(3) + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', function () {
      var was = running;
      running = !document.hidden;
      if (running && !was) requestAnimationFrame(tick);
    });
    var timer;
    window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(resize, 200); });
    resize();
    requestAnimationFrame(tick);
  })();

  /* ------------------------------------------------------------------
     席種：販売中／完売の振り分けと絞り込み
     ------------------------------------------------------------------ */
  (function seats() {
    var root = $('#seats');
    if (!root) return;
    var cards = $$('.seat', root);
    var available = cards.filter(function (c) { return !c.classList.contains('is-soldout'); });
    var soldout = cards.filter(function (c) { return c.classList.contains('is-soldout'); });
    var frag = document.createDocumentFragment();
    var sold = null;

    if (available.length) {
      var title = document.createElement('h3');
      title.className = 'seats__title';
      title.textContent = '販売中の席種';
      frag.appendChild(title);
      var grid = document.createElement('div');
      grid.className = 'seats__grid';
      available.forEach(function (c) { grid.appendChild(c); });
      frag.appendChild(grid);
    }

    if (soldout.length) {
      sold = document.createElement('details');
      sold.className = 'acc seats__sold';
      // 販売中の席種がひとつもないときは、最初から開いておく
      if (!available.length) sold.open = true;
      var summary = document.createElement('summary');
      var label = document.createElement('span');
      summary.appendChild(label);
      sold.appendChild(summary);
      var body = document.createElement('div');
      body.className = 'acc__body';
      var inner = document.createElement('div');
      inner.className = 'acc__inner seats__grid';
      soldout.forEach(function (c) {
        $$('a.btn--buy', c).forEach(function (a) {
          a.setAttribute('aria-disabled', 'true');
          a.setAttribute('tabindex', '-1');
        });
        inner.appendChild(c);
      });
      body.appendChild(inner);
      sold.appendChild(body);
      frag.appendChild(sold);
      sold._label = label;
    }

    root.appendChild(frag);

    var buttons = $$('.filter__btn');
    function apply(filter) {
      var soldCount = 0;
      cards.forEach(function (c) {
        var cats = (c.dataset.cat || '').split(' ');
        var show = filter === 'all' || cats.indexOf(filter) !== -1;
        c.hidden = !show;
        if (show) {
          c.classList.add('is-in');
          if (c.classList.contains('is-soldout')) soldCount++;
        }
      });
      if (sold) {
        sold._label.textContent = '完売席種を見る（' + soldCount + '席種）';
        sold.hidden = soldCount === 0;
      }
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        apply(btn.dataset.filter);
      });
    });
    apply('all');
    // 初期表示ではスクロール表示のアニメーションを残す
    cards.forEach(function (c) { c.classList.remove('is-in'); });
  })();

  /* ------------------------------------------------------------------
     マップと席種をつなぐ：ブロックを押すと席種へ、席種の「マップ」を押すとマップへ
     ------------------------------------------------------------------ */
  (function mapLink() {
    var pmap = $('#venue-map .pmap');
    var seatsRoot = $('#seats');
    if (!pmap || !seatsRoot) return;
    var sc = $('.pmap__scroll', pmap);
    var CAT = { isu: '湖岸エリア椅子席/イス席', special: '特別席', free: '自由席' };
    var KEYLABEL = { AH: 'A〜H', KANA: 'あ〜さ' };
    function keyText(k) { return KEYLABEL[k] || k; }
    function cardsFor(key) { return $$('.seat[data-map="' + key + '"]', seatsRoot); }
    function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function go(el, offset) {
      var top = el.getBoundingClientRect().top + window.scrollY - (offset || 110);
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    function flash(list) {
      list.forEach(function (el) { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); });
      setTimeout(function () { list.forEach(function (el) { el.classList.remove('is-flash'); }); }, 2600);
    }

    // 席種のない番号は隠す
    var pins = $$('.pmap__pin', pmap);
    pins.forEach(function (p) {
      var list = cardsFor(p.dataset.map);
      if (!list.length) { p.hidden = true; return; }
      var names = [];
      list.forEach(function (c) { $$('.seat__name', c).forEach(function (h) { var s = text(h); if (names.indexOf(s) < 0) names.push(s); }); });
      p.setAttribute('aria-label', 'マップ ' + keyText(p.dataset.map) + '：' + names.join('・'));
    });
    var keys = [];
    pins.forEach(function (p) { if (!p.hidden && keys.indexOf(p.dataset.map) < 0) keys.push(p.dataset.map); });

    // ---- 下から出る席種の説明 ----
    var sheet = document.createElement('div');
    sheet.className = 'psheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', '席種の説明');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.innerHTML =
      '<div class="psheet__head"><p class="psheet__key"></p><button type="button" class="psheet__x" aria-label="閉じる">×</button></div>' +
      '<div class="psheet__body"></div>' +
      '<div class="psheet__nav"><button type="button" class="psheet__step" data-step="-1">‹ 前の場所</button>' +
      '<button type="button" class="psheet__list">席種一覧で見る</button>' +
      '<button type="button" class="psheet__step" data-step="1">次の場所 ›</button></div>';
    document.body.appendChild(sheet);
    var current = null;

    function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
    function item(c) {
      var img = $('.seat__img img', c);
      var area = text($('.seat__area', c));
      var heads = $$('.seat__name', c).map(function (h, i) {
        var price = $$('.seat__price', c)[i];
        return '<p class="psheet__name">' + esc(text(h)) + '</p>' + (price ? '<p class="psheet__price">' + esc(text(price)) + '</p>' : '');
      }).join('');
      var sold = c.classList.contains('is-soldout');
      var desc = $('.seat__desc', c);
      var buy = sold ? '' :
        $$('a.btn--buy', c).map(function (a) {
          return '<a class="psheet__buy" href="' + esc(a.href) + '"' + (a.target ? ' target="_blank" rel="noopener"' : '') + '>' + esc(text(a)) + '</a>';
        }).join('');
      return '<article class="psheet__item"><div class="psheet__top">' +
        (img ? '<img class="psheet__img" src="' + esc(img.getAttribute('src')) + '" alt="">' : '<span></span>') +
        '<div>' + (area ? '<p class="psheet__area">' + esc(area) + '</p>' : '') + heads +
        '<p class="psheet__meta"><span class="psheet__state' + (sold ? '' : ' is-open') + '">' + (sold ? '予定枚数終了' : '販売中') + '</span>' +
        (desc ? '<button type="button" class="psheet__more" aria-expanded="false">説明を見る</button>' : '') + '</p></div></div>' +
        (desc ? '<div class="psheet__desc" hidden>' + desc.innerHTML + '</div>' : '') +
        (buy ? '<div class="psheet__btns">' + buy + '</div>' : '') + '</article>';
    }
    // 番号のある範囲（マップの上側）を隠さない高さに、説明を収める
    var HEAD = 84;
    function pinArea() {
      var top = pmap.getBoundingClientRect().top, low = top;
      pins.forEach(function (p) { if (!p.hidden) low = Math.max(low, p.getBoundingClientRect().bottom); });
      return { top: top, height: low - top + 10 };
    }
    function fitSheet() {
      var room = Math.max(190, window.innerHeight - HEAD - pinArea().height);
      // 説明を開いていないあいだは、席種が多くても小さいまま（中でスクロール）
      var reading = $('.psheet__desc:not([hidden])', sheet);
      sheet.style.maxHeight = (reading ? room : Math.min(room, 340)) + 'px';
    }
    function showMap() {
      var a = pinArea();
      if (a.top < HEAD - 10 || a.top + a.height > window.innerHeight - sheet.offsetHeight) go(pmap, HEAD);
    }
    function openSheet(k) {
      current = k;
      var list = cardsFor(k);
      if (!list.length) return;
      var cat = list[0].dataset.cat;
      $('.psheet__key', sheet).innerHTML = '<b class="psheet__no psheet__no--' + cat + '">' + keyText(k) + '</b>' + CAT[cat] + (list.length > 1 ? '（' + list.length + '席種）' : '');
      var body = $('.psheet__body', sheet);
      body.innerHTML = list.map(item).join('');
      $$('.psheet__more', body).forEach(function (b) {
        b.addEventListener('click', function () {
          var d = $('.psheet__desc', b.closest('.psheet__item'));
          d.hidden = !d.hidden;
          b.textContent = d.hidden ? '説明を見る' : '説明を閉じる';
          b.setAttribute('aria-expanded', String(!d.hidden));
          fitSheet();
          showMap();
        });
      });
      fitSheet();
      body.scrollTop = 0;
      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      pins.forEach(function (p) { p.classList.toggle('is-on', p.dataset.map === k); });
      showMap();
      // 押した番号が見えるよう、マップを横に寄せる
      var pin = $('.pmap__pin[data-map="' + k + '"]', pmap);
      if (pin && sc.scrollWidth > sc.clientWidth) {
        sc.scrollTo({ left: Math.max(0, pin.offsetLeft - sc.clientWidth / 2), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
    function closeSheet() {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      pins.forEach(function (p) { p.classList.remove('is-on'); });
    }
    $('.psheet__x', sheet).addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
    $$('.psheet__step', sheet).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = keys.indexOf(current);
        openSheet(keys[(i + parseInt(b.dataset.step, 10) + keys.length) % keys.length]);
      });
    });
    pins.forEach(function (p) { p.addEventListener('click', function () { openSheet(p.dataset.map); }); });

    window.addEventListener('resize', fitSheet);
    // マップから離れたら、説明も自動で閉じる
    window.addEventListener('scroll', function () {
      if (!sheet.classList.contains('is-open')) return;
      var r = pmap.getBoundingClientRect();
      if (r.bottom < HEAD || r.top > window.innerHeight) closeSheet();
    }, { passive: true });

    // ---- 席種一覧へ移動 → 「マップに戻る」 ----
    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'pback';
    back.hidden = true;
    back.textContent = '↑ マップに戻る';
    document.body.appendChild(back);
    var backY = null, away = false;
    function toSeats(k) {
      var list = cardsFor(k);
      if (!list.length) return;
      var btn = $('.filter__btn[data-filter="' + list[0].dataset.cat + '"]');
      if (btn) btn.click();
      list.forEach(function (c) {
        c.hidden = false;
        c.classList.add('is-in');
        var d = c.closest('details');
        if (d) d.open = true;
      });
      backY = window.scrollY; away = false;
      back.hidden = false;
      go(list[0]);
      flash(list);
    }
    $('.psheet__list', sheet).addEventListener('click', function () { var k = current; closeSheet(); toSeats(k); });
    back.addEventListener('click', function () {
      if (backY !== null) window.scrollTo({ top: backY, behavior: reduceMotion ? 'auto' : 'smooth' });
      back.hidden = true; backY = null;
    });
    window.addEventListener('scroll', function () {
      if (backY === null) return;
      var d = Math.abs(window.scrollY - backY);
      if (d > 400) away = true;
      if (away && d < 150) { back.hidden = true; backY = null; }
    }, { passive: true });

    // 席種カードの「マップ」から、マップへ戻る
    $$('.seat__map', seatsRoot).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        back.hidden = true; backY = null;
        go(pmap);
        var ps = $$('.pmap__pin[data-map="' + a.dataset.map + '"]', pmap);
        if (ps.length && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, ps[0].offsetLeft - sc.clientWidth / 2);
        flash(ps);
      });
    });

    // ---- 横にスクロールできることを伝える ----
    function edges() {
      var max = sc.scrollWidth - sc.clientWidth;
      pmap.classList.toggle('is-scrollable', max > 4);
      pmap.classList.toggle('is-mid', sc.scrollLeft > 8);
      pmap.classList.toggle('is-end', sc.scrollLeft >= max - 8);
    }
    sc.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    edges();
    var hinted = false, hideTimer = null;
    function hideHint() { pmap.classList.remove('is-hint'); clearTimeout(hideTimer); }
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) {
      sc.addEventListener(ev, function () { hinted = true; hideHint(); }, { passive: true });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting || hinted) return;
        edges();
        if (!pmap.classList.contains('is-scrollable')) return;
        hinted = true; io.disconnect();
        pmap.classList.add('is-hint');
        hideTimer = setTimeout(hideHint, 3600);
        if (reduceMotion) return;
        setTimeout(function () { sc.scrollTo({ left: 160, behavior: 'smooth' }); }, 700);
        setTimeout(function () { sc.scrollTo({ left: 0, behavior: 'smooth' }); }, 1700);
      }, { threshold: 0.6 });
      io.observe(sc);
    }
  })();

  /* ------------------------------------------------------------------
     開閉（details）のアニメーション
     ------------------------------------------------------------------ */
  $$('details.acc').forEach(function (d) {
    var summary = $('summary', d);
    var body = $('.acc__body', d);
    if (!summary || !body || reduceMotion || !body.animate) return;
    var anim = null;

    summary.addEventListener('click', function (e) {
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open && !d.classList.contains('is-closing')) {
        d.classList.add('is-closing');
        anim = body.animate(
          { height: [body.offsetHeight + 'px', '0px'], opacity: [1, 0] },
          { duration: Math.min(520, 240 + body.offsetHeight * 0.12), easing: 'cubic-bezier(.22,.7,.2,1)' }
        );
        anim.onfinish = function () { d.open = false; d.classList.remove('is-closing'); anim = null; };
        anim.oncancel = function () { d.classList.remove('is-closing'); };
      } else {
        d.classList.remove('is-closing');
        d.open = true;
        var hgt = body.offsetHeight;
        anim = body.animate(
          { height: ['0px', hgt + 'px'], opacity: [0, 1] },
          { duration: Math.min(620, 280 + hgt * 0.12), easing: 'cubic-bezier(.22,.7,.2,1)' }
        );
        anim.onfinish = function () { anim = null; };
      }
    });
  });

  /* ------------------------------------------------------------------
     スクロールで表示
     ------------------------------------------------------------------ */
  (function reveal() {
    var targets = $$('.js-reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      var shown = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--d', (shown * 0.08) + 's');
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
        shown++;
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------
     写真のパララックス
     ------------------------------------------------------------------ */
  (function parallax() {
    var items = $$('.js-parallax');
    if (!items.length || reduceMotion) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      items.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -50 || rect.top > vh + 50) return;
        var progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
        var img = $('img', el);
        if (img) img.style.transform = 'translate3d(0,' + (progress * -9).toFixed(2) + '%,0)';
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ------------------------------------------------------------------
     メニュー：現在地の表示と開閉
     ------------------------------------------------------------------ */
  (function nav() {
    var nav = $('#gnav');
    var btn = $('.menu-btn');
    if (!nav) return;
    var links = $$('.gnav__list a', nav);
    $$('.gnav__list li', nav).forEach(function (li, i) { li.style.setProperty('--i', i); });

    function close() {
      nav.classList.remove('is-open');
      document.body.classList.remove('is-menu-open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
    if (btn) {
      btn.addEventListener('click', function () {
        var open = !nav.classList.contains('is-open');
        nav.classList.toggle('is-open', open);
        document.body.classList.toggle('is-menu-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    $$('a', nav).forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    if (!('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-current'); a.removeAttribute('aria-current'); });
        var a = map[entry.target.id];
        if (a) { a.classList.add('is-current'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  })();

  /* ------------------------------------------------------------------
     画面下の固定ボタン：最初のボタンが見えなくなったら表示
     ------------------------------------------------------------------ */
  (function dock() {
    var dock = $('#dock');
    var heroCta = $('#heroCta');
    var closing = $('#closing');
    if (!dock || !heroCta || !('IntersectionObserver' in window)) return;
    var heroVisible = true, closingVisible = false;
    function update() { dock.classList.toggle('is-show', !heroVisible && !closingVisible); }
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting; update();
    }).observe(heroCta);
    if (closing) {
      new IntersectionObserver(function (entries) {
        closingVisible = entries[0].isIntersecting; update();
      }, { threshold: 0.35 }).observe(closing);
    }
  })();
})();
