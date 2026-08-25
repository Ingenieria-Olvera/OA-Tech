import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initTheme } from './js/theme.js';
import { initReveals } from './js/reveal.js';
import { initTrace } from './js/trace.js';
import { initNav } from './js/nav.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

initTheme();
initNav();
initReveals(reduced);

// Build the trace after fonts settle so anchor positions are final.
let traceStarted = false;
const startTrace = () => {
  if (traceStarted) return;
  traceStarted = true;
  initTrace(reduced);
};
document.fonts.ready.then(startTrace);
// Fallback in case fonts.ready never resolves (very old browsers).
setTimeout(startTrace, 3000);

// Lazy-load each 3D viewer only when its section approaches — Three.js
// stays out of the initial payload entirely. A page can have more than one
// featured 3D stage (ClearNote, Gig-E, ...); each carries its own model
// via data-model on the .viewer-stage element.
document.querySelectorAll('.viewer-stage').forEach((stage) => {
  const canvas = stage.querySelector('.viewer-canvas');
  const fallback = stage.querySelector('.viewer-fallback');
  const modelUrl = stage.dataset.model;
  const anim = stage.dataset.anim;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    import('./js/viewer.js').then((m) =>
      m.initViewer({ stage, canvas, fallback, reduced, modelUrl, anim })
    ).catch((err) => {
      console.warn('[viewer] failed to start:', err);
      canvas.hidden = true;
      fallback.hidden = false;
      stage.style.height = '70svh';
    });
  };
  new IntersectionObserver(
    (entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) {
        obs.disconnect();
        start();
      }
    },
    { rootMargin: '150% 0%' }
  ).observe(stage);
});
