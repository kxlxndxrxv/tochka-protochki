// Google Apps Script Web App endpoint для отправки заявок на почту
const BOOKING_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyu274ZHCOSMKvh8isp6DyrosTTazhvGRcB_qT1D1nfB_CsnhPqyku4wRifSWICV1on/exec';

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
    let gestureMode = 'idle'; // 'idle' | 'pending' | 'drag' | 'scroll'
    let startX = 0;
    let startY = 0;
    let startedOnHandle = false;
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
      if (prefersReducedMotion || !compareStory || gestureMode === 'drag') return;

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

    compareStage.addEventListener('pointerdown', (e) => {
      if (activePointerId !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      activePointerId = e.pointerId;
      if (e.pointerType === 'mouse') {
        gestureMode = 'drag';
        manualOverride = true;
        document.body.classList.add('is-dragging');
        compareStage.setPointerCapture?.(e.pointerId);
        updateFromClientX(e.clientX);
        return;
      }

      gestureMode = 'pending';
      startX = e.clientX;
      startY = e.clientY;
      startedOnHandle = Boolean(e.target?.closest?.('.compare-stage__handle'));
    });

    compareStage.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId || gestureMode === 'scroll') return;

      if (gestureMode === 'pending') {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);

        if (dy > 8 && dy >= dx) {
          gestureMode = 'scroll';
          activePointerId = null;
          return;
        }

        const horizontalCommit = startedOnHandle ? (dx > 6 && dx > dy) : (dx > 12 && dx > dy * 1.3);
        if (!horizontalCommit) return;

        gestureMode = 'drag';
        manualOverride = true;
        document.body.classList.add('is-dragging');
        compareStage.setPointerCapture?.(e.pointerId);
      }

      if (gestureMode === 'drag') {
        updateFromClientX(e.clientX);
      }
    });

    const releasePointer = (e) => {
      if (e.pointerId !== activePointerId) return;
      if (gestureMode === 'drag') {
        document.body.classList.remove('is-dragging');
        compareStage.releasePointerCapture?.(e.pointerId);
      }
      activePointerId = null;
      gestureMode = 'idle';
    };

    compareStage.addEventListener('pointerup', releasePointer);
    compareStage.addEventListener('pointercancel', releasePointer);

    // Keyboard & accessibility fallback
    compareRange.addEventListener('input', (e) => {
      if (gestureMode === 'drag') return;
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

  // Bento Gallery & Smooth Lightbox
  const bentoItems = Array.from(document.querySelectorAll('#workGallery .bento-item'));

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

  // Directions view switcher (Yandex Maps vs Box № 157 scheme)
  const visitViewTabs = Array.from(document.querySelectorAll('[data-visit-view]'));
  const visitYandexPane = document.getElementById('visitYandexPane');
  const visitSchemePane = document.getElementById('visitSchemePane');

  visitViewTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const view = tab.dataset.visitView || 'yandex';
      visitViewTabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      if (visitYandexPane) visitYandexPane.hidden = view !== 'yandex';
      if (visitSchemePane) visitSchemePane.hidden = view !== 'scheme';
    });
  });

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

  // Booking Modal + Google Apps Script Mailer
  const bookingModal = document.getElementById('bookingModal');
  const bookingBackdrop = document.getElementById('bookingBackdrop');
  const bookingClose = document.getElementById('bookingClose');
  const bookingDone = document.getElementById('bookingDone');
  const bookingForm = document.getElementById('bookingForm');
  const bookingSuccess = document.getElementById('bookingSuccess');
  const bookingSuccessText = document.getElementById('bookingSuccessText');
  const bookingError = document.getElementById('bookingError');
  const bookingSubmit = document.getElementById('bookingSubmit');
  const discSizeField = document.getElementById('discSizeField');
  const bookingQtyInput = document.getElementById('bookingQty');
  const qtyValEl = document.getElementById('qtyVal');
  const qtyDecBtn = document.getElementById('qtyDec');
  const qtyIncBtn = document.getElementById('qtyInc');
  const qtyPresetBtns = Array.from(document.querySelectorAll('[data-qty-preset]'));
  const bookingEstimate = document.getElementById('bookingEstimate');
  const bookingEstimateDetail = document.getElementById('bookingEstimateDetail');
  const bookingDate = document.getElementById('bookingDate');
  const datePresetBtns = Array.from(document.querySelectorAll('[data-date-preset]'));
  const bookingTimeInputs = Array.from(bookingForm?.querySelectorAll('input[name="time"]') || []);
  const bookingTimeHint = document.getElementById('bookingTimeHint');
  const defaultTimeHint = bookingTimeHint?.textContent || '';
  const bookingName = document.getElementById('bookingName');
  const bookingPhone = document.getElementById('bookingPhone');
  const bookingComment = document.getElementById('bookingComment');
  const bookingRemoved = document.getElementById('bookingRemoved');
  const openBookingBtns = Array.from(document.querySelectorAll('[data-open-booking]'));

  let bookingTriggerEl = null;

  const formatRub = (val) => `${new Intl.NumberFormat('ru-RU').format(val)} ₽`;

  const getLocalIsoDate = (offsetDays = 0, baseDate = new Date()) => {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const isTimeSlotPast = (dateStr, timeStr, now = new Date()) => {
    const today = getLocalIsoDate(0, now);
    if (!dateStr || dateStr < today) return true;
    if (dateStr > today) return false;
    const [h, m] = String(timeStr || '').split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return false;
    return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
  };

  const syncDatePresets = (now = new Date()) => {
    if (!bookingDate) return;
    const val = bookingDate.value;
    datePresetBtns.forEach((btn) => {
      const offset = Number(btn.dataset.datePreset || 0);
      btn.classList.toggle('is-active', val === getLocalIsoDate(offset, now));
    });
  };

  const syncBookingTimeSlots = ({ autoAdvanceIfTodayClosed = false } = {}) => {
    const now = new Date();
    const today = getLocalIsoDate(0, now);
    if (bookingDate) bookingDate.min = today;

    const allTodayPast =
      bookingTimeInputs.length > 0 &&
      bookingTimeInputs.every((inp) => isTimeSlotPast(today, inp.value, now));

    const todayPresetBtn = datePresetBtns.find((btn) => Number(btn.dataset.datePreset) === 0);
    if (todayPresetBtn) todayPresetBtn.disabled = allTodayPast;

    if (bookingDate) {
      if (!bookingDate.value || bookingDate.value < today) {
        bookingDate.value = allTodayPast ? getLocalIsoDate(1, now) : today;
      } else if (autoAdvanceIfTodayClosed && bookingDate.value === today && allTodayPast) {
        bookingDate.value = getLocalIsoDate(1, now);
      }
      syncDatePresets(now);
    }

    const activeDate = bookingDate?.value || today;
    let availableCount = 0;
    bookingTimeInputs.forEach((input) => {
      const past = isTimeSlotPast(activeDate, input.value, now);
      input.disabled = past;
      input.closest('.booking-time')?.classList.toggle('is-disabled', past);
      if (past && input.checked) input.checked = false;
      if (!past) availableCount += 1;
    });

    if (bookingTimeHint) {
      bookingTimeHint.textContent = availableCount === 0
        ? 'На сегодня свободного времени уже нет — выберите завтра или другую дату.'
        : defaultTimeHint;
    }
  };

  if (bookingDate) {
    syncBookingTimeSlots({ autoAdvanceIfTodayClosed: true });
    bookingDate.addEventListener('change', () => {
      syncBookingTimeSlots({ autoAdvanceIfTodayClosed: false });
    });
  }

  datePresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!bookingDate || btn.disabled) return;
      const offset = Number(btn.dataset.datePreset || 0);
      bookingDate.value = getLocalIsoDate(offset);
      syncBookingTimeSlots({ autoAdvanceIfTodayClosed: false });
    });
  });

  // Live Name Mask (Cyrillic/Latin letters, spaces, hyphens, Title Case)
  const formatNameMask = (raw) => {
    const cleaned = String(raw || '')
      .replace(/[^А-Яа-яЁёA-Za-z\s-]/g, '')
      .replace(/^[\s-]+/, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/-{2,}/g, '-');
    return cleaned.replace(/(^|[\s-])([а-яёa-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
  };

  if (bookingName) {
    bookingName.addEventListener('input', () => {
      const raw = bookingName.value;
      const pos = bookingName.selectionStart ?? raw.length;
      const next = formatNameMask(raw);
      if (next !== raw) {
        const beforeCaret = formatNameMask(raw.slice(0, pos));
        bookingName.value = next;
        const nextPos = Math.min(next.length, beforeCaret.length);
        bookingName.setSelectionRange?.(nextPos, nextPos);
      }
    });

    bookingName.addEventListener('blur', () => {
      bookingName.value = formatNameMask(bookingName.value).replace(/[\s-]+$/, '');
    });
  }

  // Live Russian Phone Mask: +7 (999) 000-00-00
  const formatRuPhone = (raw) => {
    let digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length >= 12 && digits[0] === '7' && (digits[1] === '7' || digits[1] === '8')) {
      digits = `7${digits.slice(2)}`;
    } else if (digits[0] === '8') {
      digits = `7${digits.slice(1)}`;
    } else if (digits[0] !== '7') {
      digits = `7${digits}`;
    }
    digits = digits.slice(0, 11);

    if (digits.length === 1) return '+7';
    if (digits.length <= 4) return `+7 (${digits.slice(1)}`;
    if (digits.length <= 7) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4)}`;
    if (digits.length <= 9) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  };

  if (bookingPhone) {
    bookingPhone.addEventListener('focus', () => {
      if (!bookingPhone.value.trim()) {
        bookingPhone.value = '+7 (';
      }
    });

    bookingPhone.addEventListener('blur', () => {
      const digits = bookingPhone.value.replace(/\D/g, '');
      if (digits.length <= 1) {
        bookingPhone.value = '';
      }
    });

    bookingPhone.addEventListener('keydown', (e) => {
      if (e.key !== 'Backspace') return;
      const start = bookingPhone.selectionStart;
      const end = bookingPhone.selectionEnd;
      if (start === null || start !== end || start === 0) return;

      const val = bookingPhone.value;
      const prevChar = val[start - 1];
      if (!/\d/.test(prevChar)) {
        e.preventDefault();
        const leftDigitsStripped = val.slice(0, start - 1).replace(/\d(?=[^\d]*$)/, '');
        const nextVal = formatRuPhone(leftDigitsStripped + val.slice(start));
        bookingPhone.value = nextVal;
      }
    });

    bookingPhone.addEventListener('input', () => {
      bookingPhone.value = formatRuPhone(bookingPhone.value);
    });
  }

  const getBookingSelection = () => {
    const partType = bookingForm?.querySelector('input[name="partType"]:checked')?.value || 'discs';
    const sizeInput = bookingForm?.querySelector('input[name="discSize"]:checked');
    const qty = Math.min(8, Math.max(1, Number(bookingQtyInput?.value || 2)));

    if (partType === 'drums') {
      return {
        partType,
        discSize: '',
        qty,
        unitPrice: 1500,
        estimateText: formatRub(1500 * qty),
        detailText: `${qty} шт × 1 500 ₽`,
      };
    }

    const rawPrice = sizeInput?.dataset.price;
    const unitPrice = rawPrice ? Number(rawPrice) : null;
    const discSize = sizeInput?.value || '300–340 мм';

    if (!unitPrice) {
      return {
        partType,
        discSize,
        qty,
        unitPrice: null,
        estimateText: `от ${formatRub(1000 * qty)}`,
        detailText: `${qty} шт · уточним цену по диаметру`,
      };
    }

    return {
      partType,
      discSize,
      qty,
      unitPrice,
      estimateText: formatRub(unitPrice * qty),
      detailText: `${qty} шт × ${formatRub(unitPrice)}`,
    };
  };

  const syncBookingUI = () => {
    const sel = getBookingSelection();
    if (discSizeField) discSizeField.hidden = sel.partType === 'drums';
    if (qtyValEl) qtyValEl.textContent = String(sel.qty);
    if (qtyDecBtn) qtyDecBtn.disabled = sel.qty <= 1;
    if (qtyIncBtn) qtyIncBtn.disabled = sel.qty >= 8;
    qtyPresetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.qtyPreset) === sel.qty);
    });
    if (bookingEstimate) bookingEstimate.textContent = sel.estimateText;
    if (bookingEstimateDetail) bookingEstimateDetail.textContent = sel.detailText;
  };

  const setQty = (nextQty) => {
    const clamped = Math.min(8, Math.max(1, Number(nextQty) || 2));
    if (bookingQtyInput) bookingQtyInput.value = String(clamped);
    syncBookingUI();
  };

  const showBookingError = (msg) => {
    if (!bookingError) return;
    bookingError.textContent = msg;
    bookingError.hidden = !msg;
  };

  const openBookingModal = (trigger) => {
    if (!bookingModal) return;
    if (burgerBtn?.getAttribute('aria-expanded') === 'true') setMenuOpen(false);
    bookingTriggerEl = trigger || document.activeElement;
    if (bookingForm) bookingForm.hidden = false;
    if (bookingSuccess) bookingSuccess.hidden = true;
    showBookingError('');
    syncBookingTimeSlots({ autoAdvanceIfTodayClosed: true });
    syncBookingUI();

    bookingModal.setAttribute('aria-hidden', 'false');
    bookingModal.classList.add('is-open');
    document.body.classList.add('is-locked');
    bookingClose?.focus();
  };

  const closeBookingModal = () => {
    if (!bookingModal || !bookingModal.classList.contains('is-open')) return;
    bookingModal.classList.remove('is-open');
    bookingModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    if (bookingTriggerEl instanceof HTMLElement) {
      bookingTriggerEl.focus();
    }
  };

  openBookingBtns.forEach((btn) => {
    btn.addEventListener('click', () => openBookingModal(btn));
  });

  bookingClose?.addEventListener('click', closeBookingModal);
  bookingBackdrop?.addEventListener('click', closeBookingModal);
  bookingDone?.addEventListener('click', closeBookingModal);

  bookingForm?.addEventListener('change', (e) => {
    if (e.target.name === 'partType' || e.target.name === 'discSize') {
      syncBookingUI();
    }
  });

  qtyDecBtn?.addEventListener('click', () => setQty((Number(bookingQtyInput?.value || 2)) - 1));
  qtyIncBtn?.addEventListener('click', () => setQty((Number(bookingQtyInput?.value || 2)) + 1));
  qtyPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => setQty(btn.dataset.qtyPreset));
  });

  bookingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBookingError('');

    const dateVal = bookingDate?.value.trim() || '';
    const checkedTime = bookingForm.querySelector('input[name="time"]:checked');
    const timeVal = checkedTime?.value || '';
    const nameVal = bookingName ? formatNameMask(bookingName.value).replace(/[\s-]+$/, '') : '';
    if (bookingName) bookingName.value = nameVal;
    const nameLetters = nameVal.replace(/[^А-Яа-яЁёA-Za-z]/g, '');
    const phoneVal = bookingPhone?.value.trim() || '';
    const phoneDigits = phoneVal.replace(/\D/g, '');
    const commentVal = bookingComment?.value.trim() || '';
    const honeypotVal = bookingForm.querySelector('input[name="website"]')?.value || '';

    if (!dateVal) {
      showBookingError('Выберите желаемую дату визита.');
      bookingDate?.focus();
      return;
    }
    if (dateVal < getLocalIsoDate(0)) {
      syncBookingTimeSlots({ autoAdvanceIfTodayClosed: false });
      showBookingError('Нельзя выбрать прошедшую дату.');
      bookingDate?.focus();
      return;
    }
    if (!timeVal) {
      showBookingError('Выберите удобное время.');
      bookingForm.querySelector('input[name="time"]:not(:disabled)')?.focus();
      return;
    }
    if (isTimeSlotPast(dateVal, timeVal)) {
      syncBookingTimeSlots({ autoAdvanceIfTodayClosed: false });
      showBookingError('Это время уже прошло — выберите более поздний час или другую дату.');
      return;
    }
    if (nameLetters.length < 2) {
      showBookingError('Укажите, как к вам обращаться (минимум 2 буквы).');
      bookingName?.focus();
      return;
    }
    if (phoneDigits.length !== 11 || !phoneDigits.startsWith('7')) {
      showBookingError('Введите номер телефона полностью: +7 (999) 000-00-00.');
      bookingPhone?.focus();
      return;
    }
    if (!bookingRemoved?.checked) {
      showBookingError('Подтвердите, что привезёте уже снятые детали.');
      bookingRemoved?.focus();
      return;
    }

    if (!BOOKING_ENDPOINT) {
      showBookingError('Отправка пока не подключена — добавьте ссылку Google Apps Script в сайт.');
      return;
    }

    const sel = getBookingSelection();
    const payload = {
      website: honeypotVal,
      partType: sel.partType,
      discSize: sel.discSize,
      quantity: sel.qty,
      estimate: sel.estimateText,
      date: dateVal,
      time: timeVal,
      name: nameVal,
      phone: phoneVal,
      comment: commentVal,
    };

    const originalText = bookingSubmit?.textContent || 'Отправить заявку';
    if (bookingSubmit) {
      bookingSubmit.disabled = true;
      bookingSubmit.textContent = 'Отправляем…';
    }

    try {
      const response = await fetch(BOOKING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({ ok: response.ok }));
      if (!response.ok || result.ok === false) {
        throw new Error(result.error || 'Не удалось отправить заявку');
      }

      const partText = sel.partType === 'drums'
        ? `барабаны, ${sel.qty} шт`
        : `диски (${sel.discSize.toLowerCase()}), ${sel.qty} шт`;

      if (bookingSuccessText) {
        bookingSuccessText.textContent = `${dateVal} в ${timeVal} · ${partText} · ${sel.estimateText}.`;
      }
      bookingForm.reset();
      syncBookingTimeSlots({ autoAdvanceIfTodayClosed: true });
      setQty(2);
      bookingForm.hidden = true;
      if (bookingSuccess) bookingSuccess.hidden = false;
    } catch {
      showBookingError('Не удалось отправить заявку. Позвоните нам по номеру ниже.');
    } finally {
      if (bookingSubmit) {
        bookingSubmit.disabled = false;
        bookingSubmit.textContent = originalText;
      }
    }
  });

  syncBookingUI();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (bookingModal?.classList.contains('is-open')) {
        closeBookingModal();
      } else if (lightbox?.classList.contains('is-open')) {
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
