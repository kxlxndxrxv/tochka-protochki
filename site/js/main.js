document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.header');
  const scrollProgress = document.getElementById('scrollProgress');
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');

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
  };

  updateScrollUI();
  window.addEventListener('scroll', updateScrollUI, { passive: true });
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

  // Scroll Reveal
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Cursor Spotlight
  const spotlightEls = Array.from(document.querySelectorAll('[data-spotlight]'));
  spotlightEls.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
    });
  });

  // Interactive Before / After Comparison
  const compareBlock = document.getElementById('beforeAfter');
  const compareRange = document.getElementById('compareRange');
  const compareBeforeImg = document.getElementById('compareBeforeImg');
  const compareAfterImg = document.getElementById('compareAfterImg');
  const compareTabs = Array.from(document.querySelectorAll('.compare-tab'));

  const comparePairs = {
    '1': {
      before: 'img/compare-1-before.jpg',
      after: 'img/compare-1-after.jpg',
      altBefore: 'Комплект 1: тормозные диски до проточки',
      altAfter: 'Комплект 1: тормозные диски после проточки',
    },
    '2': {
      before: 'img/compare-2-before.jpg',
      after: 'img/compare-2-after.jpg',
      altBefore: 'Комплект 2: тормозные диски с коррозией до проточки',
      altAfter: 'Комплект 2: тормозные диски после проточки',
    },
  };

  if (compareBlock && compareRange) {
    const updateComparePos = (value) => {
      const clamped = Math.min(100, Math.max(0, Number(value)));
      compareBlock.style.setProperty('--pos', `${clamped}%`);
    };

    compareRange.addEventListener('input', (e) => {
      updateComparePos(e.target.value);
    });

    compareTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const pairKey = tab.dataset.pair;
        const pair = comparePairs[pairKey];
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

  // Gallery
  const galleryMainImg = document.getElementById('galleryMainImg');
  const galleryCaption = document.getElementById('galleryCaption');
  const galleryCounter = document.getElementById('galleryCounter');
  const galleryPrev = document.getElementById('galleryPrev');
  const galleryNext = document.getElementById('galleryNext');
  const galleryZoomBtn = document.getElementById('galleryZoomBtn');
  const thumbs = Array.from(document.querySelectorAll('.gallery__thumb'));

  const slides = thumbs.map((thumb) => ({
    src: thumb.dataset.src || '',
    caption: thumb.dataset.caption || '',
    alt: thumb.querySelector('img')?.alt || '',
  }));

  let currentIndex = 0;

  const showSlide = (index) => {
    if (!slides.length || !galleryMainImg) return;
    currentIndex = (index + slides.length) % slides.length;
    const activeSlide = slides[currentIndex];

    galleryMainImg.classList.add('is-switching');
    window.setTimeout(() => {
      galleryMainImg.src = activeSlide.src;
      galleryMainImg.alt = activeSlide.caption || activeSlide.alt;
      galleryMainImg.classList.remove('is-switching');
    }, 90);

    if (galleryCaption) galleryCaption.textContent = activeSlide.caption;
    if (galleryCounter) galleryCounter.textContent = `${currentIndex + 1} / ${slides.length}`;

    thumbs.forEach((thumb, idx) => {
      thumb.classList.toggle('is-active', idx === currentIndex);
    });
  };

  thumbs.forEach((thumb, idx) => {
    thumb.addEventListener('click', () => showSlide(idx));
  });

  if (galleryPrev) {
    galleryPrev.addEventListener('click', () => showSlide(currentIndex - 1));
  }

  if (galleryNext) {
    galleryNext.addEventListener('click', () => showSlide(currentIndex + 1));
  }

  // Swipe support for gallery stage
  const galleryStage = document.querySelector('.gallery__stage');
  if (galleryStage) {
    let touchStartX = 0;
    galleryStage.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    galleryStage.addEventListener(
      'touchend',
      (e) => {
        const diffX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diffX) > 40) {
          showSlide(diffX < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      },
      { passive: true }
    );
  }

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const directionsMapBtn = document.getElementById('directionsMapBtn');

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

  const openLightbox = ({ mode, src, alt, caption }) => {
    if (!lightbox || !lightboxImg) return;
    lastFocusedEl = document.activeElement;
    lightboxMode = mode;

    const showArrows = mode === 'gallery' && slides.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !showArrows;
    if (lightboxNext) lightboxNext.hidden = !showArrows;

    if (mode === 'gallery') {
      renderLightboxGallery();
    } else {
      lightboxImg.src = src;
      lightboxImg.alt = alt || '';
      if (lightboxCaption) lightboxCaption.textContent = caption || '';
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

  if (galleryZoomBtn) {
    galleryZoomBtn.addEventListener('click', () => {
      openLightbox({ mode: 'gallery' });
    });
  }

  if (directionsMapBtn) {
    directionsMapBtn.addEventListener('click', () => {
      const mapImg = directionsMapBtn.querySelector('img');
      openLightbox({
        mode: 'single',
        src: mapImg?.getAttribute('src') || 'img/directions-map.jpg',
        alt: mapImg?.getAttribute('alt') || 'Схема проезда',
        caption: 'Коломна, проспект Кирова, 58г — на развилке влево, бокс № 157',
      });
    });
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', () => {
      if (lightboxMode !== 'gallery') return;
      showSlide(currentIndex - 1);
      renderLightboxGallery();
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener('click', () => {
      if (lightboxMode !== 'gallery') return;
      showSlide(currentIndex + 1);
      renderLightboxGallery();
    });
  }

  lightboxBackdrop?.addEventListener('click', closeLightbox);
  lightboxClose?.addEventListener('click', closeLightbox);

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
        showSlide(currentIndex - 1);
        renderLightboxGallery();
      } else if (e.key === 'ArrowRight') {
        showSlide(currentIndex + 1);
        renderLightboxGallery();
      }
    }
  });
});
