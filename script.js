/* =========================================================
   WHEELIE WORLD — логика сайта
   ========================================================= */
(() => {
  'use strict';

  const CFG = window.STORE_CONFIG;
  const CATS = window.CATEGORIES;
  const PRODUCTS = window.PRODUCTS;
  const POPUP_IMG = CFG.popupImage; // единое фото для всех всплывающих окон
  const PAGE_SIZE = 12;

  /* ---------- Утилиты ---------- */
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const money = n => n.toLocaleString('ru-RU') + ' ' + CFG.currency;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = id => PRODUCTS.find(p => p.id === Number(id));
  const catName = id => (CATS.find(c => c.id === id) || {}).name || '';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(key, fallback) {
      try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
    },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* приватный режим */ } }
  };

  /* ---------- Иконки категорий ---------- */
  const ICONS = {
    all:      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    jeans:    '<svg viewBox="0 0 24 24"><path d="M6 3h12l1 18h-5l-2-11-2 11H5z"/><path d="M6 7h12M9 3v4M15 3v4"/></svg>',
    hoodie:   '<svg viewBox="0 0 24 24"><path d="M9 4a3 3 0 0 0 6 0l4 2 2 8-3 1v6H6v-6l-3-1 2-8z"/><path d="M9 4c0 3 1 5 3 5s3-2 3-5M10 9v3M14 9v3M9 16h6"/></svg>',
    tshirt:   '<svg viewBox="0 0 24 24"><path d="M9 3a3 3 0 0 0 6 0l5 3-2 4-2-1v12H8V9l-2 1-2-4z"/></svg>',
    sticker:  '<svg viewBox="0 0 24 24"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7l-7 7H6a2 2 0 0 1-2-2z"/><path d="M20 13h-5a2 2 0 0 0-2 2v5"/><path d="M9 10h.01M15 10h.01M9.5 14c1.5 1 3.5 1 5 0"/></svg>',
    keychain: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4"/><path d="M11 11l2 2"/><rect x="12" y="12" width="9" height="9" rx="2.5"/><circle cx="16.5" cy="16.5" r="1.5"/></svg>',
    shorts:   '<svg viewBox="0 0 24 24"><path d="M5 4h14l1 13h-6l-2-6-2 6H4z"/><path d="M5 7h14"/></svg>',
    sneaker:  '<svg viewBox="0 0 24 24"><path d="M2 17v-4l4-5 3 3 3-1 5 3 4 1a2 2 0 0 1 1 2v1z"/><path d="M2 17v2h20v-2M9 11l1 2M12 10l1 2"/></svg>',
    bag:      '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></svg>',
    backpack: '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 0 1 12 0v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z"/><path d="M9 3h6M8 14h8v4H8zM12 14v2"/></svg>',
    cap:      '<svg viewBox="0 0 24 24"><path d="M3 15a9 9 0 0 1 18 0z"/><path d="M12 6v1M3 15h10c4 0 8 1 9 3H3z"/></svg>',
    belt:     '<svg viewBox="0 0 24 24"><rect x="2" y="9" width="20" height="6" rx="1"/><rect x="8" y="7.5" width="6" height="9" rx="1"/><path d="M11 12h5"/></svg>',
    glasses:  '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4M3 13 5 7M21 13l-2-6"/></svg>'
  };
  const iconFor = catId => ICONS[(CATS.find(c => c.id === catId) || {}).icon] || ICONS.all;

  /* ---------- Состояние ---------- */
  const prices = PRODUCTS.map(p => p.price);
  const PRICE_MIN = Math.floor(Math.min(...prices) / 100) * 100;
  const PRICE_MAX = Math.ceil(Math.max(...prices) / 100) * 100;

  const state = {
    category: CATS[0].id,
    sizes: new Set(),
    priceMin: PRICE_MIN,
    priceMax: PRICE_MAX,
    sort: 'new',
    query: '',
    shown: PAGE_SIZE
  };

  let cart = store.get('ws_cart', []);   // [{ id, size, qty }]
  let favs = store.get('ws_fav', []);    // [id]
  try { localStorage.removeItem('ws_promo'); } catch { /* нет доступа */ }
  // убираем из сохранённого то, чего больше нет в каталоге
  cart = cart.filter(l => byId(l.id));
  favs = favs.filter(id => byId(id));

  /* =========================================================
     Категории: плитки, чипы, селект, меню, футер
     ========================================================= */
  function renderCategories() {
    const count = id => PRODUCTS.filter(p => p.category === id).length;

    $('#catGrid').innerHTML = CATS.map((c, i) => `
      <button class="cat-tile glass reveal" style="--d:${i * 0.04}s" data-cat="${c.id}">
        ${ICONS[c.icon]}<span>${esc(c.name)}</span><span class="cat-tile__count">${c.soon ? 'Скоро появится' : `${count(c.id)} ${plural(count(c.id), ['товар', 'товара', 'товаров'])}`}</span>
      </button>`).join('');

    $('#catChips').innerHTML = CATS.map(c => `
      <button class="chip" role="tab" data-cat="${c.id}">${ICONS[c.icon]}${esc(c.name)}</button>`).join('');

    $('#mobileCats').innerHTML = CATS.map(c => `<button class="chip" data-cat="${c.id}" data-close>${ICONS[c.icon]}${esc(c.name)}</button>`).join('');
    $('#footerCats').innerHTML = CATS.map(c => `<li><a href="#catalog" data-cat="${c.id}">${esc(c.name)}</a></li>`).join('');
  }

  function setCategory(cat, scroll) {
    state.category = cat;
    state.shown = PAGE_SIZE;
    $$('[data-cat]').forEach(el => {
      const on = el.dataset.cat === cat;
      el.classList.toggle('is-active', on && !el.closest('.footer'));
      if (el.getAttribute('role') === 'tab') el.setAttribute('aria-selected', on);
    });
    const url = new URL(location.href);
    url.searchParams.set('cat', cat);
    history.replaceState(null, '', url);
    renderProducts();
    if (scroll) $('#catalog').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-cat]');
    if (!el) return;
    e.preventDefault();
    setCategory(el.dataset.cat, !el.closest('#catChips'));
  });

  /* =========================================================
     Фильтры
     ========================================================= */
  const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  function allSizes() {
    const set = new Set(PRODUCTS.flatMap(p => p.sizes));
    return [...set].sort((a, b) => {
      const ia = SIZE_ORDER.indexOf(a), ib = SIZE_ORDER.indexOf(b);
      if (ia > -1 || ib > -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return parseFloat(a) - parseFloat(b) || a.localeCompare(b);
    });
  }

  function initFilters() {
    $('#sortSelect').addEventListener('change', e => { state.sort = e.target.value; state.shown = PAGE_SIZE; renderProducts(); });
    $('#emptyReset').addEventListener('click', () => {
      state.query = '';
      $('#searchInput').value = '';
      state.shown = PAGE_SIZE;
      renderProducts();
    });
  }


  function filtered() {
    const q = state.query.trim().toLowerCase();
    const list = PRODUCTS.filter(p =>
      (q || p.category === state.category) &&
      (!q || (p.name + ' ' + catName(p.category) + ' ' + (p.desc || '')).toLowerCase().includes(q))
    );
    const sorters = {
      'new': (a, b) => (b.isNew - a.isNew) || (new Date(b.addedAt) - new Date(a.addedAt)),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price
    };
    return list.sort(sorters[state.sort] || sorters.new);
  }

  /* =========================================================
     Карточки товаров
     ========================================================= */
  const plural = (n, f) => f[(n % 10 === 1 && n % 100 !== 11) ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 1 : 2];

  function cardMedia(p) {
    return p.img
      ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="400" height="500">`
      : `<div class="card__ph" role="img" aria-label="${esc(p.name)}">${iconFor(p.category)}</div>`;
  }

  function priceHTML(p) {
    return `<div class="price"><span class="price__now">${money(p.price)}</span>${p.oldPrice ? `<span class="price__old">${money(p.oldPrice)}</span>` : ''}</div>`;
  }

  function cardHTML(p, i) {
    const fav = favs.includes(p.id);
    return `
    <article class="card glass" data-id="${p.id}" style="animation-delay:${Math.min(i, 8) * 0.05}s">
      <div class="card__media" data-action="open">
        ${cardMedia(p)}
        <div class="card__badges">
          ${p.isNew ? '<span class="tag tag--new">NEW</span>' : ''}
          ${p.oldPrice ? `<span class="tag tag--sale">−${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : ''}
        </div>
        <button class="card__fav ${fav ? 'is-active' : ''}" data-action="fav" aria-pressed="${fav}" aria-label="${fav ? 'Убрать из избранного' : 'В избранное'}">
          <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>
        <button class="card__quick" data-action="quick">Быстрый просмотр</button>
      </div>
      <div class="card__body">
        <h3 class="card__title" data-action="open">${esc(p.name)}</h3>
        ${priceHTML(p)}
        <button class="btn btn--primary btn--sm card__add" data-action="add">В корзину</button>
      </div>
    </article>`;
  }

  function renderProducts() {
    const list = filtered();
    const grid = $('#productGrid');
    grid.innerHTML = list.slice(0, state.shown).map(cardHTML).join('');
    const soon = !state.query.trim() && (CATS.find(c => c.id === state.category) || {}).soon;
    $('#soonState').hidden = !soon;
    $('.toolbar').hidden = !!soon;
    $('#emptyState').hidden = soon || list.length > 0;
    $('#loadMore').hidden = list.length <= state.shown;
    $('#resultCount').textContent = soon ? '' : `${list.length} ${plural(list.length, ['товар', 'товара', 'товаров'])}`;
  }

  $('#loadMore').addEventListener('click', () => {
    const before = state.shown;
    state.shown += PAGE_SIZE;
    const list = filtered();
    $('#productGrid').insertAdjacentHTML('beforeend', list.slice(before, state.shown).map((p, i) => cardHTML(p, i)).join(''));
    $('#loadMore').hidden = list.length <= state.shown;
  });

  $('#productGrid').addEventListener('click', e => {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const card = actionEl.closest('.card');
    const p = byId(card.dataset.id);
    const action = actionEl.dataset.action;
    if (action === 'open') openProduct(p, actionEl);
    if (action === 'quick') openQuick(p, actionEl);
    if (action === 'fav') toggleFav(p.id);
    if (action === 'add') {
      if (p.sizes.length === 1) { addToCart(p.id, p.sizes[0], 1); flashAdded(actionEl); }
      else openSizePicker(p, actionEl, () => flashAdded(actionEl));
    }
  });

  function flashAdded(btn) {
    if (!btn || !btn.isConnected) return;
    btn.classList.add('is-added');
    btn.textContent = 'Добавлено ✓';
    setTimeout(() => { btn.classList.remove('is-added'); btn.textContent = 'В корзину'; }, 1400);
  }

  /* ---------- Поиск ---------- */
  let searchTimer;
  $('#searchInput').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = e.target.value;
      state.shown = PAGE_SIZE;
      renderProducts();
    }, 200);
  });
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    $('#searchForm').classList.remove('is-open');
    $('#catalog').scrollIntoView({ behavior: 'smooth' });
  });
  $('#searchToggle').addEventListener('click', () => {
    const f = $('#searchForm');
    f.classList.toggle('is-open');
    if (f.classList.contains('is-open')) $('#searchInput').focus();
  });
  $('#searchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $('#searchForm').requestSubmit(); }
  });

  /* =========================================================
     Слои: панели (drawer) и шторка фильтров с общей подложкой
     ========================================================= */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  const Layers = {
    current: null,
    opener: null,
    open(el) {
      if (this.current) this.close(true);
      Modal.close(true);
      this.opener = document.activeElement;
      this.current = el;
      el.classList.add('is-open');
      el.setAttribute('aria-hidden', 'false');
      $('#overlay').hidden = false;
      document.body.classList.add('no-scroll');
      if (el.id === 'mobileMenu') $('#burgerBtn').setAttribute('aria-expanded', 'true');
      setTimeout(() => (el.querySelector(FOCUSABLE) || el).focus({ preventScroll: true }), 60);
    },
    close(silent) {
      const el = this.current;
      if (!el) return;
      el.classList.remove('is-open');
      el.setAttribute('aria-hidden', 'true');
      $('#overlay').hidden = true;
      document.body.classList.remove('no-scroll');
      $('#burgerBtn').setAttribute('aria-expanded', 'false');
      this.current = null;
      if (!silent && this.opener && this.opener.focus) this.opener.focus({ preventScroll: true });
    }
  };

  $('#overlay').addEventListener('click', () => Layers.close());
  $('#burgerBtn').addEventListener('click', () => Layers.open($('#mobileMenu')));
  $('#cartBtn').addEventListener('click', () => { renderCart(); Layers.open($('#cartDrawer')); });
  $('#favBtn').addEventListener('click', () => { renderFavs(); Layers.open($('#favDrawer')); });
  $$('.drawer [data-close]').forEach(b => b.addEventListener('click', () => Layers.close(true)));

  /* =========================================================
     Модальные окна
     ========================================================= */
  const Modal = {
    el: $('#modal'),
    opener: null,
    isOpen: false,
    open(html, { wide = false, opener } = {}) {
      if (Layers.current) Layers.close(true);
      this.opener = opener || document.activeElement;
      $('#modalContent').innerHTML = html;
      $('.modal__dialog', this.el).classList.toggle('is-wide', wide);
      this.el.classList.add('is-open');
      this.el.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      this.isOpen = true;
      $('.modal__dialog', this.el).scrollTop = 0;
      setTimeout(() => {
        const first = $('#modalContent').querySelector(FOCUSABLE) || $('.modal__close');
        first.focus({ preventScroll: true });
      }, 80);
    },
    close(silent) {
      if (!this.isOpen) return;
      this.el.classList.remove('is-open');
      this.el.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      this.isOpen = false;
      if (!silent && this.opener && this.opener.isConnected) this.opener.focus({ preventScroll: true });
    }
  };
  Modal.el.addEventListener('click', e => {
    if (e.target === Modal.el || e.target.closest('.modal__close')) Modal.close();
  });

  // Esc и удержание фокуса внутри открытого окна
  document.addEventListener('keydown', e => {
    const box = Modal.isOpen ? $('.modal__dialog') : Layers.current;
    if (e.key === 'Escape') {
      if (Modal.isOpen) Modal.close(); else if (Layers.current) Layers.close();
      $('#searchForm').classList.remove('is-open');
      return;
    }
    if (e.key === 'Tab' && box) {
      const items = $$(FOCUSABLE, box).filter(x => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  const popupImg = (alt, cls = '') => `<img class="popup-img ${cls}" src="${POPUP_IMG}" alt="${esc(alt)}" decoding="async">`;
  // фото товара (если есть), иначе общее фото окон
  const photosOf = p => (p.images && p.images.length ? p.images : (p.img ? [p.img] : []));
  const productImg = (p, cls = '') => {
    const ph = photosOf(p);
    return ph.length ? `<img class="popup-img ${cls}" src="${esc(ph[0])}" alt="${esc(p.name)}" decoding="async">` : popupImg(p.name, cls);
  };
  const galleryHTML = p => {
    const ph = photosOf(p);
    if (ph.length < 2) return productImg(p);
    return `<div class="gallery">
        <img class="popup-img gallery__main" id="pmMain" src="${esc(ph[0])}" alt="${esc(p.name)}" decoding="async">
        <div class="gallery__thumbs">${ph.map((src, i) => `<button type="button" class="gallery__thumb" data-photo="${esc(src)}" aria-pressed="${i === 0}" aria-label="Фото ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>
      </div>`;
  };

  const sizePickerHTML = (p, selected) => `
    <div class="size-picker" role="group" aria-label="Размер">
      ${p.sizes.map(s => `<button type="button" class="size-btn" data-pick="${esc(s)}" aria-pressed="${s === selected}">${esc(s)}</button>`).join('')}
    </div>`;

  function bindSizePicker(root, onPick) {
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      $$('[data-pick]', root).forEach(x => x.setAttribute('aria-pressed', x === b));
      onPick(b.dataset.pick);
    });
  }

  /* ---------- Окно товара ---------- */
  function openProduct(p, opener) {
    let size = p.sizes.length === 1 ? p.sizes[0] : null;
    let qty = 1;
    const fav = favs.includes(p.id);
    Modal.open(`
      <div class="product-modal">
        ${galleryHTML(p)}
        <div class="product-modal__info">
          <div>
            <h2 class="modal__title" id="modalTitle">${esc(p.name)}</h2>
            <div class="product-modal__meta"><span>${esc(catName(p.category))}</span></div>
          </div>
          ${priceHTML(p)}
          ${p.desc ? `<p class="modal__text product-modal__desc">${esc(p.desc)}</p>` : ''}
          <div>
            <span class="field-label">Размер</span>
            <div id="pmSizes">${sizePickerHTML(p, size)}</div>
            <p class="field-error" id="pmError" hidden>Выберите размер</p>
          </div>
          <div>
            <span class="field-label">Количество</span>
            <div class="qty">
              <button type="button" id="pmMinus" aria-label="Меньше">−</button>
              <output id="pmQty">1</output>
              <button type="button" id="pmPlus" aria-label="Больше">+</button>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn btn--primary btn--lg" id="pmAdd">Добавить в корзину</button>
            <a class="btn btn--tg btn--lg" id="pmTg" href="#" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" class="btn__icon"><path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/></svg>Оформить заказ
            </a>
            <button class="btn btn--ghost" id="pmFav">${fav ? '♥ В избранном' : '♡ В избранное'}</button>
          </div>
        </div>
      </div>`, { wide: true, opener });

    const root = $('#modalContent');
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-photo]');
      if (!t) return;
      $('#pmMain', root).src = t.dataset.photo;
      $$('[data-photo]', root).forEach(b => b.setAttribute('aria-pressed', b === t));
    });
    const updTg = () => {
      const text = `Здравствуйте! Хочу заказать:\n${p.name}${size ? `, размер ${size}` : ''}, ${qty} шт. — ${money(p.price * qty)}`;
      $('#pmTg').href = tgLink(text);
    };
    bindSizePicker($('#pmSizes', root), s => { size = s; $('#pmError').hidden = true; updTg(); });
    $('#pmMinus').onclick = () => { qty = Math.max(1, qty - 1); $('#pmQty').textContent = qty; updTg(); };
    $('#pmPlus').onclick = () => { qty = Math.min(20, qty + 1); $('#pmQty').textContent = qty; updTg(); };
    $('#pmAdd').onclick = () => {
      if (!size) { $('#pmError').hidden = false; return; }
      addToCart(p.id, size, qty);
      Modal.close();
    };
    $('#pmTg').addEventListener('click', e => {
      e.preventDefault();
      if (!size) { $('#pmError').hidden = false; return; }
      // заказ идёт через оформление: адрес и оплата
      addToCart(p.id, size, qty);
      Modal.close();
      setTimeout(() => $('#checkoutBtn').click(), 50);
    });
    $('#pmFav').onclick = () => {
      toggleFav(p.id);
      $('#pmFav').textContent = favs.includes(p.id) ? '♥ В избранном' : '♡ В избранное';
    };
    updTg();
  }

  /* ---------- Быстрый просмотр ---------- */
  function openQuick(p, opener) {
    let size = p.sizes.length === 1 ? p.sizes[0] : null;
    Modal.open(`
      <div class="quick">
        ${productImg(p)}
        <div>
          <h2 class="modal__title" id="modalTitle">${esc(p.name)}</h2>
          <div style="margin:8px 0 12px">${priceHTML(p)}</div>
        </div>
      </div>
      <div style="margin:16px 0">
        <span class="field-label">Размер</span>
        <div id="qvSizes">${sizePickerHTML(p, size)}</div>
        <p class="field-error" id="qvError" hidden>Выберите размер</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn--primary" id="qvAdd">В корзину</button>
        <button class="btn btn--ghost" id="qvMore">Подробнее</button>
      </div>`, { opener });
    bindSizePicker($('#qvSizes'), s => { size = s; $('#qvError').hidden = true; });
    $('#qvAdd').onclick = () => {
      if (!size) { $('#qvError').hidden = false; return; }
      addToCart(p.id, size, 1);
      Modal.close();
    };
    $('#qvMore').onclick = () => openProduct(p, opener);
  }

  /* ---------- Окно выбора размера ---------- */
  function openSizePicker(p, opener, onDone) {
    Modal.open(`
      <div style="text-align:center">
        ${productImg(p, 'popup-img--md')}
        <h2 class="modal__title" id="modalTitle" style="margin-right:0">Выберите размер</h2>
        <p class="modal__text">${esc(p.name)} · ${money(p.price)}</p>
      </div>
      <div id="spSizes" style="display:flex;justify-content:center">${sizePickerHTML(p, null)}</div>
      <p class="field-error" id="spError" hidden style="text-align:center">Выберите размер</p>
      <div class="modal-actions" style="margin-top:18px">
        <button class="btn btn--primary btn--lg" id="spOk">Подтвердить</button>
      </div>`, { opener });
    let size = null;
    bindSizePicker($('#spSizes'), s => { size = s; $('#spError').hidden = true; });
    $('#spOk').onclick = () => {
      if (!size) { $('#spError').hidden = false; return; }
      addToCart(p.id, size, 1);
      Modal.close();
      onDone && onDone();
    };
  }

  /* =========================================================
     Избранное
     ========================================================= */
  function toggleFav(id) {
    const has = favs.includes(id);
    favs = has ? favs.filter(x => x !== id) : [...favs, id];
    store.set('ws_fav', favs);
    updateBadges('fav');
    toast(has ? 'Удалено из избранного' : '♥ Добавлено в избранное');
    $$(`.card[data-id="${id}"] .card__fav`).forEach(b => {
      b.classList.toggle('is-active', !has);
      b.setAttribute('aria-pressed', !has);
      b.setAttribute('aria-label', !has ? 'Убрать из избранного' : 'В избранное');
    });
    if (Layers.current && Layers.current.id === 'favDrawer') renderFavs();
  }

  function renderFavs() {
    const box = $('#favItems');
    if (!favs.length) {
      box.innerHTML = `<div class="drawer-empty">${popupImg('WHEELIE WORLD')}<p>В избранном пока пусто</p><button class="btn btn--primary" data-go-catalog>Перейти в каталог</button></div>`;
      return;
    }
    box.innerHTML = favs.map(id => {
      const p = byId(id);
      return `
      <div class="line glass" data-id="${p.id}">
        ${productImg(p, 'popup-img--sm')}
        <div class="line__info">
          <span class="line__title">${esc(p.name)}</span>
          <span class="line__meta">${money(p.price)}</span>
          <div class="line__row">
            <button class="btn btn--primary btn--sm" data-fav-cart>В корзину</button>
            <button class="icon-btn line__remove" data-fav-remove aria-label="Удалить"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>
          </div>
        </div>
      </div>`;
    }).join('');
  }
  $('#favItems').addEventListener('click', e => {
    const line = e.target.closest('.line');
    if (!line) return;
    const p = byId(line.dataset.id);
    if (e.target.closest('[data-fav-remove]')) toggleFav(p.id);
    if (e.target.closest('[data-fav-cart]')) {
      if (p.sizes.length === 1) addToCart(p.id, p.sizes[0], 1);
      else openSizePicker(p, $('#favBtn'));
    }
  });

  /* =========================================================
     Корзина
     ========================================================= */
  function addToCart(id, size, qty) {
    const line = cart.find(l => l.id === id && l.size === size);
    if (line) line.qty = Math.min(99, line.qty + qty); else cart.push({ id, size, qty });
    saveCart();
    const p = byId(id);
    toast(`🛒 ${p.name}${size !== 'One Size' ? ` (${size})` : ''} — в корзине`, 'Открыть', () => $('#cartBtn').click());
  }
  function saveCart() {
    store.set('ws_cart', cart);
    updateBadges('cart');
    if (Layers.current && Layers.current.id === 'cartDrawer') renderCart();
  }

  function totals() {
    const subtotal = cart.reduce((s, l) => s + byId(l.id).price * l.qty, 0);
    return { subtotal, total: subtotal, count: cart.reduce((s, l) => s + l.qty, 0) };
  }

  function renderCart() {
    const box = $('#cartItems');
    $('#cartFoot').hidden = !cart.length;
    if (!cart.length) {
      box.innerHTML = `<div class="drawer-empty">${popupImg('WHEELIE WORLD')}<p>Корзина пуста</p><button class="btn btn--primary" data-go-catalog>Перейти в каталог</button></div>`;
      return;
    }
    box.innerHTML = cart.map((l, i) => {
      const p = byId(l.id);
      return `
      <div class="line glass" data-i="${i}">
        ${productImg(p, 'popup-img--sm')}
        <div class="line__info">
          <span class="line__title">${esc(p.name)}</span>
          <span class="line__meta">Размер: ${esc(l.size)}</span>
          <div class="line__row">
            <div class="qty qty--sm">
              <button type="button" data-q="-1" aria-label="Меньше">−</button>
              <span>${l.qty}</span>
              <button type="button" data-q="1" aria-label="Больше">+</button>
            </div>
            <b>${money(p.price * l.qty)}</b>
            <button class="icon-btn line__remove" data-remove aria-label="Удалить"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button>
          </div>
        </div>
      </div>`;
    }).join('');
    const t = totals();
    $('#cartSubtotal').textContent = money(t.subtotal);
    $('#cartTotal').textContent = money(t.total);
  }

  $('#cartItems').addEventListener('click', e => {
    const lineEl = e.target.closest('.line');
    if (!lineEl) return;
    const i = Number(lineEl.dataset.i);
    const q = e.target.closest('[data-q]');
    if (q) {
      cart[i].qty += Number(q.dataset.q);
      if (cart[i].qty < 1) cart.splice(i, 1);
      saveCart();
    }
    if (e.target.closest('[data-remove]')) { cart.splice(i, 1); saveCart(); }
  });

  document.addEventListener('click', e => {
    if (e.target.closest('[data-go-catalog]')) {
      Layers.close(true);
      $('#catalog').scrollIntoView({ behavior: 'smooth' });
    }
  });


  function updateBadges(which) {
    const set = (el, n) => {
      const changed = el.textContent !== String(n);
      el.textContent = n; el.hidden = !n;
      if (changed && n) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    };
    if (!which || which === 'cart') set($('#cartCount'), totals().count);
    if (!which || which === 'fav') set($('#favCount'), favs.length);
  }

  /* =========================================================
     Оформление заказа
     ========================================================= */
  function orderText(data) {
    const t = totals();
    const lines = cart.map((l, i) => {
      const p = byId(l.id);
      return `${i + 1}. ${p.name} — размер ${l.size}, ${l.qty} шт. × ${money(p.price)}`;
    });
    return [
      '🛍 Заказ WHEELIE WORLD',
      ...lines,
      `Итого: ${money(t.total)}`,
      data ? '' : null,
      data ? `Имя: ${data.name}` : null,
      data ? `Телефон: ${data.phone}` : null,
      data && data.city ? `Город: ${data.city}` : null,
      data ? `Доставка: ${data.delivery}` : null,
      data && data.address ? `Адрес: ${data.address}` : null,
      data && data.zip ? `Индекс: ${data.zip}` : null,
      data && data.comment ? `Комментарий: ${data.comment}` : null
    ].filter(x => x !== null).join('\n');
  }

  $('#checkoutBtn').addEventListener('click', () => {
    if (!cart.length) return;
    const t = totals();
    const saved = store.get('ws_customer', {});
    Modal.open(`
      ${popupImg('WHEELIE WORLD', 'popup-img--md')}
      <h2 class="modal__title" id="modalTitle">Оформление заказа</h2>
      <p class="modal__text">Заполните данные, затем оплатите заказ переводом по СБП.</p>
      <div class="order-summary">
        ${cart.map(l => { const p = byId(l.id); return `<div><span>${esc(p.name)} (${esc(l.size)}) × ${l.qty}</span><span>${money(p.price * l.qty)}</span></div>`; }).join('')}
        <div class="total"><span>Итого</span><span>${money(t.total)}</span></div>
      </div>
      <form class="form" id="orderForm" novalidate style="margin-top:14px">
        <label>Имя*<input name="name" required autocomplete="name" value="${esc(saved.name || '')}"></label>
        <label>Телефон*<input name="phone" type="tel" required autocomplete="tel" placeholder="+7 900 000-00-00" value="${esc(saved.phone || '')}"></label>
        <label>Город*<input name="city" required autocomplete="address-level2" value="${esc(saved.city || '')}"></label>
        <label>Способ доставки
          <select name="delivery">
            <option>СДЭК</option><option>Почта России</option><option>Курьер по городу</option><option>Самовывоз</option>
          </select>
        </label>
        <label id="addressField">Адрес доставки*<textarea name="address" required autocomplete="street-address" placeholder="Улица, дом, квартира — или адрес пункта выдачи СДЭК">${esc(saved.address || '')}</textarea></label>
        <label>Индекс<input name="zip" inputmode="numeric" autocomplete="postal-code" placeholder="Нужен для Почты России" value="${esc(saved.zip || '')}"></label>
        <label>Комментарий<textarea name="comment" placeholder="Например, удобное время для звонка"></textarea></label>
        <p class="field-error" id="formError" hidden>Заполните имя, телефон, город и адрес доставки</p>
        <div class="modal-actions">
          <button type="submit" class="btn btn--tg btn--lg" data-mode="tg">
            Перейти к оплате
          </button>
        </div>
      </form>`, { opener: $('#cartBtn') });

    const form = $('#orderForm');
    if (saved.delivery && [...form.delivery.options].some(o => o.value === saved.delivery)) form.delivery.value = saved.delivery;
    const pickup = () => form.delivery.value === 'Самовывоз';
    const syncAddress = () => { $('#addressField').hidden = pickup(); };
    form.delivery.addEventListener('change', syncAddress);
    syncAddress();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const phoneOk = (data.phone.match(/\d/g) || []).length >= 10;
      if (pickup()) data.address = '';
      const cityOk = !!(data.city || '').trim();
      const addressOk = pickup() || !!(data.address || '').trim();
      form.name.classList.toggle('is-invalid', !data.name.trim());
      form.phone.classList.toggle('is-invalid', !phoneOk);
      form.city.classList.toggle('is-invalid', !cityOk);
      form.address.classList.toggle('is-invalid', !addressOk);
      if (!data.name.trim() || !phoneOk || !cityOk || !addressOk) { $('#formError').hidden = false; return; }
      store.set('ws_customer', { name: data.name, phone: data.phone, city: data.city, delivery: data.delivery, address: data.address, zip: data.zip });

      openPayment(data);
    });
  });

  /* ---------- Оплата переводом по СБП ---------- */
  function openPayment(data) {
    const pay = CFG.payment || {};
    const total = totals().total;
    const text = orderText(data) + `\n\n💳 Оплата: перевод по СБП на ${pay.phone} — скриншот оплаты прикрепляю`;
    Modal.open(`
      <div class="pay">
        <h2 class="modal__title" id="modalTitle">Оплата заказа</h2>
        <p class="pay__sum">К оплате: <b>${money(total)}</b></p>
        <div class="pay__box">
          <span class="pay__label">Перевод по СБП на номер</span>
          <div class="pay__phone"><b>${esc(pay.phone)}</b><button type="button" class="btn btn--ghost btn--sm" id="payCopy">Скопировать</button></div>
          ${pay.bank ? `<span class="pay__meta">Банк: ${esc(pay.bank)}</span>` : ''}
          ${pay.name ? `<span class="pay__meta">Получатель: ${esc(pay.name)}</span>` : ''}
        </div>
        <ol class="pay__steps">
          <li>Переведите <b>${money(total)}</b> на телефон: <b>${esc(pay.phone)}</b> через приложение банка.</li>
          <li>Сделайте скриншот оплаты.</li>
          <li>Нажмите кнопку ниже — откроется Telegram с вашим заказом. Прикрепите скриншот к сообщению и отправьте.</li>
        </ol>
        <p class="pay__note">Заказ отправляем только после оплаты.</p>
        <div class="modal-actions">
          <button type="button" class="btn btn--tg btn--lg" id="payDone">
            <svg viewBox="0 0 24 24" class="btn__icon"><path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/></svg>Я оплатил(а) — отправить заказ
          </button>
          <button type="button" class="btn btn--ghost" id="payBack">Назад</button>
        </div>
      </div>`, { opener: $('#cartBtn') });
    $('#payCopy').onclick = () => copy(pay.phone.replace(/\s/g, ''), 'Номер скопирован');
    $('#payBack').onclick = () => $('#checkoutBtn').click();
    $('#payDone').onclick = () => {
      copy(text);
      window.open(tgLink(text), '_blank', 'noopener');
      finishOrder('Заказ сформирован! В открывшемся чате Telegram прикрепите скриншот оплаты и отправьте сообщение. Текст заказа также скопирован в буфер обмена.');
    };
  }

  function finishOrder(message) {
    cart = []; saveCart();
    Modal.open(`
      <div class="success">
        ${popupImg('WHEELIE WORLD', 'popup-img--md')}
        <h2 class="modal__title" id="modalTitle" style="margin-right:0">Спасибо за заказ! 🚀</h2>
        <p class="modal__text">${esc(message)}</p>
        <a class="btn btn--tg" href="${tgLink('')}" target="_blank" rel="noopener">Открыть чат в Telegram</a>
        <button class="btn btn--ghost" data-close-modal>Продолжить покупки</button>
      </div>`);
    $('[data-close-modal]').onclick = () => Modal.close();
  }

  /* =========================================================
     Соцсети, Telegram
     ========================================================= */
  // ссылка на ник для ЗАКАЗОВ; ссылки на канал в соцсетях — channelLink()
  const channelLink = () => `https://t.me/${CFG.telegram}`;
  function tgLink(text) {
    const base = `https://t.me/${CFG.orderTelegram || CFG.telegram}`;
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
  }
  function initSocials() {
    $$('[data-telegram]').forEach(a => { a.href = channelLink(); a.target = '_blank'; a.rel = 'noopener'; });
    $$('[data-order-tg]').forEach(a => { a.href = tgLink(''); a.textContent = '@' + (CFG.orderTelegram || CFG.telegram); });
    $$('[data-instagram]').forEach(a => { a.href = CFG.instagram || '#'; });
    $$('[data-tiktok]').forEach(a => { a.href = CFG.tiktok || '#'; });
  }

  /* =========================================================
     Тосты и буфер обмена
     ========================================================= */
  function toast(text, actionLabel, action) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="flex:1">${esc(text)}</span>${actionLabel ? `<button class="btn btn--sm btn--ghost">${esc(actionLabel)}</button>` : ''}`;
    if (actionLabel) el.querySelector('button').onclick = () => { action(); remove(); };
    const box = $('#toasts');
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    const timer = setTimeout(remove, 2800);
    function remove() { clearTimeout(timer); el.classList.add('is-leaving'); setTimeout(() => el.remove(), 300); }
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); if (msg) toast(msg); } catch { /* нет доступа к буферу */ }
  }

  /* =========================================================
     Космос: звёзды, параллакс
     ========================================================= */
  function initSpace() {
    const canvas = $('#stars');
    const ctx = canvas.getContext('2d');
    let stars = [], w, h, dpr, raf, running = true;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(260, (w * h) / 6000));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h * 1.3,
        r: Math.random() * 1.3 + 0.2,
        a: Math.random(), s: Math.random() * 0.02 + 0.004,
        depth: Math.random() * 0.4 + 0.1,
        blue: Math.random() < 0.25
      }));
    };
    let scrollY = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        st.a += st.s;
        const alpha = 0.35 + Math.abs(Math.sin(st.a)) * 0.65;
        const y = ((st.y - scrollY * st.depth) % (h * 1.3) + h * 1.3) % (h * 1.3);
        ctx.beginPath();
        ctx.arc(st.x, y, st.r, 0, Math.PI * 2);
        ctx.fillStyle = st.blue ? `rgba(150,200,255,${alpha})` : `rgba(255,255,255,${alpha})`;
        ctx.fill();
      }
      if (running && !reduceMotion) raf = requestAnimationFrame(draw);
    };
    resize(); draw();
    addEventListener('resize', () => { resize(); if (reduceMotion) draw(); });
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running && !reduceMotion) { cancelAnimationFrame(raf); draw(); }
    });

    // Параллакс-слои
    const layers = $$('[data-parallax]');
    let mx = 0, my = 0, ticking = false;
    const apply = () => {
      layers.forEach(el => {
        const k = parseFloat(el.dataset.parallax);
        el.style.transform = `translate3d(${mx * k * 60}px, ${scrollY * k + my * k * 60}px, 0)`;
      });
      ticking = false;
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };
    if (!reduceMotion) {
      addEventListener('scroll', () => { scrollY = window.scrollY; req(); }, { passive: true });
      if (matchMedia('(pointer: fine)').matches) {
        addEventListener('mousemove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; req(); }, { passive: true });
      }
    }

    // Своё фото космоса (если файл есть)
    const img = new Image();
    img.onload = () => {
      const base = $('.space__base');
      base.style.setProperty('--space-photo', `url("${img.src}")`);
      base.classList.add('has-photo');
    };
    img.src = 'assets/img/space-bg.jpg';
  }

  /* =========================================================
     Шапка, появление, счётчики
     ========================================================= */
  function initHeader() {
    const header = $('#header');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    document.addEventListener('click', e => {
      const f = $('#searchForm');
      if (f.classList.contains('is-open') && !f.contains(e.target)) f.classList.remove('is-open');
    });
  }

  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) { els.forEach(el => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-visible');
        io.unobserve(en.target);
        $$('[data-count]', en.target).concat(en.target.matches('[data-count]') ? [en.target] : []).forEach(countUp);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => io.observe(el));
  }
  function countUp(el) {
    const target = Number(el.dataset.count);
    const start = performance.now(), dur = 1400;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))).toLocaleString('ru-RU');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function hidePreloader() {
    if (!document.body.classList.contains('is-loading')) return;
    document.body.classList.remove('is-loading');
    setTimeout(() => { const el = $('#preloader'); if (el) el.remove(); }, 700);
  }

  /* =========================================================
     Запуск
     ========================================================= */
  renderCategories();
  initFilters();
  const urlCat = new URL(location.href).searchParams.get('cat');
  setCategory(CATS.some(c => c.id === urlCat) ? urlCat : CATS[0].id, false);
  if (urlCat) setTimeout(() => $('#catalog').scrollIntoView(), 300);
  updateBadges();
  initSocials();
  initHeader();
  initReveal();
  initSpace();
  $('#year').textContent = new Date().getFullYear();

  if (document.readyState === 'complete') hidePreloader();
  else addEventListener('load', hidePreloader);
  setTimeout(hidePreloader, 1500);
})();
