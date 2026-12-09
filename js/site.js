/* Shared by every page: gym data, saved state, header, footer and wall art. */

const LOCATIONS = [
  { id: 'houston', city: 'Houston', short: 'HOUSTON, TX', blurb: 'Bouldering, ropes, yoga and fitness under one roof.', colors: ['#009ca6', '#00205b', '#e2e5e6', '#ede04b'] },
  { id: 'centennial', city: 'Centennial', short: 'CENTENNIAL, CO', blurb: 'Tall walls, a full fitness floor and daily yoga.', colors: ['#02bb7e', '#00205b', '#ffffff', '#ed8953'] },
  { id: 'dallas', city: 'Dallas', short: 'DALLAS, TX', blurb: 'Wide bouldering caves and beginner-friendly ropes.', colors: ['#ed8953', '#00205b', '#e2e5e6', '#ede04b'] },
  { id: 'denver', city: 'Denver', short: 'DENVER, CO', blurb: 'Fresh routes every week and a busy class calendar.', colors: ['#00205b', '#009ca6', '#ffffff', '#ede04b'] },
  { id: 'baltimore', city: 'Baltimore', short: 'BALTIMORE, MD', blurb: 'A welcoming neighborhood gym for every level.', colors: ['#ede04b', '#00205b', '#009ca6', '#ffffff'] },
  { id: 'portland', city: 'Portland', short: 'PORTLAND, OR', blurb: 'Bouldering, ropes and fitness. Yoga is not offered here yet.', noYoga: true, colors: ['#c1c6c8', '#00205b', '#02bb7e', '#ede04b'] },
];

const STORE_KEY = 'movement-site';

function readState() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (err) {
    return {};
  }
}

function writeState(changes) {
  const next = { ...readState(), ...changes };
  localStorage.setItem(STORE_KEY, JSON.stringify(next));
  return next;
}

function clearState() {
  localStorage.removeItem(STORE_KEY);
}

function currentLocation() {
  const { location } = readState();
  return LOCATIONS.find((gym) => gym.id === location) || null;
}

function hasSignedWaiver(gym) {
  const { waivers = {} } = readState();
  return Boolean(gym && waivers[gym.id]);
}

const money = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

/* ---------- Wall art: flat facets and holds drawn from the design tokens ---------- */
function wallArt(seedText, colors) {
  let seed = 7;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const [base, facetA, facetB, hold] = colors;
  const shapes = [`<rect width="680" height="480" fill="${base}"/>`];

  const facets = 5;
  for (let i = 0; i < facets; i += 1) {
    const x = (i * 680) / facets;
    const w = 680 / facets;
    const top = rand() * 120;
    const fill = i % 2 ? facetA : facetB;
    const opacity = i % 2 ? 1 : 0.9;
    shapes.push(
      `<polygon points="${x},${top} ${x + w + 40},${top + 60 + rand() * 80} ${x + w},480 ${x - 40},480" fill="${fill}" opacity="${opacity}"/>`,
    );
  }

  for (let i = 0; i < 26; i += 1) {
    const cx = rand() * 680;
    const cy = 40 + rand() * 420;
    const r = 8 + rand() * 16;
    const fill = i % 3 === 0 ? base : hold;
    const points = [0, 1, 2, 3, 4]
      .map((n) => {
        const angle = (n / 5) * Math.PI * 2 + rand() * 0.5;
        const reach = r * (0.7 + rand() * 0.5);
        return `${(cx + Math.cos(angle) * reach).toFixed(1)},${(cy + Math.sin(angle) * reach).toFixed(1)}`;
      })
      .join(' ');
    shapes.push(`<polygon points="${points}" fill="${fill}"/>`);
  }

  return `<svg viewBox="0 0 680 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${shapes.join('')}</svg>`;
}

function renderArt(root = document) {
  root.querySelectorAll('[data-art]').forEach((el) => {
    const gym = LOCATIONS.find((item) => item.id === el.dataset.art);
    const colors = gym ? gym.colors : (el.dataset.colors || '#009ca6,#00205b,#e2e5e6,#ede04b').split(',');
    el.innerHTML = wallArt(el.dataset.art, colors);
  });
}

