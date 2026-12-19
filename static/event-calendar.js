// The static calendar also works without JS. Switch calls to action at UTC cutoffs.
(() => {
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    let next = Infinity;
    for (const node of document.querySelectorAll('[data-ends]')) {
      const end = Date.parse(node.dataset.ends);
      if (now < end) {
        next = Math.min(next, end);
      } else if (node.hasAttribute('data-past')) {
        node.textContent = node.dataset.past;
        node.removeAttribute('data-ends');
      } else {
        node.remove();
      }
    }
    if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(next - now, 86400000));
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
})();
