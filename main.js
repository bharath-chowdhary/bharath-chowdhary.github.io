(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(hover: none)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const rand = gsap.utils.random;

  gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------- Smooth scroll ---------- */
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!RM) lenis.stop();

  $$('a[href^="#"]:not(.js-modal)').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href'));
    if (t) { e.preventDefault(); lenis.scrollTo(t, { duration: 1.6 }); }
  }));

  /* ---------- Pill buttons: dot fill + character roll ---------- */
  function setBtnText(btn, text) {
    const t = $('.btn-text', btn);
    t.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      if (c === ' ') s.style.whiteSpace = 'pre';
      s.style.transitionDelay = RM ? '0s' : (0.01 * i) + 's';
      s.setAttribute('aria-hidden', 'true');
      t.appendChild(s);
    });
    btn.setAttribute('aria-label', text);
  }
  function initBtn(btn) {
    setBtnText(btn, $('.btn-text', btn).textContent.trim());
    let timer;
    btn.addEventListener('mouseenter', () => { if (!isTouch) btn.classList.add('is-hover'); });
    btn.addEventListener('mouseleave', () => { if (!isTouch) btn.classList.remove('is-hover'); });
    btn.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      clearTimeout(timer);
      btn.classList.add('is-hover');
      timer = setTimeout(() => btn.classList.remove('is-hover'), 1000);
    });
  }
  $$('.btn').forEach(initBtn);

  /* ---------- Text reveal (SplitText masks) ---------- */
  function reveal(el, { immediate = false, paused = false, stagger, delay = 0 } = {}) {
    const lines = el.classList.contains('split-lines');
    if (RM) {
      const v = { opacity: 1, y: 0, duration: .8, ease: 'power2.out', delay, paused };
      gsap.set(el, { opacity: 0, y: 24 });
      return immediate ? gsap.to(el, v) : gsap.to(el, { ...v, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    }
    let targets;
    if (lines) {
      targets = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' }).lines;
    } else {
      const st = SplitText.create(el, { type: 'lines,chars', mask: 'chars', charsClass: 'char' });
      st.masks.forEach(m => { m.style.paddingInline = '0.04em'; m.style.marginInline = '-0.04em'; m.style.boxSizing = 'content-box'; });
      targets = st.chars;
    }
    gsap.set(el, { opacity: 1 });
    const vars = { yPercent: 0, duration: .5, stagger: stagger ?? (lines ? .1 : .015), ease: 'power3.out', delay, paused };
    if (!immediate) vars.scrollTrigger = { trigger: el, start: 'top 85%', toggleActions: 'play none none none' };
    return gsap.fromTo(targets, { yPercent: 100, willChange: 'transform' }, vars);
  }

  function init() {
    /* ---------- Hero intro ---------- */
    const heroImg = $('#heroImg');
    const header = $('#header');
    const titleTw = reveal($('.hero-title'), { immediate: true, paused: true });
    const tagTws = $$('.hero-tags p').map(p => reveal(p, { immediate: true, paused: true }));
    $$('.split, .split-lines').filter(el => !el.dataset.start).forEach(el => reveal(el));

    if (RM) {
      gsap.set(heroImg, { opacity: 1, '--reveal': '125%' });
      gsap.set(header, { opacity: 1 });
      titleTw.play(); tagTws.forEach(t => t.play());
    } else {
      const rv = { r: -40 };
      gsap.timeline()
        .to(rv, { r: 125, duration: 3.5, ease: 'power2.out', onUpdate: () => heroImg.style.setProperty('--reveal', rv.r + '%'), onComplete: () => heroImg.classList.remove('hero-mask-reveal') }, 0)
        .fromTo(heroImg, { opacity: 0 }, { opacity: 1, duration: 1.5, ease: 'power2.out' }, 0)
        .call(() => titleTw.play(), null, 1)
        .call(() => tagTws.forEach(t => t.play()), null, 1.5)
        .call(() => gsap.fromTo(header, { yPercent: -50, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'power3.out', onComplete: () => lenis.start() }), null, 1.8);

      /* Hero shrinks to reveal the project marquee */
      const htl = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
      htl.to('#heroStage', { scale: .5, ease: 'power2.inOut', duration: 1 }, 0);
      gsap.set('#heroBack', { filter: 'blur(24px)', opacity: .35 });
      htl.to('#heroBack', { filter: 'blur(0px)', opacity: 1, ease: 'power2.out', duration: .18 }, .32);

      /* Pointer parallax */
      if (innerWidth > 1024 && !isTouch) {
        const p = { tx: 0, ty: 0, ix: 0, iy: 0, cx: 0, cy: 0, kx: 0, ky: 0 };
        addEventListener('mousemove', e => {
          const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight * 2 - 1;
          p.ix = -30 * nx; p.iy = -30 * ny; p.tx = -12 * nx; p.ty = -12 * ny;
        });
        const img = $('#heroImgInner'), copy = $('#heroCopy');
        gsap.ticker.add(() => {
          if (lenis.scroll > innerHeight * 3) return;
          p.cx += (p.ix - p.cx) * .08; p.cy += (p.iy - p.cy) * .08;
          p.kx += (p.tx - p.kx) * .08; p.ky += (p.ty - p.ky) * .08;
          gsap.set(img, { x: p.cx, y: p.cy });
          gsap.set(copy, { x: p.kx, y: p.ky });
        });
      }
    }

    /* ---------- Header: hide on scroll down, blur after 40vh ---------- */
    let hidden = false;
    lenis.on('scroll', ({ scroll, direction }) => {
      header.classList.toggle('blur', scroll > innerHeight * .4);
      if (RM) return;
      if (direction > 0 && scroll > 0 && !hidden) { hidden = true; gsap.to(header, { yPercent: -100, duration: .5, ease: 'power3.out' }); }
      else if (direction < 0 && hidden) { hidden = false; gsap.to(header, { yPercent: 0, duration: .5, ease: 'power3.out' }); }
    });

    /* ---------- Featured work ---------- */
    const cards = $$('.pf-card'), items = $$('.pf-item'), n = cards.length - 1;
    cards.forEach((c, i) => { c.style.zIndex = i + 1; });
    const setActive = idx => items.forEach((it, i) => it.classList.toggle('on', i <= idx));
    setActive(0);
    let pfST = null;
    if (RM) {
      cards.slice(1).forEach(c => gsap.set(c, { opacity: 0 }));
      items.forEach((it, i) => it.addEventListener('click', () => {
        cards.forEach((c, j) => gsap.set(c, { opacity: j === i ? 1 : 0 }));
        items.forEach((x, j) => x.classList.toggle('on', j === i));
      }));
    } else {
      gsap.set(cards.slice(1), { yPercent: 100 });
      gsap.set(cards, { filter: 'brightness(1)' });
      const ptl = gsap.timeline({
        scrollTrigger: {
          trigger: '#portfolio', start: '10% top', end: 'bottom bottom', scrub: true,
          snap: { snapTo: 1 / n, duration: { min: .2, max: .6 }, ease: 'power1.inOut' },
          onUpdate: self => setActive(Math.floor(self.progress * n + 1e-3))
        }
      });
      pfST = ptl.scrollTrigger;
      ptl.to('#pfProgress', { scaleY: 1, ease: 'none', duration: n }, 0);
      for (let i = 0; i < n; i++) {
        ptl.to(cards[i + 1], { yPercent: 0, ease: 'power2.inOut', duration: 1 }, i)
           .to(cards[i], { filter: 'brightness(0.3)', ease: 'power2.inOut', duration: 1 }, i);
      }
      items.forEach((it, i) => {
        it.style.cursor = 'pointer';
        it.addEventListener('click', () => lenis.scrollTo(pfST.start + (pfST.end - pfST.start) * i / n + 2, { duration: 1.2 }));
      });
      const clip = $('#circleClip');
      gsap.set(clip, { clipPath: 'ellipse(150% 100% at 50% 100%)' });
      const enter = { trigger: '#portfolio', start: 'top bottom', end: '30% bottom', scrub: true };
      gsap.to(clip, { yPercent: () => innerWidth > 1024 ? -70 : -50, ease: 'none', scrollTrigger: { ...enter, invalidateOnRefresh: true } });
      gsap.to(clip, { clipPath: 'ellipse(60% 100% at 50% 100%)', ease: 'power2.out', scrollTrigger: enter });
    }

    /* ---------- Why work with me ---------- */
    const wcs = $$('.work-card');
    if (RM) gsap.set(wcs, { opacity: 1 });
    else gsap.fromTo(wcs, { opacity: 0, yPercent: 10 }, { opacity: 1, yPercent: 0, stagger: .05, ease: 'power2.out', duration: .8, scrollTrigger: { trigger: '.why-grid', start: 'top 80%' } });
    wcs.forEach(c => {
      const line = $('.wc-line span', c);
      c.addEventListener('mouseenter', () => { gsap.killTweensOf(line); gsap.set(line, { transformOrigin: 'left center' }); gsap.to(line, { scaleX: 1, duration: .55, ease: 'power2.out' }); });
      c.addEventListener('mouseleave', () => { gsap.killTweensOf(line); gsap.set(line, { transformOrigin: 'right center' }); gsap.to(line, { scaleX: 0, duration: .55, ease: 'power2.out' }); });
    });

    /* ---------- Skills: horizontal travel + radial hover fill ---------- */
    if (!RM) {
      const mm = gsap.matchMedia();
      const travel = (from, to) => {
        const tw = gsap.fromTo('#servicesRow', { xPercent: from }, { xPercent: to, ease: 'none', scrollTrigger: { trigger: '#services', start: 'top 20%', end: 'bottom bottom', scrub: true } });
        return () => tw.scrollTrigger && tw.scrollTrigger.kill();
      };
      mm.add('(min-width: 1026px)', () => travel(70, -33));
      mm.add('(min-width: 542px) and (max-width: 1025px)', () => travel(50, -65));
      mm.add('(max-width: 541px)', () => travel(50, -77));
    }
    const scards = $$('.services-card');
    const fills = scards.map(c => $('.fill', c));
    const fv = scards.map((_, i) => ({ v: i === 0 ? 100 : -40 }));
    const paint = i => fills[i].style.setProperty('--reveal', fv[i].v + '%');
    fills.forEach((_, i) => paint(i));
    let activeS = 0;
    scards.forEach((c, i) => c.addEventListener('mouseenter', () => {
      if (i === activeS) return;
      const d = RM ? 0 : .45, prev = activeS;
      gsap.to(fv[prev], { v: -40, duration: d, ease: 'power2.out', onUpdate: () => paint(prev) });
      gsap.to(fv[i], { v: 100, duration: d, ease: 'power2.out', onUpdate: () => paint(i) });
      activeS = i;
    }));

    /* ---------- Education & recognition ---------- */
    const awLines = $$('.aw-line');
    if (RM) gsap.set(awLines, { scaleX: 1 });
    else awLines.forEach(l => gsap.to(l, { scaleX: 1, duration: .8, ease: 'power2.inOut', scrollTrigger: { trigger: l, start: 'top 85%', toggleActions: 'play none none none' } }));

    // plucked-string dividers
    $$('.string-line').forEach(sl => {
      const path = $('path', sl), box = $('.box', sl);
      let amp = 0, phase = Math.PI / 2, raf = null;
      const draw = e => { const w = sl.offsetWidth; path.setAttribute('d', `M 0 50 Q ${w * .5} ${50 + e} ${w} 50`); };
      draw(0); addEventListener('resize', () => draw(0));
      if (RM || isTouch) return;
      const settle = () => { draw(amp * Math.sin(phase)); amp *= .95; phase += .5; raf = Math.abs(amp) > .1 ? requestAnimationFrame(settle) : (phase = Math.PI / 2, amp = 0, null); };
      box.addEventListener('mouseenter', () => { if (raf) { cancelAnimationFrame(raf); raf = null; phase = Math.PI / 2; } });
      box.addEventListener('mousemove', e => { amp += e.movementY / 2; draw(amp); });
      box.addEventListener('mouseleave', () => { if (raf) cancelAnimationFrame(raf); settle(); });
    });

    // hover preview that follows the hovered row
    const list = $('#awardsList'), preview = $('#awPreview'), frame = $('#awFrame');
    const rows = $$('.aw-row', list), imgs = $$('.aw-img', frame);
    let z = imgs.length, current = null, mouse = null;
    gsap.set(frame, { y: 0 });
    imgs.forEach((im, i) => gsap.set(im, { zIndex: i + 1, scale: i ? 0 : 1.05 }));
    const show = i => {
      const r = rows[i];
      const fy = gsap.getProperty(frame, 'y'), fr = frame.getBoundingClientRect();
      const base = fr.top + fr.height / 2 - fy, rr = r.getBoundingClientRect();
      const y = rr.top + rr.height / 2 - base;
      RM ? gsap.set(frame, { y }) : gsap.to(frame, { y, duration: .65, ease: 'back.out(1.6)' });
      const im = imgs[i];
      gsap.set(im, { zIndex: ++z }); gsap.killTweensOf(im);
      RM ? gsap.set(im, { scale: 1.05 }) : (gsap.set(im, { scale: 0 }), gsap.to(im, { scale: 1.05, duration: .45, ease: 'power2.out' }));
    };
    const hit = (x, y) => {
      const i = rows.findIndex(r => { const b = r.getBoundingClientRect(); return y >= b.top && y < b.bottom && x >= b.left && x < b.right; });
      if (i !== -1 && i !== current) { current = i; show(i); }
    };
    if (!isTouch) {
      addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; hit(e.clientX, e.clientY); }, { passive: true });
      lenis.on('scroll', () => mouse && hit(mouse.x, mouse.y));
      list.addEventListener('mouseenter', e => { mouse = { x: e.clientX, y: e.clientY }; hit(e.clientX, e.clientY); gsap.to(preview, { opacity: 1, duration: RM ? 0 : .4, ease: 'power2.out' }); });
      list.addEventListener('mouseleave', () => { current = null; gsap.to(preview, { opacity: 0, duration: RM ? 0 : .4, ease: 'power2.out' }); });
    }

    /* ---------- Tools: 3D depth fly-through ---------- */
    if (!RM) {
      const els = $$('.grid__item'), lg = innerWidth > 1024;
      const inD = lg ? 1.5 : 4, outD = lg ? 1.5 : 3.5, gap = inD + .4, step = lg ? .4 : .5;
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#clientblur', start: 'top 20%', end: 'bottom center', scrub: true } });
      const groups = [];
      for (let i = 0; i < els.length;) { const k = Math.min(els.length - i, rand(2, 3, 1)); groups.push(Array.from({ length: k }, (_, j) => i + j)); i += k; }
      groups.forEach((g, gi) => g.forEach((idx, k) => {
        const el = els[idx], t = gi * gap + k * step;
        gsap.set(el, { transformOrigin: '0% 0%', opacity: 0, x: lg ? rand(-180, 180) : 0, y: rand(-180, 180), filter: 'blur(10px)', z: lg ? rand(-2200, -1600) : rand(-550, -400) });
        tl.to(el, { z: 0, opacity: 1, filter: 'blur(0px)', duration: inD }, t)
          .to(el, { filter: 'blur(10px)', opacity: 0, z: lg ? rand(1400, 1800) : rand(500, 700), duration: outD }, t + inD);
      }));
    }

    /* ---------- Profiles carousel ---------- */
    const ico = {
      gh: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>',
      li: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.84-2.05 3.78-2.05 4.04 0 4.79 2.66 4.79 6.12V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21H9z"/></svg>',
      lc: '<svg viewBox="0 0 24 24" fill="#FFA116"><path d="M13.48 0a1.37 1.37 0 0 0-.96.44L7.12 6.21l-.18.2-1.7 1.83a5.4 5.4 0 0 0-1.25 2.14 5.7 5.7 0 0 0-.1 2.4l.03.14c.18.9.57 1.75 1.17 2.48l.15.18 4.35 4.5c1.98 2.05 5.37 2.14 7.47.2l2.37-2.2a1.37 1.37 0 1 0-1.87-2l-2.37 2.2c-1 .93-2.68.88-3.63-.1l-4.27-4.42a2.9 2.9 0 0 1-.68-1.2 3.04 3.04 0 0 1 .01-1.5c.11-.4.31-.77.6-1.08l3.82-4.12 3.46-3.73A1.37 1.37 0 0 0 13.48 0zM9.4 13.75a1.37 1.37 0 0 0 0 2.75h10.08a1.37 1.37 0 0 0 0-2.75z"/></svg>',
      em: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
    };
    const profiles = [
      { name: 'Bharath Cherukuri', role: 'CSE (Data Science) · QISCET · 2027', quote: 'I build practical, real-world applications — from academic portals to AI-integrated search systems — and I’m actively seeking an entry-level Software Engineer or Web Developer role where I can contribute, grow and create meaningful impact.', btn: 'Download Resume', href: 'assets/Bharath_Cherukuri_Resume.pdf', face: '<img src="assets/bharath-avatar.jpg" alt="">' },
      { name: 'GitHub', role: '@bharath-chowdhary · Repositories', quote: 'Explore my code — Student Material Hub, Student Management System and more. Clean commits, real projects, always shipping.', btn: 'View GitHub', href: 'https://github.com/bharath-chowdhary?tab=repositories', face: ico.gh },
      { name: 'LinkedIn', role: 'Bharath Cherukuri · Software Engineer aspirant', quote: 'Let’s connect! I share my journey through projects, internships like Infosys Springboard, and certifications in AI-ML and data analytics.', btn: 'Connect on LinkedIn', href: 'https://www.linkedin.com/in/bharath-cherukuri-0492932b7/', face: ico.li, bg: '#0A66C2' },
      { name: 'LeetCode', role: 'Bharath_cherukuri · Problem Solver', quote: 'Sharpening data structures & algorithms one problem at a time — consistent practice for efficient, optimized solutions.', btn: 'View LeetCode', href: 'https://leetcode.com/u/Bharath_cherukuri/', face: ico.lc },
      { name: 'Email Me', role: 'bharathchowdhary.cherukuri@gmail.com · +91 74160 39605', quote: 'Have an opportunity, a project or just want to say hi? My inbox is always open — I’ll get back to you quickly.', btn: 'Send an Email', href: 'mailto:bharathchowdhary.cherukuri@gmail.com', face: ico.em }
    ];
    const avWrap = $('#tAvatars'), slide = $('#tSlide'), tLink = $('#tLink');
    const avs = profiles.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 't-av';
      b.setAttribute('aria-label', 'Show ' + p.name);
      b.innerHTML = `<span class="face"${p.bg ? ` style="background:${p.bg}"` : ''}>${p.face}</span>`;
      b.addEventListener('click', () => go(i));
      avWrap.appendChild(b);
      return b;
    });
    let ti = 0;
    const fill = () => {
      const p = profiles[ti];
      $('#tName').textContent = p.name; $('#tRole').textContent = p.role;
      $('#tQuote').textContent = '“' + p.quote + '”';
      tLink.href = p.href;
      const ext = /^https?:/.test(p.href) || p.href.endsWith('.pdf');
      ext ? (tLink.target = '_blank') : tLink.removeAttribute('target');
      setBtnText(tLink, p.btn); tLink.classList.remove('is-hover');
    };
    const layoutAvatars = animate => {
      const state = animate && !RM ? Flip.getState(avs) : null;
      const half = Math.floor(profiles.length / 2);
      avs.forEach((b, i) => {
        const l = (i - ti + profiles.length) % profiles.length;
        const h = l <= half ? l : l - profiles.length;
        b.style.order = h;
        b.classList.toggle('on', h === 0);
        b.setAttribute('aria-current', h === 0);
      });
      if (state) Flip.from(state, { duration: .5, ease: 'power3.inOut' });
    };
    const go = i => {
      i = (i + profiles.length) % profiles.length;
      if (i === ti) return;
      ti = i;
      layoutAvatars(true);
      if (RM) return fill();
      gsap.to(slide, { opacity: 0, duration: .2, ease: 'power1.out', onComplete: () => { fill(); gsap.fromTo(slide, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .25 }); } });
    };
    fill(); layoutAvatars(false);
    $('#tPrev').addEventListener('click', () => go(ti - 1));
    $('#tNext').addEventListener('click', () => go(ti + 1));
    let sx = null;
    const card = $('#tCard');
    card.addEventListener('pointerdown', e => { if (!e.target.closest('a')) sx = e.clientX; });
    addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (dx > 100) go(ti - 1); else if (dx < -100) go(ti + 1); });
    const tf = $$('.testimonial-fade');
    if (RM) gsap.set(tf, { opacity: 1, y: 0 });
    else gsap.fromTo(tf, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .8, stagger: .12, ease: 'power2.out', scrollTrigger: { trigger: '#profiles', start: 'top 70%', once: true } });

    /* ---------- Certificate lightbox ---------- */
    const lbox = $('#lightbox'), lbImg = $('#lbImg');
    let lbOpen = false, lbOpener = null;
    const openLb = a => {
      lbOpen = true; lbOpener = a;
      lbImg.src = a.getAttribute('href'); lbImg.alt = a.dataset.title + ' certificate';
      $('#lbCap').textContent = a.dataset.title;
      lbox.setAttribute('aria-hidden', 'false'); lenis.stop();
      gsap.set(lbox, { visibility: 'visible' });
      gsap.to(lbox, { opacity: 1, duration: RM ? 0 : .35, ease: 'power2.out' });
      gsap.fromTo(lbImg, { scale: RM ? 1 : .94, y: RM ? 0 : 20 }, { scale: 1, y: 0, duration: RM ? 0 : .5, ease: 'power3.out' });
      $('#lbClose').focus({ preventScroll: true });
    };
    const closeLb = () => {
      if (!lbOpen) return; lbOpen = false;
      lbox.setAttribute('aria-hidden', 'true');
      gsap.to(lbox, { opacity: 0, duration: RM ? 0 : .3, ease: 'power2.in', onComplete: () => { gsap.set(lbox, { visibility: 'hidden' }); lenis.start(); lbOpener && lbOpener.focus({ preventScroll: true }); } });
    };
    $$('.aw-cert').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openLb(a); }));
    $('#lbClose').addEventListener('click', closeLb);
    lbox.addEventListener('click', e => { if (e.target !== lbImg) closeLb(); });
    addEventListener('keydown', e => { if (lbOpen && (e.key === 'Escape' || e.key === 'Tab')) { e.preventDefault(); if (e.key === 'Escape') closeLb(); } });

    /* ---------- Footer card rise ---------- */
    if (!RM && innerWidth > 1025) {
      gsap.fromTo('#fCard', { yPercent: 20 }, { yPercent: 0, ease: 'power1.out', scrollTrigger: { trigger: '#contact', start: 'top 60%', end: 'bottom bottom', scrub: true } });
    }

    /* ---------- Get in Touch modal ---------- */
    const modal = $('#modal'), box = $('#modalBox');
    box.setAttribute('data-lenis-prevent', '');
    let opener = null, isOpen = false;
    const openModal = e => {
      e && e.preventDefault();
      if (isOpen) return;
      isOpen = true; opener = document.activeElement;
      modal.setAttribute('aria-hidden', 'false');
      lenis.stop();
      gsap.set(modal, { visibility: 'visible' });
      gsap.to(modal, { opacity: 1, duration: RM ? 0 : .4, ease: 'power2.out' });
      gsap.fromTo(box, { y: RM ? 0 : 40, scale: RM ? 1 : .97 }, { y: 0, scale: 1, duration: RM ? 0 : .6, ease: 'power3.out' });
      setTimeout(() => $('input', box).focus({ preventScroll: true }), RM ? 0 : 350);
    };
    const closeModal = () => {
      if (!isOpen) return;
      isOpen = false;
      modal.setAttribute('aria-hidden', 'true');
      gsap.to(box, { y: RM ? 0 : 30, duration: RM ? 0 : .35, ease: 'power2.in' });
      gsap.to(modal, { opacity: 0, duration: RM ? 0 : .35, ease: 'power2.in', onComplete: () => { gsap.set(modal, { visibility: 'hidden' }); lenis.start(); opener && opener.focus && opener.focus({ preventScroll: true }); } });
    };
    $$('.js-modal').forEach(b => b.addEventListener('click', openModal));
    $('#modalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    addEventListener('keydown', e => {
      if (!isOpen) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const f = $$('button, input, textarea, a[href]', box);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $('#contactForm').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, msg = $('#formMsg');
      let ok = true;
      $$('[required]', f).forEach(inp => {
        const bad = !inp.value.trim() || (inp.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim()));
        inp.classList.toggle('invalid', bad); if (bad) ok = false;
      });
      if (!ok) { msg.textContent = 'Please fill in the required fields with a valid email.'; return; }
      const d = Object.fromEntries(new FormData(f));
      const body = `${d.message}\n\n— ${d.name}\n${d.email}${d.phone ? '\n' + d.phone : ''}`;
      location.href = `mailto:bharathchowdhary.cherukuri@gmail.com?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body)}`;
      msg.textContent = 'Opening your email app… Thanks, ' + d.name.split(' ')[0] + '!';
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  }

  let started = false;
  const start = () => { if (!started) { started = true; init(); } };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  setTimeout(start, 1500);
})();
