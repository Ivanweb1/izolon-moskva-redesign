(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Меню-бургер ──
  const burger = document.querySelector('.burger');
  const header = document.querySelector('.header');
  if (burger && header) {
    burger.addEventListener('click', () => {
      const open = header.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open);
    });
    header.querySelectorAll('.drawer a').forEach(link => {
      link.addEventListener('click', () => {
        header.classList.remove('is-open');
        burger.setAttribute('aria-expanded', false);
      });
    });
  }

  // ── Модальные окна и лайтбокс ──
  const openModal = id => {
    const dialog = document.getElementById('modal-' + id) || document.getElementById(id);
    if (!dialog) return;
    document.querySelectorAll('dialog[open]').forEach(d => {
      if (d !== dialog && id !== 'consent') d.close();
    });
    dialog.showModal();
  };

  const lb = document.getElementById('lightbox');
  const lbImg = lb ? lb.querySelector('img') : null;
  const lbCount = lb ? lb.querySelector('.lightbox__count') : null;
  let lbList = [];
  let lbCur = 0;

  const lbShow = i => {
    if (!lb || !lbImg || !lbList.length) return;
    lbCur = (i + lbList.length) % lbList.length;
    const item = lbList[lbCur];
    lbImg.src = item.src;
    lbImg.alt = item.alt || '';
    if (lbCount) lbCount.textContent = `${lbCur + 1} / ${lbList.length}`;
  };

  const showLightbox = (list, index) => {
    if (!lb || !list.length) return;
    lbList = list;
    const many = list.length > 1;
    lb.querySelectorAll('.lightbox__arrow').forEach(btn => { btn.hidden = !many; });
    if (lbCount) lbCount.hidden = !many;
    lbShow(index);
    if (!lb.open) lb.showModal();
  };

  if (lb) {
    lb.querySelectorAll('.lightbox__arrow').forEach(btn => {
      btn.addEventListener('click', () => lbShow(lbCur + +btn.dataset.dir));
    });
    lb.addEventListener('keydown', e => {
      if (lbList.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        lbShow(lbCur + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    let lbTouchX = null;
    lb.addEventListener('touchstart', e => { lbTouchX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (lbTouchX === null || lbList.length < 2) return;
      const dx = e.changedTouches[0].clientX - lbTouchX;
      lbTouchX = null;
      if (Math.abs(dx) > 40) lbShow(lbCur + (dx < 0 ? 1 : -1));
    });
  }

  document.addEventListener('click', e => {
    const orderBtn = e.target.closest('[data-order]');
    if (orderBtn) {
      e.preventDefault();
      const sel = document.querySelector('#modal-order select');
      if (sel) {
        sel.value = orderBtn.dataset.order || '';
        if (sel.selectedIndex < 0) sel.value = '';
      }
      openModal('order');
      return;
    }

    const modalBtn = e.target.closest('[data-modal]');
    if (modalBtn) {
      e.preventDefault();
      openModal(modalBtn.dataset.modal);
      return;
    }

    if (e.target.closest('[data-close]')) {
      e.target.closest('dialog')?.close();
      return;
    }

    if (e.target.tagName === 'DIALOG') {
      const rect = e.target.getBoundingClientRect();
      const outside = e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      if (outside) e.target.close();
      return;
    }

    const lbLink = e.target.closest('[data-lightbox]');
    if (lbLink) {
      e.preventDefault();
      const img = lbLink.querySelector('img');
      showLightbox([{ src: lbLink.href, alt: img ? img.alt : '' }], 0);
    }
  });

  // ── Применение: точки на доме ↔ пункты списка ──
  const usageBox = document.querySelector('.usage__grid');
  if (usageBox) {
    const items = [...usageBox.querySelectorAll('[data-u]')];
    let cur = 0;
    let timer = null;
    let userInteracted = false;

    const setActive = n => {
      cur = +n;
      items.forEach(el => el.classList.toggle('is-on', +el.dataset.u === cur));
      usageBox.classList.toggle('has-on', cur > 0);
    };

    const onUser = el => {
      userInteracted = true;
      clearInterval(timer);
      setActive(el.dataset.u);
    };

    items.forEach(el => {
      el.addEventListener('mouseenter', () => onUser(el));
      el.addEventListener('focus', () => onUser(el));
      el.addEventListener('click', () => onUser(el));
    });
    usageBox.addEventListener('mouseleave', () => setActive(0));

    if (!reduceMotion && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        clearInterval(timer);
        if (entry.isIntersecting && !userInteracted) {
          setActive(cur % 8 + 1);
          timer = setInterval(() => setActive(cur % 8 + 1), 2200);
        }
      }, { threshold: .45 }).observe(usageBox);
    }
  }

  // ── Каталог: галерея миниатюр + просмотр в лайтбоксе ──
  document.querySelectorAll('[data-gallery]').forEach(fig => {
    const main = fig.querySelector('img');
    const mainSource = fig.querySelector('picture source[type="image/webp"]');
    const key = fig.dataset.gallery;
    const count = Math.max(1, parseInt(fig.dataset.galleryCount, 10) || 5);
    const titleEl = fig.closest('.card')?.querySelector('.card__title');
    const title = titleEl ? titleEl.firstChild.textContent.trim() : '';

    const mainSrc = main.getAttribute('src') || '';
    const baseDir = mainSrc.includes('/') ? mainSrc.slice(0, mainSrc.lastIndexOf('/') + 1) : 'assets/catalog/';
    const toWebp = p => p.replace(/\.jpe?g$/i, '.webp');
    const list = [{ src: mainSrc, webp: toWebp(mainSrc), alt: `${title} — фото 1` }];
    for (let n = 2; n <= count; n++) {
      const jpg = `${baseDir}${key}-${n}.jpg`;
      list.push({ src: jpg, webp: `${baseDir}${key}-${n}.webp`, alt: `${title} — фото ${n}` });
    }

    let cur = 0;
    const thumbs = document.createElement('div');
    thumbs.className = 'card__thumbs';

    const setPhoto = i => {
      cur = i;
      if (mainSource) mainSource.srcset = list[i].webp;
      main.src = list[i].src;
      btns.forEach((btn, k) => btn.classList.toggle('is-on', k === i));
    };

    const btns = list.map((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card__thumb' + (i ? '' : ' is-on');
      btn.setAttribute('aria-label', 'Фото ' + (i + 1));

      const img = document.createElement('img');
      img.src = item.webp;
      img.alt = '';
      img.width = 46;
      img.height = 46;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => { btn.remove(); item.dead = true; };

      btn.append(img);
      btn.addEventListener('click', e => { e.stopPropagation(); setPhoto(i); });
      thumbs.append(btn);
      return btn;
    });

    const zoom = document.createElement('span');
    zoom.className = 'card__zoom';
    zoom.setAttribute('aria-hidden', 'true');
    zoom.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/></svg>';

    fig.append(thumbs, zoom);
    fig.addEventListener('click', () => {
      const live = list.filter(x => !x.dead).map(x => ({ src: x.webp, alt: x.alt }));
      const idx = Math.max(0, list.filter(x => !x.dead).indexOf(list[cur]));
      showLightbox(live, idx);
    });
  });

  // ── Кнопка «наверх» и подсветка кнопки в шапке после первого экрана ──
  const hero = document.querySelector('.hero, .page-hero, .page-head');
  const toTop = document.querySelector('.to-top');
  if (hero && toTop && header && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      toTop.classList.toggle('is-on', past);
      header.classList.toggle('is-past', past);
    }, { rootMargin: '-120px 0px 0px 0px' }).observe(hero);

    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ── SEO-текст: свернуть/развернуть ──
  const seoBtn = document.querySelector('.seo__more');
  const seoBox = document.getElementById('seo-text');
  if (seoBtn && seoBox) {
    seoBtn.addEventListener('click', () => {
      const open = seoBox.classList.toggle('is-open');
      seoBtn.setAttribute('aria-expanded', open);
      const label = seoBtn.querySelector('span');
      if (label) label.textContent = open ? 'Свернуть' : 'Читать полностью';
    });
  }

  // ── Оглавление статьи: свёрнуто на мобильном, подсветка активного раздела ──
  const toc = document.querySelector('.toc');
  if (toc) {
    const mqToc = matchMedia('(max-width: 1100px)');
    const syncToc = () => { toc.open = !mqToc.matches; };
    syncToc();
    mqToc.addEventListener('change', syncToc);

    const tocSummary = toc.querySelector('.toc__summary');
    if (tocSummary) {
      tocSummary.addEventListener('click', e => {
        if (!mqToc.matches) e.preventDefault();
      });
    }

    const tocLinks = [...toc.querySelectorAll('.toc__list a[href^="#"]')];
    const tocTargets = tocLinks
      .map(link => ({ link, el: document.getElementById(link.getAttribute('href').slice(1)) }))
      .filter(item => item.el);

    if (tocTargets.length && 'IntersectionObserver' in window) {
      const setTocActive = id => {
        tocTargets.forEach(({ link, el }) => link.classList.toggle('is-active', el.id === id));
      };
      const tocIo = new IntersectionObserver(entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setTocActive(visible[0].target.id);
      }, { rootMargin: '-96px 0px -65% 0px' });
      tocTargets.forEach(({ el }) => tocIo.observe(el));
    }

    tocLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (mqToc.matches) toc.open = false;
      });
    });
  }

  // ── Фильтрация статей по рубрикам (для демо-превью; на CMS заменяется серверными URL) ──
  const rubricsNav = document.querySelector('[data-rubrics]');
  if (rubricsNav) {
    const links = [...rubricsNav.querySelectorAll('a[data-rubric]')];
    const cards = [...document.querySelectorAll('.articles-list .acard[data-rubric]')];
    const pager = document.querySelector('.articles-list .pagination');

    const applyRubric = (slug, pushUrl) => {
      const valid = links.some(a => a.dataset.rubric === slug) ? slug : 'all';
      links.forEach(a => {
        if (a.dataset.rubric === valid) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      cards.forEach(card => {
        const show = valid === 'all' || card.dataset.rubric === valid;
        card.hidden = !show;
        if (show) card.classList.add('is-in');
      });
      if (pager) pager.hidden = valid !== 'all';
      if (pushUrl && 'replaceState' in history) {
        const url = new URL(location.href);
        if (valid === 'all') url.searchParams.delete('rubric');
        else url.searchParams.set('rubric', valid);
        history.replaceState(null, '', url);
      }
    };

    links.forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        applyRubric(a.dataset.rubric, true);
      });
    });

    const initial = new URLSearchParams(location.search).get('rubric');
    if (initial) applyRubric(initial, false);
  }

  // ── Горизонтальный слайдер статей («Читайте также») ──
  document.querySelectorAll('[data-carousel]').forEach(sec => {
    const track = sec.querySelector('[data-carousel-track]');
    const prev = sec.querySelector('[data-dir="-1"]');
    const next = sec.querySelector('[data-dir="1"]');
    if (!track || !prev || !next) return;

    const updateBtns = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };

    const step = () => {
      const card = track.querySelector('.acard');
      if (!card) return track.clientWidth * 0.85;
      const gap = parseFloat(getComputedStyle(track).gap) || 16;
      return card.getBoundingClientRect().width + gap;
    };

    prev.addEventListener('click', () => {
      track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    next.addEventListener('click', () => {
      track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    track.addEventListener('scroll', updateBtns, { passive: true });
    window.addEventListener('resize', updateBtns, { passive: true });
    updateBtns();
  });

  // ── Появления при прокрутке ──
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const groups = [
      '.sec__title', '.usage__list li', '.usage__media', '.fields__icons li', '.fields__list li',
      '.catalog__grid .card', '.lead__body', '.lead__visual', '.certs__row a', '.benefits__band',
      '.benefit', '.steps__media', '.steps__list li', '.steps__cta', '.discount__box',
      '.contacts__info', '.contacts__map', '.seo__grid', '.spheres__grid', '.build-intro__text',
      '.build-gallery__item', '.use-row', '.quality__box', '.articles-home .acard', '.articles-list .acard', '.article-cta'
    ];
    const revealEls = [];
    groups.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        const siblings = [...el.parentNode.children].filter(x => x.matches(sel));
        el.style.setProperty('--d', Math.min(siblings.indexOf(el), 7) * 70 + 'ms');
        el.classList.add('rv');
        revealEls.push(el);
      });
    });
    document.querySelectorAll('.sec--ink > .cut__layers').forEach(el => {
      el.classList.add('rv-cut');
      revealEls.push(el);
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  // ── Формы (демо-обработка) ──
  document.querySelectorAll('[data-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      form.reset();
      openModal('success');
    });
  });

  // ── Слайдер первого экрана ──
  const slider = document.querySelector('.slider');
  if (slider) {
    const track = slider.querySelector('.slider__track');
    const nav = document.querySelector('.slider__nav');
    const dotsBox = nav?.querySelector('.slider__dots');
    const extraSlides = [
      { src: 'assets/hero-2.webp', alt: 'Фольгированный пенополиэтилен в рулонах' },
      { src: 'assets/hero-3.webp', alt: 'Маты-листы ИЗОЛОН разной толщины' },
      { src: 'assets/hero-4.webp', alt: 'Листовой ЭВА в базовых цветах' },
    ];

    extraSlides.forEach(s => {
      const img = document.createElement('img');
      img.className = 'slider__slide';
      img.src = s.src;
      img.alt = s.alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      track.append(img);
    });

    const imgs = [...track.querySelectorAll('.slider__slide')];
    if (imgs.length > 1 && nav && dotsBox) {
      let cur = 0;
      let timer = null;

      const dots = imgs.map((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider__dot' + (i === 0 ? ' is-active' : '');
        dot.setAttribute('aria-label', 'Фото ' + (i + 1));
        dot.addEventListener('click', () => { go(i); restart(); });
        dotsBox.append(dot);
        return dot;
      });

      const go = i => {
        cur = (i + imgs.length) % imgs.length;
        imgs.forEach((im, k) => im.classList.toggle('is-active', k === cur));
        dots.forEach((d, k) => d.classList.toggle('is-active', k === cur));
      };

      const restart = () => {
        clearInterval(timer);
        if (!reduceMotion) timer = setInterval(() => go(cur + 1), 5000);
      };

      nav.hidden = false;
      nav.querySelectorAll('.slider__arrow').forEach(btn => {
        btn.addEventListener('click', () => { go(cur + +btn.dataset.dir); restart(); });
      });
      slider.addEventListener('mouseenter', () => clearInterval(timer));
      slider.addEventListener('mouseleave', restart);

      let touchX = null;
      slider.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
      slider.addEventListener('touchend', e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
      });

      restart();
    }
  }
})();
