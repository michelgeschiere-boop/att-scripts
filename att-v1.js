/* ATT · Aviation Talent Training — site script
   Laden in site footer (defer), na GSAP, ScrollTrigger en Lenis.
   Elke module draait los in safe(): één fout legt de rest niet stil. */
(function () {
  'use strict';

  var PREFIX = '[att]';
  function safe(name, fn) {
    try { fn(); } catch (e) { console.warn(PREFIX + ' ' + name + ':', e); }
  }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';

  // Toetsenbord: Enter/Spatie op role="button"/"tab" elementen
  function onActivate(el, fn) {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
    });
  }

  function init() {
    if (hasST) gsap.registerPlugin(ScrollTrigger);

    /* 0. Inhoudsopgave blogartikel: [data-toc-list] gevuld uit de H2's in [data-toc-source].
       Draait vóór Lenis, zodat de ankerlinks meteen smooth scrollen. Geen H2's = kaart weg. */
    safe('toc', function () {
      var list = document.querySelector('[data-toc-list]');
      var source = document.querySelector('[data-toc-source]');
      if (!list) return;
      var card = list.closest('[data-toc]') || list;
      var heads = source ? $$('h2', source) : [];
      if (!heads.length) { card.style.display = 'none'; return; }
      var tpl = list.querySelector('a');
      var used = {};
      list.innerHTML = '';
      heads.forEach(function (h, i) {
        var base = (h.textContent || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'sectie';
        var id = h.id || base;
        while (used[id] || (!h.id && document.getElementById(id))) id = base + '-' + (i + 1);
        used[id] = true;
        h.id = id;
        var a = tpl ? tpl.cloneNode(true) : document.createElement('a');
        a.setAttribute('href', '#' + id);
        var num = a.querySelector('.toc-card_number');
        var txt = a.querySelector('.toc-card_text');
        if (num) num.textContent = (i < 9 ? '0' : '') + (i + 1);
        if (txt) txt.textContent = h.textContent; else a.textContent = h.textContent;
        list.appendChild(a);
      });
    });

    /* 1. Lenis smooth scroll + ankerlinks */
    safe('lenis', function () {
      if (reduceMotion || typeof window.Lenis === 'undefined') return;
      var lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1 });
      window.attLenis = lenis;
      if (hasST) {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
      }
      // Ankers: ook "/#id" en "pagina#id" op dezelfde pagina. De eerste kop in de sectie komt
      // net onder de navbar (navbar-onderkant + data-anchor-gap of 3em), niet tegen de bovenkant.
      function anchorY(target) {
        var nav = document.querySelector('.navbar_component, [data-nav], nav');
        var navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
        var fs = parseFloat(getComputedStyle(document.body).fontSize) || 16;
        var gap = parseFloat(target.getAttribute('data-anchor-gap')) || 3;
        var head = target.querySelector('h1, h2, h3, [data-anchor-target]') || target;
        // offsetTop-keten negeert transforms (reveal-animaties schuiven koppen tijdelijk omlaag)
        var docTop = function (el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
        var headTop = docTop(head);
        var secTop = docTop(target);
        // nooit verder dan de sectie-bovenkant naar boven schuiven
        return Math.max(secTop - navBottom, headTop - navBottom - gap * fs);
      }
      function goTo(hash, immediate) {
        var target = hash && hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
        if (!target) return false;
        lenis.scrollTo(anchorY(target), { immediate: !!immediate, lerp: immediate ? undefined : 0.1 });
        return true;
      }
      $$('a[href*="#"]').forEach(function (a) {
        var url;
        try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
        if (url.origin !== location.origin || url.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '') || url.hash.length < 2) return;
        a.addEventListener('click', function (e) {
          if (!goTo(url.hash)) return;
          e.preventDefault();
          e.stopPropagation(); // Webflow's eigen anker-scroll (gedelegeerd op document) niet laten overnemen
          history.replaceState(null, '', url.hash);
        });
      });
      // Binnenkomen met #id in de URL (vanaf een andere pagina): corrigeer na het laden
      if (location.hash.length > 1) {
        var fix = function () { goTo(location.hash, true); };
        window.addEventListener('load', function () { fix(); setTimeout(fix, 300); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fix);
      }
    });

    /* 2. Navbar mobiel */
    safe('nav', function () {
      var toggle = $('[data-nav-toggle]');
      if (!toggle) return;
      var nav = toggle.closest('nav') || toggle.parentElement;
      function set(open) {
        if (open) nav.setAttribute('data-nav-open', ''); else nav.removeAttribute('data-nav-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
      }
      toggle.addEventListener('click', function (e) {
        e.preventDefault();
        set(!nav.hasAttribute('data-nav-open'));
      });
      $$('.navbar_menu a', nav).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    });

    /* 3. Marquee: lijst klonen tot breed genoeg, oneindige loop */
    safe('marquee', function () {
      $$('[data-marquee]').forEach(function (root) {
        var track = $('[data-marquee-track]', root);
        var list = track && track.firstElementChild;
        if (!track || !list || reduceMotion || !hasGsap) return;
        var w = list.getBoundingClientRect().width;
        if (!w) return;
        var copies = Math.max(1, Math.ceil(root.offsetWidth / w));
        for (var i = 0; i < copies; i++) {
          var c = list.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          track.appendChild(c);
        }
        var speed = parseFloat(root.getAttribute('data-marquee-speed')) || 40; // px per seconde
        var tween = gsap.to(track, { x: -w, duration: w / speed, ease: 'none', repeat: -1 });
        if (hasST) {
          ScrollTrigger.create({
            trigger: root, start: 'top bottom', end: 'bottom top',
            onToggle: function (self) { self.isActive ? tween.play() : tween.pause(); }
          });
        }
      });
    });

    /* 4. Pricing toggle 30/60/90 */
    safe('pricing', function () {
      $$('[data-pricing-root]').forEach(function (root) {
        var opts = $$('[data-pricing-option]', root);
        opts.forEach(function (opt) {
          onActivate(opt, function () {
            root.setAttribute('data-period', opt.getAttribute('data-pricing-option'));
            opts.forEach(function (o) { o.setAttribute('aria-pressed', o === opt ? 'true' : 'false'); });
          });
        });
      });
    });

    /* 5. Accordion (FAQ) */
    safe('accordion', function () {
      $$('[data-accordion-item]').forEach(function (item) {
        var toggle = $('[data-accordion-toggle]', item);
        if (!toggle) return;
        onActivate(toggle, function () {
          var open = !item.hasAttribute('data-open');
          // Eén tegelijk open: de andere items in dezelfde [data-accordion] sluiten
          var group = item.closest('[data-accordion]');
          if (open && group && group.getAttribute('data-accordion-multiple') !== 'true') {
            $$('[data-accordion-item][data-open]', group).forEach(function (other) {
              if (other === item) return;
              other.removeAttribute('data-open');
              var t = $('[data-accordion-toggle]', other);
              if (t) t.setAttribute('aria-expanded', 'false');
            });
          }
          if (open) item.setAttribute('data-open', ''); else item.removeAttribute('data-open');
          toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (hasST) setTimeout(function () { ScrollTrigger.refresh(); }, 450);
        });
      });
    });

    /* 6. Platform-tabs */
    safe('platform-tabs', function () {
      var tabs = $$('[data-platform-tab]');
      if (!tabs.length) return;
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.setAttribute('tabindex', on ? '0' : '-1');
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (tab, i) {
        onActivate(tab, function () { select(tab); });
        tab.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
      select($('[data-platform-tab][aria-selected="true"]') || tabs[0]);
    });

    /* 7. Reviews-carousel: scroll-snap + bolletjes */
    safe('carousel', function () {
      $$('[data-carousel]').forEach(function (root) {
        var track = $('[data-carousel-track]', root);
        var dots = $('[data-carousel-dots]', root);
        if (!track || !dots) return;
        var cards = $$('.review-card', track);
        if (!cards.length) cards = Array.prototype.slice.call(track.children);
        function pages() {
          var per = Math.max(1, Math.round(track.clientWidth / cards[0].getBoundingClientRect().width));
          return Math.max(1, Math.ceil(cards.length / per));
        }
        function build() {
          dots.innerHTML = '';
          var n = pages();
          dots.style.display = n > 1 ? '' : 'none';
          for (var i = 0; i < n; i++) {
            var b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-label', 'Ga naar reviews ' + (i + 1) + ' van ' + n);
            (function (idx) {
              b.addEventListener('click', function () {
                track.scrollTo({ left: idx * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
              });
            })(i);
            dots.appendChild(b);
          }
          update();
        }
        function update() {
          var max = track.scrollWidth - track.clientWidth;
          var n = dots.children.length;
          var idx = max > 0 ? Math.round((track.scrollLeft / max) * (n - 1)) : 0;
          Array.prototype.forEach.call(dots.children, function (b, i) {
            b.setAttribute('aria-current', i === idx ? 'true' : 'false');
          });
        }
        // Pijltjes: één pagina (zichtbare breedte) terug/vooruit
        var prev = $('[data-carousel-prev]', root);
        var next = $('[data-carousel-next]', root);
        function go(dir) {
          track.scrollBy({ left: dir * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        function updateArrows() {
          var max = track.scrollWidth - track.clientWidth - 2;
          if (prev) prev.setAttribute('aria-disabled', track.scrollLeft <= 2 ? 'true' : 'false');
          if (next) next.setAttribute('aria-disabled', track.scrollLeft >= max ? 'true' : 'false');
        }
        [[prev, -1], [next, 1]].forEach(function (pair) {
          var el = pair[0];
          if (!el) return;
          if (el.tagName !== 'BUTTON') { el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); }
          onActivate(el, function (e) { if (e) e.preventDefault(); go(pair[1]); });
        });
        track.addEventListener('scroll', function () { requestAnimationFrame(function () { update(); updateArrows(); }); }, { passive: true });
        var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { build(); updateArrows(); }, 200); });
        build();
        updateArrows();
      });
    });

    /* 8. Step timeline (Osmo-patroon): lijn vult mee met scroll */
    safe('step-timeline', function () {
      if (!hasST) return;
      $$('[data-step-timeline]').forEach(function (root) {
        var items = $$('[data-step-timeline-item]', root);
        var fill = $('[data-step-timeline-fill]', root);
        if (!items.length) return;
        if (fill) gsap.set(fill, { scaleY: 0, transformOrigin: 'top center' });
        if (reduceMotion) {
          if (fill) gsap.set(fill, { scaleY: 1 });
          items.forEach(function (it) { it.setAttribute('data-status', 'active'); });
          items[items.length - 1].setAttribute('data-current', '');
          return;
        }
        if (fill) {
          gsap.to(fill, {
            scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: root, start: 'top 60%', end: 'bottom 60%', scrub: true }
          });
        }
        function setCurrent() {
          var cur = null;
          items.forEach(function (it) { if (it.getAttribute('data-status') === 'active') cur = it; });
          items.forEach(function (it) { if (it === cur) it.setAttribute('data-current', ''); else it.removeAttribute('data-current'); });
        }
        items.forEach(function (it) {
          var marker = $('[data-step-timeline-marker]', it) || it;
          ScrollTrigger.create({
            trigger: marker, start: 'center 60%',
            onEnter: function () { it.setAttribute('data-status', 'active'); setCurrent(); },
            onLeaveBack: function () { it.removeAttribute('data-status'); setCurrent(); }
          });
        });
      });
    });

    /* 8b. Stacking cards 3D (naar Osmo Supply "Stacking Cards 3D")
       [data-stack-item] op opeenvolgende secties: ze worden live in één wrapper [data-stack] gezet,
       plakken (sticky) en de bedekte kaart [data-stack-card] kantelt naar achteren en dimt.
       Aanpassing t.o.v. Osmo: kaarten hebben een eigen hoogte (inhoud), dus de sticky-top en de
       kantel-timing worden per kaart berekend en met ScrollTrigger (scrub) aangestuurd.
       Alleen desktop (>= 992px) en zonder reduced motion; op mobiel blijven het gewone secties. */
    safe('stack', function () {
      var items = $$('[data-stack-item]');
      if (items.length < 2) return;
      var groups = [];
      items.forEach(function (el) {
        var last = groups[groups.length - 1];
        if (last && last[last.length - 1].nextElementSibling === el) last.push(el); else groups.push([el]);
      });
      var wraps = [];
      groups.forEach(function (g) {
        if (g.length < 2) return;
        var wrap = document.createElement('div');
        wrap.setAttribute('data-stack', '');
        g[0].parentNode.insertBefore(wrap, g[0]);
        g.forEach(function (el) { wrap.appendChild(el); });
        wraps.push({ wrap: wrap, items: g });
      });
      if (!hasST || !wraps.length) return;

      gsap.matchMedia().add('(min-width: 992px) and (prefers-reduced-motion: no-preference)', function () {
        var undo = [];
        wraps.forEach(function (w) {
          var its = w.items;
          function layout() {
            var vh = window.innerHeight, gap = vh * 0.1;
            its.forEach(function (el) {
              el.style.position = 'sticky';
              el.style.top = Math.min(gap, vh - el.offsetHeight - gap * 0.5) + 'px';
            });
          }
          layout();
          ScrollTrigger.addEventListener('refreshInit', layout);
          its.forEach(function (el, i) {
            if (i === its.length - 1) return;
            var next = its[i + 1];
            var card = el.querySelector('[data-stack-card]') || el.firstElementChild;
            var fs = parseFloat(getComputedStyle(card).fontSize) || 16;
            gsap.set(card, { transformOrigin: '50% 100%', transformPerspective: 60 * fs, filter: 'blur(0px) contrast(1) brightness(1)' });
            gsap.to(card, {
              rotationX: 25, scale: 0.85, filter: 'blur(1.5px) contrast(0.6) brightness(1.2)', ease: 'none',
              scrollTrigger: {
                trigger: next, start: 'top bottom', scrub: true, invalidateOnRefresh: true,
                end: function () { return 'top ' + (parseFloat(next.style.top) || 0) + 'px'; }
              }
            });
          });
          undo.push(function () {
            ScrollTrigger.removeEventListener('refreshInit', layout);
            its.forEach(function (el) { el.style.position = ''; el.style.top = ''; });
          });
        });
        return function () { undo.forEach(function (f) { f(); }); };
      });
    });

    /* 9. Elements Reveal on Scroll (Osmo Supply)
       [data-reveal-group] op een wrapper: directe kinderen komen gestaffeld in beeld.
       [data-reveal-group-nested] op een kind: díe kinderen staffelen apart.
       Opties: data-stagger (ms, 100), data-distance (2em), data-start ('top 80%'),
       data-ignore="true" (overslaan) / "false" (parent van nested meenemen).
       data-reveal-content op een nested groep: de kaarten zelf (rand/achtergrond) blijven
       staan en alleen hun inhoud komt gestaffeld in beeld (data-content-stagger, ms, 80).
       Aanpassing t.o.v. Osmo: kinderen met display:contents (Webflow component-slots)
       worden doorgeprikt, zodat hun inhoud animeert. */
    safe('reveal', function () {
      var html = document.documentElement;
      function done() { html.classList.remove('att-reveal'); }
      if (!hasST) { done(); return; }

      function kids(el) {
        var out = [];
        Array.prototype.forEach.call(el.children, function (c) {
          if (c.nodeType !== 1) return;
          if (getComputedStyle(c).display === 'contents') out = out.concat(kids(c));
          else out.push(c);
        });
        return out;
      }

      $$('[data-reveal-group]').forEach(function (groupEl) {
        var groupStaggerSec = (parseFloat(groupEl.getAttribute('data-stagger')) || 100) / 1000;
        var groupDistance = groupEl.getAttribute('data-distance') || '2em';
        var triggerStart = groupEl.getAttribute('data-start') || 'top 80%';
        var animDuration = 0.8;
        var animEase = 'power4.inOut';

        if (reduceMotion) { gsap.set(groupEl, { clearProps: 'all', y: 0, autoAlpha: 1 }); return; }

        var directChildren = kids(groupEl);

        if (!directChildren.length) {
          gsap.set(groupEl, { y: groupDistance, autoAlpha: 0 });
          ScrollTrigger.create({
            trigger: groupEl, start: triggerStart, once: true,
            onEnter: function () {
              gsap.to(groupEl, { y: 0, autoAlpha: 1, duration: animDuration, ease: animEase,
                onComplete: function () { gsap.set(groupEl, { clearProps: 'all' }); } });
            }
          });
          return;
        }

        var slots = [];
        directChildren.forEach(function (child) {
          var nestedGroup = child.matches('[data-reveal-group-nested]') ? child : child.querySelector(':scope [data-reveal-group-nested]');
          if (nestedGroup) {
            var includeParent = child.getAttribute('data-ignore') !== 'true' && (
              child.getAttribute('data-ignore') === 'false' || nestedGroup.getAttribute('data-ignore') === 'false');
            var notIgnored = function (el) { return el.getAttribute('data-ignore') !== 'true'; };
            var nestedChildren = kids(nestedGroup).filter(notIgnored);
            var nestedMs = parseFloat(nestedGroup.getAttribute('data-stagger'));
            var nestedStaggerSec = isNaN(nestedMs) ? groupStaggerSec : nestedMs / 1000;
            var targets = [];
            if (nestedGroup.hasAttribute('data-reveal-content')) {
              var innerMs = parseFloat(nestedGroup.getAttribute('data-content-stagger'));
              var innerSec = isNaN(innerMs) ? 0.08 : innerMs / 1000;
              nestedChildren.forEach(function (card, ci) {
                kids(card).filter(notIgnored).forEach(function (el, j) {
                  targets.push({ el: el, offset: ci * nestedStaggerSec + j * innerSec });
                });
              });
            } else {
              nestedChildren.forEach(function (el, i) { targets.push({ el: el, offset: i * nestedStaggerSec }); });
            }
            slots.push({ type: 'nested', parentEl: child, nestedEl: nestedGroup, includeParent: includeParent, targets: targets });
          } else {
            if (child.getAttribute('data-ignore') === 'true') return;
            slots.push({ type: 'item', el: child });
          }
        });

        slots.forEach(function (slot) {
          if (slot.type === 'item') {
            var isNestedSelf = slot.el.matches('[data-reveal-group-nested]');
            var distance = isNestedSelf ? groupDistance : slot.el.getAttribute('data-distance') || groupDistance;
            gsap.set(slot.el, { y: distance, autoAlpha: 0 });
          } else {
            if (slot.includeParent) gsap.set(slot.parentEl, { y: groupDistance, autoAlpha: 0 });
            var nestedDistance = slot.nestedEl.getAttribute('data-distance') || groupDistance;
            slot.targets.forEach(function (t) { gsap.set(t.el, { y: nestedDistance, autoAlpha: 0 }); });
          }
        });

        ScrollTrigger.create({
          trigger: groupEl, start: triggerStart, once: true,
          onEnter: function () {
            var tl = gsap.timeline();
            slots.forEach(function (slot, slotIndex) {
              var slotTime = slotIndex * groupStaggerSec;
              if (slot.type === 'item') {
                tl.to(slot.el, { y: 0, autoAlpha: 1, duration: animDuration, ease: animEase,
                  onComplete: function () { gsap.set(slot.el, { clearProps: 'all' }); } }, slotTime);
              } else {
                if (slot.includeParent) {
                  tl.to(slot.parentEl, { y: 0, autoAlpha: 1, duration: animDuration, ease: animEase,
                    onComplete: function () { gsap.set(slot.parentEl, { clearProps: 'all' }); } }, slotTime);
                }
                slot.targets.forEach(function (t) {
                  tl.to(t.el, { y: 0, autoAlpha: 1, duration: animDuration, ease: animEase,
                    onComplete: function () { gsap.set(t.el, { clearProps: 'all' }); } }, slotTime + t.offset);
                });
              }
            });
          }
        });
      });
      done();
    });

    /* 9b. Video-popup: [data-video-popup] of .platform_play met een YouTube-, Vimeo-, Bunny- of
       eigen video-URL (mp4/webm/mov) in de link opent een lightbox. Andere URL's = gewone link. */
    safe('video-popup', function () {
      var triggers = $$('[data-video-popup], .platform_play');
      if (!triggers.length) return;
      function embed(url) {
        var u; try { u = new URL(url, location.href); } catch (e) { return null; }
        var h = u.hostname.replace(/^www\.|^m\./, ''), m;
        if (h === 'youtu.be') m = u.pathname.slice(1);
        else if (/youtube(-nocookie)?\.com$/.test(h)) m = u.searchParams.get('v') || (u.pathname.match(/\/(embed|shorts|live)\/([^/?]+)/) || [])[2];
        if (m) return { type: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m + '?autoplay=1&rel=0&playsinline=1' + (u.searchParams.get('t') ? '&start=' + parseInt(u.searchParams.get('t'), 10) : '') };
        if (/vimeo\.com$/.test(h)) {
          var v = u.pathname.match(/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/);
          if (v) return { type: 'iframe', src: 'https://player.vimeo.com/video/' + v[1] + '?autoplay=1' + ((v[2] || u.searchParams.get('h')) ? '&h=' + (v[2] || u.searchParams.get('h')) : '') };
        }
        if (/mediadelivery\.net$/.test(h)) {
          var b = u.pathname.replace('/play/', '/embed/');
          return { type: 'iframe', src: 'https://iframe.mediadelivery.net' + b + '?autoplay=true&preload=true' };
        }
        if (/\.(mp4|webm|mov|m4v)$/i.test(u.pathname)) return { type: 'video', src: u.href };
        return null;
      }
      var box, stage, lastFocus;
      function build() {
        box = document.createElement('div');
        box.className = 'video-popup';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', 'Video');
        box.innerHTML = '<div class="video-popup_backdrop" data-video-close></div><div class="video-popup_inner"><button type="button" class="video-popup_close" data-video-close aria-label="Sluiten"><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="video-popup_stage"></div></div>';
        document.body.appendChild(box);
        stage = box.querySelector('.video-popup_stage');
        box.addEventListener('click', function (e) { if (e.target.closest('[data-video-close]')) close(); });
        document.addEventListener('keydown', function (e) {
          if (!box.classList.contains('is-open')) return;
          if (e.key === 'Escape') close();
          if (e.key === 'Tab') { e.preventDefault(); box.querySelector('.video-popup_close').focus(); }
        });
      }
      function open(v, title) {
        if (!box) build();
        lastFocus = document.activeElement;
        stage.innerHTML = '';
        var el;
        if (v.type === 'video') {
          el = document.createElement('video');
          el.src = v.src; el.controls = true; el.autoplay = true; el.playsInline = true;
        } else {
          el = document.createElement('iframe');
          el.src = v.src;
          el.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
          el.title = title || 'Video';
        }
        stage.appendChild(el);
        box.classList.add('is-open');
        document.documentElement.classList.add('is-video-open');
        if (window.attLenis) window.attLenis.stop();
        box.querySelector('.video-popup_close').focus();
      }
      function close() {
        box.classList.remove('is-open');
        document.documentElement.classList.remove('is-video-open');
        stage.innerHTML = '';
        if (window.attLenis) window.attLenis.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }
      triggers.forEach(function (t) {
        var url = t.getAttribute('data-video-popup') || t.getAttribute('href') || '';
        var v = embed(url);
        if (!v) {
          if (!url || url === '#') t.addEventListener('click', function (e) { e.preventDefault(); });
          return;
        }
        t.setAttribute('aria-haspopup', 'dialog');
        t.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          open(v, (t.textContent || '').trim());
        });
      });
    });

    /* 10. Layout ververst na fonts/afbeeldingen */
    safe('refresh', function () {
      if (!hasST) return;
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
      window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    });

    // Vangnet: reveal-verberging altijd opheffen, ook als een module faalde
    document.documentElement.classList.remove('att-reveal');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
