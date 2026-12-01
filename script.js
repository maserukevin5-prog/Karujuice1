```javascript
/* =========================================================
   KARUJUICE1 – script.js
   Works with a typical news-site index.html + style.css.
   Selectors are flexible; missing elements are skipped safely.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const first = (sels, root = document) => {
    for (const s of sels) {
      const el = root.querySelector(s);
      if (el) return el;
    }
    return null;
  };
  const debounce = (fn, wait = 200) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };
  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  const safely = (name, fn) => {
    try { fn(); } catch (err) { console.error('[KARUJUICE1] ' + name + ' failed:', err); }
  };
  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Selector candidates ---------- */
  const SEL = {
    header: ['header', '.header', '#header', '.site-header'],
    navToggle: ['#menuBtn','.menu-toggle', '.nav-toggle', '.hamburger', '#menu-toggle', '#nav-toggle', '#hamburger', '[data-nav-toggle]', '.mobile-menu-btn', '.menu-btn'],
    navMenu: ['#mainNav','#nav-menu', '#navMenu', '.nav-menu', '.nav-links', '#nav-links', 'nav ul', '.navbar ul', '.main-nav'],
    searchInput: ['#search-input', '#searchInput', '.search-input', 'input[type="search"]', '.search-box input', '#search'],
    searchForm: ['#search-form', '.search-form', 'form[role="search"]'],
    searchToggle: ['#searchBtn', '.search-toggle', '#search-toggle', '.search-btn', '#search-btn'],
    articleContainer: ['#app','#articles', '#news-container', '#articles-container', '#news-grid', '.articles-grid', '.news-grid', '.articles', '.news-container', '.article-grid', '#latest-news', '.latest-news'],
    article: ['.article', '.article-card', '.news-card', '.news-item', '.post', '.story', '.card', 'article'],
    ticker: ['#ticker', '.ticker', '#breaking-news', '.breaking-news', '.news-ticker', '#news-ticker', '.ticker-wrap', '.ticker-container']  };
  const ARTICLE_SELECTOR = SEL.article.join(',');

  /* ---------- Sample data (used only when the article container is empty) ---------- */
  const SAMPLE_ARTICLES = [
    { title: 'City Council Approves New Public Transport Plan', category: 'Politics', excerpt: 'Officials say the plan will cut commute times and expand bus coverage to underserved neighborhoods.', date: '2026-11-29' },
    { title: 'Local Startups Report Record Growth This Quarter', category: 'Business', excerpt: 'A surge in mobile payments and agritech is driving a wave of investment across the region.', date: '2026-11-28' },
    { title: 'Championship Final Ends in Dramatic Penalty Shootout', category: 'Sports', excerpt: 'Fans packed the stadium as the match was decided in the final minutes of extra time.', date: '2026-11-28' },
    { title: 'New Study Highlights Benefits of Urban Green Spaces', category: 'Health', excerpt: 'Researchers found that access to parks significantly improves mental well-being.', date: '2026-11-27' },
    { title: 'Tech Conference Unveils Next-Generation AI Tools', category: 'Technology', excerpt: 'Developers showcased tools aimed at making everyday software faster and more accessible.', date: '2026-11-26' },
    { title: 'Festival Season Kicks Off With Music and Culture', category: 'Entertainment', excerpt: 'Thousands are expected to attend a week of live performances, food, and art.', date: '2026-11-25' }
  ];

  const FALLBACK_HEADLINES = [
    'Breaking: Stay tuned to KARUJUICE1 for the latest updates',
    'Markets open mixed as investors await key economic data',
    'Weather alert: Heavy rains expected in several regions this week',
    'Local team advances to the championship final'
  ];

  /* =========================================================
     1. Mobile navigation toggle
     ========================================================= */
  function initMobileNav() {
    const toggle = first(SEL.navToggle);
    const menu = first(SEL.navMenu);
    if (!toggle || !menu) return;

    const OPEN_CLASSES = ['active', 'open', 'show'];
    const isOpen = () => OPEN_CLASSES.some((c) => menu.classList.contains(c));

    const setOpen = (open) => {
      OPEN_CLASSES.forEach((c) => {
        menu.classList.toggle(c, open);
        toggle.classList.toggle(c, open);
      });
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-open', open);
    };

    toggle.setAttribute('aria-expanded', 'false');
    if (!toggle.getAttribute('aria-label')) toggle.setAttribute('aria-label', 'Toggle navigation menu');
    if (menu.id) toggle.setAttribute('aria-controls', menu.id);

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!isOpen());
    });

    // Close when a link is clicked
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a') && isOpen()) setOpen(false);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (isOpen() && !menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Reset when resizing to desktop
    window.addEventListener('resize', debounce(() => {
      if (window.innerWidth > 768 && isOpen()) setOpen(false);
    }, 150));
  }

  /* =========================================================
     2. Interactive navigation (active links, smooth scroll,
        sticky header shadow, category filtering)
     ========================================================= */
  function initNavigation() {
    const menu = first(SEL.navMenu);
    const header = first(SEL.header);
    const links = menu ? $$('a', menu) : [];

    // Smooth scroll for in-page anchors
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      let target = null;
      try { target = $(hash); } catch (_) { return; }
      if (!target) return;
      e.preventDefault();
      const offset = header ? header.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.pageYOffset - offset - 10;
      window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      if (history.pushState) history.pushState(null, '', hash);
    });

    // Highlight the active section while scrolling
    const sectionLinks = links.filter((l) => (l.getAttribute('href') || '').startsWith('#') && l.getAttribute('href').length > 1);
    const sections = sectionLinks
      .map((l) => { try { return $(l.getAttribute('href')); } catch (_) { return null; } })
      .filter(Boolean);

    if (sections.length && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = '#' + entry.target.id;
          links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      sections.forEach((s) => observer.observe(s));
    }

    // Header shadow on scroll
    if (header) {
      const onScroll = () => header.classList.toggle('scrolled', window.pageYOffset > 10);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Category filtering via data-category links
    const catLinks = $$('[
// Category filtering via data-category links
const catLinks = $$('[data-category]').filter(
  (el) => el.tagName === 'A' || el.tagName === 'BUTTON'
);

if (catLinks.length) {
  catLinks.forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = (el.getAttribute('data-category') || 'all').toLowerCase();
      catLinks.forEach((c) => c.classList.toggle('active', c === el));
      filterByCategory(cat);
    });
  });
}

// Handle KARUJUICE1 category routes
function handleCategoryRoute() {
  const match = window.location.hash.match(/^#\/cat\/(.+)$/i);

  if (match) {
    const category = decodeURIComponent(match[1]).toLowerCase();
    filterByCategory(category);
  } else if (window.location.hash === '#/' || !window.location.hash) {
    filterByCategory('all');
  }
}

window.addEventListener('hashchange', handleCategoryRoute);
handleCategoryRoute();

        });
    }
// Handle KARUJUICE1 category routes
function handleCategoryRoute() {
  const match = window.location.hash.match(/^#\/cat\/(.+)$/i);

  if (match) {
    const category = decodeURIComponent(match[1]).toLowerCase();
    filterByCategory(category);
  } else if (window.location.hash === '#/') {
    filterByCategory('all');
  }
}

window.addEventListener('hashchange', handleCategoryRoute);
handleCategoryRoute();  }

  /* =========================================================
     3. Dynamic article display
     ========================================================= */
  function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function articleHTML(a) {
    return (
      '<h3 class="article-title">' + escapeHTML(a.title) + '</h3>' +
      '<div class="article-meta">' +
        '<span class="article-category">' + escapeHTML(a.category) + '</span> ' +
        '<time class="article-date" datetime="' + escapeHTML(a.date) + '">' + escapeHTML(formatDate(a.date)) + '</time>' +
      '</div>' +
      '<p class="article-excerpt">' + escapeHTML(a.excerpt) + '</p>' +
      '<a href="#" class="read-more">Read more</a>'
    );
  }

  function renderArticles(container, articles) {
    const frag = document.createDocumentFragment();
    articles.forEach((a) => {
      const card = document.createElement('article');
      card.className = 'article article-card news-card';
      card.dataset.category = a.category.toLowerCase();
      card.innerHTML = articleHTML(a);
      frag.appendChild(card);
    });
    container.appendChild(frag);
  }

  function initDynamicArticles() {
    const container = first(SEL.articleContainer);
    if (!container) return;

    // Only render sample content when the container has no articles yet
    if (!$(ARTICLE_SELECTOR, container)) {
      renderArticles(container, SAMPLE_ARTICLES);
    }

    // Fade-in animation on scroll
    const cards = $$(ARTICLE_SELECTOR, container);
    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1 });
      cards.forEach((card) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(16px)';
        card.style.transition = 'opacity .5s ease, transform .5s ease';
        io.observe(card);
      });
    }

    // Prevent placeholder "Read more" links from jumping to top
    container.addEventListener('click', (e) => {
      const more = e.target.closest('a.read-more');
      if (more && more.getAttribute('href') === '#') e.preventDefault();
    });
  }

  function getAllArticles() {
    return $$(ARTICLE_SELECTOR).filter((el) => !el.closest('header, nav, footer'));
  }

  function filterByCategory(cat) {
    const articles = getAllArticles();
    articles.forEach((el) => {
      const elCat = (el.dataset.category || (($('.article-category, .category, .tag', el) || {}).textContent || '')).trim().toLowerCase();
      const show = cat === 'all' || elCat === cat;
      el.style.display = show ? '' : 'none';
      el.dataset.catHidden = show ? '' : 'true';
    });
    updateNoResults(articles.filter((el) => el.style.display !== 'none').length, '');
  }

  /* =========================================================
     4. Article search
     ========================================================= */
  let noResultsEl = null;

  function updateNoResults(visibleCount, query) {
    const container = first(SEL.articleContainer) || (getAllArticles()[0] && getAllArticles()[0].parentElement);
    if (!container) return;
    if (!noResultsEl) {
      noResultsEl = document.createElement('p');
      noResultsEl.className = 'no-results';
      noResultsEl.setAttribute('role', 'status');
      noResultsEl.style.cssText = 'text-align:center;padding:2rem 1rem;font-weight:600;grid-column:1/-1;';
      container.appendChild(noResultsEl);
    }
    if (visibleCount === 0) {
      noResultsEl.textContent = query ? 'No articles found for "' + query + '".' : 'No articles found.';
      noResultsEl.style.display = '';
    } else {
      noResultsEl.style.display = 'none';
    }
  }

  function initSearch() {
    const input = first(SEL.searchInput);
    if (!input) return;
    const form = input.closest('form') || first(SEL.searchForm);
    const toggleBtn = first(SEL.searchToggle);

    const runSearch = () => {
      const query = input.value.trim().toLowerCase();
      const terms = query.split(/\s+/).filter(Boolean);
      const articles = getAllArticles();
      let visible = 0;

      articles.forEach((el) => {
        const text = el.textContent.toLowerCase();
        const match = terms.every((t) => text.includes(t));
        el.style.display = match ? '' : 'none';
        if (match) visible++;
      });

      updateNoResults(visible, input.value.trim());
    };

    input.addEventListener('input', debounce(runSearch, 200));

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        runSearch();
        const firstVisible = getAllArticles().find((el) => el.style.display !== 'none');
        if (firstVisible) firstVisible.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
      });
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        input.value = '';
        runSearch();
        input.blur();
      }
    });

    // Optional search toggle button (for collapsible search bars)
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const box = input.closest('.search-box, .search-container, .search') || input.parentElement;
        if (box) box.classList.toggle('active');
        input.focus();
      });
    }

    // "/" shortcut focuses search
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  /* =========================================================
     5. Breaking news ticker
     ========================================================= */
  function initTicker() {
    const ticker = first(SEL.ticker);
    if (!ticker) return;

    // Gather headlines from existing markup, or fall back to defaults
    let headlines = $$('.ticker-item, li, a', ticker)
      .map((el) => ({ text: el.textContent.trim(), href: el.getAttribute('href') }))
      .filter((h) => h.text);

    if (!headlines.length) {
      const own = Array.from(ticker.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join(' ')
        .trim();
      const label = $('.ticker-label, .breaking-label, strong', ticker);
      const text = own || (label ? '' : ticker.textContent.trim());
      headlines = text ? [{ text, href: null }] : FALLBACK_HEADLINES.map((t) => ({ text: t, href: null }));
    }

    // Preserve a label such as "BREAKING" if one exists
    const label = $('.ticker-label, .breaking-label', ticker);
    const labelNode = label ? label.cloneNode(true) : null;

    // Build the scrolling track
    const viewport = document.createElement('div');
    viewport.className = 'ticker-viewport';
    viewport.style.cssText = 'overflow:hidden;flex:1;white-space:nowrap;position:relative;';

    const track = document.createElement('div');
    track.className = 'ticker-track';
    track.style.cssText = 'display:inline-block;white-space:nowrap;will-change:transform;';

    const buildGroup = () => {
      const group = document.createElement('span');
      group.className = 'ticker-group';
      group.style.cssText = 'display:inline-block;padding-right:3rem;';
      headlines.forEach((h, i) => {
        const item = document.createElement(h.href ? 'a' : 'span');
        item.className = 'ticker-item';
        item.textContent = h.text;
        if (h.href) { item.href = h.href; item.style.color = 'inherit'; item.style.textDecoration = 'none'; }
        item.style.marginRight = '3rem';
        group.appendChild(item);
        if (i < headlines.length - 1) {
          const sep = document.createElement('span');
          sep.textContent = '•';
          sep.setAttribute('aria-hidden', 'true');
          sep.style.marginRight = '3rem';
          group.appendChild(sep);
        }
      });
      return group;
    };

    track.appendChild(buildGroup());
    viewport.appendChild(track);

    ticker.textContent = '';
    ticker.style.display = ticker.style.display || 'flex';
    ticker.style.alignItems = ticker.style.alignItems || 'center';
    ticker.style.overflow = 'hidden';
    if (labelNode) ticker.appendChild(labelNode);
    ticker.appendChild(viewport);
    ticker.setAttribute('role', 'marquee');
    ticker.setAttribute('aria-live', 'off');

    // Duplicate content so the loop is seamless
    const ensureFilled = () => {
      const groupWidth = track.firstElementChild.offsetWidth || 1;
      const needed = Math.ceil((viewport.offsetWidth * 2) / groupWidth) + 1;
      while (track.children.length < needed) track.appendChild(buildGroup());
      return groupWidth;
    };

    let groupWidth = ensureFilled();
    let offset = 0;
    let paused = prefersReducedMotion;
    let last = performance.now();
    const speed = 60; // pixels per second

    const step = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!paused) {
        offset -= speed * dt;
        if (Math.abs(offset) >= groupWidth) offset += groupWidth;
        track.style.transform = 'translate3d(' + offset + 'px,0,0)';
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    ticker.addEventListener('mouseenter', () => { paused = true; });
    ticker.addEventListener('mouseleave', () => { paused = prefersReducedMotion; });
    ticker.addEventListener('focusin', () => { paused = true; });
    ticker.addEventListener('focusout', () => { paused = prefersReducedMotion; });
    document.addEventListener('visibilitychange', () => { last = performance.now(); });
    window.addEventListener('resize', debounce(() => { groupWidth = ensureFilled(); }, 200));
  }

  /* =========================================================
     6. Smooth interactions (back-to-top, ripple-free polish)
     ========================================================= */
  function initBackToTop() {
    let btn = $('#toTop, #back-to-top, .back-to-top'); {
      btn = document.createElement('button');
      btn.id = 'back-to-top';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Back to top');
      btn.textContent = '↑';
      btn.style.cssText =
        'position:fixed;right:1.25rem;bottom:1.25rem;width:44px;height:44px;border:none;border-radius:50%;' +
        'background:#111;color:#fff;font-size:1.25rem;cursor:pointer;opacity:0;visibility:hidden;' +
        'transition:opacity .3s ease,visibility .3s ease,transform .2s ease;z-index:999;box-shadow:0 2px 8px rgba(0,0,0,.3);';
      document.body.appendChild(btn);
    }

    const toggleVisibility = () => {
      const show = window.pageYOffset > 400;
      btn.style.opacity = show ? '1' : '0';
      btn.style.visibility = show ? 'visible' : 'hidden';
      btn.classList.toggle('visible', show);
    };
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }
function initNewsletter() {
  const form = $('#newsletter');
  const email = $('#newsletterEmail');
  const message = $('#nlMsg');

  if (!form || !email || !message) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!email.checkValidity()) {
      email.reportValidity();
      return;
    }

    message.textContent =
      'Thanks for your interest! Newsletter subscriptions are not connected yet.';
    form.reset();
  });
}
  function initFooterYear() {
    $$('#year, .current-year').forEach((el) => { el.textContent = new Date().getFullYear(); });
 function initTodayDate(safely('today date', initTodayDate); {
  const today = $('#today');
  if (today) {
    today.textContent = new Date().toLocaleDateString('en-KE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
 }

  /* ---------- Boot ---------- */
  function init() function init() {
    safely('mobile nav', initMobileNav);
    safely('navigation', initNavigation);
    safely('dynamic articles', initDynamicArticles);
    safely('search', initSearch);
    safely('ticker', initTicker);
    safely('back to top', initBackToTop);safely('newsletter', initNewsletter);
    safely('footer year', initFooterYear);safely('today date', initTodayDate);
} 

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
```
