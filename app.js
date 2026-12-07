/* Multi-page editorial behaviors: live clock, fitText wordmark, GSAP page entrance + trace, filters, copy */

function initClock() {
  const el = document.getElementById('local-clock');
  if (!el) return;
  const update = () => {
    try {
      const t = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Oslo',
      });
      el.textContent = `Grimstad · ${t}`;
    } catch {
      el.textContent = 'Grimstad, Norway';
    }
  };
  update();
  setInterval(update, 60000);
}

function initFitWordmark() {
  const el = document.getElementById('closing-wordmark');
  if (!el || !el.parentElement) return;
  const parent = el.parentElement;
  const PROBE = 100;

  const fit = () => {
    el.style.fontSize = `${PROBE}px`;
    const cs = getComputedStyle(parent);
    const available = (parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * 0.98;
    const natural = el.offsetWidth;
    if (natural > 0) {
      el.style.fontSize = `${(PROBE * available) / natural}px`;
    }
  };

  fit();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fit);
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(fit).observe(parent);
  }
}

function initReveals() {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  );

  targets.forEach((el) => io.observe(el));

  setTimeout(() => {
    targets.forEach((el) => el.classList.add('is-in'));
  }, 1500);
}

function initPubFilters() {
  const buttons = document.querySelectorAll('.tab');
  const items = document.querySelectorAll('.bib-row');
  if (!buttons.length || !items.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
      items.forEach((item) => {
        const show = filter === 'all' || item.dataset.type === filter;
        item.classList.toggle('is-hidden', !show);
      });
    });
  });
}

function initCopyEmail() {
  const btn = document.getElementById('copy-email-btn');
  if (!btn || !navigator.clipboard) return;

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      const prev = btn.textContent;
      btn.textContent = 'Copied ✓';
      setTimeout(() => {
        btn.textContent = prev;
      }, 1800);
    } catch {
      // Ignore if clipboard permission is unavailable
    }
  });
}

function setTraceProgress(progress) {
  const stage = document.getElementById('trace-section');
  if (!stage) return;
  const legs = [...stage.querySelectorAll('.legs path')];
  const nodes = [...stage.querySelectorAll('.nodes g')];
  const rows = [...stage.querySelectorAll('.beat-row')];
  const rider = stage.querySelector('.rider');
  const pctEl = document.getElementById('stage-pct');

  const p = Math.max(0, Math.min(1, progress));
  const scaled = p * legs.length;
  const activeIdx = Math.min(rows.length - 1, Math.floor(p * rows.length));

  legs.forEach((path, i) => {
    const k = Math.max(0, Math.min(1, scaled - i));
    path.style.strokeDashoffset = String(1 - k);
    if (rider && (i === Math.min(legs.length - 1, Math.floor(scaled)) || (i === legs.length - 1 && p >= 1))) {
      const pt = path.getPointAtLength(path.getTotalLength() * k);
      rider.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
    }
  });

  nodes.forEach((node, i) => {
    node.classList.toggle('is-reached', p >= i / (nodes.length - 1) - 0.02);
  });

  rows.forEach((row, i) => {
    row.classList.toggle('is-active', i === activeIdx);
  });

  if (pctEl) {
    pctEl.textContent = `${String(Math.round(p * 100)).padStart(3, '0')}%`;
  }
}

function initMotion() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const legs = document.querySelectorAll('#pipeline-svg .legs path');

  if (reduced || !window.gsap) {
    if (legs.length) setTraceProgress(1);
    return;
  }

  const { gsap } = window;
  const heroes = document.querySelectorAll('[data-hero]');
  if (heroes.length) {
    gsap.from(heroes, {
      y: 16,
      opacity: 0,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform',
    });
  }

  if (legs.length) {
    const state = { p: 0 };
    gsap.to(state, {
      p: 1,
      duration: 1.5,
      ease: 'power2.out',
      onUpdate: () => setTraceProgress(state.p),
    });

    document.querySelectorAll('.beat-row').forEach((row, idx) => {
      row.addEventListener('click', () => {
        gsap.to(state, {
          p: (idx + 0.99) / 4,
          duration: 0.45,
          ease: 'power2.out',
          onUpdate: () => setTraceProgress(state.p),
        });
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initClock();
  initFitWordmark();
  initReveals();
  initPubFilters();
  initCopyEmail();
  initMotion();
});
