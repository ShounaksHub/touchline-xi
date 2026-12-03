/* GSAP interaction layer. Simulation state and controls stay synchronous. */
(() => {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;

  const plugins = [
    window.ScrollSmoother, window.SplitText, window.ScrambleTextPlugin,
    window.DrawSVGPlugin, window.MorphSVGPlugin, window.MotionPathPlugin,
    window.Flip, window.Draggable, window.InertiaPlugin, window.Physics2DPlugin
  ].filter(Boolean);
  gsap.registerPlugin(ScrollTrigger, ...plugins);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');
  let pageContext;
  let pageTransition;
  let lineupFlipState;
  let smoother;
  let transitionCount = 0;
  let progressContext;
  let lineupObserver;
  let dragInstances = [];
  let dragRefreshQueued = false;
  let activeSplits = [];

  const transitionMarkup = `
    <svg class="txi-transition-lines" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
      <path class="txi-draw-line" d="M70 42H930V518H70Z" />
      <path class="txi-draw-line" d="M500 42V518M70 280H930" />
      <path class="txi-draw-line" d="M390 280a110 110 0 1 0 220 0a110 110 0 1 0-220 0" />
      <path class="txi-draw-line" d="M70 178h115v204H70m0-138h48v72H70M930 178H815v204h115m0-138h-48v72h48" />
      <path class="txi-morph-shape" d="M610 280a110 110 0 1 1-220 0a110 110 0 1 1 220 0Z" />
    </svg>
    <div class="txi-transition-pitch" aria-hidden="true">
      <span class="txi-transition-touchline"></span><span class="txi-transition-halfway"></span>
      <span class="txi-transition-circle"></span><span class="txi-transition-box txi-transition-box--left"></span>
      <span class="txi-transition-box txi-transition-box--right"></span><span class="txi-transition-ball">XI</span>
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

  function syncSmoother() {
    if (smoother) {
      smoother.kill();
      smoother = null;
    }
    if (reducedMotion.matches || !window.ScrollSmoother || !document.querySelector('#smooth-wrapper #smooth-content')) return;
    smoother = window.ScrollSmoother.create({
      wrapper: '#smooth-wrapper', content: '#smooth-content',
      smooth: 0.72, smoothTouch: 0.08, effects: true,
      ignoreMobileResize: true
    });
    window.touchlineSmoother = smoother;
  }

  function beginPageTransition(event) {
    if (reducedMotion.matches) return;
    const { section, pageId, previousPageId, activate } = event.detail || {};
    if (!pageId || !previousPageId || pageId === previousPageId || typeof activate !== 'function') return;

    const nav = document.querySelector(`.nav-link[data-section="${section}"]`);
    const label = nav?.textContent?.trim() || section.replace(/-/g, ' ');
    const curtain = document.querySelector('.txi-transition-curtain');
    const curtainLabel = curtain?.querySelector('.txi-transition-label');
    if (!curtain || !curtainLabel) return;

    event.preventDefault();
    const reverse = transitionCount++ % 2 === 1;
    if (pageTransition) pageTransition.kill();
    curtainLabel.textContent = label;
    const startClip = reverse ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    const closedClip = reverse ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
    const ball = curtain.querySelector('.txi-transition-ball');
    const pitch = curtain.querySelector('.txi-transition-pitch');
    const drawLines = curtain.querySelectorAll('.txi-draw-line');
    const morphShape = curtain.querySelector('.txi-morph-shape');
    const shieldPath = 'M500 180L590 210C590 300 555 366 500 405C445 366 410 300 410 210Z';

    gsap.set(curtain, { visibility: 'visible', clipPath: startClip });
    if (window.DrawSVGPlugin) gsap.set(drawLines, { drawSVG: '0%' });
    pageTransition = gsap.timeline({
      onComplete: () => {
        gsap.set(curtain, { clearProps: 'clipPath,visibility' });
        gsap.set([curtainLabel, pitch, ball, drawLines, morphShape], { clearProps: 'all' });
      }
    });
    pageTransition
      .to(curtain, { clipPath: 'inset(0 0 0 0)', duration: .42, ease: 'power2.inOut' })
      .fromTo(pitch, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .5, ease: 'power2.out' }, .04)
      .fromTo(curtainLabel, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .32, ease: 'power2.out' }, .14)
      .fromTo(ball, { rotation: -150 }, {
        rotation: 0, duration: .6, ease: 'power2.out',
        ...(window.MotionPathPlugin ? { motionPath: { path: [{ x: reverse ? 250 : -250, y: 52 }, { x: reverse ? -45 : 45, y: -42 }, { x: 0, y: 0 }], curviness: 1.2 } } : { x: reverse ? -200 : 200 })
      }, .06)
      .call(activate, [], .44);
    if (window.DrawSVGPlugin) pageTransition.to(drawLines, { drawSVG: '100%', duration: .52, stagger: .035, ease: 'power2.out' }, .04);
    if (window.MorphSVGPlugin && morphShape) pageTransition.to(morphShape, { morphSVG: shieldPath, duration: .62, ease: 'power2.inOut' }, .12);
    if (window.ScrambleTextPlugin) pageTransition.to(curtainLabel, { duration: .42, scrambleText: { text: label, chars: 'upperCase', speed: .35 } }, .12);
    pageTransition.to(curtain, { clipPath: closedClip, duration: .48, ease: 'power2.inOut' }, .66);
  }

  function animatePageChange() {
    pageContext?.revert();
    activeSplits.forEach(split => split.revert());
    activeSplits = [];
    const page = document.querySelector('.page.is-active');
    if (!page) return;

    if (reducedMotion.matches) {
      ScrollTrigger.refresh();
      return;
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
            scrollTrigger: { trigger: element, start: 'top 93%', once: true, fastScrollEnd: true, invalidateOnRefresh: true }
          });
      });

      const headings = [...page.querySelectorAll('h1')];
      if (window.SplitText) headings.forEach(heading => {
        const split = window.SplitText.create(heading, {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: self => gsap.from(self.lines, { yPercent: 105, duration: .58, stagger: .075, ease: 'power3.out', clearProps: 'transform' })
        });
        activeSplits.push(split);
      });
    }, page);

    ScrollTrigger.refresh();
    scheduleDragRefresh();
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
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'max', scrub: .25, invalidateOnRefresh: true }
      });
      gsap.to(ball, {
        x: () => Math.max(0, window.innerWidth - 16), ease: 'none',
        scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'max', scrub: .25, invalidateOnRefresh: true }
      });
    });
  }

  function scheduleDragRefresh() {
    if (dragRefreshQueued) return;
    dragRefreshQueued = true;
    requestAnimationFrame(() => {
      dragRefreshQueued = false;
      installSubstitutionDragging();
    });
  }

  function installSubstitutionDragging() {
    dragInstances.forEach(instance => instance.kill());
    dragInstances = [];
    if (reducedMotion.matches || !finePointer.matches || !window.Draggable || !document.querySelector('.page.is-active')) return;

    const sources = document.querySelectorAll('.page.is-active [data-drag-in]');
    sources.forEach(source => {
      const side = source.dataset.side;
      const targets = [...document.querySelectorAll(`.page.is-active [data-drag-out][data-side="${side}"]`)];
      if (!targets.length || source.matches(':disabled') || source.dataset.dragLocked === 'true') return;
      let hovered = null;
      const [instance] = window.Draggable.create(source, {
        type: 'x,y', inertia: !!window.InertiaPlugin, edgeResistance: .86,
        dragClickables: true, zIndexBoost: true, minimumMovement: 8,
        onPress() { source.classList.add('is-drag-ready'); },
        onDragStart() { source.dataset.dragMoved = 'true'; source.classList.add('is-dragging'); },
        onDrag() {
          const next = targets.find(target => target !== source && window.Draggable.hitTest(source, target, '35%')) || null;
          if (hovered !== next) {
            hovered?.classList.remove('is-drop-target');
            hovered = next;
            hovered?.classList.add('is-drop-target');
          }
        },
        onRelease() {
          source.classList.remove('is-drag-ready', 'is-dragging');
          hovered?.classList.remove('is-drop-target');
          if (hovered) {
            window.dispatchEvent(new CustomEvent('touchline:request-substitution', {
              detail: { side, outId: hovered.dataset.dragOut, inId: source.dataset.dragIn }
            }));
            scheduleDragRefresh();
          } else {
            gsap.to(source, { x: 0, y: 0, duration: .32, ease: 'power2.out', onComplete: () => gsap.set(source, { clearProps: 'transform' }) });
          }
          hovered = null;
        },
        onDragEnd() { source.classList.remove('is-drag-ready', 'is-dragging'); }
      });
      source.addEventListener('click', event => {
        if (!source.dataset.dragMoved) return;
        delete source.dataset.dragMoved;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, true);
      if (instance) dragInstances.push(instance);
    });
  }

  function playSwapFeedback(event) {
    if (reducedMotion.matches) return;
    const { side, inId } = event.detail || {};
    const target = document.querySelector(`.page.is-active [data-flip-id="${side}-${CSS.escape(inId || '')}"]`);
    if (!target) return;
    if (window.Flip && lineupFlipState) {
      window.Flip.from(lineupFlipState, { duration: .48, ease: 'power3.out', scale: false, absolute: false, prune: true });
      lineupFlipState = null;
    }
    const restingColor = getComputedStyle(target).backgroundColor;
    gsap.fromTo(target, { backgroundColor: 'rgba(212,183,123,.24)' }, { backgroundColor: restingColor, duration: .8, ease: 'power2.out', clearProps: 'backgroundColor' });
    if (!window.Physics2DPlugin) return;
    const particles = Array.from({ length: 7 }, () => {
      const particle = document.createElement('i');
      particle.className = 'txi-swap-spark';
      target.append(particle);
      return particle;
    });
    particles.forEach((particle, index) => gsap.to(particle, {
      duration: .68, autoAlpha: 0, scale: .25, ease: 'none',
      physics2D: { velocity: 65 + Math.random() * 85, angle: index * (360 / particles.length), gravity: 90 },
      onComplete: () => particle.remove()
    }));
  }

  function refreshAll() {
    installStadiumHero();
    ensureMotionGraphics();
    if (!lineupObserver) {
      lineupObserver = new MutationObserver(scheduleDragRefresh);
      ['#squadList', '#benchList', '#homeLineupBoard', '#awayLineupBoard'].forEach(selector => {
        const container = document.querySelector(selector);
        if (container) lineupObserver.observe(container, { childList: true, subtree: true });
      });
    }
    syncSmoother();
    installScrollProgress();
    animatePageChange();
  }

  let stadiumContext;
  function installStadiumHero() {
    stadiumContext?.revert();
    stadiumContext = null;
    const hero = document.querySelector('.page--matchday .stadium-hero');
    if (!hero || reducedMotion.matches) return;
    stadiumContext = gsap.context(() => {
      const scene = hero.querySelector('.stadium-scene');
      const ball = hero.querySelector('.stadium-ball');
      const copy = hero.querySelector('.stadium-hero-copy');
      const tactical = hero.querySelectorAll('.stadium-tactics i');
      gsap.fromTo(ball, { y: -18, rotation: -15 }, { y: 13, rotation: 18, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.fromTo(tactical, { autoAlpha: .25, scale: .5 }, { autoAlpha: .9, scale: 1, stagger: .13, duration: 1.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top bottom', end: 'bottom top', scrub: 1.4, invalidateOnRefresh: true } })
        .fromTo(scene, { scale: 1.04, yPercent: -5, rotationX: 2 }, { scale: 1.18, yPercent: 9, rotationX: -3, ease: 'none' }, 0)
        .fromTo(ball, { xPercent: -50, scale: .8 }, { xPercent: 110, scale: 1.35, ease: 'none' }, 0)
        .fromTo(copy, { y: 18 }, { y: -20, ease: 'none' }, 0);
    }, hero);
  }

  window.addEventListener('touchline:before-page', beginPageTransition);
  window.addEventListener('touchline:page', animatePageChange);
  window.addEventListener('touchline:before-lineup-change', event => {
    if (!window.Flip || reducedMotion.matches) return;
    const side = event.detail?.side;
    const page = document.querySelector('.page.is-active');
    lineupFlipState = page ? window.Flip.getState(page.querySelectorAll(`[data-flip-id^="${side}-"]`)) : null;
  });
  window.addEventListener('touchline:after-lineup-change', playSwapFeedback);
  window.addEventListener('touchline:lineup-change-cancel', () => { lineupFlipState = null; });
  window.addEventListener('resize', () => ScrollTrigger.refresh());
  window.addEventListener('pagehide', () => {
    stadiumContext?.revert();
    pageContext?.revert();
    progressContext?.revert();
    pageTransition?.kill();
    smoother?.kill();
    dragInstances.forEach(instance => instance.kill());
  });
  reducedMotion.addEventListener('change', refreshAll);
  finePointer.addEventListener('change', scheduleDragRefresh);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshAll, { once: true });
  else refreshAll();
})();
