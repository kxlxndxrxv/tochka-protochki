document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Translucent navigation bar scrolled border state
  const navBar = document.getElementById('top');
  const syncNavScroll = () => {
    navBar?.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  syncNavScroll();
  window.addEventListener('scroll', syncNavScroll, { passive: true });

  // Reusable video player controller (Hero & Process sections)
  const setupVideoPlayer = ({ videoEl, toggleEl, autoObservePlay = true }) => {
    if (!videoEl) return null;

    let manualPaused = prefersReducedMotion;
    let isInView = false;
    const pauseIcon = toggleEl?.querySelector('.icon-pause');
    const playIcon = toggleEl?.querySelector('.icon-play');

    const syncToggleUI = (isPaused) => {
      if (!toggleEl) return;
      toggleEl.setAttribute('aria-pressed', String(isPaused));
      toggleEl.setAttribute('aria-label', isPaused ? 'Воспроизвести видео' : 'Пауза видео');
      pauseIcon?.toggleAttribute('hidden', isPaused);
      playIcon?.toggleAttribute('hidden', !isPaused);
    };

    const setManualPaused = (paused) => {
      manualPaused = paused;
      if (paused) {
        videoEl.pause();
        syncToggleUI(true);
      } else {
        videoEl.play().catch(() => {});
        syncToggleUI(false);
      }
    };

    if (prefersReducedMotion) {
      videoEl.pause();
      syncToggleUI(true);
    }

    toggleEl?.addEventListener('click', () => {
      setManualPaused(!videoEl.paused);
    });

    if ('IntersectionObserver' in window) {
      const videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isInView = entry.isIntersecting;
            if (!entry.isIntersecting) {
              videoEl.pause();
            } else if (!manualPaused && autoObservePlay) {
              videoEl.play().catch(() => {});
              syncToggleUI(false);
            }
          });
        },
        { threshold: 0.15 }
      );
      videoObserver.observe(videoEl);
    }

    return {
      isInView: () => isInView,
      playFromInteraction: () => {
        if (prefersReducedMotion) {
          videoEl.pause();
          manualPaused = true;
          syncToggleUI(true);
          return;
        }
        setManualPaused(false);
      },
    };
  };

  setupVideoPlayer({
    videoEl: document.getElementById('heroVideo'),
    toggleEl: document.getElementById('heroVideoToggle'),
  });

  // Process machine video player with angle switcher
  const processVideo = document.getElementById('processVideo');
  const processVideoController = setupVideoPlayer({
    videoEl: processVideo,
    toggleEl: document.getElementById('processVideoToggle'),
  });
  const processVideoTabs = Array.from(document.querySelectorAll('.process-video-tab'));

  if (processVideo && processVideoTabs.length) {
    const processSource = processVideo.querySelector('source');

    processVideoTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextSrc = tab.dataset.videoSrc;
        const nextPoster = tab.dataset.videoPoster;
        const nextCrop = tab.dataset.videoCrop;
        const nextLabel = tab.dataset.videoLabel;
        if (!nextSrc) return;

        processVideoTabs.forEach((btn) => {
          const isCurrent = btn === tab;
          btn.classList.toggle('is-active', isCurrent);
          btn.setAttribute('aria-selected', String(isCurrent));
        });

        if (nextPoster) processVideo.setAttribute('poster', nextPoster);
        if (nextLabel) processVideo.setAttribute('aria-label', nextLabel);
        processVideo.classList.toggle('is-crop-top', nextCrop === 'top');

        const currentSrc = processSource?.getAttribute('src');
        if (processSource && currentSrc !== nextSrc) {
          processSource.setAttribute('src', nextSrc);
          processVideo.load();
        }

        processVideoController?.playFromInteraction();
      });
    });
  }

  // Mobile menu
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  const setMenuOpen = (isOpen) => {
    if (!burgerBtn || !mobileMenu) return;
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
    burgerBtn.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.hidden = !isOpen;
  };

  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener('click', () => {
      const isExpanded = burgerBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isExpanded);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  // Hide mobile sticky bar while Hero, Directions, or Footer is visible
  const mobileBar = document.getElementById('mobileBar');
  const heroSection = document.getElementById('hero');
  const directionsSection = document.getElementById('directions');
  const footerSection = document.getElementById('contact');

  if (mobileBar && 'IntersectionObserver' in window) {
    mobileBar.classList.add('is-hidden');
    const visibleTargets = new Set();
    const barObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleTargets.add(entry.target);
          } else {
            visibleTargets.delete(entry.target);
          }
        });
        mobileBar.classList.toggle('is-hidden', visibleTargets.size > 0);
      },
      { threshold: 0.1 }
    );
    if (heroSection) barObserver.observe(heroSection);
    if (directionsSection) barObserver.observe(directionsSection);
    if (footerSection) barObserver.observe(footerSection);
  }

  // Scroll-Driven "Before -> After" Story + Interruptible 1:1 Pointer Drag
  const compareStory = document.getElementById('before-after');
  const compareStage = document.getElementById('compareStage');
  const compareBeforeWrap = document.getElementById('compareBeforeWrap');
  const compareDivider = document.getElementById('compareDivider');
  const compareRange = document.getElementById('compareRange');
  const compareBeforeImg = document.getElementById('compareBeforeImg');
  const compareAfterImg = document.getElementById('compareAfterImg');
  const compareStoryFill = document.getElementById('compareStoryFill');
  const phaseBeforeEl = document.querySelector('.compare-story__phase[data-phase="before"]');
  const phaseAfterEl = document.querySelector('.compare-story__phase[data-phase="after"]');
  const compareTabs = Array.from(document.querySelectorAll('.compare-tab'));

  const comparePairs = {
    '1': {
      before: 'img/compare-1-before.jpg',
      after: 'img/compare-1-after.jpg',
      altBefore: 'Комплект 1: тормозной диск до проточки',
      altAfter: 'Комплект 1: тормозной диск после проточки',
    },
    '2': {
      before: 'img/compare-2-before.jpg',
      after: 'img/compare-2-after.jpg',
      altBefore: 'Комплект 2: тормозной диск с коррозией до проточки',
      altAfter: 'Комплект 2: тормозной диск после проточки',
    },
    '3': {
      before: 'img/compare-3-before.jpg',
      after: 'img/compare-3-after.jpg',
      altBefore: 'Комплект 3: вентилируемый диск до проточки',
      altAfter: 'Комплект 3: вентилируемый диск после проточки',
    },
  };

  if (compareStory && 'IntersectionObserver' in window) {
    const preloadObserver = new IntersectionObserver(
      (entries, obs) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        obs.disconnect();
        Object.values(comparePairs).forEach((pair) => {
          new Image().src = pair.before;
          new Image().src = pair.after;
        });
      },
      { rootMargin: '350px 0px' }
    );
    preloadObserver.observe(compareStory);
  }

  if (compareStage && compareBeforeWrap && compareDivider && compareRange) {
    let currentPct = 50;
    let manualOverride = false;
    let activePointerId = null;
    let rafPending = false;

    const applyComparePosition = (pct) => {
      currentPct = Math.min(100, Math.max(0, Number(pct)));
      const width = compareStage.clientWidth;
      const xPx = (width * currentPct) / 100;
      compareBeforeWrap.style.clipPath = `inset(0 ${100 - currentPct}% 0 0)`;
      compareDivider.style.transform = `translate3d(${xPx}px, 0, 0)`;

      const revealProgress = (100 - currentPct) / 100;
      if (compareStoryFill) {
        compareStoryFill.style.transform = `scaleX(${revealProgress})`;
      }
      phaseBeforeEl?.classList.toggle('is-active', currentPct > 50);
      phaseAfterEl?.classList.toggle('is-active', currentPct <= 50);
    };

    const updateFromClientX = (clientX) => {
      const rect = compareStage.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(100, Math.max(0, pct));
      compareRange.value = String(Math.round(clamped));
      applyComparePosition(clamped);
    };

    const syncScrollStory = () => {
      rafPending = false;
      if (prefersReducedMotion || !compareStory || activePointerId !== null) return;

      const rect = compareStory.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      if (scrollable <= 40) return;

      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      if (progress <= 0.01 || progress >= 0.99) {
        manualOverride = false;
      }
      if (manualOverride) return;

      const pct = 86 - progress * 72;
      compareRange.value = String(Math.round(pct));
      applyComparePosition(pct);
    };

    const requestScrollStorySync = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(syncScrollStory);
    };

    applyComparePosition(prefersReducedMotion ? 50 : 86);
    if (!prefersReducedMotion) {
      syncScrollStory();
      window.addEventListener('scroll', requestScrollStorySync, { passive: true });
    }
    window.addEventListener(
      'resize',
      () => {
        applyComparePosition(currentPct);
        requestScrollStorySync();
      },
      { passive: true }
    );

    compareRange.addEventListener('pointerdown', (e) => {
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      manualOverride = true;
      document.body.classList.add('is-dragging');
      compareRange.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    });

    compareRange.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      updateFromClientX(e.clientX);
    });

    const releasePointer = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      document.body.classList.remove('is-dragging');
      compareRange.releasePointerCapture?.(e.pointerId);
    };

    compareRange.addEventListener('pointerup', releasePointer);
    compareRange.addEventListener('pointercancel', releasePointer);

    // Keyboard & accessibility fallback
    compareRange.addEventListener('input', (e) => {
      if (activePointerId !== null) return;
      manualOverride = true;
      applyComparePosition(e.target.value);
    });

    compareTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const pair = comparePairs[tab.dataset.pair];
        if (!pair) return;

        compareTabs.forEach((btn) => {
          const isCurrent = btn === tab;
          btn.classList.toggle('is-active', isCurrent);
          btn.setAttribute('aria-selected', String(isCurrent));
        });

        if (compareBeforeImg) {
          compareBeforeImg.src = pair.before;
          compareBeforeImg.alt = pair.altBefore;
        }
        if (compareAfterImg) {
          compareAfterImg.src = pair.after;
          compareAfterImg.alt = pair.altAfter;
        }

        applyComparePosition(currentPct);
      });
    });
  }

  // Dual-Mode Gallery (Horizontal Apple Rail | Gapless Bento Grid) + Smooth Lightbox
  const workGallery = document.getElementById('workGallery');
  const bentoItems = Array.from(document.querySelectorAll('#workGallery .bento-item'));
  const galleryModeTabs = Array.from(document.querySelectorAll('.gallery-mode-tab'));
  const galleryRailBar = document.getElementById('galleryRailBar');
  const galleryRailCount = document.getElementById('galleryRailCount');
  const galleryPrev = document.getElementById('galleryPrev');
  const galleryNext = document.getElementById('galleryNext');

  const updateRailControls = () => {
    if (!workGallery || !workGallery.classList.contains('gallery--rail')) return;
    const maxScroll = Math.max(0, workGallery.scrollWidth - workGallery.clientWidth);
    const left = workGallery.scrollLeft;

    if (galleryPrev) galleryPrev.disabled = left <= 4;
    if (galleryNext) galleryNext.disabled = left >= maxScroll - 4;

    if (galleryRailCount && bentoItems.length) {
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, left / maxScroll)) : 0;
      const current = Math.min(
        bentoItems.length,
        Math.max(1, Math.round(ratio * (bentoItems.length - 1)) + 1)
      );
      galleryRailCount.textContent = `${String(current).padStart(2, '0')} / ${String(bentoItems.length).padStart(2, '0')}`;
    }
  };

  if (workGallery) {
    updateRailControls();
    workGallery.addEventListener('scroll', updateRailControls, { passive: true });
    window.addEventListener('resize', updateRailControls, { passive: true });

    galleryPrev?.addEventListener('click', () => {
      const step = Math.max(260, Math.round(workGallery.clientWidth * 0.72));
      workGallery.scrollBy({ left: -step, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });

    galleryNext?.addEventListener('click', () => {
      const step = Math.max(260, Math.round(workGallery.clientWidth * 0.72));
      workGallery.scrollBy({ left: step, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });

    galleryModeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.galleryMode;
        if (mode !== 'rail' && mode !== 'bento') return;

        galleryModeTabs.forEach((btn) => {
          const isCurrent = btn === tab;
          btn.classList.toggle('is-active', isCurrent);
          btn.setAttribute('aria-selected', String(isCurrent));
        });

        workGallery.classList.toggle('gallery--rail', mode === 'rail');
        workGallery.classList.toggle('gallery--bento', mode === 'bento');
        if (galleryRailBar) galleryRailBar.hidden = mode !== 'rail';

        if (mode === 'rail') {
          window.requestAnimationFrame(updateRailControls);
        }
      });
    });
  }

  const slides = bentoItems.map((item) => ({
    src: item.dataset.full || item.querySelector('img')?.src || '',
    alt: item.querySelector('img')?.alt || '',
  }));

  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const lightboxImg = document.getElementById('lightboxImg');
  const directionsMapBtn = document.getElementById('directionsMapBtn');

  let currentIndex = 0;
  let lightboxMode = null; // 'gallery' | 'single'
  let lastFocusedEl = null;

  const renderLightboxGallery = () => {
    const activeSlide = slides[currentIndex];
    if (!activeSlide || !lightboxImg) return;
    lightboxImg.src = activeSlide.src;
    lightboxImg.alt = activeSlide.alt;
  };

  const openLightbox = ({ mode, index = 0, src = '', alt = '' }) => {
    if (!lightbox || !lightboxImg) return;
    lastFocusedEl = document.activeElement;
    lightboxMode = mode;
    currentIndex = (index + slides.length) % Math.max(1, slides.length);

    const showArrows = mode === 'gallery' && slides.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !showArrows;
    if (lightboxNext) lightboxNext.hidden = !showArrows;

    if (mode === 'gallery') {
      renderLightboxGallery();
    } else {
      lightboxImg.src = src;
      lightboxImg.alt = alt;
    }

    lightbox.setAttribute('aria-hidden', 'false');
    lightbox.classList.add('is-open');
    document.body.classList.add('is-locked');
    lightboxClose?.focus();
  };

  const closeLightbox = () => {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxMode = null;
    document.body.classList.remove('is-locked');
    if (lastFocusedEl instanceof HTMLElement) {
      lastFocusedEl.focus();
    }
  };

  bentoItems.forEach((item, idx) => {
    item.addEventListener('click', () => {
      openLightbox({ mode: 'gallery', index: idx });
    });
  });

  if (directionsMapBtn) {
    directionsMapBtn.addEventListener('click', () => {
      const mapImg = directionsMapBtn.querySelector('img');
      openLightbox({
        mode: 'single',
        src: mapImg?.getAttribute('src') || 'img/directions-map.jpg',
        alt: mapImg?.getAttribute('alt') || 'Схема проезда к боксу № 157',
      });
    });
  }

  const showRelativeSlide = (delta) => {
    if (lightboxMode !== 'gallery' || !slides.length) return;
    currentIndex = (currentIndex + delta + slides.length) % slides.length;
    renderLightboxGallery();
  };

  lightboxPrev?.addEventListener('click', () => showRelativeSlide(-1));
  lightboxNext?.addEventListener('click', () => showRelativeSlide(1));
  lightboxBackdrop?.addEventListener('click', closeLightbox);
  lightboxClose?.addEventListener('click', closeLightbox);

  // Touch swipe inside Lightbox with velocity-aware flick detection
  if (lightbox) {
    let touchStartX = 0;
    let touchStartTime = 0;

    lightbox.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
        touchStartTime = Date.now();
      },
      { passive: true }
    );

    lightbox.addEventListener(
      'touchend',
      (e) => {
        if (lightboxMode !== 'gallery') return;
        const diffX = e.changedTouches[0].clientX - touchStartX;
        const elapsed = Math.max(1, Date.now() - touchStartTime);
        const velocity = Math.abs(diffX) / elapsed;
        if (Math.abs(diffX) > 48 || (Math.abs(diffX) > 16 && velocity > 0.11)) {
          showRelativeSlide(diffX < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox?.classList.contains('is-open')) {
        closeLightbox();
      } else if (burgerBtn?.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
      }
      return;
    }

    if (lightbox?.classList.contains('is-open') && lightboxMode === 'gallery') {
      if (e.key === 'ArrowLeft') {
        showRelativeSlide(-1);
      } else if (e.key === 'ArrowRight') {
        showRelativeSlide(1);
      }
    }
  });
});
