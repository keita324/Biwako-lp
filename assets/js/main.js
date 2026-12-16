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
    var map = $('#venue-map .map');
    var seatsRoot = $('#seats');
    if (!map || !seatsRoot) return;
    var canvas = $('.map__canvas', map);
    function cardsFor(key) { return $$('.seat[data-map="' + key + '"]', seatsRoot); }
    function go(el) {
      var top = el.getBoundingClientRect().top + window.scrollY - 110;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    function flash(list) {
      list.forEach(function (el) { el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); });
      setTimeout(function () { list.forEach(function (el) { el.classList.remove('is-flash'); }); }, 2600);
    }

    // 各ブロックに席種名をつける（席種がないブロックは押せないようにする）
    $$('.map__spot', map).forEach(function (spot) {
      var names = [];
      cardsFor(spot.dataset.map).forEach(function (c) {
        $$('.seat__name', c).forEach(function (h) { var s = h.textContent.trim(); if (names.indexOf(s) === -1) names.push(s); });
      });
      if (!names.length) { spot.hidden = true; return; }
      var label = names.join('・');
      $('.map__tip', spot).textContent = label;
      spot.setAttribute('aria-label', label + '（席種の説明へ移動）');
    });

    // 拡大表示：マップを大きく開いて、ブロックを押しやすくする
    var zoom = document.createElement('div');
    zoom.className = 'mapzoom';
    zoom.hidden = true;
    zoom.setAttribute('role', 'dialog');
    zoom.setAttribute('aria-modal', 'true');
    zoom.setAttribute('aria-label', '会場マップ（拡大）');
    zoom.innerHTML =
      '<div class="mapzoom__bar"><p class="mapzoom__hint">番号や色のついたブロックを押すと、その席種の説明に移動します。</p>' +
      '<button type="button" class="mapzoom__close">閉じる</button></div>' +
      '<div class="mapzoom__scroll"></div>';
    var zoomCanvas = canvas.cloneNode(true);
    $('img', zoomCanvas).removeAttribute('loading');
    $('.mapzoom__scroll', zoom).appendChild(zoomCanvas);
    document.body.appendChild(zoom);
    var opener = null;
    function openZoom() {
      opener = document.activeElement;
      zoom.hidden = false;
      document.documentElement.classList.add('is-mapzoom');
      $('.mapzoom__close', zoom).focus();
    }
    function closeZoom() {
      zoom.hidden = true;
      document.documentElement.classList.remove('is-mapzoom');
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }
    $('.mapzoom__close', zoom).addEventListener('click', closeZoom);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !zoom.hidden) closeZoom(); });
    $$('.map__zoom').forEach(function (b) { b.addEventListener('click', openZoom); });
    canvas.addEventListener('click', function (e) { if (!e.target.closest('.map__spot')) openZoom(); });

    // ブロックを押したら席種へ（ページ内のマップでも、拡大表示でも）
    document.addEventListener('click', function (e) {
      var spot = e.target.closest && e.target.closest('.map__spot');
      if (!spot) return;
      e.preventDefault();
      var list = cardsFor(spot.dataset.map);
      if (!list.length) return;
      if (!zoom.hidden) closeZoom();
      var cat = (list[0].dataset.cat || '').split(' ')[0];
      var btn = $('.filter__btn[data-filter="' + cat + '"]');
      if (btn) btn.click();
      list.forEach(function (c) {
        c.hidden = false;
        c.classList.add('is-in');
        var d = c.closest('details');
        if (d) d.open = true;
      });
      go(list[0]);
      flash(list);
    });

    // 席種の「マップ」を押したらマップへ
    $$('.seat__map', seatsRoot).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        go(map);
        var spots = $$('.map__spot[data-map="' + a.dataset.map + '"]', map);
        // スマホでマップを横にスクロールしているときは、その場所が見えるように寄せる
        if (spots.length && map.scrollWidth > map.clientWidth) {
          map.scrollLeft = spots[0].offsetLeft - map.clientWidth / 2 + spots[0].offsetWidth / 2;
        }
        flash(spots);
      });
    });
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
