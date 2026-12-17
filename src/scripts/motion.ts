// Scroll reveals, ring pulses and number counters (Figma "ScrollIn" variants: step 0 → final).
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const countUp = (el: HTMLElement) => {
  const target = Number(el.dataset.count);
  if (!target || reduce) return;
  const duration = 2200;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    // easeInOutCubic: gentle start and end, no abrupt jump on the first frames
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    el.textContent = Math.round(target * eased).toLocaleString('en-US');
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = '0';
  requestAnimationFrame(tick);
};

const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target as HTMLElement;
      el.classList.add('is-in');
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
      io.unobserve(el);
    }
  },
  { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
);

document.querySelectorAll('[data-reveal], [data-reveal-group]').forEach((el) => io.observe(el));
