
(function () {
  const DATA = window.KITSMAN_DATA;
  if (!DATA) return;

  const FAV_KEY = 'kitsman_favorite_places';

  function getFavoriteIds() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(parsed)
        ? parsed.filter((id) => Boolean(DATA.places.find((p) => p.id === id)))
        : [];
    } catch {
      return [];
    }
  }

  function saveFavoriteIds(ids) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(ids));
    } catch {}
    updateFavoritesUI();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      primaryNav.classList.toggle('is-open', !expanded);
    });
  }

  const langBtn = document.getElementById('lang-btn');
  const langMenu = document.getElementById('lang-menu');
  if (langBtn && langMenu) {
    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = langBtn.getAttribute('aria-expanded') === 'true';
      langBtn.setAttribute('aria-expanded', String(!open));
      langMenu.hidden = open;
    });
    document.addEventListener('click', () => {
      langBtn.setAttribute('aria-expanded', 'false');
      langMenu.hidden = true;
    });
  }

  const favCounterEl = document.getElementById('fav-counter');
  const headerFavBtn = document.getElementById('header-fav-btn');
  const favModal = document.getElementById('fav-modal');
  const closeFavModalBtn = document.getElementById('close-fav-modal');
  const favItemsList = document.getElementById('fav-items-list');
  const favEmptyMsg = document.getElementById('fav-empty-msg');

  function updateFavoritesUI() {
    const ids = getFavoriteIds();
    if (favCounterEl) favCounterEl.textContent = String(ids.length);

    if (favItemsList && favEmptyMsg) {
      favItemsList.innerHTML = '';
      if (ids.length === 0) {
        favEmptyMsg.hidden = false;
      } else {
        favEmptyMsg.hidden = true;
        ids.forEach((id) => {
          const place = DATA.places.find((p) => p.id === id);
          if (!place) return;
          const li = document.createElement('li');
          li.className = 'fav-item';
          li.innerHTML = `
            <div class="fav-item-info">
              <img src="${escapeHtml(place.image)}" alt="${escapeHtml(place.name)}" class="fav-item-thumb">
              <div>
                <h4 class="fav-item-title">${place.order ? `${place.order}. ` : ''}${escapeHtml(place.name)}</h4>
                <span class="fav-item-cat">${escapeHtml(DATA.categories[place.category]?.label || 'Локація')}</span>
              </div>
            </div>
            <div class="fav-item-actions">
              <a href="index.html?place=${encodeURIComponent(place.id)}#map-explorer" class="btn btn-outline btn-sm">На карті</a>
              <button type="button" class="btn btn-outline btn-sm fav-remove-btn" title="Видалити">✕</button>
            </div>
          `;
          li.querySelector('.fav-remove-btn').addEventListener('click', () => {
            const next = getFavoriteIds().filter((x) => x !== id);
            saveFavoriteIds(next);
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

  const headerSearchBtn = document.getElementById('header-search-btn');
  const searchModal = document.getElementById('search-modal');
  const closeSearchModalBtn = document.getElementById('close-search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResultsWrap = document.getElementById('search-results');

  const SUBPAGE_ENTRIES = [
    {
      title: 'Окрема сторінка: ОЗ «Кіцманський ліцей»',
      subtitle: 'вул. Івана Миколайчука, 5 • 4-поверховий опорний ліцей, В. Івасюк, «Буковинка»',
      badge: 'Сторінка',
      href: 'ліцей.html',
      keywords: 'ліцей школа освіта ззсо зош миколайчука 5 буковинка івасюк марусяк'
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
  ];

  function renderSearchResults(query) {
    if (!searchResultsWrap) return;
    const q = query.trim().toLowerCase();
    searchResultsWrap.innerHTML = '';

    if (!q) {
      searchResultsWrap.innerHTML = '<p class="hint" style="font-size:0.86rem; color:#888;">Шукайте «ліцей», «писанка», «Михайло Івасюк», пам’ятки або вулиці Кіцманя...</p>';
      return;
    }

    const pageMatches = SUBPAGE_ENTRIES.filter((entry) =>
      `${entry.title} ${entry.subtitle} ${entry.keywords}`.toLowerCase().includes(q)
    );

    const placeMatches = DATA.places.filter((p) => {
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.facts.some((f) => f.toLowerCase().includes(q))
      );
    });

    if (pageMatches.length === 0 && placeMatches.length === 0) {
      searchResultsWrap.innerHTML = '<p style="font-size:0.9rem; color:#666;">Нічого не знайдено. Спробуйте: «ліцей», «писанка», «Михайло Івасюк», «музей».</p>';
      return;
    }

    pageMatches.forEach((entry) => {
      const a = document.createElement('a');
      a.href = entry.href;
      a.className = 'search-result-item';
      a.innerHTML = `
        <div>
          <h4 class="search-res-title">${escapeHtml(entry.title)}</h4>
          <span style="font-size:0.78rem; color:#666;">${escapeHtml(entry.subtitle)}</span>
        </div>
        <span class="search-res-cat">${escapeHtml(entry.badge)}</span>
      `;
      searchResultsWrap.appendChild(a);
    });

    placeMatches.forEach((p) => {
      const a = document.createElement('a');
      a.href = `index.html?place=${encodeURIComponent(p.id)}#map-explorer`;
      a.className = 'search-result-item';
      a.innerHTML = `
        <div>
          <h4 class="search-res-title">${p.order ? `${p.order}. ` : ''}${escapeHtml(p.name)}</h4>
          <span style="font-size:0.78rem; color:#666;">${escapeHtml(p.address)}</span>
        </div>
        <span class="search-res-cat">${escapeHtml(DATA.categories[p.category]?.label || '')}</span>
      `;
      searchResultsWrap.appendChild(a);
    });
  }

  if (headerSearchBtn && searchModal && searchInput) {
    headerSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      renderSearchResults('');
      searchModal.showModal();
      setTimeout(() => searchInput.focus(), 60);
    });
    searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
  }
  if (closeSearchModalBtn && searchModal) {
    closeSearchModalBtn.addEventListener('click', () => searchModal.close());
  }

  updateFavoritesUI();
})();