/* ---------- Header and footer ---------- */
const NAV = [
  { key: 'calendar', label: 'CALENDAR', href: 'calendar.html' },
  { key: 'climbing', label: 'CLIMBING', href: 'activities.html#climbing' },
  { key: 'yoga', label: 'YOGA', href: 'activities.html#yoga' },
  { key: 'fitness', label: 'FITNESS', href: 'activities.html#fitness' },
  { key: 'account', label: 'MY ACCOUNT', href: 'account.html' },
];

function activeNavKey() {
  const page = document.body.dataset.page;
  if (page === 'activities') return location.hash.replace('#', '') || 'climbing';
  return page;
}

function renderHeader() {
  const slot = document.getElementById('site-header');
  if (!slot) return;
  const gym = currentLocation();
  const active = activeNavKey();

  const links = NAV.map((item) => {
    if (item.key === 'yoga' && gym && gym.noYoga) {
      return `<span class="top-btn top-btn--disconnected" aria-disabled="true" title="Yoga is not offered at ${gym.city}">${item.label}</span>`;
    }
    const current = item.key === active ? ' aria-current="page"' : '';
    return `<a class="top-btn" href="${item.href}"${current}>${item.label}</a>`;
  }).join('');

  // Lab 17, finding 2: before a location is chosen the right side is the WAIVER chip.
  // After that it is a plain label (Top Bar Button Idle style), not a button, so nobody
  // tries to click it. The location can still be changed from the Location page.
  const right = gym
    ? `<span class="top-btn location-tag"><span class="sr-only">Your location: </span>${gym.short}</span>`
    : '<a class="chip chip--header" href="location.html" aria-label="Waiver: choose your location to sign">WAIVER<i class="fas fa-angle-right" aria-hidden="true"></i></a>';

  // Lab 21: on a phone the links move into a full-screen menu (Lab 19 screen 2B),
  // opened by the MENU button. WAIVER is the first thing in the menu, and the chosen
  // gym shows as a label just under the header bar.
  const waiverHref = gym ? 'waiver.html' : 'location.html';
  const gymRow = gym ? `<p class="site-header__gym"><span class="sr-only">Your location: </span>${gym.short}</p>` : '';

  slot.innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="site-header__inner">
        <a class="logo" href="index.html"><i class="fas fa-mountain" aria-hidden="true"></i>MOVEMENT</a>
        <nav class="top-nav" id="site-menu" aria-label="Main">
          <a class="chip chip--card menu-waiver" href="${waiverHref}">WAIVER<i class="fas fa-angle-right" aria-hidden="true"></i></a>
          ${links}
        </nav>
        ${right}
        <button class="top-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-menu">MENU</button>
      </div>
      ${gymRow}
    </header>`;

  const header = slot.querySelector('.site-header');
  const inner = slot.querySelector('.site-header__inner');
  const menu = slot.querySelector('.top-nav');
  const button = slot.querySelector('.menu-btn');
  const setOpen = (open) => {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'CLOSE' : 'MENU';
    document.body.style.overflow = open ? 'hidden' : '';
    menu.style.top = open ? `${inner.getBoundingClientRect().bottom}px` : '';
  };
  button.addEventListener('click', () => setOpen(!header.classList.contains('is-open')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) {
      setOpen(false);
      button.focus();
    }
  });
  window.matchMedia('(max-width: 639px)').addEventListener('change', () => setOpen(false));
}

function renderFooter() {
  const slot = document.getElementById('site-footer');
  if (!slot) return;
  slot.innerHTML = `
    <footer class="site-footer">
      <div class="site-footer__inner">
        <a class="logo" href="index.html"><i class="fas fa-mountain" aria-hidden="true"></i>MOVEMENT</a>
        <nav class="site-footer__links" aria-label="Footer">
          <a href="location.html">Locations</a>
          <a href="waiver.html">Waiver</a>
          <a href="payment.html">Deals</a>
          <a href="activities.html#climbing">Activities</a>
          <a href="calendar.html">Calendar</a>
          <a href="account.html">My Account</a>
        </nav>
        <p class="site-footer__note">Student concept project, not affiliated with Movement. Gym addresses, hours and amenities come from movementgyms.com. Houston, prices and class times are sample content, photos are AI-generated, and no payment is taken.</p>
      </div>
    </footer>`;
}

/* ---------- Lab 17, finding 1: scroll-down gym information on the home page ---------- */
// Real details from each gym's page on movementgyms.com (checked November 2026).
// Houston has no real gym, so it shows only its existing blurb.
const STANDARD_HOURS = ['Monday to Friday: 6am to 11pm', 'Saturday: 8am to 8pm', 'Sunday: 8am to 6pm'];
const GYM_DETAILS = {
  centennial: {
    name: 'Movement Centennial',
    address: '9657 E County Line Rd, Centennial, CO 80112',
    phone: '(719) 387-5691',
    hours: STANDARD_HOURS,
    amenities: ['Top Rope', 'Lead Climbing', 'Bouldering', 'Yoga Studio', 'Weight Area', 'Youth Programs', 'Parking', 'Free WiFi', 'Shower', 'Locker Room', 'Kilter Board', 'Tension Board', 'Gear Rental'],
  },
  dallas: {
    name: 'Movement Design District',
    address: '141 Glass St, Dallas, TX 75207',
    phone: '(469) 941-5100',
    hours: STANDARD_HOURS,
    amenities: ['Top Rope', 'Lead Climbing', 'Youth Programs', 'Yoga Studio', 'Weight Area', 'Shower', 'Sauna', 'Parking', 'Locker Room', 'Free WiFi', 'Kilter Board', 'Gear Rental'],
  },
  denver: {
    name: 'Movement Baker',
    address: '1155 W 5th Ave, Denver, CO 80204',
    phone: '(720) 476-7800',
    hours: STANDARD_HOURS,
    amenities: ['Top Rope', 'Lead Climbing', 'Bouldering', 'Yoga Studio', 'Weight Area', 'Youth Programs', 'Parking', 'Locker Room', 'Free WiFi', 'Shower', 'Kilter Board', 'Moon Board', 'Gear Rental'],
  },
  baltimore: {
    name: 'Movement Hampden',
    address: '1700 W 41st St #440, Baltimore, MD 21211',
    phone: '(410) 759-8330',
    hours: ['Monday to Friday: 6am to 10pm', 'Saturday: 8am to 8pm', 'Sunday: 8am to 6pm'],
    amenities: ['Bouldering', 'Yoga Studio', 'Weight Area', 'Youth Programs'],
  },
  portland: {
    name: 'Movement Portland',
    address: '1405 NW 14th Ave, Portland, OR 97209',
    phone: '(503) 477-5666',
    hours: STANDARD_HOURS,
    amenities: ['Lead Climbing', 'Yoga Studio', 'Weight Area', 'Top Rope', 'Bouldering', 'Sauna', 'Locker Room', 'Free WiFi', 'Kilter Board', 'Shower', 'Youth Programs'],
  },
};

function renderGymInfo() {
  const slot = document.getElementById('gym-info');
  if (!slot) return;
  const gym = currentLocation();
  if (!gym) {
    slot.innerHTML = `
      <article class="info-block">
        <h2 class="section-heading">YOUR GYM</h2>
        <div class="info-block__body">
          <p class="lede">Choose your location to see its address, hours and amenities here.</p>
          <a class="chip chip--card" href="location.html">CHOOSE LOCATION<i class="fas fa-angle-right" aria-hidden="true"></i></a>
        </div>
      </article>`;
    return;
  }
  const info = GYM_DETAILS[gym.id];
  if (!info) {
    slot.innerHTML = `
      <article class="info-block">
        <h2 class="section-heading">${gym.short}</h2>
        <div class="info-block__body"><p class="lede">${gym.blurb}</p></div>
      </article>`;
    return;
  }
  slot.innerHTML = `
    <article class="info-block">
      <h2 class="section-heading">${gym.short}</h2>
      <div class="info-block__body">
        <p class="lede"><strong>${info.name}</strong></p>
        <dl class="info-list">
          <div><dt>Address</dt><dd>${info.address}</dd></div>
          <div><dt>Phone</dt><dd>${info.phone}</dd></div>
          <div><dt>Hours</dt><dd>${info.hours.join('<br>')}</dd></div>
          <div><dt>Amenities</dt><dd>${info.amenities.join(', ')}</dd></div>
        </dl>
        <p class="info-source">From the ${info.name} page on movementgyms.com.</p>
      </div>
    </article>`;
}

function renderChrome() {
  renderHeader();
  renderFooter();
  renderArt();
  renderGymInfo();
}

window.addEventListener('hashchange', renderHeader);
renderChrome();
