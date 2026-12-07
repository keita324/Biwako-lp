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
