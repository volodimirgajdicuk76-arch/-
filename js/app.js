
(function () {
  'use strict';

  const DATA = window.KITSMAN_DATA;
  if (!DATA) return;

  const GMAPS_STORAGE_KEY = 'kitsman_gmaps_api_key';
  const FAV_STORAGE_KEY = 'kitsman_favorite_places';
  const COOKIE_STORAGE_KEY = 'kitsman_cookie_accepted';

  const CATEGORY_ICONS = {
    culture:
      '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    history:
      '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
    architecture:
      '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L4 7v14h16V7l-8-5z"/><path d="M12 22v-6"/><path d="M9 11h6"/></svg>',
    nature:
      '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M12 3l-4 7h8l-4-7z"/></svg>'
  };

  function formatPlaceLabel(place, useShort = true) {
    const title = useShort ? place.shortName : place.name;
    return place.order ? `${place.order}. ${title}` : title;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildPlaceMetaItems(place) {
    const items = [];
    if (place.hours) {
      items.push({
        icon: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
        html: `<span>${escapeHtml(place.hours)}</span>`
      });
    }
    if (place.phone) {
      const telHref = place.phone.replace(/[^+\d]/g, '');
      items.push({
        icon: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
        html: `<a href="tel:${escapeHtml(telHref)}" class="venue-card-link">${escapeHtml(place.phone)}</a>`
      });
    }
    if (place.email) {
      items.push({
        icon: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
        html: `<a href="mailto:${escapeHtml(place.email)}" class="venue-card-link">${escapeHtml(place.email)}</a>`
      });
    }
    if (place.website || place.instagram) {
      const links = [];
      if (place.website) {
        const domain = place.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '');
        links.push(`<a href="${escapeHtml(place.website)}" target="_blank" rel="noopener noreferrer" class="venue-card-link">${escapeHtml(domain)} ↗</a>`);
      }
      if (place.instagram) {
        const handleMatch = place.instagram.match(/instagram\.com\/([^/?#]+)/);
        const igLabel = handleMatch ? `@${handleMatch[1]}` : 'Instagram';
        links.push(`<a href="${escapeHtml(place.instagram)}" target="_blank" rel="noopener noreferrer" class="venue-card-link">${escapeHtml(igLabel)} ↗</a>`);
      }
      items.push({
        icon: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        html: links.join(' <span aria-hidden="true">•</span> ')
      });
    }
    return items;
  }

  const PEGMAN_SVG =
    '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#1E1E1E"><circle cx="12" cy="5.5" r="3.2"/><path d="M8.5 10.5c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v5h-1.8v6h-3.4v-6H8.5v-5z"/></svg>';

  function getPlaceById(id) {
    return DATA.places.find((p) => p.id === id);
  }

  function buildStreetViewEmbedUrl(lat, lng, heading) {
    const h = typeof heading === 'number' ? heading : 0;
    return `https://maps.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,${h},0,0,0&hl=uk&output=svembed`;
  }

  function buildGoogleMapsPlaceUrl(lat, lng) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  function buildStreetViewExternalUrl(lat, lng, heading) {
    const h = typeof heading === 'number' ? heading : 0;
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}&heading=${h}`;
  }

  function snapToStreetViewCorridor(lat, lng) {
    const pts = DATA.streetViewCorridor || [];
    if (pts.length < 2) return { lat, lng, heading: 0, snapped: false };

    let bestDist = Infinity;
    let bestPt = { lat: pts[0][0], lng: pts[0][1] };

    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq === 0 ? 0 : ((lat - ax) * dx + (lng - ay) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const px = ax + t * dx;
      const py = ay + t * dy;
      const d = Math.hypot(lat - px, lng - py);
      if (d < bestDist) {
        bestDist = d;
        bestPt = { lat: Number(px.toFixed(6)), lng: Number(py.toFixed(6)) };
      }
    }

    let heading = 0;
    if (bestDist > 0.00015) {
      const dLon = ((lng - bestPt.lng) * Math.PI) / 180;
      const y = Math.sin(dLon) * Math.cos((lat * Math.PI) / 180);
      const x =
        Math.cos((bestPt.lat * Math.PI) / 180) * Math.sin((lat * Math.PI) / 180) -
        Math.sin((bestPt.lat * Math.PI) / 180) *
          Math.cos((lat * Math.PI) / 180) *
          Math.cos(dLon);
      heading = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
    }

    return { lat: bestPt.lat, lng: bestPt.lng, heading, snapped: bestDist > 0.0002 };
  }

  function createTileLayers(L) {
    const esriStreet = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
        maxZoom: 19
      }
    );
    const esriTopo = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
        maxZoom: 19
      }
    );
    const esriSat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri &mdash; Maxar, Earthstar Geographics',
        maxZoom: 19
      }
    );
    return {
      street: esriStreet,
      osm: esriStreet,
      topo: esriTopo,
      satellite: esriSat
    };
  }

  const heroSliderSection = document.getElementById('hero-slider-section');
  const heroSlides = document.querySelectorAll('.hero-slide');
  const heroDots = document.querySelectorAll('.hero-dot');
  let currentSlideIndex = 0;
  let slideInterval = null;

  function showSlide(index) {
    if (!heroSlides.length) return;
    currentSlideIndex = (index + heroSlides.length) % heroSlides.length;

    heroSlides.forEach((slide, idx) => {
      const active = idx === currentSlideIndex;
      slide.classList.toggle('is-active', active);
      slide.hidden = !active;
    });

    heroDots.forEach((dot, idx) => {
      const active = idx === currentSlideIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  function startSlideTimer() {
    stopSlideTimer();
    slideInterval = setInterval(() => {
      showSlide(currentSlideIndex + 1);
    }, 4500);
  }

  function stopSlideTimer() {
    if (slideInterval) {
      clearInterval(slideInterval);
      slideInterval = null;
    }
  }

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = parseInt(dot.dataset.slide, 10);
      if (!isNaN(idx)) {
        showSlide(idx);
        startSlideTimer();
      }
    });
  });

  if (heroSliderSection) {
    heroSliderSection.addEventListener('mouseenter', stopSlideTimer);
    heroSliderSection.addEventListener('mouseleave', startSlideTimer);
    heroSliderSection.addEventListener('focusin', stopSlideTimer);
    heroSliderSection.addEventListener('focusout', startSlideTimer);
    startSlideTimer();
  }

  const heroToSvCard = document.getElementById('hero-to-streetview-card');
  if (heroToSvCard) {
    heroToSvCard.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
      switchMode('streetview');
      loadStreetViewPoint(DATA.defaultStreetView, DATA.defaultStreetView.id);
    });
  }

  const jumpToPanoBtn = document.getElementById('jump-to-pano-btn');
  if (jumpToPanoBtn) {
    jumpToPanoBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
      switchMode('streetview');
      loadStreetViewPoint(DATA.defaultStreetView, DATA.defaultStreetView.id);
    });
  }

  const favCounterEl = document.getElementById('fav-counter');
  const favModal = document.getElementById('fav-modal');
  const headerFavBtn = document.getElementById('header-fav-btn');
  const closeFavModalBtn = document.getElementById('close-fav-modal');
  const favItemsList = document.getElementById('fav-items-list');
  const favEmptyMsg = document.getElementById('fav-empty-msg');
  const drawerFavBtn = document.getElementById('drawer-fav-btn');
  const drawerFavText = document.getElementById('drawer-fav-text');

  function getFavoriteIds() {
    try {
      const data = JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data.filter((id) => Boolean(getPlaceById(id))) : [];
    } catch {
      return [];
    }
  }

  function saveFavoriteIds(ids) {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(ids));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
    updateFavoritesUI();
  }

  function isPlaceFavorite(placeId) {
    return getFavoriteIds().includes(placeId);
  }

  function toggleFavorite(placeId) {
    const ids = getFavoriteIds();
    const idx = ids.indexOf(placeId);
    if (idx > -1) {
      ids.splice(idx, 1);
    } else {
      ids.push(placeId);
    }
    saveFavoriteIds(ids);
  }

  function updateFavoritesUI() {
    const ids = getFavoriteIds();
    if (favCounterEl) {
      favCounterEl.textContent = String(ids.length);
    }

    if (drawerFavBtn && selectedPlaceId) {
      const fav = isPlaceFavorite(selectedPlaceId);
      drawerFavBtn.classList.toggle('is-active', fav);
      if (drawerFavText) {
        drawerFavText.textContent = fav ? 'В обраному ♥' : 'Зберегти в обране ♡';
      }
    }

    if (favItemsList && favEmptyMsg) {
      favItemsList.innerHTML = '';
      if (ids.length === 0) {
        favEmptyMsg.hidden = false;
      } else {
        favEmptyMsg.hidden = true;
        ids.forEach((id) => {
          const place = getPlaceById(id);
          if (!place) return;

          const li = document.createElement('li');
          li.className = 'fav-item';
          li.innerHTML = `
            <div class="fav-item-info">
              <img src="${place.image}" alt="${place.name}" class="fav-item-thumb">
              <div>
                <h4 class="fav-item-title">${escapeHtml(formatPlaceLabel(place, false))}</h4>
                <span class="fav-item-cat">${DATA.categories[place.category]?.label || 'Пам’ятка'}</span>
              </div>
            </div>
            <div class="fav-item-actions">
              <button type="button" class="btn btn-outline btn-sm fav-show-btn" data-place-id="${place.id}">На карті</button>
              <button type="button" class="btn btn-outline btn-sm fav-remove-btn" data-place-id="${place.id}" title="Видалити">✕</button>
            </div>
          `;

          li.querySelector('.fav-show-btn').addEventListener('click', () => {
            favModal.close();
            switchMode('map');
            document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
            selectPlace(place.id, { openDrawer: true, pan: true });
          });

          li.querySelector('.fav-remove-btn').addEventListener('click', () => {
            toggleFavorite(place.id);
          });

          favItemsList.appendChild(li);
        });
      }
    }
  }

  if (headerFavBtn && favModal) {
    headerFavBtn.addEventListener('click', () => {
      updateFavoritesUI();
      favModal.showModal();
    });
  }
  if (closeFavModalBtn && favModal) {
    closeFavModalBtn.addEventListener('click', () => favModal.close());
  }

  if (drawerFavBtn) {
    drawerFavBtn.addEventListener('click', () => {
      if (selectedPlaceId) {
        toggleFavorite(selectedPlaceId);
      }
    });
  }

  const headerSearchBtn = document.getElementById('header-search-btn');
  const searchModal = document.getElementById('search-modal');
  const closeSearchModalBtn = document.getElementById('close-search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResultsWrap = document.getElementById('search-results');

  function normalizeSearchText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[!’'`".,\-–—/\\()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function renderSearchResults(query) {
    if (!searchResultsWrap) return;
    const rawQ = query.trim().toLowerCase();
    const q = normalizeSearchText(query);
    searchResultsWrap.innerHTML = '';

    if (!q) {
      searchResultsWrap.innerHTML = '<p class="hint" style="font-size:0.86rem; color:#888;">Введіть слово для пошуку пам’яток, ліцею, музею або вулиць Кіцманя...</p>';
      return;
    }

    const matches = DATA.places.filter((p) => {
      const haystacks = [
        p.id,
        p.name,
        p.shortName,
        p.address,
        p.description,
        p.phone,
        p.website,
        ...(p.keywords || []),
        ...(p.facts || [])
      ];
      return haystacks.some((val) => {
        if (!val) return false;
        const low = String(val).toLowerCase();
        return low.includes(rawQ) || normalizeSearchText(low).includes(q);
      });
    });

    const subpageResults = [
      {
        title: 'Окрема сторінка: ОЗ «Кіцманський ліцей»',
        subtitle: 'вул. Івана Миколайчука, 5 • 4-поверховий опорний ліцей, В. Івасюк, «Буковинка»',
        badge: 'Сторінка',
        href: 'ліцей.html',
        keywords: 'кіцманський ліцей школа освіта ззсо зош миколайчука 5 буковинка івасюк марусяк'
      },
      {
        title: 'Окрема сторінка: Фольклорний дует «Писанка»',
        subtitle: 'Оксана Савчук та Іван Кавацюк — народні артисти України, Кіцманщина',
        badge: 'Сторінка',
        href: 'писанка.html',
        keywords: 'дует писанка оксана савчук іван кавацюк фольклор цимбали пісня червона рута буковина'
      },
      {
        title: 'Окрема сторінка: Михайло та Володимир Івасюки',
        subtitle: 'Батько й син із Кіцманя — письменник-фольклорист і автор «Червоної рути»',
        badge: 'Сторінка',
        href: 'івасюки.html',
        keywords: 'михайло івасюк володимир івасюк червона рута родина письменник композитор колискова'
      },
      {
        title: 'Окрема сторінка: Духовність Кіцманя — храми та святині',
        subtitle: 'Свято-Миколаївська церква (1876), Костел (1826), храм Юрія Переможця, парафія Петра і Павла УГКЦ',
        badge: 'Сторінка',
        href: 'духовність.html',
        keywords: 'духовність церква церкви храм костел миколаївська юрія переможця георгія петра і павла угкц пцу ркц релігія святині лужани'
      },
      {
        title: 'Окрема сторінка: Кіцманський історико-краєзнавчий музей',
        subtitle: 'вул. Незалежності, 55 • 2 860 експонатів, кросна, рояль Ростоцьких, зала Івасюка та карта',
        badge: 'Сторінка',
        href: 'музей.html',
        keywords: 'краєзнавчий музей історичний музей незалежності 55 2860 кросна рояль ростоцьких град грамофон циферблат керкевич оксана савчук роман островський'
      },
      {
        title: 'Окрема сторінка: Про мене — Гайдичук Володимир',
        subtitle: 'Автор сайту Go Kitsman • 17.07.2011 • Учень 10 класу ОЗО «Кіцманський ліцей»',
        badge: 'Сторінка',
        href: 'про_мене.html',
        keywords: 'про мене автор сайту гайдичук володимир 17.07.2011 10 клас озо кіцманський ліцей'
      }
    ].filter((sp) => {
      const hay = `${sp.title} ${sp.subtitle} ${sp.keywords}`.toLowerCase();
      return hay.includes(rawQ) || normalizeSearchText(hay).includes(q);
    });

    if (subpageResults.length === 0 && matches.length === 0) {
      searchResultsWrap.innerHTML = '<p style="font-size:0.9rem; color:#666;">Нічого не знайдено за цим запитом. Спробуйте інше слово (наприклад, «ліцей», «Івасюк», «музей», «писанка», «церква»).</p>';
      return;
    }

    subpageResults.forEach((sp) => {
      const item = document.createElement('a');
      item.href = sp.href;
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <h4 class="search-res-title">${escapeHtml(sp.title)}</h4>
          <span style="font-size:0.78rem; color:#666;">${escapeHtml(sp.subtitle)}</span>
        </div>
        <span class="search-res-cat">${escapeHtml(sp.badge)}</span>
      `;
      searchResultsWrap.appendChild(item);
    });

    matches.forEach((p) => {
      const item = document.createElement('a');
      item.href = '#map-explorer';
      item.className = 'search-result-item';
      item.innerHTML = `
        <div>
          <h4 class="search-res-title">${escapeHtml(formatPlaceLabel(p, false))}</h4>
          <span style="font-size:0.78rem; color:#666;">${escapeHtml(p.address)}</span>
        </div>
        <span class="search-res-cat">${escapeHtml(DATA.categories[p.category]?.label || '')}</span>
      `;

      item.addEventListener('click', (e) => {
        e.preventDefault();
        searchModal.close();
        switchMode('map');
        document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
        selectPlace(p.id, { openDrawer: true, pan: true });
      });

      searchResultsWrap.appendChild(item);
    });
  }

  if (headerSearchBtn && searchModal && searchInput) {
    headerSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      renderSearchResults('');
      searchModal.showModal();
      setTimeout(() => searchInput.focus(), 80);
    });
  }
  if (closeSearchModalBtn && searchModal) {
    closeSearchModalBtn.addEventListener('click', () => searchModal.close());
  }
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });
  }

  const langBtn = document.getElementById('lang-btn');
  const langMenu = document.getElementById('lang-menu');
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !langMenu.hidden;
      langMenu.hidden = open;
      langBtn.setAttribute('aria-expanded', String(!open));
    });

    document.querySelectorAll('.lang-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        langMenu.hidden = true;
        langBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (e) => {
      if (!langBtn.contains(e.target) && !langMenu.contains(e.target)) {
        langMenu.hidden = true;
        langBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const cookieBanner = document.getElementById('cookie-banner');
  const cookieAcceptBtn = document.getElementById('cookie-accept-btn');
  if (cookieBanner && cookieAcceptBtn) {
    if (localStorage.getItem(COOKIE_STORAGE_KEY) === '1') {
      cookieBanner.classList.add('is-hidden');
    }
    cookieAcceptBtn.addEventListener('click', () => {
      cookieBanner.classList.add('is-hidden');
      try {
        localStorage.setItem(COOKIE_STORAGE_KEY, '1');
      } catch {}
    });
  }

  const tabMap = document.getElementById('tab-map');
  const tabStreetView = document.getElementById('tab-streetview');
  const panelMap = document.getElementById('panel-map');
  const panelStreetView = document.getElementById('panel-streetview');

  const svIframe = document.getElementById('streetview-iframe');
  const gmpPanoContainer = document.getElementById('gmp-streetview-pano');
  const svTitleEl = document.getElementById('sv-current-title');
  const svAddressEl = document.getElementById('sv-current-address');
  const svExternalLink = document.getElementById('sv-external-link');
  const svTeleportList = document.getElementById('sv-teleport-list');
  const svBackToMapBtn = document.getElementById('sv-back-to-map');
  const svMinimapBox = document.getElementById('geoguessr-minimap');
  const svMinimapExpandBtn = document.getElementById('sv-minimap-expand');
  const svMinimapCanvas = document.getElementById('sv-minimap-canvas');
  const gmpMinimapCanvas = document.getElementById('gmp-minimap-canvas');

  let activeMode = 'map';
  let activeSvPlaceId = DATA.defaultStreetView.id;
  let activeSvCoords = { lat: DATA.defaultStreetView.lat, lng: DATA.defaultStreetView.lng };
  let svInitialized = false;

  let svMinimap = null;
  let svPegmanMarker = null;

  let gmpLoadedKey = null;
  let gmpPanorama = null;
  let gmpMap = null;
  let gmpService = null;

  function getStoredGmapsKey() {
    const urlKey = new URLSearchParams(window.location.search).get('gmaps_key');
    if (urlKey) {
      localStorage.setItem(GMAPS_STORAGE_KEY, urlKey.trim());
      return urlKey.trim();
    }
    return (localStorage.getItem(GMAPS_STORAGE_KEY) || '').trim();
  }

  function updateApiStatusBadge() {
    const dot = document.getElementById('api-status-dot');
    if (dot) {
      dot.classList.toggle('is-active', Boolean(getStoredGmapsKey()));
    }
  }

  function updateMinimapPegman(lat, lng) {
    if (!svMinimap || !svPegmanMarker) return;
    svPegmanMarker.setLatLng([lat, lng]);
    svMinimap.panTo([lat, lng], { animate: true });
  }

  function initSvMinimap() {
    if (svMinimap || typeof window.L === 'undefined' || !svMinimapCanvas) return;
    const L = window.L;

    svMinimap = L.map(svMinimapCanvas, {
      center: [activeSvCoords.lat, activeSvCoords.lng],
      zoom: 16,
      zoomControl: true,
      attributionControl: false
    });

    const layers = createTileLayers(L);
    layers.street.addTo(svMinimap);

    if (DATA.streetViewCorridor) {
      L.polyline(DATA.streetViewCorridor, {
        color: '#2E8BE6',
        weight: 6,
        opacity: 0.65
      }).addTo(svMinimap);
    }

    const pegmanIcon = L.divIcon({
      className: 'pegman-map-marker',
      html: `<div class="pegman-pin-figure" title="Ваше положення у 360°">${PEGMAN_SVG}</div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0]
    });

    svPegmanMarker = L.marker([activeSvCoords.lat, activeSvCoords.lng], {
      icon: pegmanIcon,
      zIndexOffset: 1000
    }).addTo(svMinimap);

    DATA.places.forEach((place) => {
      const m = L.circleMarker([place.lat, place.lng], {
        radius: 6,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#C48B74',
        fillOpacity: 0.95
      }).addTo(svMinimap);

      m.bindTooltip(formatPlaceLabel(place), { direction: 'top' });
      m.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        loadStreetViewPoint(
          {
            title: place.name,
            address: place.svNote || place.address,
            lat: place.svLat,
            lng: place.svLng,
            heading: place.svHeading
          },
          place.id
        );
      });
    });

    svMinimap.on('click', (ev) => {
      const snapped = snapToStreetViewCorridor(ev.latlng.lat, ev.latlng.lng);
      loadStreetViewPoint(
        {
          title: 'Вулиця Незалежності / Е85',
          address: snapped.snapped
            ? `Прив’язано до найближчої ділянки 360° (${snapped.lat.toFixed(5)}, ${snapped.lng.toFixed(5)})`
            : `Координати: ${snapped.lat.toFixed(5)}, ${snapped.lng.toFixed(5)}`,
          lat: snapped.lat,
          lng: snapped.lng,
          heading: snapped.heading
        },
        'custom-point'
      );
    });
  }

  function ensureGoogleMapsLoaded(apiKey) {
    if (window.google && window.google.maps && gmpLoadedKey === apiKey) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      ((g) => {
        var h, a, k, p = 'The Google Maps JavaScript API', c = 'google', l = 'importLibrary', q = '__ib__', m = document, b = window;
        b = b[c] || (b[c] = {});
        var d = b.maps || (b.maps = {}), r = new Set(), e = new URLSearchParams();
        var u = () => h || (h = new Promise(async (f, n) => {
          await (a = m.createElement('script'));
          e.set('libraries', [...r] + '');
          for (k in g) e.set(k.replace(/[A-Z]/g, (t) => '_' + t[0].toLowerCase()), g[k]);
          e.set('callback', c + '.maps.' + q);
          a.src = `https://maps.${c}apis.com/maps/api/js?` + e;
          d[q] = f;
          a.onerror = () => (h = n(Error(p + ' could not load.')));
          a.nonce = m.querySelector('script[nonce]')?.nonce || '';
          m.head.append(a);
        }));
        if (d[l]) resolve();
        else d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n));
      })({ key: apiKey, v: 'weekly', language: 'uk', region: 'UA' });

      Promise.all([
        window.google.maps.importLibrary('maps'),
        window.google.maps.importLibrary('streetView'),
        window.google.maps.importLibrary('marker')
      ])
        .then(() => {
          gmpLoadedKey = apiKey;
          resolve();
        })
        .catch(reject);
    });
  }

  async function renderGoogleMapsNativeGeoGuessr(point) {
    const apiKey = getStoredGmapsKey();
    if (!apiKey) return false;

    try {
      await ensureGoogleMapsLoaded(apiKey);
      const { Map } = await window.google.maps.importLibrary('maps');
      const { StreetViewPanorama, StreetViewService } = await window.google.maps.importLibrary('streetView');
      const { AdvancedMarkerElement } = await window.google.maps.importLibrary('marker');

      svIframe.hidden = true;
      svMinimapCanvas.hidden = true;
      gmpPanoContainer.hidden = false;
      gmpMinimapCanvas.hidden = false;

      const pos = { lat: point.lat, lng: point.lng };
      const pov = { heading: point.heading || 0, pitch: 0 };

      if (!gmpMap) {
        gmpMap = new Map(gmpMinimapCanvas, {
          center: pos,
          zoom: 15,
          mapId: 'DEMO_MAP_ID',
          streetViewControl: true,
          mapTypeControl: false,
          fullscreenControl: false,
          internalUsageAttributionIds: ['gmp_git_agentskills_v1']
        });

        gmpPanorama = new StreetViewPanorama(gmpPanoContainer, {
          position: pos,
          pov,
          visible: true,
          addressControl: true,
          linksControl: true,
          panControl: true,
          zoomControl: true
        });

        gmpMap.setStreetView(gmpPanorama);
        gmpService = new StreetViewService();

        DATA.places.forEach((place) => {
          const pinBadge = document.createElement('div');
          pinBadge.className = 'kitsman-pin';
          pinBadge.style.transform = 'none';
          pinBadge.style.position = 'static';
          pinBadge.textContent = formatPlaceLabel(place);

          const adv = new AdvancedMarkerElement({
            map: gmpMap,
            position: { lat: place.lat, lng: place.lng },
            content: pinBadge,
            title: place.name
          });
          adv.addListener('click', () => {
            loadStreetViewPoint(
              {
                title: place.name,
                address: place.address,
                lat: place.svLat,
                lng: place.svLng,
                heading: place.svHeading
              },
              place.id
            );
          });
        });

        gmpMap.addListener('click', (ev) => {
          if (!ev.latLng) return;
          gmpService
            .getPanorama({ location: ev.latLng, radius: 100 })
            .then(({ data }) => {
              if (data?.location?.latLng) {
                gmpPanorama.setPano(data.location.pano);
                gmpPanorama.setVisible(true);
              }
            })
            .catch(() => {});
        });
      } else {
        gmpPanorama.setPosition(pos);
        gmpPanorama.setPov(pov);
        gmpPanorama.setVisible(true);
        gmpMap.panTo(pos);
      }
      return true;
    } catch (err) {
      console.warn('Google Maps JS API fallback:', err);
      svIframe.hidden = false;
      svMinimapCanvas.hidden = false;
      gmpPanoContainer.hidden = true;
      gmpMinimapCanvas.hidden = true;
      return false;
    }
  }

  async function loadStreetViewPoint(point, placeId) {
    activeSvPlaceId = placeId || point.id || DATA.defaultStreetView.id;
    activeSvCoords = { lat: point.lat, lng: point.lng };

    svTitleEl.textContent = point.title;
    svAddressEl.textContent = point.address;
    svExternalLink.href = buildStreetViewExternalUrl(point.lat, point.lng, point.heading);
    svInitialized = true;

    if (svTeleportList) {
      svTeleportList.querySelectorAll('.sv-teleport-btn').forEach((btn) => {
        const match = btn.dataset.placeId === activeSvPlaceId;
        btn.classList.toggle('is-active', match);
        btn.setAttribute('aria-pressed', String(match));
      });
    }

    const usedNativeGmp = await renderGoogleMapsNativeGeoGuessr(point);
    if (!usedNativeGmp) {
      svIframe.hidden = false;
      svMinimapCanvas.hidden = false;
      gmpPanoContainer.hidden = true;
      gmpMinimapCanvas.hidden = true;
      svIframe.src = buildStreetViewEmbedUrl(point.lat, point.lng, point.heading);
      initSvMinimap();
      updateMinimapPegman(point.lat, point.lng);
    }
  }

  function switchMode(mode, focusTab) {
    activeMode = mode;
    const isMap = mode === 'map';

    tabMap.setAttribute('aria-selected', String(isMap));
    tabMap.tabIndex = isMap ? 0 : -1;
    tabStreetView.setAttribute('aria-selected', String(!isMap));
    tabStreetView.tabIndex = isMap ? -1 : 0;

    tabMap.classList.toggle('is-active', isMap);
    tabStreetView.classList.toggle('is-active', !isMap);

    panelMap.hidden = !isMap;
    panelStreetView.hidden = isMap;

    if (focusTab) {
      (isMap ? tabMap : tabStreetView).focus();
    }

    if (isMap && map) {
      setTimeout(() => map.invalidateSize(), 60);
    } else if (!isMap) {
      if (!svInitialized) {
        loadStreetViewPoint(DATA.defaultStreetView, DATA.defaultStreetView.id);
      } else {
        setTimeout(() => {
          if (svMinimap) svMinimap.invalidateSize();
        }, 80);
      }
    }
  }

  tabMap.addEventListener('click', () => switchMode('map'));
  tabStreetView.addEventListener('click', () => switchMode('streetview'));

  if (svMinimapExpandBtn && svMinimapBox) {
    svMinimapExpandBtn.addEventListener('click', () => {
      const expanded = svMinimapBox.classList.toggle('is-expanded');
      svMinimapExpandBtn.setAttribute('aria-expanded', String(expanded));
      svMinimapExpandBtn.textContent = expanded ? 'Згорнути ⤡' : 'Розгорнути ⤢';
      setTimeout(() => {
        if (svMinimap) svMinimap.invalidateSize();
      }, 260);
    });
  }

  if (svTeleportList) {
    const presetPoints = [
      {
        id: 'e85-entrance',
        label: '13 Е85 (вул. Незалежності)',
        title: DATA.defaultStreetView.title,
        address: DATA.defaultStreetView.address,
        lat: DATA.defaultStreetView.lat,
        lng: DATA.defaultStreetView.lng,
        heading: DATA.defaultStreetView.heading
      },
      {
        id: 'center-street',
        label: 'Центр (біля скверу)',
        title: 'Центр Кіцманя — вул. Незалежності',
        address: 'вул. Незалежності (центр міста, біля скверу)',
        lat: 48.43965,
        lng: 25.76128,
        heading: 10
      }
    ];

    presetPoints.forEach((pt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sv-teleport-btn' + (idx === 0 ? ' is-active' : '');
      btn.dataset.placeId = pt.id;
      btn.setAttribute('aria-pressed', String(idx === 0));
      btn.textContent = pt.label;
      btn.addEventListener('click', () => loadStreetViewPoint(pt, pt.id));
      svTeleportList.appendChild(btn);
    });

    DATA.places.forEach((place) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sv-teleport-btn';
      btn.dataset.placeId = place.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = formatPlaceLabel(place);
      btn.addEventListener('click', () => {
        loadStreetViewPoint(
          {
            title: place.name,
            address: place.svNote || place.address,
            lat: place.svLat,
            lng: place.svLng,
            heading: place.svHeading
          },
          place.id
        );
      });
      svTeleportList.appendChild(btn);
    });
  }

  if (svBackToMapBtn) {
    svBackToMapBtn.addEventListener('click', () => {
      switchMode('map');
      const targetId =
        activeSvPlaceId === 'center-street' ||
        activeSvPlaceId === 'e85-entrance' ||
        activeSvPlaceId === 'custom-point'
          ? 'central-square'
          : activeSvPlaceId;
      selectPlace(targetId, { openDrawer: true, pan: true });
    });
  }

  const apiDialog = document.getElementById('gmaps-api-dialog');
  const openApiDialogBtn = document.getElementById('open-gmaps-api-modal');
  const closeApiDialogBtn = document.getElementById('close-api-dialog');
  const apiKeyInput = document.getElementById('gmaps-key-input');
  const saveApiKeyBtn = document.getElementById('save-api-key-btn');
  const clearApiKeyBtn = document.getElementById('clear-api-key-btn');

  updateApiStatusBadge();

  if (openApiDialogBtn && apiDialog) {
    openApiDialogBtn.addEventListener('click', () => {
      apiKeyInput.value = getStoredGmapsKey();
      apiDialog.showModal();
    });
  }
  if (closeApiDialogBtn && apiDialog) {
    closeApiDialogBtn.addEventListener('click', () => apiDialog.close());
  }
  if (saveApiKeyBtn && apiDialog) {
    saveApiKeyBtn.addEventListener('click', () => {
      const val = apiKeyInput.value.trim();
      if (val) {
        localStorage.setItem(GMAPS_STORAGE_KEY, val);
      } else {
        localStorage.removeItem(GMAPS_STORAGE_KEY);
      }
      updateApiStatusBadge();
      apiDialog.close();
      loadStreetViewPoint(
        {
          title: svTitleEl.textContent,
          address: svAddressEl.textContent,
          lat: activeSvCoords.lat,
          lng: activeSvCoords.lng,
          heading: 0
        },
        activeSvPlaceId
      );
    });
  }
  if (clearApiKeyBtn && apiDialog) {
    clearApiKeyBtn.addEventListener('click', () => {
      localStorage.removeItem(GMAPS_STORAGE_KEY);
      apiKeyInput.value = '';
      updateApiStatusBadge();
      apiDialog.close();
      loadStreetViewPoint(
        {
          title: svTitleEl.textContent,
          address: svAddressEl.textContent,
          lat: activeSvCoords.lat,
          lng: activeSvCoords.lng,
          heading: 0
        },
        activeSvPlaceId
      );
    });
  }

  const drawer = document.getElementById('place-drawer');
  const drawerCloseBtn = document.getElementById('drawer-close');
  const drawerCategory = document.getElementById('drawer-category');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerAddress = document.getElementById('drawer-address');
  const drawerPhotoImg = document.getElementById('drawer-photo-img');
  const drawerDescription = document.getElementById('drawer-description');
  const drawerFacts = document.getElementById('drawer-facts');
  const drawerStreetViewBtn = document.getElementById('drawer-streetview-btn');
  const drawerGmapsLink = document.getElementById('drawer-gmaps-link');
  const quickStrip = document.getElementById('map-quick-strip');
  const pegmanDropBtn = document.getElementById('pegman-drop-btn');
  const pegmanBanner = document.getElementById('pegman-banner');

  let map = null;
  let BASEMAPS = {};
  let currentBasemap = 'street';
  let selectedPlaceId = null;
  let lastTriggerEl = null;
  let routePolyline = null;
  let routeVisible = false;
  let pegmanDropMode = false;
  let mainSvCorridorLine = null;
  const markersById = new Map();

  function setPegmanDropMode(enabled) {
    pegmanDropMode = enabled;
    if (pegmanDropBtn) {
      pegmanDropBtn.setAttribute('aria-pressed', String(enabled));
    }
    if (pegmanBanner) {
      pegmanBanner.hidden = !enabled;
    }
    const mapEl = document.getElementById('kitsman-map');
    if (mapEl) {
      mapEl.classList.toggle('is-pegman-drop', enabled);
    }
    if (map && mainSvCorridorLine) {
      if (enabled && !map.hasLayer(mainSvCorridorLine)) mainSvCorridorLine.addTo(map);
      else if (!enabled && map.hasLayer(mainSvCorridorLine)) map.removeLayer(mainSvCorridorLine);
    }
  }

  if (pegmanDropBtn) {
    pegmanDropBtn.addEventListener('click', () => {
      setPegmanDropMode(!pegmanDropMode);
    });
  }

  const drawerMetaGrid = document.getElementById('drawer-meta-grid');
  const drawerPageLinkWrap = document.getElementById('drawer-page-link-wrap');
  const drawerPageLink = document.getElementById('drawer-page-link');

  function openDrawerWithPlace(place, triggerEl) {
    if (!drawer || !place) return;
    if (triggerEl) lastTriggerEl = triggerEl;

    const catInfo = DATA.categories[place.category];
    drawerCategory.textContent = catInfo ? catInfo.label : 'Локація';
    drawerTitle.textContent = place.name;
    drawerAddress.textContent = place.address;

    if (drawerMetaGrid) {
      const metaItems = buildPlaceMetaItems(place);
      if (metaItems.length > 0) {
        drawerMetaGrid.innerHTML = metaItems
          .map(
            (item) => `
              <div class="drawer-meta-item">
                <span class="drawer-meta-icon" aria-hidden="true">${item.icon}</span>
                <div>${item.html}</div>
              </div>
            `
          )
          .join('');
        drawerMetaGrid.hidden = false;
      } else {
        drawerMetaGrid.innerHTML = '';
        drawerMetaGrid.hidden = true;
      }
    }

    drawerDescription.textContent = place.description;

    drawerPhotoImg.alt = place.name;
    drawerPhotoImg.src = place.image;

    drawerFacts.innerHTML = '';
    place.facts.forEach((fact) => {
      const li = document.createElement('li');
      li.textContent = fact;
      drawerFacts.appendChild(li);
    });

    if (drawerPageLinkWrap && drawerPageLink) {
      if (place.pageUrl) {
        drawerPageLink.href = place.pageUrl;
        drawerPageLink.textContent = `${place.pageLabel || 'Детальніше на окремій сторінці'} →`;
        drawerPageLinkWrap.hidden = false;
      } else {
        drawerPageLinkWrap.hidden = true;
      }
    }

    drawerGmapsLink.href = buildGoogleMapsPlaceUrl(place.lat, place.lng);

    drawerStreetViewBtn.onclick = () => {
      switchMode('streetview');
      loadStreetViewPoint(
        {
          title: place.name,
          address: place.svNote || place.address,
          lat: place.svLat,
          lng: place.svLng,
          heading: place.svHeading
        },
        place.id
      );
    };

    updateFavoritesUI();

    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.inert = false;

    if (window.innerWidth <= 768) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;

    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', closeDrawer);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (pegmanDropMode) setPegmanDropMode(false);
      if (drawer && drawer.classList.contains('is-open')) closeDrawer();
      if (favModal && favModal.open) favModal.close();
      if (searchModal && searchModal.open) searchModal.close();
      if (apiDialog && apiDialog.open) apiDialog.close();
    }
  });

  function updatePinSelectionUI() {
    markersById.forEach(({ marker }, id) => {
      const el = marker.getElement();
      if (!el) return;
      const btn = el.querySelector('.kitsman-pin');
      if (btn) {
        btn.classList.toggle('is-selected', id === selectedPlaceId);
        btn.setAttribute('aria-pressed', String(id === selectedPlaceId));
      }
    });

    if (quickStrip) {
      quickStrip.querySelectorAll('.quick-place-btn').forEach((btn) => {
        const active = btn.dataset.placeId === selectedPlaceId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    document.querySelectorAll('.route-step-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.placeId === selectedPlaceId);
    });
  }

  function selectPlace(id, options = {}) {
    const place = getPlaceById(id);
    if (!place) return;
    selectedPlaceId = id;

    const markerEntry = markersById.get(id);
    if (map && markerEntry && !map.hasLayer(markerEntry.marker)) {
      applyCategoryFilter('all', { skipFly: true });
    }

    if (options.pan && map) {
      const targetZoom = Math.max(map.getZoom(), 16);
      map.flyTo([place.lat, place.lng], targetZoom, { duration: 0.65 });
    }

    if (options.openDrawer !== false) {
      openDrawerWithPlace(place, options.triggerEl);
    }

    updatePinSelectionUI();
  }

  function setBasemap(next) {
    const key = next === 'osm' || next === 'street' ? 'street' : next;
    if (!map || !BASEMAPS[key] || key === currentBasemap) return;
    map.removeLayer(BASEMAPS[currentBasemap]);
    BASEMAPS[key].addTo(map);
    currentBasemap = key;

    document.querySelectorAll('.basemap-btn').forEach((b) => {
      const active = b.dataset.basemap === next || (b.dataset.basemap === 'street' && key === 'street');
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  function initMap() {
    if (typeof window.L === 'undefined') return;
    const L = window.L;

    map = L.map('kitsman-map', {
      center: DATA.center,
      zoom: DATA.defaultZoom,
      zoomControl: true,
      scrollWheelZoom: false
    });

    map.once('focus', () => map.scrollWheelZoom.enable());

    BASEMAPS = createTileLayers(L);
    BASEMAPS.street.addTo(map);

    if (DATA.streetViewCorridor) {
      mainSvCorridorLine = L.polyline(DATA.streetViewCorridor, {
        color: '#2E8BE6',
        weight: 8,
        opacity: 0.65
      });
    }

    map.on('click', (ev) => {
      map.scrollWheelZoom.enable();
      if (!pegmanDropMode) return;
      const snapped = snapToStreetViewCorridor(ev.latlng.lat, ev.latlng.lng);
      setPegmanDropMode(false);
      switchMode('streetview');
      loadStreetViewPoint(
        {
          title: 'Вулиця Незалежності / Е85',
          address: `Координати 360°: ${snapped.lat.toFixed(5)}, ${snapped.lng.toFixed(5)}`,
          lat: snapped.lat,
          lng: snapped.lng,
          heading: snapped.heading
        },
        'custom-point'
      );
    });

    DATA.places.forEach((place) => {
      const pos = place.pinPos || 'top';
      const labelText = escapeHtml(formatPlaceLabel(place));
      const iconHtml = `
        <div class="kitsman-pin-anchor kitsman-pin-anchor--${pos}">
          <span class="kitsman-pin-dot" aria-hidden="true"></span>
          <button type="button"
                  class="kitsman-pin kitsman-pin--${place.category}"
                  aria-label="${escapeHtml(place.name)} — відкрити опис"
                  aria-pressed="false">
            <span class="kitsman-pin-icon">${CATEGORY_ICONS[place.category] || ''}</span>
            <span>${labelText}</span>
          </button>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'kitsman-pin-wrapper',
        html: iconHtml,
        iconSize: null,
        iconAnchor: [0, 0]
      });

      const marker = L.marker([place.lat, place.lng], {
        icon: customIcon,
        keyboard: false
      }).addTo(map);

      const bindBtn = () => {
        const el = marker.getElement();
        const btn = el && el.querySelector('.kitsman-pin');
        if (btn && !btn.dataset.bound) {
          btn.dataset.bound = '1';
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (pegmanDropMode) {
              setPegmanDropMode(false);
              switchMode('streetview');
              loadStreetViewPoint(
                {
                  title: place.name,
                  address: place.address,
                  lat: place.svLat,
                  lng: place.svLng,
                  heading: place.svHeading
                },
                place.id
              );
            } else {
              selectPlace(place.id, { openDrawer: true, pan: true, triggerEl: btn });
            }
          });
        }
      };

      marker.on('add', () => {
        bindBtn();
        updatePinSelectionUI();
      });
      bindBtn();

      markersById.set(place.id, { marker, place });
    });

    const routeCoords = DATA.route
      .map((step) => getPlaceById(step.placeId))
      .filter(Boolean)
      .map((p) => [p.lat, p.lng]);

    routePolyline = L.polyline(routeCoords, {
      color: '#C48B74',
      weight: 3.5,
      opacity: 0.9,
      dashArray: '8 7'
    });
  }

  const allPlacesCountEl = document.getElementById('all-places-count');
  if (allPlacesCountEl) {
    allPlacesCountEl.textContent = String(DATA.places.length);
  }

  if (quickStrip) {
    DATA.places.forEach((place) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-place-btn';
      btn.dataset.placeId = place.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = place.order
        ? `<span class="quick-place-num">${place.order}.</span> <span>${escapeHtml(place.shortName)}</span>`
        : `<span>${escapeHtml(place.shortName)}</span>`;
      btn.addEventListener('click', () => {
        selectPlace(place.id, { openDrawer: true, pan: true, triggerEl: btn });
      });
      quickStrip.appendChild(btn);
    });
  }

  function applyCategoryFilter(category, options = {}) {
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      const active = chip.dataset.category === category;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });

    const visibleCoords = [];

    markersById.forEach(({ marker, place }) => {
      const matches =
        category === 'all' ||
        place.category === category ||
        place.secondaryCategory === category;

      if (map) {
        if (matches && !map.hasLayer(marker)) {
          marker.addTo(map);
        } else if (!matches && map.hasLayer(marker)) {
          map.removeLayer(marker);
        }
      }

      if (matches) {
        visibleCoords.push([place.lat, place.lng]);
      }
    });

    if (quickStrip) {
      quickStrip.querySelectorAll('.quick-place-btn').forEach((btn) => {
        const place = getPlaceById(btn.dataset.placeId);
        const matches =
          category === 'all' ||
          place.category === category ||
          place.secondaryCategory === category;
        btn.hidden = !matches;
      });
    }

    if (map && visibleCoords.length > 0 && window.L && !options.skipFly) {
      if (category === 'all') {
        map.flyTo(DATA.center, DATA.defaultZoom, { duration: 0.55 });
      } else {
        const bounds = window.L.latLngBounds(visibleCoords).pad(0.25);
        map.flyToBounds(bounds, { maxZoom: 16, duration: 0.55 });
      }
    }
  }

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      applyCategoryFilter(chip.dataset.category);
    });
  });

  document.querySelectorAll('.basemap-btn').forEach((btn) => {
    btn.addEventListener('click', () => setBasemap(btn.dataset.basemap));
  });

  const routeToggleBtn = document.getElementById('toggle-route-line');

  function setRouteVisible(visible, fitBounds = false) {
    routeVisible = visible;
    if (routeToggleBtn) {
      routeToggleBtn.setAttribute('aria-pressed', String(visible));
      const span = routeToggleBtn.querySelector('span');
      if (span) span.textContent = visible ? 'Сховати маршрут' : 'Показати маршрут';
    }

    if (!map || !routePolyline) return;

    if (visible) {
      if (!map.hasLayer(routePolyline)) routePolyline.addTo(map);
      if (fitBounds) {
        map.flyToBounds(routePolyline.getBounds().pad(0.15), { duration: 0.65 });
      }
    } else if (map.hasLayer(routePolyline)) {
      map.removeLayer(routePolyline);
    }
  }

  if (routeToggleBtn) {
    routeToggleBtn.addEventListener('click', () => {
      setRouteVisible(!routeVisible, !routeVisible);
    });
  }

  const timelineTablist = document.getElementById('timeline-tablist');
  const tlYear = document.getElementById('tl-year');
  const tlEra = document.getElementById('tl-era');
  const tlTitle = document.getElementById('tl-title');
  const tlText = document.getElementById('tl-text');
  const tlFooter = document.getElementById('tl-footer');

  function renderTimelineEra(index) {
    const item = DATA.timeline[index];
    if (!item) return;

    tlYear.textContent = item.year;
    tlEra.textContent = item.era;
    tlTitle.textContent = item.title;
    tlText.textContent = item.text;

    tlFooter.innerHTML = '';
    const timelinePlaceId = item.placeId || item.relatedPlaceId;
    if (timelinePlaceId) {
      const place = getPlaceById(timelinePlaceId);
      if (place) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-outline btn-sm';
        btn.innerHTML = `<span>Показати на карті: ${place.shortName}</span> <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>`;
        btn.addEventListener('click', () => {
          switchMode('map');
          document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
          selectPlace(place.id, { openDrawer: true, pan: true });
        });
        tlFooter.appendChild(btn);
      }
    }

    if (timelineTablist) {
      timelineTablist.querySelectorAll('.timeline-tab').forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });
    }
  }

  if (timelineTablist && DATA.timeline) {
    DATA.timeline.forEach((item, idx) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'timeline-tab' + (idx === 0 ? ' is-active' : '');
      tab.dataset.index = String(idx);
      tab.setAttribute('aria-selected', String(idx === 0));
      tab.textContent = `${item.year} • ${item.era}`;
      tab.addEventListener('click', () => renderTimelineEra(idx));
      timelineTablist.appendChild(tab);
    });

    renderTimelineEra(0);
  }

  const routeStepsGrid = document.getElementById('route-steps-grid');
  if (routeStepsGrid && DATA.route) {
    DATA.route.forEach((item) => {
      const place = getPlaceById(item.placeId);
      const card = document.createElement('article');
      card.className = 'route-step-card';
      card.dataset.placeId = item.placeId;
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Крок ${item.step}: ${item.title}`);

      card.innerHTML = `
        <div class="step-card-header">
          <span class="step-num">${String(item.step).padStart(2, '0')}</span>
          <span class="step-time">${item.time}</span>
        </div>
        <h3 class="step-title">${item.title}</h3>
        <p class="step-note">${item.note}</p>
        <span class="step-action-link">
          <span>Показати на карті</span>
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
        </span>
      `;

      const trigger = () => {
        switchMode('map');
        setRouteVisible(true, false);
        document.getElementById('map-explorer').scrollIntoView({ behavior: 'smooth' });
        selectPlace(item.placeId, { openDrawer: true, pan: true });
      };

      card.addEventListener('click', trigger);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });

      routeStepsGrid.appendChild(card);
    });
  }

  function showToast(message, duration = 4500) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-fade-out');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 350);
    }, duration);
  }

  const videoFacade = document.getElementById('video-facade');
  const facadePlayBtn = document.getElementById('facade-play-btn');
  const videoIframeSlot = document.getElementById('video-iframe-slot');
  const toggleEmbedBtn = document.getElementById('toggle-embed-mode-btn');
  const ytVideoId = 'dP-oNqvkv9I';
  const ytDirectUrl = `https://www.youtube.com/watch?v=${ytVideoId}`;

  function mountEmbeddedPlayer() {
    if (!videoIframeSlot) return;
    videoIframeSlot.hidden = false;
    videoIframeSlot.innerHTML = `
      <iframe
        src="https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=1&rel=0&modestbranding=1"
        title="Місто Кіцмань – перлина Буковини 🇺🇦"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin">
      </iframe>
    `;
    if (videoFacade) {
      videoFacade.style.display = 'none';
    }
  }

  function handleVideoPlay() {
    const isFileProtocol = window.location.protocol === 'file:';

    if (isFileProtocol) {

      window.open(ytDirectUrl, '_blank', 'noopener,noreferrer');
      showToast('🎬 Відео відкрито на YouTube у 4K Ultra HD!\n💡 Щоб дивитися плеєр всередині сторінки без блокувань, запустіть ЗАПУСК_СЕРВЕРА.bat', 5000);
    } else {

      mountEmbeddedPlayer();
    }
  }

  if (videoFacade) {
    videoFacade.addEventListener('click', () => {
      handleVideoPlay();
    });
    videoFacade.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleVideoPlay();
      }
    });
  }

  if (facadePlayBtn) {
    facadePlayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleVideoPlay();
    });
  }

  if (toggleEmbedBtn) {
    toggleEmbedBtn.addEventListener('click', () => {
      if (window.location.protocol === 'file:') {
        const proceed = confirm(
          "ℹ️ Зверніть увагу:\n\n" +
          "При відкритті сайту як локального файлу (file:///) Google Chrome блокує вбудований плеєр YouTube помилкою 153 (політика безпеки відсутності веб-сервера).\n\n" +
          "• Для перегляду на YouTube у 4K натисніть «Дивитися на YouTube ↗».\n" +
          "• Для гарантованого перегляду прямо на сайті запустіть ЗАПУСК_СЕРВЕРА.bat у папці проекту.\n\n" +
          "Бажаєте спробувати вбудувати плеєр зараз?"
        );
        if (proceed) {
          mountEmbeddedPlayer();
        }
      } else {
        mountEmbeddedPlayer();
      }
    });
  }

  initMap();
  updateFavoritesUI();

  const urlParams = new URLSearchParams(window.location.search);
  const initialPlaceId = urlParams.get('place');
  if (initialPlaceId && getPlaceById(initialPlaceId)) {
    switchMode('map');
    const mapSection = document.getElementById('map-explorer');
    if (mapSection) mapSection.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => {
      selectPlace(initialPlaceId, { openDrawer: true, pan: true });
    }, 250);
  }
})();
