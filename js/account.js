/* Account page (Lab 22). Everything here is invented or kept in this browser only.
   No passwords, no card numbers, and nothing is sent anywhere. */

const $ = (id) => document.getElementById(id);

// Invented demo data
const DEMO_CLASSES = [
  { id: 'ropes', name: 'Intro to Ropes', when: 'Saturday, 11:00 AM' },
  { id: 'power-yoga', name: 'Power Yoga', when: 'Thursday, 7:30 PM' },
  { id: 'strength', name: 'Morning Strength', when: 'Monday, 7:00 AM' },
];
const DEMO_PAYMENTS = [{ item: 'Day Pass', date: 'October 12, 2026', total: 2500 }];
const DEFAULT_SETTINGS = { remindText: true, remindEmail: false, remindClass: true };

function account() {
  const { account: a = {} } = readState();
  return {
    signedOut: Boolean(a.signedOut),
    removedClasses: a.removedClasses || [],
    settings: { ...DEFAULT_SETTINGS, ...(a.settings || {}) },
  };
}

function saveAccount(changes) {
  writeState({ account: { ...account(), ...changes } });
}

function row(main, detail, action = '') {
  return `<li class="row"><div><p class="row__main">${main}</p><p>${detail}</p></div>${action}</li>`;
}

function checkRow(icon, label, detail, action) {
  const button = action ? `<a class="chip chip--card" href="${action.href}">${action.label}<i class="fas fa-angle-right" aria-hidden="true"></i></a>` : '';
  return `<li><div><p class="checklist__label"><i class="fas ${icon}" aria-hidden="true"></i>${label}</p><p>${detail}</p></div>${button}</li>`;
}

function renderMembership() {
  const gym = currentLocation();
  const { order, waivers = {} } = readState();
  const paid = order && gym && order.gymId === gym.id ? order : null;
  const rows = [
    gym
      ? checkRow('fa-check', 'Home gym', gym.short, { href: 'location.html', label: 'CHANGE' })
      : checkRow('fa-angle-right', 'Home gym', 'You have not chosen a gym yet.', { href: 'location.html', label: 'CHOOSE LOCATION' }),
  ];
  if (gym) {
    rows.push(waivers[gym.id]
      ? checkRow('fa-check', 'Waiver', `Signed on ${waivers[gym.id]}.`)
      : checkRow('fa-angle-right', 'Waiver', `Not signed for ${gym.city} yet.`, { href: 'waiver.html', label: 'SIGN WAIVER' }));
    rows.push(paid
      ? checkRow('fa-check', paid.item, `Starts ${paid.startDate}.`)
      : checkRow('fa-angle-right', 'Membership', `No ${gym.city} membership yet.`, { href: 'payment.html', label: 'SEE DEALS' }));
  }
  $('checklist').innerHTML = rows.join('');
  $('home-gym').textContent = gym ? gym.short : 'Not chosen yet';
}

function renderClasses() {
  const { removedClasses } = account();
  const list = DEMO_CLASSES.filter((c) => !removedClasses.includes(c.id));
  $('saved-classes').innerHTML = list
    .map((c) => row(c.name, c.when, `<button class="btn-plain" type="button" data-remove="${c.id}" aria-label="Remove ${c.name}">REMOVE</button>`))
    .join('');
  $('saved-empty').hidden = list.length > 0;
}

function renderPayments() {
  const { order } = readState();
  const payments = [...DEMO_PAYMENTS];
  if (order) payments.unshift({ item: order.item, date: order.startDate, total: order.total });
  $('payments').innerHTML = payments.map((p) => row(`${p.item} <span class="row__amount">${money(p.total)}</span>`, p.date)).join('');
}

function renderWaivers() {
  const { waivers = {} } = readState();
  const signed = Object.entries(waivers).map(([id, date]) => {
    const gym = LOCATIONS.find((g) => g.id === id);
    return row(gym ? gym.short : id, `Signed on ${date}`);
  });
  $('waivers').innerHTML = signed.length
    ? signed.join('')
    : `<li class="row"><div><p class="row__main">No waivers signed yet</p><p>Sign one before your first visit.</p></div><a class="chip chip--card" href="waiver.html">SIGN WAIVER<i class="fas fa-angle-right" aria-hidden="true"></i></a></li>`;
}

function renderSettings() {
  const { settings } = account();
  document.querySelectorAll('[data-setting]').forEach((box) => { box.checked = Boolean(settings[box.dataset.setting]); });
}

function render() {
  const { signedOut } = account();
  $('signed-out').hidden = !signedOut;
  $('account').hidden = signedOut;
  if (signedOut) return;
  renderMembership();
  renderClasses();
  renderPayments();
  renderWaivers();
  renderSettings();
}

$('saved-classes').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  saveAccount({ removedClasses: [...account().removedClasses, button.dataset.remove] });
  renderClasses();
  const next = $('saved-classes').querySelector('[data-remove]');
  (next || $('saved-empty')).focus?.();
});

document.querySelectorAll('[data-setting]').forEach((box) => {
  box.addEventListener('change', () => {
    saveAccount({ settings: { ...account().settings, [box.dataset.setting]: box.checked } });
    $('settings-status').textContent = 'Saved on this device only.';
  });
});

$('sign-out').addEventListener('click', () => {
  saveAccount({ signedOut: true });
  render();
  $('signed-out-title').tabIndex = -1;
  $('signed-out-title').focus();
});

$('sign-in').addEventListener('click', () => {
  saveAccount({ signedOut: false });
  render();
  $('account-title').tabIndex = -1;
  $('account-title').focus();
});

$('reset').addEventListener('click', () => {
  clearState();
  renderHeader();
  render();
});

render();
