/* Location page: search the gym list, save the choice, and update the image, header and cards. */

const searchInput = document.getElementById('gym-search');
const list = document.getElementById('gym-list');
const art = document.getElementById('gym-art');
const caption = document.getElementById('gym-caption');
const cards = document.getElementById('next-cards');
const needLocation = document.getElementById('need-location');

function renderList() {
  const query = searchInput.value.trim().toLowerCase();
  const selected = currentLocation();
  const matches = LOCATIONS.filter((gym) => gym.short.toLowerCase().includes(query));

  list.textContent = '';
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'locator__empty';
    empty.textContent = `No gyms match "${searchInput.value.trim()}". Try a city or state.`;
    list.append(empty);
    return;
  }

  matches.forEach((gym) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'locator__option';
    option.textContent = gym.short;
    option.dataset.gym = gym.id;
    option.setAttribute('aria-pressed', String(Boolean(selected && selected.id === gym.id)));
    option.addEventListener('click', () => chooseGym(gym.id));
    list.append(option);
  });
}

function renderView() {
  const gym = currentLocation();
  art.dataset.art = gym ? gym.id : 'welcome';
  renderArt(art.parentElement);
  caption.innerHTML = gym
    ? `<strong>${gym.short}</strong>${gym.blurb}`
    : '<strong>Find your gym</strong>Pick a location to see its waiver and deals.';
}

function renderCards() {
  const gym = currentLocation();
  const waiverTitle = gym ? `SIGN ${gym.city.toUpperCase()} WAIVER` : 'SIGN YOUR WAIVER';
  const signed = hasSignedWaiver(gym);

  cards.innerHTML = `
    <a class="card" href="payment.html?deal=trial" data-needs-location>
      <h2 class="card__title">7 Days for $59</h2>
      <p class="card__text">Check out our trial deal for new members.</p>
    </a>
    <a class="card" href="payment.html?deal=student" data-needs-location>
      <h2 class="card__title">Student Discount</h2>
      <p class="card__text">Check out our available student discounts for your area.</p>
    </a>
    <a class="card card--statement" href="waiver.html" data-needs-location>
      <h2 class="card__title">${signed ? 'WAIVER SIGNED' : waiverTitle}</h2>
      ${signed ? `<p class="card__text">You are ready to climb at ${gym.city}.</p>` : ''}
    </a>`;

  cards.querySelectorAll('[data-needs-location]').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (currentLocation()) return;
      event.preventDefault();
      needLocation.hidden = false;
      searchInput.focus();
    });
  });
}

function chooseGym(id) {
  writeState({ location: id });
  needLocation.hidden = true;
  renderHeader();
  renderList();
  renderView();
  renderCards();
  const pressed = list.querySelector(`[data-gym="${id}"]`);
  if (pressed) pressed.focus();
}

searchInput.addEventListener('input', renderList);
renderList();
renderView();
renderCards();
