document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.header');
  const scrollProgress = document.getElementById('scrollProgress');
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const heroFrame = document.getElementById('heroFrame');
  const heroVideo = document.getElementById('heroVideo');
  const heroVideoToggle = document.getElementById('heroVideoToggle');
  const mobileBar = document.getElementById('mobileBar');
  const contactsSection = document.getElementById('contacts');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  // Hero looping background video
  if (heroVideo) {
    let manualPaused = prefersReducedMotion;
    const pauseIcon = heroVideoToggle?.querySelector('.icon-pause');
    const playIcon = heroVideoToggle?.querySelector('.icon-play');

    const syncVideoToggleUI = (isPaused) => {
      if (!heroVideoToggle) return;
      heroVideoToggle.setAttribute('aria-pressed', String(isPaused));
      heroVideoToggle.setAttribute('aria-label', isPaused ? 'Воспроизвести видео' : 'Пауза видео');
      pauseIcon?.toggleAttribute('hidden', isPaused);
      playIcon?.toggleAttribute('hidden', !isPaused);
    };

    if (prefersReducedMotion) {
      heroVideo.pause();
      syncVideoToggleUI(true);
    }

    heroVideoToggle?.addEventListener('click', () => {
      if (heroVideo.paused) {
        manualPaused = false;
        heroVideo.play().catch(() => {});
        syncVideoToggleUI(false);
      } else {
        manualPaused = true;
        heroVideo.pause();
        syncVideoToggleUI(true);
      }
    });

    if ('IntersectionObserver' in window) {
      const videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              heroVideo.pause();
            } else if (!manualPaused) {
              heroVideo.play().catch(() => {});
            }
          });
        },
        { threshold: 0.1 }
      );
      videoObserver.observe(heroVideo);
    }
  }

  let ticking = false;
  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    if (header) {
      header.classList.toggle('header--scrolled', scrollY > 24);
    }
    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      scrollProgress.style.transform = `scaleX(${ratio})`;
    }
    if (heroFrame && hasFinePointer && !prefersReducedMotion && window.innerWidth > 1060) {
      const offset = Math.min(28, scrollY * 0.06);
      heroFrame.style.transform = `translate3d(0, ${offset}px, 0)`;
    } else if (heroFrame) {
      heroFrame.style.transform = '';
    }
    ticking = false;
  };

  updateScrollUI();
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollUI);
        ticking = true;
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', updateScrollUI, { passive: true });

  // Mobile menu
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

  // Hide mobile sticky bar when contacts section is visible
  if (mobileBar && contactsSection && 'IntersectionObserver' in window) {
    const barObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          mobileBar.classList.toggle('is-hidden', entry.isIntersecting);
        });
      },
      { threshold: 0.15 }
    );
    barObserver.observe(contactsSection);
  }

  // Scroll Reveal
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Cursor Spotlight
  if (hasFinePointer) {
    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });
  }

  // Interactive Single-Disc Before / After Comparison
  const compareBlock = document.getElementById('beforeAfter');
  const compareStage = compareBlock?.querySelector('.compare-stage');
  const compareRange = document.getElementById('compareRange');
  const compareBeforeImg = document.getElementById('compareBeforeImg');
  const compareAfterImg = document.getElementById('compareAfterImg');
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
  };

  if (compareBlock && compareRange) {
    const updateComparePos = (value) => {
      const clamped = Math.min(100, Math.max(0, Number(value)));
      compareBlock.style.setProperty('--pos', `${clamped}%`);
    };

    let hasInteracted = false;
    compareRange.addEventListener('input', (e) => {
      hasInteracted = true;
      compareStage?.classList.remove('is-hinting');
      updateComparePos(e.target.value);
    });

    // Subtle nudge animation on first view to show interactivity
    if (!prefersReducedMotion && compareStage && 'IntersectionObserver' in window) {
      const hintObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting || hasInteracted) return;
            obs.unobserve(entry.target);
            compareStage.classList.add('is-hinting');
            window.setTimeout(() => {
              if (!hasInteracted) updateComparePos(34);
            }, 350);
            window.setTimeout(() => {
              if (!hasInteracted) updateComparePos(62);
            }, 950);
            window.setTimeout(() => {
              if (!hasInteracted) {
                updateComparePos(50);
                compareRange.value = '50';
              }
            }, 1550);
            window.setTimeout(() => {
              compareStage.classList.remove('is-hinting');
            }, 2150);
          });
        },
        { threshold: 0.45 }
      );
      hintObserver.observe(compareStage);
    }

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

        compareRange.value = '50';
        updateComparePos(50);
      });
    });
  }

  // Bento Gallery & Lightbox
  const bentoItems = Array.from(document.querySelectorAll('#workGallery .bento-item'));
  const slides = bentoItems.map((item) => ({
    src: item.dataset.full || item.querySelector('img')?.src || '',
    caption: item.dataset.caption || '',
    alt: item.querySelector('img')?.alt || '',
  }));

  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const directionsMapBtn = document.getElementById('directionsMapBtn');

  let currentIndex = 0;
  let lightboxMode = null; // 'gallery' | 'single'
  let lastFocusedEl = null;

  const renderLightboxGallery = () => {
    const activeSlide = slides[currentIndex];
    if (!activeSlide || !lightboxImg) return;
    lightboxImg.src = activeSlide.src;
    lightboxImg.alt = activeSlide.caption || activeSlide.alt;
    if (lightboxCaption) {
      lightboxCaption.textContent = `${activeSlide.caption} (${currentIndex + 1} / ${slides.length})`;
    }
  };

  const openLightbox = ({ mode, index = 0, src = '', alt = '', caption = '' }) => {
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
      if (lightboxCaption) lightboxCaption.textContent = caption;
    }

    lightbox.hidden = false;
    document.body.classList.add('is-locked');
    lightboxClose?.focus();
  };

  const closeLightbox = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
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
        alt: mapImg?.getAttribute('alt') || 'Схема проезда',
        caption: 'Коломна, проспект Кирова, 58г — на развилке налево, бокс № 157',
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

  // Touch swipe inside Lightbox
  if (lightbox) {
    let touchStartX = 0;
    lightbox.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    lightbox.addEventListener(
      'touchend',
      (e) => {
        if (lightboxMode !== 'gallery') return;
        const diffX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diffX) > 40) {
          showRelativeSlide(diffX < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox && !lightbox.hidden) {
        closeLightbox();
      } else if (burgerBtn?.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
      }
      return;
    }

    if (lightbox && !lightbox.hidden && lightboxMode === 'gallery') {
      if (e.key === 'ArrowLeft') {
        showRelativeSlide(-1);
      } else if (e.key === 'ArrowRight') {
        showRelativeSlide(1);
      }
    }
  });
});
