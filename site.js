(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap && !!window.ScrollTrigger;
  const page = (document.querySelector('[data-page]') || {}).dataset?.page || 'home';
  document.documentElement.classList.add('js');
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const store = { get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { sessionStorage.setItem(k,v); } catch(e){} } };
  const P = window.CC_PROJECTS || [];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (!reduce && window.Lenis) {
    lenis = new Lenis();
    if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  /* ---------- Always open pages at the top ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const toTop = () => { if (location.hash === '#partners') return; window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, {immediate: true, force: true}); };
  toTop(); window.addEventListener('load', toTop); window.addEventListener('pageshow', e => { if (e.persisted) toTop(); });
  const goTo = target => {
    const el = typeof target === 'string' ? $(target) : target; if (!el) return;
    if (lenis) lenis.scrollTo(el, {duration: 1.6}); else el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
  };

  /* ---------- Header ---------- */
  const header = $('#header'), brand = $('#brand');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY, dy = y - lastY;
    header.classList.toggle('scrolled', y > 80); brand.classList.toggle('gone', y > 80);
    if (dy < -2 || y <= 160) header.classList.remove('tucked');
    else if (window.innerWidth <= 768 && dy > 2) header.classList.add('tucked');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  /* ---------- Menu ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const openMenu = () => { menu.classList.add('open'); menuBtn.setAttribute('aria-expanded','true'); lenis && lenis.stop(); setTimeout(() => $('#menuClose').focus(), 50); };
  const closeMenu = () => { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded','false'); lenis && lenis.start(); };
  menuBtn.addEventListener('click', openMenu); $('#menuClose').addEventListener('click', closeMenu);

  /* ---------- Page curtain (internal page links) ---------- */
  const curtain = $('#curtain');
  const NAMES = {'index.html':'Home','work.html':'Work','services.html':'Services','about.html':'About','contact.html':'Contact'};
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#') && href.length > 1 && a.hasAttribute('data-scroll')) {
      e.preventDefault(); const wasOpen = menu.classList.contains('open'); if (wasOpen) closeMenu();
      setTimeout(() => goTo(href === '#top' ? document.body : href), wasOpen ? 450 : 0); return;
    }
    const m = href.match(/^([a-z]+\.html)(#[\w-]+)?$/); if (!m) return;
    e.preventDefault();
    if (reduce || !curtain) { location.href = href; return; }
    curtain.querySelector('b').textContent = NAMES[m[1]] || '';
    curtain.classList.remove('out'); curtain.classList.add('in'); store.set('cc-nav', '1');
    setTimeout(() => { location.href = href; }, 620);
    setTimeout(() => { if (!document.hidden) curtain.classList.remove('in'); }, 3500); /* never leave the page covered if the next page is slow or the click was cancelled */
  });
  const fromNav = store.get('cc-nav') === '1'; store.set('cc-nav', '0');
  if (curtain && fromNav && !reduce) { curtain.classList.add('in'); curtain.style.transition = 'none'; requestAnimationFrame(() => { curtain.style.transition = ''; curtain.classList.remove('in'); curtain.classList.add('out'); }); }

  /* ---------- Eyes follow cursor ---------- */
  const eyes = $$('#face .eye');
  if (eyes.length) window.addEventListener('mousemove', e => {
    eyes.forEach(g => {
      const r = g.ownerSVGElement.getBoundingClientRect(), s = r.width / 240;
      const cx = r.left + (+g.dataset.cx) * s, cy = r.top + (+g.dataset.cy) * s;
      const a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(12, Math.hypot(e.clientX - cx, e.clientY - cy) / 30);
      g.querySelector('.pupil').setAttribute('transform', `translate(${(Math.cos(a)*d).toFixed(2)} ${(Math.sin(a)*d*1.05).toFixed(2)})`);
    });
  }, {passive:true});

  /* ---------- Videos: play only when visible ---------- */
  const vio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
    const v = en.target; if (en.isIntersecting) { if (!v.dataset.userPaused) v.play().catch(()=>{}); } else v.pause();
  }), {threshold:.05}) : null;
  const watchVideos = root => vio && $$('video[autoplay]', root).forEach(v => vio.observe(v));
  watchVideos(document);
  const vid = $('#reelVid'), playBtn = $('#reelPlay');
  if (vid && playBtn) {
    const setIcon = () => { const p = vid.paused; $('#icoPause').hidden = p; $('#icoPlay').hidden = !p; playBtn.setAttribute('aria-label', p ? 'Play showreel' : 'Pause showreel'); };
    vid.addEventListener('play', setIcon); vid.addEventListener('pause', setIcon);
    playBtn.addEventListener('click', () => { if (vid.paused) { delete vid.dataset.userPaused; vid.play().catch(()=>{}); } else { vid.dataset.userPaused = '1'; vid.pause(); } });
  }

  /* ---------- Accordions ---------- */
  $$('.svc').forEach(s => {
    const btn = s.querySelector('.svc-btn'), body = s.querySelector('.svc-body');
    btn.addEventListener('click', () => {
      const open = !s.classList.contains('open'); s.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
      body.style.height = open ? body.scrollHeight + 'px' : '0px'; setTimeout(() => hasGsap && ScrollTrigger.refresh(), 550);
    });
  });
  const cImg = $('#cursorImg');
  if (cImg && hasGsap && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const xTo = gsap.quickTo(cImg, 'x', {duration:.5, ease:'power1.out'}), yTo = gsap.quickTo(cImg, 'y', {duration:.5, ease:'power1.out'});
    window.addEventListener('mousemove', e => { xTo(e.clientX - 130); yTo(e.clientY - 98); }, {passive:true});
    $$('.svc[data-img]').forEach(s => {
      s.addEventListener('mouseenter', () => { cImg.src = s.dataset.img; gsap.set(cImg, {display:'block'}); gsap.to(cImg, {opacity:1, duration:.25}); });
      s.addEventListener('mouseleave', () => gsap.to(cImg, {opacity:0, duration:.25, onComplete:() => gsap.set(cImg, {display:'none'})}));
    });
  }
  $$('.sm-col').forEach(col => {
    const h = col.querySelector('h5'), ul = col.querySelector('ul');
    h.addEventListener('click', () => {
      if (innerWidth > 991) return; const open = !col.classList.contains('is-open');
      $$('.sm-col').forEach(c => { c.classList.remove('is-open'); c.querySelector('ul').style.height = ''; });
      if (open) { col.classList.add('is-open'); ul.style.height = ul.scrollHeight + 16 + 'px'; }
    });
  });

  /* ---------- Copy buttons ---------- */
  const copyText = (t, btn, sel) => {
    const done = () => { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => btn.textContent = o, 1400); };
    const fallback = () => { if (sel) { const r = document.createRange(); r.selectNodeContents(sel); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } const o = btn.textContent; btn.textContent = 'Selected, press Ctrl+C'; setTimeout(() => btn.textContent = o, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy, b, b.dataset.sel ? $(b.dataset.sel) : b.previousElementSibling)));

  /* ---------- Case overlay ---------- */
  const cas = $('#case'); let lastFocus = null;
  const fill = id => {
    const c = byId[id]; if (!c) return;
    $('#caseTag').textContent = c.cat; $('#caseTitle').textContent = c.title; $('#caseDesc').textContent = c.desc;
    $('#caseFacts').innerHTML = c.facts.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('#caseGrid').innerHTML = c.media.map(m => m[0] === 'v'
      ? `<div><video src="${m[1]}" poster="${m[2]}" muted loop playsinline autoplay preload="metadata"${m[3] === 'sound' ? ' controls aria-label="' + c.title + ' film, unmute to hear the sound"' : ''}></video></div>`
      : `<div><img src="${m[1]}" alt="${c.title}, work sample" loading="lazy"></div>`).join('');
    watchVideos($('#caseGrid'));
    const i = P.findIndex(p => p.id === id), nxt = P[(i + 1) % P.length];
    $('#caseNextName').textContent = nxt.title; $('#caseNext').dataset.key = nxt.id; cas.scrollTop = 0;
  };
  const openCase = id => { if (!byId[id]) return; lastFocus = document.activeElement; fill(id); cas.classList.add('open'); lenis && lenis.stop(); document.body.style.overflow = 'hidden'; setTimeout(() => $('#caseClose').focus(), 60); };
  const closeCase = () => { cas.classList.remove('open'); $$('#caseGrid video').forEach(v => v.pause()); lenis && lenis.start(); document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); };
  if (cas) {
    document.addEventListener('click', e => { const t = e.target.closest('[data-case]'); if (!t) return; e.preventDefault(); openCase(t.dataset.case); });
    $('#caseClose').addEventListener('click', closeCase);
    $('#caseNext').addEventListener('click', e => fill(e.currentTarget.dataset.key));
    if (location.hash && byId[location.hash.slice(1)]) setTimeout(() => openCase(location.hash.slice(1)), fromNav ? 700 : 300);
  }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (cas && cas.classList.contains('open')) closeCase(); else if (menu.classList.contains('open')) closeMenu(); });

  /* ---------- Back / forward button: the browser can bring a page back exactly as it was left,
     still covered by the page curtain or with the menu open. Reset all of that so the page is usable. ---------- */
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    if (curtain) { curtain.style.transition = 'none'; curtain.classList.remove('in', 'out'); requestAnimationFrame(() => { curtain.style.transition = ''; }); }
    if (menu.classList.contains('open')) closeMenu();
    if (cas && cas.classList.contains('open')) closeCase();
    if (lenis) lenis.start();
    document.body.style.overflow = '';
    if (hasGsap) ScrollTrigger.refresh();
  });

  /* ---------- Work filters ---------- */
  const grid = $('#workGrid');
  if (grid) $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === ch ? 'true' : 'false'));
    const f = ch.dataset.filter, shown = [];
    $$('.card', grid).forEach(card => { const ok = f === 'all' || card.dataset.tags.split(' ').includes(f); card.hidden = !ok; if (ok) shown.push(card); });
    if (hasGsap && !reduce) gsap.fromTo(shown, {y: 24, opacity: 0}, {y: 0, opacity: 1, duration: .6, stagger: .05, ease: 'power2.out'});
    hasGsap && ScrollTrigger.refresh();
  }));

  /* ---------- Brief form: sends to the studio inbox via Web3Forms ---------- */
  const form = $('#briefForm');
  if (form) {
    const status = $('#formStatus'), sendBtn = $('#briefSend'), sent = $('#briefSent');
    const INBOX = 'business@cadrageandco.com';
    const hosted = /^https?:$/.test(location.protocol) && !/(claude\.ai|claudeusercontent|anthropic|localhost|127\.0\.0\.1)/.test(location.hostname);
    const briefText = d => {
      const svcs = d.getAll('service');
      return `Project enquiry for Cadrage & Co.\n\nName: ${d.get('name')}\nCompany: ${d.get('company')||'-'}\nEmail: ${d.get('email')}\nPhone: ${d.get('phone')||'-'}\nServices: ${svcs.length ? svcs.join(', ') : '-'}\nTimeline: ${d.get('timeline')||'-'}\n\n${d.get('message')}`;
    };
    const showFallback = (d, why) => {
      const text = briefText(d);
      const out = $('#briefOut'); out.textContent = text; out.classList.add('show');
      $('#briefMail').href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('Project enquiry from ' + d.get('name')) + '&body=' + encodeURIComponent(text);
      $('#briefCopy').dataset.copy = text; $('#briefActs').hidden = false;
      status.textContent = why + ' Your brief is below. Open it in your email app, or copy it and send it to ' + INBOX + '.';
    };
    const showSent = () => {
      form.hidden = true; sent.hidden = false;
      if (hasGsap) ScrollTrigger.refresh();
      const y = sent.getBoundingClientRect().top + window.scrollY - 120;
      if (lenis) lenis.scrollTo(y, {duration: 1}); else window.scrollTo({top: y, behavior: reduce ? 'auto' : 'smooth'});
      sent.focus({preventScroll: true});
    };
    /* If the quick send is blocked (ad blockers, flaky networks), send the brief the classic way:
       the browser posts the form to Web3Forms, which brings the visitor back here with ?sent=1. */
    const classicSend = d => {
      const back = location.origin + location.pathname + '?sent=1';
      let r = form.querySelector('input[name=redirect]');
      if (!r) { r = document.createElement('input'); r.type = 'hidden'; r.name = 'redirect'; form.appendChild(r); }
      r.value = back;
      const svcs = d.getAll('service');
      form.querySelectorAll('input[name=service]').forEach(el => el.disabled = true);
      let sv = form.querySelector('input[name=services]');
      if (!sv) { sv = document.createElement('input'); sv.type = 'hidden'; sv.name = 'services'; form.appendChild(sv); }
      sv.value = svcs.length ? svcs.join(', ') : '-';
      let rt = form.querySelector('input[name=replyto]');
      if (!rt) { rt = document.createElement('input'); rt.type = 'hidden'; rt.name = 'replyto'; form.appendChild(rt); }
      rt.value = d.get('email');
      if (form.elements._honey) form.elements._honey.disabled = true;
      status.textContent = 'Sending your brief…';
      HTMLFormElement.prototype.submit.call(form);
    };
    if (/[?&]sent=1\b/.test(location.search)) {
      history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(showSent, 300);
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.elements._honey.value) return;
      const req = ['name', 'email', 'message'].map(n => form.elements[n]);
      let bad = null;
      req.forEach(el => { const ok = el.value.trim() && (el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())); el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = el; });
      if (bad) { status.textContent = 'Add your name, a valid email and a few lines about the project, then send again.'; bad.focus(); return; }
      const d = new FormData(form);
      if (!hosted) { showFallback(d, 'This preview cannot send forms.'); return; }
      sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; status.textContent = '';
      const payload = {};
      for (const [k, v] of d.entries()) { if (k === '_honey') continue; payload[k] = payload[k] ? payload[k] + ', ' + v : v; }
      payload.replyto = payload.email;
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify(payload), signal: ctrl.signal });
        const json = await res.json().catch(() => ({}));
        if (res.ok && (json.success === true || json.success === 'true')) { form.reset(); showSent(); }
        else showFallback(d, 'We could not send your brief just now.');
      } catch (err) {
        clearTimeout(timer); classicSend(d); return;
      } finally { clearTimeout(timer); sendBtn.disabled = false; sendBtn.textContent = 'Send brief'; }
    });
    $('#briefAgain').addEventListener('click', () => { sent.hidden = true; form.hidden = false; $('#briefOut').classList.remove('show'); $('#briefActs').hidden = true; status.textContent = ''; $('#fName').focus(); });
    const bc = $('#briefCopy'); bc.addEventListener('click', () => copyText(bc.dataset.copy || '', bc, $('#briefOut')));
  }

  /* ---------- Cal.com inline booking ---------- */
  const calBox = $('#calInline'), calFb = $('#calFallback');
  if (calBox && calFb) {
    const check = () => { const f = calBox.querySelector('iframe'); if (f) { calFb.classList.add('gone'); return true; } return false; };
    if (!check()) { const mo = new MutationObserver(() => { if (check()) mo.disconnect(); }); mo.observe(calBox, {childList: true, subtree: true}); }
  }

  /* ---------- Marquee ---------- */
  $$('.marquee').forEach(m => {
    m.innerHTML += m.innerHTML.replace(/<div class="logo-tile"/g, '<div class="logo-tile" aria-hidden="true"');
    if (reduce || !hasGsap) return;
    const dir = +m.dataset.dir;
    const tw = gsap.fromTo(m, {xPercent: dir > 0 ? 0 : -50}, {xPercent: dir > 0 ? -50 : 0, duration: 42, ease: 'none', repeat: -1});
    m.addEventListener('mouseenter', () => tw.pause()); m.addEventListener('mouseleave', () => tw.resume());
  });

  /* ---------- Split helpers ---------- */
  const splitChars = el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'word';
          [...part].forEach(ch => { const s = document.createElement('span'); s.className = 'char'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    if (!el.hasAttribute('aria-label') && el.tagName !== 'DIV') el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el); return $$('.char', el);
  };
  const splitLines = el => {
    const words = el.textContent.trim().split(/\s+/); el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    const lines = []; let top = null;
    $$('.w', el).forEach(w => { if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; } lines[lines.length - 1].push(w.textContent); });
    el.innerHTML = lines.map(l => `<span class="line">${l.join(' ')}</span>`).join(''); return $$('.line', el);
  };

  /* ---------- Motion ---------- */
  const loader = $('#loader');
  const start = () => {
    const firstVisit = page === 'home' && store.get('cc-seen') !== '1' && !fromNav;
    store.set('cc-seen', '1');
    if (loader) { if (!firstVisit || reduce || !hasGsap) loader.remove(); else { setTimeout(() => { $('.vf').style.opacity = 0; }, 1150); setTimeout(() => loader.classList.add('up'), 1400); setTimeout(() => loader.remove(), 2300); } }
    if (reduce || !hasGsap) return;
    const delay = firstVisit ? 1.55 : fromNav ? .45 : .15;

    /* intro */
    const introChars = $$('[data-split]').flatMap(splitChars);
    const tl = gsap.timeline({delay});
    tl.fromTo(introChars, {yPercent: 135}, {yPercent: 0, ease: 'power1.out', stagger: .045, duration: .6});
    const lineEl = $('[data-lines]'); if (lineEl) tl.fromTo(splitLines(lineEl), {opacity: 0, y: 30}, {opacity: 1, y: 0, ease: 'power1.out', stagger: .1}, '-=.2');
    if ($('#face')) tl.fromTo('#face', {clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)'}, {clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: .8, ease: 'power1.out'}, '<');
    if ($('.page-intro')) tl.fromTo('.page-intro', {opacity: 0, y: 24}, {opacity: 1, y: 0, duration: .7, ease: 'power2.out'}, '-=.3');

    const mm = gsap.matchMedia();
    mm.add('(min-width: 769px)', () => {
      const box = $('#reelBox');
      if (box) gsap.to(box, {scale: () => Math.max(innerWidth / box.offsetWidth, innerHeight / box.offsetHeight), borderRadius: 0, ease: 'none',
        scrollTrigger: {trigger: box, start: 'center center', end: '+=110%', pin: '#reel', scrub: true, invalidateOnRefresh: true}});
      const cards = $('#cards');
      if (cards) {
        const media = $$('.p-media', cards), rows = $$('.proj-row', cards);
        const mh = () => { const rowsH = rows.reduce((s, r) => s + r.offsetHeight + 1, 0); return Math.round(Math.max(240, Math.min(582, innerHeight - rowsH - 22 - 40))); };
        cards.style.setProperty('--mh', mh() + 'px');
        gsap.set(media, {height: 0, marginBottom: 0}); gsap.set(media[0], {height: () => mh(), marginBottom: 22});
        const ptl = gsap.timeline({scrollTrigger: {trigger: cards, start: 'top top+=20', end: () => '+=' + (media.length - 1) * 340, scrub: 1, pin: true, invalidateOnRefresh: true}});
        media.forEach((m, i) => { if (i < media.length - 1) ptl.to(m, {height: 0, marginBottom: 0, ease: 'none'}).fromTo(media[i + 1], {height: 0, marginBottom: 0}, {height: () => mh(), marginBottom: 22, ease: 'none'}, '<'); });
        return () => gsap.set(media, {clearProps: 'height,marginBottom'});
      }
    });

    /* process cards fly off (FOD work-slide) */
    const slides = $$('.work-slide');
    if (slides.length) {
      const rot = [0, -1.5, -3, -3]; slides.forEach((s, i) => gsap.set(s, {rotation: rot[Math.min(i, 3)] || -3, zIndex: slides.length - i}));
      const stl = gsap.timeline({scrollTrigger: {trigger: '.process', start: 'top top', end: () => '+=' + slides.length * 420, pin: true, scrub: 1.5}});
      slides.forEach((s, i) => { if (i < slides.length - 1) stl.to(s, {xPercent: i % 2 ? -160 : 160, rotation: i % 2 ? -12 : 12, opacity: 0, ease: 'none'}).to(slides[i + 1], {rotation: 0, ease: 'none'}, '<').to(slides[i + 2] || {}, {rotation: -1.5, ease: 'none'}, '<'); });
      const ph = $('.process-h'); if (ph) { const pc = $$('.process-h .ln').flatMap(splitChars); gsap.fromTo(pc, {yPercent: 105}, {yPercent: 0, stagger: .04, duration: .6, ease: 'power1.out', scrollTrigger: {trigger: ph, start: 'top 80%', once: true}}); }
    }

    /* black slab curve */
    $$('.black.curve').forEach(b => gsap.fromTo(b, {borderBottomLeftRadius: '0% 0%', borderBottomRightRadius: '0% 0%'},
      {scrollTrigger: {trigger: b, start: 'bottom bottom', end: 'bottom top', scrub: true}, borderBottomLeftRadius: innerWidth > 768 ? '50% 22%' : '50% 12%', borderBottomRightRadius: innerWidth > 768 ? '50% 22%' : '50% 12%', ease: 'none'}));

    /* headings and blocks rise on enter */
    $$('.h3, .h2, .svc-name, .big-quote, .model, .value, .stat, .svc-detail .svc-cols').forEach(h => gsap.from(h, {yPercent: 30, opacity: 0, duration: .9, ease: 'power2.out', scrollTrigger: {trigger: h, start: 'top 90%', once: true}}));
    if (grid) gsap.from($$('.card', grid), {y: 40, opacity: 0, duration: .8, stagger: .07, ease: 'power2.out', delay: delay + .3});

    /* stats count up */
    $$('.stat strong[data-n]').forEach(s => { const n = +s.dataset.n, o = {v: 0}; gsap.to(o, {v: n, duration: 1.4, ease: 'power2.out', scrollTrigger: {trigger: s, start: 'top 90%', once: true}, onUpdate: () => s.textContent = Math.round(o.v)}); });

    /* ticker */
    const tk = $('#ticker');
    if (tk) gsap.to(tk, {x: () => -(tk.scrollWidth - innerWidth + innerWidth * .1), ease: 'none', scrollTrigger: {trigger: tk, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true}});

    /* footer letters */
    const fChars = $$('#footText .ln').flatMap(splitChars);
    gsap.fromTo(fChars, {yPercent: 105}, {yPercent: 0, ease: 'power1.out', stagger: .035, duration: .6, scrollTrigger: {trigger: '#footText', start: 'top 85%', once: true}});

    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
    if (vid) vid.addEventListener('loadedmetadata', refresh, {once: true});
  };
  const ready = () => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(start);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap && !!window.ScrollTrigger;
  const page = (document.querySelector('[data-page]') || {}).dataset?.page || 'home';
  document.documentElement.classList.add('js');
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const store = { get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { sessionStorage.setItem(k,v); } catch(e){} } };
  const P = window.CC_PROJECTS || [];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (!reduce && window.Lenis) {
    lenis = new Lenis();
    if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  /* ---------- Always open pages at the top ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const toTop = () => { if (location.hash === '#partners') return; window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, {immediate: true, force: true}); };
  toTop(); window.addEventListener('load', toTop); window.addEventListener('pageshow', e => { if (e.persisted) toTop(); });
  const goTo = target => {
    const el = typeof target === 'string' ? $(target) : target; if (!el) return;
    if (lenis) lenis.scrollTo(el, {duration: 1.6}); else el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
  };

  /* ---------- Header ---------- */
  const header = $('#header'), brand = $('#brand');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY, dy = y - lastY;
    header.classList.toggle('scrolled', y > 80); brand.classList.toggle('gone', y > 80);
    if (dy < -2 || y <= 160) header.classList.remove('tucked');
    else if (window.innerWidth <= 768 && dy > 2) header.classList.add('tucked');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  /* ---------- Menu ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const openMenu = () => { menu.classList.add('open'); menuBtn.setAttribute('aria-expanded','true'); lenis && lenis.stop(); setTimeout(() => $('#menuClose').focus(), 50); };
  const closeMenu = () => { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded','false'); lenis && lenis.start(); };
  menuBtn.addEventListener('click', openMenu); $('#menuClose').addEventListener('click', closeMenu);

  /* ---------- Page curtain (internal page links) ---------- */
  const curtain = $('#curtain');
  const NAMES = {'index.html':'Home','work.html':'Work','services.html':'Services','about.html':'About','contact.html':'Contact'};
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#') && href.length > 1 && a.hasAttribute('data-scroll')) {
      e.preventDefault(); const wasOpen = menu.classList.contains('open'); if (wasOpen) closeMenu();
      setTimeout(() => goTo(href === '#top' ? document.body : href), wasOpen ? 450 : 0); return;
    }
    const m = href.match(/^([a-z]+\.html)(#[\w-]+)?$/); if (!m) return;
    e.preventDefault();
    if (reduce || !curtain) { location.href = href; return; }
    curtain.querySelector('b').textContent = NAMES[m[1]] || '';
    curtain.classList.remove('out'); curtain.classList.add('in'); store.set('cc-nav', '1');
    setTimeout(() => { location.href = href; }, 620);
  });
  const fromNav = store.get('cc-nav') === '1'; store.set('cc-nav', '0');
  if (curtain && fromNav && !reduce) { curtain.classList.add('in'); curtain.style.transition = 'none'; requestAnimationFrame(() => { curtain.style.transition = ''; curtain.classList.remove('in'); curtain.classList.add('out'); }); }

  /* ---------- Eyes follow cursor ---------- */
  const eyes = $$('#face .eye');
  if (eyes.length) window.addEventListener('mousemove', e => {
    eyes.forEach(g => {
      const r = g.ownerSVGElement.getBoundingClientRect(), s = r.width / 240;
      const cx = r.left + (+g.dataset.cx) * s, cy = r.top + (+g.dataset.cy) * s;
      const a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(12, Math.hypot(e.clientX - cx, e.clientY - cy) / 30);
      g.querySelector('.pupil').setAttribute('transform', `translate(${(Math.cos(a)*d).toFixed(2)} ${(Math.sin(a)*d*1.05).toFixed(2)})`);
    });
  }, {passive:true});

  /* ---------- Videos: play only when visible ---------- */
  const vio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
    const v = en.target; if (en.isIntersecting) { if (!v.dataset.userPaused) v.play().catch(()=>{}); } else v.pause();
  }), {threshold:.05}) : null;
  const watchVideos = root => vio && $$('video[autoplay]', root).forEach(v => vio.observe(v));
  watchVideos(document);
  const vid = $('#reelVid'), playBtn = $('#reelPlay');
  if (vid && playBtn) {
    const setIcon = () => { const p = vid.paused; $('#icoPause').hidden = p; $('#icoPlay').hidden = !p; playBtn.setAttribute('aria-label', p ? 'Play showreel' : 'Pause showreel'); };
    vid.addEventListener('play', setIcon); vid.addEventListener('pause', setIcon);
    playBtn.addEventListener('click', () => { if (vid.paused) { delete vid.dataset.userPaused; vid.play().catch(()=>{}); } else { vid.dataset.userPaused = '1'; vid.pause(); } });
  }

  /* ---------- Accordions ---------- */
  $$('.svc').forEach(s => {
    const btn = s.querySelector('.svc-btn'), body = s.querySelector('.svc-body');
    btn.addEventListener('click', () => {
      const open = !s.classList.contains('open'); s.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
      body.style.height = open ? body.scrollHeight + 'px' : '0px'; setTimeout(() => hasGsap && ScrollTrigger.refresh(), 550);
    });
  });
  const cImg = $('#cursorImg');
  if (cImg && hasGsap && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const xTo = gsap.quickTo(cImg, 'x', {duration:.5, ease:'power1.out'}), yTo = gsap.quickTo(cImg, 'y', {duration:.5, ease:'power1.out'});
    window.addEventListener('mousemove', e => { xTo(e.clientX - 130); yTo(e.clientY - 98); }, {passive:true});
    $$('.svc[data-img]').forEach(s => {
      s.addEventListener('mouseenter', () => { cImg.src = s.dataset.img; gsap.set(cImg, {display:'block'}); gsap.to(cImg, {opacity:1, duration:.25}); });
      s.addEventListener('mouseleave', () => gsap.to(cImg, {opacity:0, duration:.25, onComplete:() => gsap.set(cImg, {display:'none'})}));
    });
  }
  $$('.sm-col').forEach(col => {
    const h = col.querySelector('h5'), ul = col.querySelector('ul');
    h.addEventListener('click', () => {
      if (innerWidth > 991) return; const open = !col.classList.contains('is-open');
      $$('.sm-col').forEach(c => { c.classList.remove('is-open'); c.querySelector('ul').style.height = ''; });
      if (open) { col.classList.add('is-open'); ul.style.height = ul.scrollHeight + 16 + 'px'; }
    });
  });

  /* ---------- Copy buttons ---------- */
  const copyText = (t, btn, sel) => {
    const done = () => { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => btn.textContent = o, 1400); };
    const fallback = () => { if (sel) { const r = document.createRange(); r.selectNodeContents(sel); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } const o = btn.textContent; btn.textContent = 'Selected, press Ctrl+C'; setTimeout(() => btn.textContent = o, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  };
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy, b, b.dataset.sel ? $(b.dataset.sel) : b.previousElementSibling)));

  /* ---------- Case overlay ---------- */
  const cas = $('#case'); let lastFocus = null;
  const fill = id => {
    const c = byId[id]; if (!c) return;
    $('#caseTag').textContent = c.cat; $('#caseTitle').textContent = c.title; $('#caseDesc').textContent = c.desc;
    $('#caseFacts').innerHTML = c.facts.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('#caseGrid').innerHTML = c.media.map(m => m[0] === 'v'
      ? `<div><video src="${m[1]}" poster="${m[2]}" muted loop playsinline autoplay preload="metadata"${m[3] === 'sound' ? ' controls aria-label="' + c.title + ' film, unmute to hear the sound"' : ''}></video></div>`
      : `<div><img src="${m[1]}" alt="${c.title}, work sample" loading="lazy"></div>`).join('');
    watchVideos($('#caseGrid'));
    const i = P.findIndex(p => p.id === id), nxt = P[(i + 1) % P.length];
    $('#caseNextName').textContent = nxt.title; $('#caseNext').dataset.key = nxt.id; cas.scrollTop = 0;
  };
  const openCase = id => { if (!byId[id]) return; lastFocus = document.activeElement; fill(id); cas.classList.add('open'); lenis && lenis.stop(); document.body.style.overflow = 'hidden'; setTimeout(() => $('#caseClose').focus(), 60); };
  const closeCase = () => { cas.classList.remove('open'); $$('#caseGrid video').forEach(v => v.pause()); lenis && lenis.start(); document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); };
  if (cas) {
    document.addEventListener('click', e => { const t = e.target.closest('[data-case]'); if (!t) return; e.preventDefault(); openCase(t.dataset.case); });
    $('#caseClose').addEventListener('click', closeCase);
    $('#caseNext').addEventListener('click', e => fill(e.currentTarget.dataset.key));
    if (location.hash && byId[location.hash.slice(1)]) setTimeout(() => openCase(location.hash.slice(1)), fromNav ? 700 : 300);
  }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (cas && cas.classList.contains('open')) closeCase(); else if (menu.classList.contains('open')) closeMenu(); });

  /* ---------- Work filters ---------- */
  const grid = $('#workGrid');
  if (grid) $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === ch ? 'true' : 'false'));
    const f = ch.dataset.filter, shown = [];
    $$('.card', grid).forEach(card => { const ok = f === 'all' || card.dataset.tags.split(' ').includes(f); card.hidden = !ok; if (ok) shown.push(card); });
    if (hasGsap && !reduce) gsap.fromTo(shown, {y: 24, opacity: 0}, {y: 0, opacity: 1, duration: .6, stagger: .05, ease: 'power2.out'});
    hasGsap && ScrollTrigger.refresh();
  }));

  /* ---------- Brief form: sends to the studio inbox via Web3Forms ---------- */
  const form = $('#briefForm');
  if (form) {
    const status = $('#formStatus'), sendBtn = $('#briefSend'), sent = $('#briefSent');
    const INBOX = 'business@cadrageandco.com';
    const hosted = /^https?:$/.test(location.protocol) && !/(claude\.ai|claudeusercontent|anthropic|localhost|127\.0\.0\.1)/.test(location.hostname);
    const briefText = d => {
      const svcs = d.getAll('service');
      return `Project enquiry for Cadrage & Co.\n\nName: ${d.get('name')}\nCompany: ${d.get('company')||'-'}\nEmail: ${d.get('email')}\nPhone: ${d.get('phone')||'-'}\nServices: ${svcs.length ? svcs.join(', ') : '-'}\nTimeline: ${d.get('timeline')||'-'}\n\n${d.get('message')}`;
    };
    const showFallback = (d, why) => {
      const text = briefText(d);
      const out = $('#briefOut'); out.textContent = text; out.classList.add('show');
      $('#briefMail').href = 'mailto:' + INBOX + '?subject=' + encodeURIComponent('Project enquiry from ' + d.get('name')) + '&body=' + encodeURIComponent(text);
      $('#briefCopy').dataset.copy = text; $('#briefActs').hidden = false;
      status.textContent = why + ' Your brief is below. Open it in your email app, or copy it and send it to ' + INBOX + '.';
    };
    const showSent = () => {
      form.hidden = true; sent.hidden = false;
      if (hasGsap) ScrollTrigger.refresh();
      const y = sent.getBoundingClientRect().top + window.scrollY - 120;
      if (lenis) lenis.scrollTo(y, {duration: 1}); else window.scrollTo({top: y, behavior: reduce ? 'auto' : 'smooth'});
      sent.focus({preventScroll: true});
    };
    /* If the quick send is blocked (ad blockers, flaky networks), send the brief the classic way:
       the browser posts the form to Web3Forms, which brings the visitor back here with ?sent=1. */
    const classicSend = d => {
      const back = location.origin + location.pathname + '?sent=1';
      let r = form.querySelector('input[name=redirect]');
      if (!r) { r = document.createElement('input'); r.type = 'hidden'; r.name = 'redirect'; form.appendChild(r); }
      r.value = back;
      const svcs = d.getAll('service');
      form.querySelectorAll('input[name=service]').forEach(el => el.disabled = true);
      let sv = form.querySelector('input[name=services]');
      if (!sv) { sv = document.createElement('input'); sv.type = 'hidden'; sv.name = 'services'; form.appendChild(sv); }
      sv.value = svcs.length ? svcs.join(', ') : '-';
      let rt = form.querySelector('input[name=replyto]');
      if (!rt) { rt = document.createElement('input'); rt.type = 'hidden'; rt.name = 'replyto'; form.appendChild(rt); }
      rt.value = d.get('email');
      if (form.elements._honey) form.elements._honey.disabled = true;
      status.textContent = 'Sending your brief…';
      HTMLFormElement.prototype.submit.call(form);
    };
    if (/[?&]sent=1\b/.test(location.search)) {
      history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(showSent, 300);
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.elements._honey.value) return;
      const req = ['name', 'email', 'message'].map(n => form.elements[n]);
      let bad = null;
      req.forEach(el => { const ok = el.value.trim() && (el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())); el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = el; });
      if (bad) { status.textContent = 'Add your name, a valid email and a few lines about the project, then send again.'; bad.focus(); return; }
      const d = new FormData(form);
      if (!hosted) { showFallback(d, 'This preview cannot send forms.'); return; }
      sendBtn.disabled = true; sendBtn.textContent = 'Sending…'; status.textContent = '';
      const payload = {};
      for (const [k, v] of d.entries()) { if (k === '_honey') continue; payload[k] = payload[k] ? payload[k] + ', ' + v : v; }
      payload.replyto = payload.email;
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify(payload), signal: ctrl.signal });
        const json = await res.json().catch(() => ({}));
        if (res.ok && (json.success === true || json.success === 'true')) { form.reset(); showSent(); }
        else showFallback(d, 'We could not send your brief just now.');
      } catch (err) {
        clearTimeout(timer); classicSend(d); return;
      } finally { clearTimeout(timer); sendBtn.disabled = false; sendBtn.textContent = 'Send brief'; }
    });
    $('#briefAgain').addEventListener('click', () => { sent.hidden = true; form.hidden = false; $('#briefOut').classList.remove('show'); $('#briefActs').hidden = true; status.textContent = ''; $('#fName').focus(); });
    const bc = $('#briefCopy'); bc.addEventListener('click', () => copyText(bc.dataset.copy || '', bc, $('#briefOut')));
  }

  /* ---------- Cal.com inline booking ---------- */
  const calBox = $('#calInline'), calFb = $('#calFallback');
  if (calBox && calFb) {
    const check = () => { const f = calBox.querySelector('iframe'); if (f) { calFb.classList.add('gone'); return true; } return false; };
    if (!check()) { const mo = new MutationObserver(() => { if (check()) mo.disconnect(); }); mo.observe(calBox, {childList: true, subtree: true}); }
  }

  /* ---------- Marquee ---------- */
  $$('.marquee').forEach(m => {
    m.innerHTML += m.innerHTML.replace(/<div class="logo-tile"/g, '<div class="logo-tile" aria-hidden="true"');
    if (reduce || !hasGsap) return;
    const dir = +m.dataset.dir;
    const tw = gsap.fromTo(m, {xPercent: dir > 0 ? 0 : -50}, {xPercent: dir > 0 ? -50 : 0, duration: 42, ease: 'none', repeat: -1});
    m.addEventListener('mouseenter', () => tw.pause()); m.addEventListener('mouseleave', () => tw.resume());
  });

  /* ---------- Split helpers ---------- */
  const splitChars = el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'word';
          [...part].forEach(ch => { const s = document.createElement('span'); s.className = 'char'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    if (!el.hasAttribute('aria-label') && el.tagName !== 'DIV') el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el); return $$('.char', el);
  };
  const splitLines = el => {
    const words = el.textContent.trim().split(/\s+/); el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    const lines = []; let top = null;
    $$('.w', el).forEach(w => { if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; } lines[lines.length - 1].push(w.textContent); });
    el.innerHTML = lines.map(l => `<span class="line">${l.join(' ')}</span>`).join(''); return $$('.line', el);
  };

  /* ---------- Motion ---------- */
  const loader = $('#loader');
  const start = () => {
    const firstVisit = page === 'home' && store.get('cc-seen') !== '1' && !fromNav;
    store.set('cc-seen', '1');
    if (loader) { if (!firstVisit || reduce || !hasGsap) loader.remove(); else { setTimeout(() => { $('.vf').style.opacity = 0; }, 1150); setTimeout(() => loader.classList.add('up'), 1400); setTimeout(() => loader.remove(), 2300); } }
    if (reduce || !hasGsap) return;
    const delay = firstVisit ? 1.55 : fromNav ? .45 : .15;

    /* intro */
    const introChars = $$('[data-split]').flatMap(splitChars);
    const tl = gsap.timeline({delay});
    tl.fromTo(introChars, {yPercent: 135}, {yPercent: 0, ease: 'power1.out', stagger: .045, duration: .6});
    const lineEl = $('[data-lines]'); if (lineEl) tl.fromTo(splitLines(lineEl), {opacity: 0, y: 30}, {opacity: 1, y: 0, ease: 'power1.out', stagger: .1}, '-=.2');
    if ($('#face')) tl.fromTo('#face', {clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)'}, {clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: .8, ease: 'power1.out'}, '<');
    if ($('.page-intro')) tl.fromTo('.page-intro', {opacity: 0, y: 24}, {opacity: 1, y: 0, duration: .7, ease: 'power2.out'}, '-=.3');

    const mm = gsap.matchMedia();
    mm.add('(min-width: 769px)', () => {
      const box = $('#reelBox');
      if (box) gsap.to(box, {scale: () => Math.max(innerWidth / box.offsetWidth, innerHeight / box.offsetHeight), borderRadius: 0, ease: 'none',
        scrollTrigger: {trigger: box, start: 'center center', end: '+=110%', pin: '#reel', scrub: true, invalidateOnRefresh: true}});
      const cards = $('#cards');
      if (cards) {
        const media = $$('.p-media', cards), rows = $$('.proj-row', cards);
        const mh = () => { const rowsH = rows.reduce((s, r) => s + r.offsetHeight + 1, 0); return Math.round(Math.max(240, Math.min(582, innerHeight - rowsH - 22 - 40))); };
        cards.style.setProperty('--mh', mh() + 'px');
        gsap.set(media, {height: 0, marginBottom: 0}); gsap.set(media[0], {height: () => mh(), marginBottom: 22});
        const ptl = gsap.timeline({scrollTrigger: {trigger: cards, start: 'top top+=20', end: () => '+=' + (media.length - 1) * 340, scrub: 1, pin: true, invalidateOnRefresh: true}});
        media.forEach((m, i) => { if (i < media.length - 1) ptl.to(m, {height: 0, marginBottom: 0, ease: 'none'}).fromTo(media[i + 1], {height: 0, marginBottom: 0}, {height: () => mh(), marginBottom: 22, ease: 'none'}, '<'); });
        return () => gsap.set(media, {clearProps: 'height,marginBottom'});
      }
    });

    /* process cards fly off (FOD work-slide) */
    const slides = $$('.work-slide');
    if (slides.length) {
      const rot = [0, -1.5, -3, -3]; slides.forEach((s, i) => gsap.set(s, {rotation: rot[Math.min(i, 3)] || -3, zIndex: slides.length - i}));
      const stl = gsap.timeline({scrollTrigger: {trigger: '.process', start: 'top top', end: () => '+=' + slides.length * 420, pin: true, scrub: 1.5}});
      slides.forEach((s, i) => { if (i < slides.length - 1) stl.to(s, {xPercent: i % 2 ? -160 : 160, rotation: i % 2 ? -12 : 12, opacity: 0, ease: 'none'}).to(slides[i + 1], {rotation: 0, ease: 'none'}, '<').to(slides[i + 2] || {}, {rotation: -1.5, ease: 'none'}, '<'); });
      const ph = $('.process-h'); if (ph) { const pc = $$('.process-h .ln').flatMap(splitChars); gsap.fromTo(pc, {yPercent: 105}, {yPercent: 0, stagger: .04, duration: .6, ease: 'power1.out', scrollTrigger: {trigger: ph, start: 'top 80%', once: true}}); }
    }

    /* black slab curve */
    $$('.black.curve').forEach(b => gsap.fromTo(b, {borderBottomLeftRadius: '0% 0%', borderBottomRightRadius: '0% 0%'},
      {scrollTrigger: {trigger: b, start: 'bottom bottom', end: 'bottom top', scrub: true}, borderBottomLeftRadius: innerWidth > 768 ? '50% 22%' : '50% 12%', borderBottomRightRadius: innerWidth > 768 ? '50% 22%' : '50% 12%', ease: 'none'}));

    /* headings and blocks rise on enter */
    $$('.h3, .h2, .svc-name, .big-quote, .model, .value, .stat, .svc-detail .svc-cols').forEach(h => gsap.from(h, {yPercent: 30, opacity: 0, duration: .9, ease: 'power2.out', scrollTrigger: {trigger: h, start: 'top 90%', once: true}}));
    if (grid) gsap.from($$('.card', grid), {y: 40, opacity: 0, duration: .8, stagger: .07, ease: 'power2.out', delay: delay + .3});

    /* stats count up */
    $$('.stat strong[data-n]').forEach(s => { const n = +s.dataset.n, o = {v: 0}; gsap.to(o, {v: n, duration: 1.4, ease: 'power2.out', scrollTrigger: {trigger: s, start: 'top 90%', once: true}, onUpdate: () => s.textContent = Math.round(o.v)}); });

    /* ticker */
    const tk = $('#ticker');
    if (tk) gsap.to(tk, {x: () => -(tk.scrollWidth - innerWidth + innerWidth * .1), ease: 'none', scrollTrigger: {trigger: tk, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true}});

    /* footer letters */
    const fChars = $$('#footText .ln').flatMap(splitChars);
    gsap.fromTo(fChars, {yPercent: 105}, {yPercent: 0, ease: 'power1.out', stagger: .035, duration: .6, scrollTrigger: {trigger: '#footText', start: 'top 85%', once: true}});

    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
    if (vid) vid.addEventListener('loadedmetadata', refresh, {once: true});
  };
  const ready = () => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(start);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
