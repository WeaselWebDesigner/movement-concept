/* Payment page: open a deal, choose it, set quantity and date, apply a promo code, pay. */

const DEALS = [
  {
    id: 'trial',
    title: 'Try Movement for 7 Days',
    item: 'Trial Membership',
    qtyLabel: 'Trial Member',
    price: 5900,
    priceText: '$59.00 for 7 days',
    includes: ['Unlimited climbing, yoga and fitness', 'Free gear rental', 'One intro climbing class'],
  },
  {
    id: 'student',
    title: 'Student Discounts',
    item: 'Student Monthly Membership',
    qtyLabel: 'Student Member',
    price: 8900,
    priceText: '$89.00 a month',
    includes: ['Unlimited climbing, yoga and fitness', 'No joining fee', 'Use code STUDENT15 for 15% off, and bring your student ID'],
  },
  {
    id: 'annual',
    title: 'Annual Membership Deals',
    item: 'Annual Membership',
    qtyLabel: 'Annual Member',
    price: 89900,
    priceText: '$899.00 for the year',
    includes: ['Unlimited climbing, yoga and fitness', 'Two guest passes each month', 'Paid once, with no monthly billing'],
  },
];

const PROMOS = { STUDENT15: { percent: 15, deal: 'student' } };
const MAX_QTY = 6;

const gym = currentLocation();
const params = new URLSearchParams(location.search);
const order = {
  dealId: DEALS.some((deal) => deal.id === params.get('deal')) ? params.get('deal') : 'trial',
  qty: 1,
  promo: null,
};
let openDealId = params.get('deal') ? order.dealId : null;

const $ = (id) => document.getElementById(id);
const activeDeal = () => DEALS.find((deal) => deal.id === order.dealId);

function discountCents() {
  if (!order.promo) return 0;
  return Math.round((activeDeal().price * order.qty * PROMOS[order.promo].percent) / 100);
}

function showPromoMessage(text, kind) {
  const box = $('promo-message');
  box.textContent = text;
  box.className = `notice notice--${kind}`;
  box.hidden = false;
}

function hidePromoMessage() {
  $('promo-message').hidden = true;
}

function renderDeals() {
  $('deals').innerHTML = DEALS.map((deal) => {
    const isOpen = openDealId === deal.id;
    const isChosen = order.dealId === deal.id;
    return `
      <article class="deal${isChosen ? ' deal--selected' : ''}">
        <h2 class="deal__title">${deal.title}</h2>
        <button class="deal__toggle" type="button" data-toggle="${deal.id}" aria-expanded="${isOpen}" aria-controls="panel-${deal.id}">
          What’s Included<i class="fas fa-angle-down" aria-hidden="true"></i>
        </button>
        <div class="deal__panel" id="panel-${deal.id}"${isOpen ? '' : ' hidden'}>
          <p class="deal__price">${deal.priceText}</p>
          <ul class="deal__list">
            ${deal.includes.map((line) => `<li><i class="fas fa-angle-right" aria-hidden="true"></i><span>${line}</span></li>`).join('')}
          </ul>
          <button class="chip chip--card" type="button" data-choose="${deal.id}" aria-pressed="${isChosen}">
            ${isChosen ? 'SELECTED' : 'CHOOSE THIS DEAL'}<i class="fas fa-angle-right" aria-hidden="true"></i>
          </button>
        </div>
      </article>`;
  }).join('');
}

function renderOrder() {
  const deal = activeDeal();
  const subtotal = deal.price * order.qty;
  const discount = discountCents();
  const rows = [
    `<tr><td>${deal.item}</td><td>${order.qty} @ ${money(deal.price)}</td><td>${money(subtotal)}</td></tr>`,
  ];
  if (discount) {
    rows.push(`<tr><td>Promo ${order.promo}</td><td>${PROMOS[order.promo].percent}% off</td><td>-${money(discount)}</td></tr>`);
  }
  rows.push(`<tr><td>Total due</td><td></td><td>${money(subtotal - discount)}</td></tr>`);
  $('order-rows').innerHTML = rows.join('');

  $('qty-label').textContent = deal.qtyLabel;
  $('qty-value').textContent = order.qty;
  $('qty-minus').disabled = order.qty <= 1;
  $('qty-plus').disabled = order.qty >= MAX_QTY;
}

