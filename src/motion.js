/* Motion is decorative: page changes and match controls remain synchronous. */
(() => {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pageContext;
  let pageTransition;
  let transitionCount = 0;
  let progressContext;

  const transitionMarkup = `
    <div class="txi-transition-pitch" aria-hidden="true">
      <span class="txi-transition-touchline"></span>
      <span class="txi-transition-halfway"></span>
      <span class="txi-transition-circle"></span>
      <span class="txi-transition-box txi-transition-box--left"></span>
      <span class="txi-transition-box txi-transition-box--right"></span>
      <span class="txi-transition-ball">XI</span>
    </div>
    <span class="txi-transition-label" aria-live="polite"></span>`;

  function ensureMotionGraphics() {
    if (!document.querySelector('.txi-scroll-track')) {
      const track = document.createElement('div');
      track.className = 'txi-scroll-track';
      track.setAttribute('aria-hidden', 'true');
      track.innerHTML = '<span class="txi-scroll-fill"></span><span class="txi-scroll-ball"></span>';
      document.body.append(track);
    }
    if (!document.querySelector('.txi-transition-curtain')) {
      const curtain = document.createElement('div');
      curtain.className = 'txi-transition-curtain';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.innerHTML = transitionMarkup;
      document.body.append(curtain);
    }
  }

  function animatePageChange(event) {
    pageContext?.revert();
    const page = document.querySelector('.page.is-active');
    if (!page) return;

    if (reducedMotion.matches) {
      ScrollTrigger.refresh();
      return;
    }

    const section = (event instanceof CustomEvent && event.detail?.section)
      || page.id.replace(/^page-/, '');
    const nav = document.querySelector(`.nav-link[data-section="${section}"]`);
    const label = nav?.textContent?.trim() || section.replace(/-/g, ' ');
    const curtain = document.querySelector('.txi-transition-curtain');
    const curtainLabel = curtain?.querySelector('.txi-transition-label');
    const reverse = transitionCount++ % 2 === 1;

    if (pageTransition) pageTransition.kill();
    const isTabChange = event?.type === 'touchline:page'
      && event.detail?.previousPageId
      && event.detail.previousPageId !== page.id;

    if (isTabChange && curtain && curtainLabel) {
      curtainLabel.textContent = label;
      const startClip = reverse ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      const closedClip = reverse ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
      const ball = curtain.querySelector('.txi-transition-ball');
      const pitch = curtain.querySelector('.txi-transition-pitch');

      pageTransition = gsap.timeline({
        onComplete: () => {
          gsap.set(curtain, { clearProps: 'clipPath,visibility' });
          gsap.set([curtainLabel, pitch, ball], { clearProps: 'all' });
        }
      });
      pageTransition
        .set(curtain, { visibility: 'visible' })
        .fromTo(curtain, { clipPath: startClip }, { clipPath: 'inset(0 0 0 0)', duration: .3, ease: 'power3.inOut' })
        .fromTo(pitch, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .38, ease: 'power2.out' }, .04)
        .fromTo(curtainLabel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .2, ease: 'power2.out' }, .12)
        .fromTo(ball, { x: reverse ? 200 : -200, rotation: -180 }, { x: 0, rotation: 0, duration: .44, ease: 'power3.out' }, .06)
        .to(curtain, { clipPath: closedClip, duration: .34, ease: 'power3.inOut' }, .48);
    }

    pageContext = gsap.context(() => {
      const revealTargets = page.querySelectorAll([
        '.page-heading', '.intro', '.scoreboard', '.pitch-panel', '.control-card',
        '.player-ratings-panel', '.analysis-card', '.flow-panel',
        '.duel-player-card', '.duel-stage', '.tournament-presets-grid',
        '.tournament-footer-grid', '.dream-actions', '.dream-slots-layout',
        '.scouting-toolbar', '.scouting-stats-bar', '.scouting-grid',
        '.challenge-note', '.vault-actions', '.vault-list'
      ].join(','));

      revealTargets.forEach((element, index) => {
        gsap.fromTo(element,
          { opacity: 0, y: 22, scale: .99 },
          {
            opacity: 1, y: 0, scale: 1,
            duration: .62, delay: Math.min(index * .035, .18),
            ease: 'power3.out', clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: element,
              start: 'top 93%',
              once: true,
              fastScrollEnd: true,
              invalidateOnRefresh: true
            }
          });
      });

    }, page);

    ScrollTrigger.refresh();
  }

  function installScrollProgress() {
    progressContext?.revert();
    if (reducedMotion.matches) return;
    const fill = document.querySelector('.txi-scroll-fill');
    const ball = document.querySelector('.txi-scroll-ball');
    if (!fill || !ball) return;
    progressContext = gsap.context(() => {
      gsap.set(fill, { scaleX: 0, transformOrigin: 'left center' });
      gsap.to(fill, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'max', scrub: .25, invalidateOnRefresh: true }
      });
      gsap.to(ball, {
        x: () => Math.max(0, window.innerWidth - 16),
        ease: 'none',
        scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'max', scrub: .25, invalidateOnRefresh: true }
      });
    });
  }

  function refreshAll() {
    ensureMotionGraphics();
    installScrollProgress();
    animatePageChange();
  }

  window.addEventListener('touchline:page', animatePageChange);
  window.addEventListener('resize', () => ScrollTrigger.refresh());
  window.addEventListener('pagehide', () => {
    pageContext?.revert();
    progressContext?.revert();
    pageTransition?.kill();
  });
  reducedMotion.addEventListener('change', refreshAll);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refreshAll, { once: true });
  } else {
    refreshAll();
  }
})();
