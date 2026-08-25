// Lights the current page's nav link — the persistent-nav equivalent of a
// via marker, so the active page reads as "on the trace" rather than a
// generic underline.
export function initNav() {
  const page = document.body.dataset.page;
  if (!page) return;
  document.querySelectorAll('.site-nav a').forEach((a) => {
    if (a.dataset.nav === page) a.classList.add('active');
  });
}
