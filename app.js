/* ═══════════════════════════════════════════════════════════════════
   Van's many-hats site — interaction logic

   Adding a new hat:
     1. Drop a new SVG into /hats/ (replace the file or add a new one).
     2. Add an entry to `hats` below.
     3. In index.html add a <section data-section="<id>" hidden>...</section>.
     4. In styles.css add a body[data-theme="<id>"] block with the
        --bg, --text, --accent, --heading-font etc. you want.
   ═══════════════════════════════════════════════════════════════════ */

const allHats = [
  {
    id: 'home',
    label: 'Home',
    asset: 'hats/home.svg',
    alt: 'Home',
    isHome: true,
  },
  {
    id: 'scientist',
    retired: true,  // hidden Oct 2026 while the content is reworked
    label: 'PhDiva',
    tagline: 'computational scientist',
    asset: 'hats/phd.svg',
    alt: 'PhD cap',
  },
  {
    id: 'artist',
    retired: true,  // hidden Dec 2026 ahead of the single-page redesign
    label: 'Artsy',
    tagline: 'mixed media creative',
    asset: 'hats/beret.svg',
    alt: 'Artist beret',
  },
  {
    id: 'sporty',
    retired: true,  // hidden Dec 2026 ahead of the single-page redesign
    label: 'Sporty',
    tagline: 'multi-sport athlete',
    asset: 'hats/baseball.svg',
    alt: 'Baseball cap',
  },
  {
    id: 'rugged',
    retired: true,  // hidden Oct 2026 while the content is reworked
    label: 'Rugged',
    tagline: 'outdoors & wild',
    asset: 'hats/tent.svg',
    alt: 'Tent',
  },
  {
    id: 'online',
    retired: true,  // hidden Oct 2026 while the content is reworked
    label: 'Chronically<br>Online',
    tagline: 'currently scrolling',
    asset: 'hats/phone.svg',
    alt: 'Smartphone balanced on head',
  },
];

// Hats marked `retired` get no dock button and no deep link; their
// <section> stays in index.html (hidden) so the content can be reused.
const hats = allHats.filter(h => !h.retired);

const HAT_LEAVE_MS = 500;

const dock          = document.getElementById('hat-dock');
const hatSlot       = document.getElementById('hat-slot');
const accessorySlot = document.getElementById('accessory-slot');
const body          = document.body;

let currentHatId = null;

/* ── Render the dock ──────────────────────────────────────────────── */
// With only Home left there is nothing to choose, so hide the whole
// "hats I wear" block rather than show a one-button dock.
if (hats.length <= 1) {
  const navBlock = dock.closest('.nav-block');
  if (navBlock) navBlock.style.display = 'none';
  dock.closest('.hero')?.classList.add('no-dock');
}
hats.forEach(hat => {
  const btn = document.createElement('button');
  btn.className = 'hat-button';
  btn.type = 'button';
  btn.dataset.hat = hat.id;
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', `Wear the ${hat.label.toLowerCase()} hat`);
  btn.innerHTML = `
    <span class="hat-button-thumb"><img src="${hat.asset}" alt=""></span>
    <span class="hat-button-label">${hat.label}</span>
  `;
  btn.addEventListener('click', () => toggleHat(hat.id));
  dock.appendChild(btn);
});

/* ── Core toggle ──────────────────────────────────────────────────── */
function toggleHat(id) {
  // Home button always returns to the landing view, regardless of state
  if (id === 'home') {
    removeCurrentHat();
    showSection('home');
    setTheme('home');
    updateDockAria('home');
    setHash('');
    currentHatId = null;
    return;
  }
  if (currentHatId === id) {
    removeCurrentHat();
    showSection('home');
    setTheme('home');
    updateDockAria(null);
    setHash('');
    currentHatId = null;
    return;
  }
  applyHat(id);
}

function applyHat(id) {
  const hat = hats.find(h => h.id === id);
  if (!hat) return;
  if (hat.isHome) { toggleHat('home'); return; }

  removeCurrentHat();

  const img = document.createElement('img');
  img.src = hat.asset;
  img.alt = hat.alt;
  img.className = 'hat-svg';
  hatSlot.appendChild(img);

  // Force reflow so the transition picks up the initial → active change
  void img.offsetWidth;
  img.classList.add('active');

  if (hat.accessory) {
    const acc = document.createElement('img');
    acc.src = hat.accessory;
    acc.alt = hat.accessoryAlt || '';
    acc.className = 'accessory-svg';
    accessorySlot.appendChild(acc);
    void acc.offsetWidth;
    acc.classList.add('active');
  }

  setTheme(id);
  showSection(id);
  updateDockAria(id);
  setHash(id);
  currentHatId = id;
}