function renderDates() {
  const select = $('start-date');
  const today = new Date();
  for (let offset = 0; offset < 14; offset += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const option = document.createElement('option');
    option.textContent = day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    select.append(option);
  }
}

function applyPromo() {
  const code = $('promo-code').value.trim().toUpperCase();
  if (!code) {
    showPromoMessage('Enter a promo code first.', 'error');
    return;
  }
  const promo = PROMOS[code];
  if (!promo) {
    order.promo = null;
    renderOrder();
    showPromoMessage(`We don't recognize ${code}. Check the code and try again.`, 'error');
    return;
  }
  if (promo.deal !== order.dealId) {
    showPromoMessage(`${code} only works with the student deal. Choose it above, then apply the code.`, 'error');
    return;
  }
  order.promo = code;
  renderOrder();
  showPromoMessage(`${code} applied. You save ${money(discountCents())}.`, 'ok');
}

function pay(event) {
  event.preventDefault();
  const deal = activeDeal();
  const total = deal.price * order.qty - discountCents();
  const startDate = $('start-date').value;
  writeState({
    order: { dealId: deal.id, item: deal.item, qty: order.qty, total, startDate, gymId: gym.id },
  });

  $('checkout').hidden = true;
  $('paid-title').textContent = `You’re in, ${gym.city}!`;
  $('paid-text').textContent = 'Your membership is ready. Show this at the front desk when you arrive.';
  $('paid-summary').innerHTML = `
    <div><dt>Membership</dt><dd>${deal.item}</dd></div>
    <div><dt>Starts</dt><dd>${startDate}</dd></div>
    <div><dt>Paid</dt><dd>${money(total)}</dd></div>`;

  const nextStep = hasSignedWaiver(gym)
    ? { href: 'account.html', label: 'MY ACCOUNT' }
    : { href: 'waiver.html', label: `SIGN ${gym.city.toUpperCase()} WAIVER` };
  $('paid-actions').innerHTML = `<a class="chip chip--card" href="${nextStep.href}">${nextStep.label}<i class="fas fa-angle-right" aria-hidden="true"></i></a>`;

  const paid = $('paid');
  paid.hidden = false;
  paid.focus();
  paid.scrollIntoView();
}

function init() {
  if (!gym) {
    $('no-location').hidden = false;
    return;
  }
  $('shop').hidden = false;
  $('pay-title').textContent = `Payment - ${gym.short.replace(/^(.)(.*),/, (m, a, b) => a + b.toLowerCase() + ',')}`;

  $('deals').addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle]');
    const choose = event.target.closest('[data-choose]');
    if (toggle) {
      openDealId = openDealId === toggle.dataset.toggle ? null : toggle.dataset.toggle;
      renderDeals();
      document.querySelector(`[data-toggle="${toggle.dataset.toggle}"]`).focus();
    }
    if (choose) {
      order.dealId = choose.dataset.choose;
      if (order.promo && PROMOS[order.promo].deal !== order.dealId) {
        order.promo = null;
        $('promo-code').value = '';
      }
      hidePromoMessage();
      renderDeals();
      renderOrder();
      document.querySelector(`[data-choose="${choose.dataset.choose}"]`).focus();
    }
  });

  const changeQty = (delta) => {
    order.qty = Math.min(MAX_QTY, Math.max(1, order.qty + delta));
    renderOrder();
    if (order.promo) showPromoMessage(`${order.promo} applied. You save ${money(discountCents())}.`, 'ok');
  };
  $('qty-minus').addEventListener('click', () => changeQty(-1));
  $('qty-plus').addEventListener('click', () => changeQty(1));
  $('promo-apply').addEventListener('click', applyPromo);
  $('promo-code').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applyPromo();
    }
  });
  $('checkout').addEventListener('submit', pay);

  renderDates();
  renderDeals();
  renderOrder();
}

init();
