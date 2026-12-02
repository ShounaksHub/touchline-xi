/* Decorative motion only: match state and input timing stay authoritative. */
(() => {
  const gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(window.ScrollTrigger);
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let context;
  function refresh() {
    context?.revert();
    if (preference.matches) return;
    const page = document.querySelector('.page.is-active');
    if (!page) return;
    context = gsap.context(() => {
      const sections = [...page.querySelectorAll('.control-card,.pitch-panel,.scoreboard,.ratings-panel,.duel-player-card,.section-header')];
      sections.forEach(element => {
        gsap.fromTo(element, { y: 16, opacity: .4 }, {
          y: 0, opacity: 1, duration: .5, ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: element, start: 'top 94%', once: true }
        });
      });
      gsap.fromTo(page, { opacity: .65 }, { opacity: 1, duration: .25, clearProps: 'opacity' });
    }, page);
    window.ScrollTrigger.refresh();
  }
  window.addEventListener('touchline:page', refresh);
  preference.addEventListener('change', refresh);
  window.addEventListener('pagehide', () => context?.revert());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, {once:true});
  else refresh();
})();