function removeCurrentHat() {
  const existing = hatSlot.querySelector('.hat-svg.active');
  if (existing) {
    existing.classList.remove('active');
    existing.classList.add('leaving');
    setTimeout(() => existing.remove(), HAT_LEAVE_MS);
  }
  const existingAcc = accessorySlot.querySelector('.accessory-svg.active');
  if (existingAcc) {
    existingAcc.classList.remove('active');
    existingAcc.classList.add('leaving');
    setTimeout(() => existingAcc.remove(), HAT_LEAVE_MS);
  }
}

/* ── Theme + content swap ─────────────────────────────────────────── */
function setTheme(id) {
  body.dataset.theme = id;
}

function showSection(id) {
  // The travel map lives on Home; (re)draw it whenever Home becomes visible.
  if (id === 'home' && typeof window.initTravelMap === 'function') {
    setTimeout(() => {
      window.initTravelMap();
      window._travelMap?.invalidateSize();
    }, 150);
  }
  document.querySelectorAll('[data-section]').forEach(s => {
    s.hidden = (s.dataset.section !== id);
  });
  const target = document.querySelector(`[data-section="${id}"]`);
  if (!target) return;
  // Re-trigger the CSS entrance animation
  target.style.animation = 'none';
  void target.offsetHeight;
  target.style.animation = '';
}

function updateDockAria(activeId) {
  dock.querySelectorAll('.hat-button').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.dataset.hat === activeId ? 'true' : 'false');
  });
}

/* ── Deep links via URL hash ──────────────────────────────────────── */
function setHash(id) {
  const newHash = id ? `#${id}` : '';
  if (window.location.hash !== newHash) {
    history.replaceState(null, '', window.location.pathname + newHash);
  }
}

window.addEventListener('hashchange', () => {
  const hash = window.location.hash.slice(1);
  if (!hash || hash === 'home') {
    if (currentHatId !== null) toggleHat(currentHatId);
    updateDockAria('home');
  } else {
    const hat = hats.find(h => h.id === hash);
    if (hat && !hat.isHome && hash !== currentHatId) applyHat(hash);
  }
});

/* ── Initial state ────────────────────────────────────────────────── */
(function init() {
  const hash = window.location.hash.slice(1);
  const hat = hats.find(h => h.id === hash);
  if (hat && !hat.isHome) {
    applyHat(hash);
  } else {
    updateDockAria('home');
  }
})();

/* ═══════════════════════════════════════════════════════════════════
   YouTube auto-fetch (Traveler section)

   ⚠️  Paste your YouTube channel ID below. It's the string that
   starts with "UC" (e.g. "UCabc123..."). To find it:
     1. Open https://www.youtube.com/account_advanced while signed
        into your YouTube account, OR
     2. Visit your channel page → view source → search for
        "channelId" or "externalId".
   Until you fill this in, the Traveler page shows a static fallback.
   ═══════════════════════════════════════════════════════════════════ */
const YT_CHANNEL_ID = ''; // ← paste your "UC..." channel ID here
const YT_CHANNEL_URL = 'https://www.youtube.com/@vansjoyfactory';
const YT_MAX_VIDEOS = 6;

