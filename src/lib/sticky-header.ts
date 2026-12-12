// Partially persistent header: preserve the reading viewport and keyboard access.
export function initStickyHeader(header: HTMLElement) {
  const root = document.documentElement;
  const downThreshold = 24;
  const upThreshold = 12;
  let height = 0;
  let enabled = false;
  let lastY = 0;
  let travel = 0;
  let scheduled = false;
  const y = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - window.innerHeight));
  const focusedInHeader = () => header.contains(document.activeElement) &&
    !!document.activeElement?.matches(':focus-visible');
  const wouldCoverFocus = () => {
    const el = document.activeElement;
    if (!el || el === document.body || el.id === 'main-content' ||
        el.classList.contains('skip-link') || header.contains(el) ||
        !el.matches(':focus-visible')) return false;
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < height + 8;
  };
  function hide(hidden: boolean, immediate = false) {
    header.toggleAttribute('data-scroll-instant', immediate);
    header.toggleAttribute('data-scroll-hidden', enabled && hidden && !focusedInHeader());
  }
  function measure() {
    height = header.offsetHeight;
    const available = Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
    const next = available >= 400 && height > 0 && height <= available * .35;
    if (next !== enabled) {
      enabled = next;
      root.toggleAttribute('data-sticky-header', enabled);
      hide(enabled && y() >= height, true);
    }
    if (enabled) root.style.setProperty('--sticky-header-height', height + 'px');
    else root.style.removeProperty('--sticky-header-height');
    if (enabled && wouldCoverFocus()) hide(true, true);
    lastY = y();
    travel = 0;
  }
  function onScroll() {
    scheduled = false;
    const current = y();
    const delta = current - lastY;
    lastY = current;
    if (!enabled) return;
    if (current <= 1 || focusedInHeader()) {
      travel = 0;
      hide(false, focusedInHeader());
      return;
    }
    if (wouldCoverFocus()) {
      travel = 0;
      hide(true, true);
      return;
    }
    if (!delta) return;
    // Accumulate in one direction; tiny reversals do not toggle the header.
    travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
    if (current >= height && travel >= downThreshold) {
      hide(true);
      travel = 0;
    } else if (travel <= -upThreshold || current < height) {
      hide(false);
      travel = 0;
    }
  }
  window.addEventListener('scroll', () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  document.addEventListener('focusin', event => {
    if (!(event.target instanceof Element) || !enabled) return;
    if (header.contains(event.target)) {
      hide(false, true);
      travel = 0;
    } else if (wouldCoverFocus()) {
      hide(true, true);
      travel = 0;
    }
  });
  // An incoming fragment or restored scroll position must not be obscured.
  const syncPosition = () => {
    lastY = y();
    travel = 0;
    if (enabled) hide(lastY >= height && !focusedInHeader(), true);
  };
  window.addEventListener('hashchange', syncPosition);
  window.addEventListener('pageshow', () => { measure(); syncPosition(); });
  window.addEventListener('resize', measure, { passive: true });
  window.visualViewport?.addEventListener('resize', measure, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  measure();
  syncPosition();
}
