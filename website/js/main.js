/* StayWise website: scroll effects, tabs and the contact form. No dependencies. */

/**
 * Web3Forms access key. Get one free at https://web3forms.com (enter the email
 * that should receive enquiries). It is safe to be public: it can only send
 * form messages to that email.
 */
const WEB3FORMS_KEY = '';

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Split hero title into words ---------- */
  const title = $('[data-split]');
  if (title) {
    let i = 0;
    const wrapWords = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const inner = document.createElement('span');
            inner.textContent = part;
            inner.style.setProperty('--wi', i++);
            w.append(inner);
            frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          wrapWords(child);
        }
      });
    };
    title.setAttribute('aria-label', title.textContent);
    wrapWords(title);
    $$('.w', title).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  }

  /* ---------- Split the statement into words for the scroll-lit effect ---------- */
  const lit = $('[data-lit]');
  let litWords = [];
  if (lit) {
    const words = lit.textContent.trim().split(/\s+/);
    lit.setAttribute('aria-label', lit.textContent.trim());
    lit.innerHTML = words.map((w) => `<span class="lw" aria-hidden="true">${w}</span>`).join(' ');
    litWords = $$('.lw', lit);
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
    // Stagger grid tiles
    $$('.idx div, .tr div').forEach((t, k) => t.style.setProperty('--d', `${(k % 3) * 0.08}s`));
    $$('.faq details').forEach((d, k) => d.style.setProperty('--d', `${k * 0.05}s`));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- Counters ---------- */
  const counters = $$('[data-count]');
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    if (reduce || target === 0) { el.textContent = target; return; }
    const start = performance.now();
    const dur = 1600;
    const tick = (now) => {
      const t = clamp((now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(target * eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  } else counters.forEach(runCounter);

  /* ---------- Nav: scrolled state, hide on scroll down, active link, menu ---------- */
  const nav = $('[data-nav]');
  const toggle = $('[data-menu-toggle]');
  const closeMenu = () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); };
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('[data-menu] a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  const navLinks = $$('.nav__links a');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);

  /* ---------- Scroll-driven effects ---------- */
  const progress = $('.progress span');
  const laptop = $('[data-tilt-target]');
  const show = $('.show');
  const stackCards = $$('[data-stack] .sc');
  const day = $('[data-hscroll]');
  const dayTrack = $('[data-hscroll-track]');
  const dayBar = $('[data-hscroll-bar]');
  const parallaxEls = $$('[data-parallax]');
  const zoomEl = $('[data-zoom]');

  let vh = window.innerHeight;
  let vw = window.innerWidth;
  let lastY = window.scrollY;
  let dayDistance = 0;

  const horizontalEnabled = () => !reduce && vw > 640;

  const layout = () => {
    vh = window.innerHeight;
    vw = window.innerWidth;
    if (day && dayTrack) {
      if (horizontalEnabled()) {
        day.classList.remove('is-static');
        dayDistance = Math.max(0, dayTrack.scrollWidth - vw);
        day.style.height = `${vh + dayDistance}px`;
      } else {
        day.classList.add('is-static');
        day.style.height = '';
        dayTrack.style.transform = '';
        dayDistance = 0;
      }
    }
  };

  const update = () => {
    const y = window.scrollY;
    const docH = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;

    // Nav
    nav.classList.toggle('is-scrolled', y > 12);
    if (!nav.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > lastY && y > 600);
    lastY = y;

    let current = null;
    sections.forEach((s) => { if (s.getBoundingClientRect().top <= vh * 0.35) current = s; });
    navLinks.forEach((a) => a.classList.toggle('is-active', current && a.getAttribute('href') === `#${current.id}`));

    if (reduce) return;

    // Hero laptop flattens as you scroll
    if (laptop && show) {
      const r = show.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh * 0.85));
      laptop.style.setProperty('--rx', `${14 * (1 - p)}deg`);
      laptop.style.setProperty('--sc', `${0.95 + 0.05 * p}`);
    }

    // Parallax
    parallaxEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      const offset = clamp((r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax), -70, 70);
      el.style.translate = `0 ${offset.toFixed(1)}px`;
    });

    // Scroll-lit words
    if (lit && litWords.length) {
      const r = lit.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(p * litWords.length);
      litWords.forEach((w, k) => w.classList.toggle('on', k < n));
    }

    // Stacking cards: each card shrinks and dims as the next one slides over it
    stackCards.forEach((card, k) => {
      const next = stackCards[k + 1];
      if (!next) { card.style.setProperty('--p', 0); return; }
      const top = card.getBoundingClientRect().top;
      const nextTop = next.getBoundingClientRect().top;
      const h = card.offsetHeight;
      const p = clamp(1 - (nextTop - top) / h);
      card.style.setProperty('--p', p.toFixed(3));
    });

    // Horizontal pinned timeline
    if (day && dayTrack && dayDistance > 0) {
      const r = day.getBoundingClientRect();
      const p = clamp(-r.top / dayDistance);
      dayTrack.style.transform = `translate3d(${-p * dayDistance}px,0,0)`;
      if (dayBar) dayBar.style.transform = `scaleX(${p})`;
    }

    // Zoom in on the platforms art
    if (zoomEl) {
      const r = zoomEl.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh * 0.9));
      zoomEl.style.setProperty('--z', (0.86 + 0.14 * p).toFixed(3));
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { layout(); update(); });
  window.addEventListener('load', () => { layout(); update(); });
  layout();
  update();

  /* ---------- Hero: tilt toward the pointer ---------- */
  const stage = $('[data-tilt]');
  if (stage && !reduce && window.matchMedia('(hover: hover)').matches) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      laptop.style.rotate = `y ${(x * 4).toFixed(2)}deg`;
    });
    stage.addEventListener('pointerleave', () => { laptop.style.rotate = ''; });
    laptop.style.transition = 'rotate .6s cubic-bezier(.2,.8,.2,1)';
  }

  /* ---------- Spotlight on feature tiles ---------- */
  const grid = $('[data-spotlight]');
  if (grid) {
    grid.addEventListener('pointermove', (e) => {
      const tile = e.target.closest('.tile');
      if (!tile) return;
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--x', `${e.clientX - r.left}px`);
      tile.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  }

  /* ---------- Role tabs ---------- */
  const tabs = $$('[data-role]');
  const ink = $('.tabs__ink');
  const moveInk = (btn) => {
    if (!ink || !btn) return;
    ink.style.width = `${btn.offsetWidth}px`;
    ink.style.transform = `translateX(${btn.offsetLeft}px)`;
  };
  const selectTab = (btn, focus) => {
    tabs.forEach((t) => {
      const on = t === btn;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    moveInk(btn);
    if (focus) btn.focus();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      selectTab(tabs[(k + dir + tabs.length) % tabs.length], true);
    });
  });
  const initInk = () => moveInk(tabs.find((t) => t.getAttribute('aria-selected') === 'true'));
  initInk();
  window.addEventListener('resize', initInk);
  document.fonts?.ready.then(initInk);

  /* ---------- FAQ: one open at a time ---------- */
  const faqs = $$('.faq details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Contact form (Web3Forms) ---------- */
  const form = $('[data-form]');
  if (form) {
    const status = $('[data-status]', form);
    const submit = $('[data-submit]', form);
    const label = $('.btn__label', submit);

    const setStatus = (msg, kind) => { status.textContent = msg; status.className = `form__status ${kind || ''}`; };
    const fieldOf = (input) => input.closest('.field');
    const checks = {
      name: (v) => v.trim().length >= 2,
      phone: (v) => v.replace(/[^\d]/g, '').length >= 10 && /^[+\d\s()-]+$/.test(v.trim()),
      email: (v) => v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
    };
    const validate = () => {
      let firstBad = null;
      Object.entries(checks).forEach(([name, ok]) => {
        const input = form.elements[name];
        const bad = !ok(input.value);
        fieldOf(input).classList.toggle('is-invalid', bad);
        if (bad && !firstBad) firstBad = input;
      });
      if (firstBad) firstBad.focus();
      return !firstBad;
    };
    Object.keys(checks).forEach((name) => {
      form.elements[name].addEventListener('input', (e) => {
        if (checks[name](e.target.value)) fieldOf(e.target).classList.remove('is-invalid');
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setStatus('');
      if (!validate()) return;
      if (form.elements.botcheck.checked) return;
      if (!WEB3FORMS_KEY) {
        setStatus("Sorry, this form isn't connected yet, so your message wasn't sent. Please try again soon.", 'err');
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries());
      delete data.botcheck;
      data.access_key = WEB3FORMS_KEY;
      if (data.email) data.replyto = data.email;

      submit.disabled = true;
      submit.classList.add('is-loading');
      label.textContent = 'Sending';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);
        form.classList.add('is-sent');
        $('[data-done]', form).focus();
      } catch (err) {
        setStatus("Sorry, your message couldn't be sent. Please check your connection and try again.", 'err');
        console.error('Contact form error:', err);
      } finally {
        submit.disabled = false;
        submit.classList.remove('is-loading');
        label.textContent = 'Send';
      }
    });
  }
})();