async function loadLatestVideos() {
  const container = document.getElementById('latest-videos');
  if (!container) return;

  if (!YT_CHANNEL_ID) {
    container.innerHTML = `<p class="video-status">
      Drop your YouTube channel ID into <code>app.js</code> and your latest videos will show up here.
      In the meantime, head straight to <a href="${YT_CHANNEL_URL}" target="_blank" rel="noopener">the channel</a>.
    </p>`;
    return;
  }

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL_ID}`;
  const apiUrl  = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&count=${YT_MAX_VIDEOS}`;

  try {
    const res = await fetch(apiUrl);
    const data = await res.json();
    if (data.status !== 'ok' || !data.items?.length) throw new Error('feed empty or error');

    container.innerHTML = data.items.slice(0, YT_MAX_VIDEOS).map(v => {
      const videoId = (v.guid || '').split(':').pop();
      const thumb = v.thumbnail || (videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : '');
      const date = new Date(v.pubDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return `
        <a class="video-card" href="${v.link}" target="_blank" rel="noopener">
          <div class="video-thumb">
            <img src="${thumb}" alt="" loading="lazy">
            <span class="video-play" aria-hidden="true">▶</span>
          </div>
          <div class="video-meta">
            <h4>${escapeHtml(v.title)}</h4>
            <p class="video-date">${date}</p>
          </div>
        </a>`;
    }).join('');
  } catch (err) {
    container.innerHTML = `<p class="video-status">
      Couldn't load the latest videos right now. Visit
      <a href="${YT_CHANNEL_URL}" target="_blank" rel="noopener">@vansjoyfactory</a> directly.
    </p>`;
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

/* ── Latest blog posts (pulled from Jekyll's /feed.xml) ───────────── */
async function loadLatestPosts() {
  const container = document.getElementById('latest-posts');
  if (!container) return;

  try {
    const res = await fetch('feed.xml');
    if (!res.ok) throw new Error('no feed');
    const text = await res.text();
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    const entries = [...xml.querySelectorAll('entry')].slice(0, 3);

    if (!entries.length) {
      container.innerHTML = '<p class="video-status">No posts yet — first one drops soon.</p>';
      return;
    }

    container.innerHTML = `<ul class="post-list">${entries.map(e => {
      const title = e.querySelector('title')?.textContent || '(untitled)';
      const link  = e.querySelector('link')?.getAttribute('href') || '#';
      const date  = e.querySelector('published')?.textContent;
      const dateStr = date ? new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      return `
        <li class="post-list-item">
          <a href="${link}">
            <time class="post-list-date">${dateStr}</time>
            <h2 class="post-list-title">${escapeHtml(title)}</h2>
          </a>
        </li>`;
    }).join('')}</ul>`;
  } catch (err) {
    container.innerHTML = '<p class="video-status">First post drops soon. <a href="blog.html">Check the blog →</a></p>';
  }
}

loadLatestVideos();
loadLatestPosts();

/* ── Lightbox ─────────────────────────────────────────────────────────
   Click any .polaroid img or .lightbox-img to enlarge.
   Click backdrop, close button, or press Esc to dismiss. */
(function () {
  document.addEventListener('click', (e) => {
    const img = e.target.closest('.polaroid img, .lightbox-img');
    if (!img || !img.src) return;
    openLightbox(img);
  });

  function openLightbox(img) {
    const fig = img.closest('figure');
    const captionText = fig?.querySelector('figcaption')?.textContent.trim() || img.alt || '';

    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', captionText || 'Enlarged image');

    const figure = document.createElement('figure');
    figure.className = 'lightbox-figure';

    const large = document.createElement('img');
    large.className = 'lightbox-large';
    large.src = img.src;
    large.alt = img.alt || '';
    figure.appendChild(large);

    if (captionText) {
      const cap = document.createElement('figcaption');
      cap.textContent = captionText;
      figure.appendChild(cap);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'lightbox-close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = '×';

    overlay.appendChild(closeBtn);
    overlay.appendChild(figure);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    function close() {
      overlay.remove();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    overlay.addEventListener('click', (e) => {
      if (e.target === large) return;
      close();
    });
    document.addEventListener('keydown', onKey);
  }
})();

/* ── Photo grid: open a tile as a post (photo + caption) ────────────── */
(function () {
  const grid = document.getElementById('gram-grid');
  if (!grid || typeof HTMLDialogElement === 'undefined') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'gram-dialog';
  dialog.innerHTML = `
    <div class="gram-dialog-inner">
      <div class="gram-dialog-photo"></div>
      <div class="gram-dialog-caption"></div>
    </div>
    <button class="gram-dialog-nav gram-dialog-prev" type="button" aria-label="Previous post">‹</button>
    <button class="gram-dialog-nav gram-dialog-next" type="button" aria-label="Next post">›</button>
    <button class="gram-dialog-close" type="button" aria-label="Close post">×</button>
  `;
  document.body.appendChild(dialog);

  const photo   = dialog.querySelector('.gram-dialog-photo');
  const caption = dialog.querySelector('.gram-dialog-caption');
  const prevBtn = dialog.querySelector('.gram-dialog-prev');
  const nextBtn = dialog.querySelector('.gram-dialog-next');
  const posts   = () => Array.from(grid.querySelectorAll('.gram-post'));
  let index = 0;

  function show(i) {
    const all = posts();
    if (i < 0 || i >= all.length) return;
    index = i;
    const img = all[i].querySelector('img');
    const cap = all[i].querySelector('figcaption');
    photo.innerHTML = '';
    if (img) {
      const big = new Image();
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      photo.appendChild(big);
    }
    caption.innerHTML = cap ? cap.innerHTML : '';
    prevBtn.hidden = (i === 0);
    nextBtn.hidden = (i === all.length - 1);
    if (!dialog.open) dialog.showModal();
  }

  posts().forEach(post => {
    post.tabIndex = 0;
    post.setAttribute('role', 'button');
    const title = post.querySelector('figcaption strong');
    if (title) post.setAttribute('aria-label', `Open post: ${title.textContent}`);
  });

  grid.addEventListener('click', e => {
    const post = e.target.closest('.gram-post');
    if (post) show(posts().indexOf(post));
  });
  grid.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const post = e.target.closest('.gram-post');
    if (!post) return;
    e.preventDefault();
    show(posts().indexOf(post));
  });

  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  dialog.querySelector('.gram-dialog-close').addEventListener('click', () => dialog.close());
  // Click on the dimmed backdrop (the dialog element itself) closes it
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
})();

/* ── Light/Dark mode toggle ─────────────────────────────────────────── */
(function () {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', () => {
    const isDark = document.documentElement.dataset.mode === 'dark';
    if (isDark) {
      delete document.documentElement.dataset.mode;
      localStorage.setItem('mode', 'light');
    } else {
      document.documentElement.dataset.mode = 'dark';
      localStorage.setItem('mode', 'dark');
    }
  });
})();
