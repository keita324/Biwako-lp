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
     背景写真の切り替え（右下に枚数と進み具合を表示）
     ------------------------------------------------------------------ */
  (function slides() {
    var items = $$('.hero__slide');
    var bars = $$('.hero__bars i');
    var count = $('.hero__count b');
    if (items.length < 2) return;
    // 2枚目以降はページ表示後に読み込む
    window.addEventListener('load', function () {
      items.forEach(function (el) {
        var img = $('img', el);
        if (img && img.dataset.src) img.src = img.dataset.src;
      });
    });
    if (reduceMotion) return;
    var index = 0;
    var DURATION = 7000;
    function show(next) {
      var current = items[index];
      current.classList.add('is-leaving');
      current.classList.remove('is-active');
      items[next].classList.add('is-active');
      setTimeout(function () { current.classList.remove('is-leaving'); }, 2600);
      bars.forEach(function (b, i) {
        b.classList.toggle('is-active', i === next);
        b.classList.toggle('is-done', i < next);
      });
      if (count) count.textContent = ('0' + (next + 1)).slice(-2);
      index = next;
    }
    setInterval(function () {
      if (document.hidden) return;
      var next = (index + 1) % items.length;
      var img = $('img', items[next]);
      if (!img || !img.complete || !img.naturalWidth) return;
      show(next);
    }, DURATION);
  })();

  /* ------------------------------------------------------------------
     写真を流す（途切れないように中身を複製する）
     ------------------------------------------------------------------ */
  if (!reduceMotion) {
    $$('.track').forEach(function (track) {
      $$('.tile', track).forEach(function (tile) {
        track.appendChild(tile.cloneNode(true));
      });
    });
    document.documentElement.classList.add('is-marquee');
  }

  /* ------------------------------------------------------------------
     ヘッダー：スクロールしたら背景をつける
     ------------------------------------------------------------------ */
  (function header() {
    var header = $('#header');
    if (!header) return;
    var ticking = false;
    function update() {
      ticking = false;
      header.classList.toggle('is-scrolled', window.scrollY > Math.min(window.innerHeight * 0.6, 420));
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ------------------------------------------------------------------
     席種：カテゴリごとにまとめ、「すべて」では各カテゴリの先頭だけ表示
     ------------------------------------------------------------------ */
  (function seats() {
    var root = $('#seats');
    if (!root) return;
    var buttons = $$('.filter__btn');
    var groups = buttons
      .filter(function (b) { return b.dataset.filter !== 'all'; })
      .map(function (b) { return { id: b.dataset.filter, label: b.textContent.trim(), cards: [], expanded: false }; });
    var byId = {};
    groups.forEach(function (g) { byId[g.id] = g; });

    // カードを各カテゴリへ振り分ける（複数カテゴリの席種は複製して両方に入れる）
    $$('.seat', root).forEach(function (card) {
      $$('a.btn--buy', card).forEach(function (a) {
        if (card.classList.contains('is-soldout')) {
          a.setAttribute('aria-disabled', 'true');
          a.setAttribute('tabindex', '-1');
        }
      });
      (card.dataset.cat || '').split(' ').forEach(function (cat, i) {
        var g = byId[cat];
        if (!g) return;
        g.cards.push(i === 0 ? card : card.cloneNode(true));
      });
      card.remove();
    });

    // 説明文が長いカードは3行で折りたたむ
    groups.forEach(function (g) {
      g.cards.forEach(function (card) {
        var desc = $('.seat__desc', card);
        if (!desc || desc.textContent.trim().length < 70) return;
        desc.classList.add('is-clamped');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seat__toggle';
        btn.textContent = '詳しく見る';
        btn.setAttribute('aria-expanded', 'false');
        btn.addEventListener('click', function () {
          var open = desc.classList.toggle('is-open');
          btn.textContent = open ? '閉じる' : '詳しく見る';
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        desc.insertAdjacentElement('afterend', btn);
      });
    });

    groups.forEach(function (g) {
      // 販売中の席種を先に
      g.cards.sort(function (a, b) {
        return a.classList.contains('is-soldout') - b.classList.contains('is-soldout');
      });
      var open = g.cards.filter(function (c) { return !c.classList.contains('is-soldout'); }).length;

      var box = document.createElement('section');
      box.className = 'seatgroup';
      box.id = 'seats-' + g.id;
      var head = document.createElement('div');
      head.className = 'seatgroup__head';
      head.innerHTML = '<h3 class="seatgroup__title"></h3><p class="seatgroup__meta"></p>';
      $('.seatgroup__title', head).textContent = g.label;
      $('.seatgroup__meta', head).innerHTML =
        g.cards.length + '席種' +
        (open ? '<span class="seatgroup__open">販売中 ' + open + '</span>' : '<span class="seatgroup__closed">すべて予定枚数終了</span>');
      var grid = document.createElement('div');
      grid.className = 'seats__grid';
      g.cards.forEach(function (c) { grid.appendChild(c); });
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'seatgroup__more';
      more.setAttribute('aria-controls', box.id);
      more.addEventListener('click', function () {
        g.expanded = !g.expanded;
        apply(current);
        if (!g.expanded) {
          var top = box.getBoundingClientRect().top + window.scrollY - 100;
          window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
      box.appendChild(head);
      box.appendChild(grid);
      box.appendChild(more);
      root.appendChild(box);
      g.box = box; g.more = more;
    });

    function preview() {
      if (window.matchMedia('(min-width: 1100px)').matches) return 3;
      return 2;
    }

    var current = 'all';
    function apply(filter) {
      current = filter;
      var n = preview();
      groups.forEach(function (g) {
        var showGroup = filter === 'all' || filter === g.id;
        g.box.hidden = !showGroup;
        if (!showGroup) return;
        var limit = filter === 'all' && !g.expanded ? n : Infinity;
        g.cards.forEach(function (c, i) { c.hidden = i >= limit; });
        var rest = g.cards.length - n;
        var needMore = filter === 'all' && rest > 0;
        g.more.hidden = !needMore;
        g.more.setAttribute('aria-expanded', g.expanded ? 'true' : 'false');
        g.more.textContent = g.expanded ? '閉じる' : '残り' + rest + '席種を見る';
      });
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
    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { apply(current); }, 150);
    });
    apply('all');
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
     メニュー：現在地の表示と開閉
     ------------------------------------------------------------------ */
  (function nav() {
    var nav = $('#gnav');
    var btn = $('.menu-btn');
    var header = $('#header');
    if (!nav) return;
    var links = $$('.gnav__list a', nav);
    $$('.gnav__list li', nav).forEach(function (li, i) { li.style.setProperty('--i', i); });

    function close() {
      nav.classList.remove('is-open');
      if (header) header.classList.remove('is-open');
      document.body.classList.remove('is-menu-open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
    if (btn) {
      btn.addEventListener('click', function () {
        var open = !nav.classList.contains('is-open');
        nav.classList.toggle('is-open', open);
        if (header) header.classList.toggle('is-open', open);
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
    // ページ上端・下端では現在地の表示を外す
    ['top', 'closing'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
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
