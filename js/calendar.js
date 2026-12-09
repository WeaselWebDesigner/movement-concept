/* Calendar page: the next seven days of classes at the chosen gym, filtered by activity. */

// Indexed by Date.getDay(), Sunday first.
const WEEK = [
  [['10:00 AM', 'Gentle Flow Yoga', 'yoga'], ['12:00 PM', 'Intro to Bouldering', 'climbing']],
  [['7:00 AM', 'Morning Strength', 'fitness'], ['6:00 PM', 'Intro to Ropes', 'climbing'], ['7:30 PM', 'Recovery Yoga', 'yoga']],
  [['6:30 AM', 'Sunrise Yoga', 'yoga'], ['5:30 PM', 'Total Body Conditioning', 'fitness']],
  [['12:00 PM', 'Lunchtime Core', 'fitness'], ['6:00 PM', 'Intro to Bouldering', 'climbing']],
  [['7:00 AM', 'Morning Strength', 'fitness'], ['6:30 PM', 'Technique Clinic', 'climbing'], ['7:30 PM', 'Power Yoga', 'yoga']],
  [['5:30 PM', 'Friday Night Climb Social', 'climbing']],
  [['9:00 AM', 'Weekend Strength', 'fitness'], ['11:00 AM', 'Intro to Ropes', 'climbing'], ['1:00 PM', 'All Levels Yoga', 'yoga']],
];

const LABELS = { all: 'ALL', climbing: 'CLIMBING', yoga: 'YOGA', fitness: 'FITNESS' };
const NAMES = { climbing: 'Climbing', yoga: 'Yoga', fitness: 'Fitness' };

const gym = currentLocation();

function renderFilter(active, types) {
  const filter = document.getElementById('filter');
  filter.innerHTML = types
    .map((type) => `<button class="chip chip--card" type="button" data-type="${type}" aria-pressed="${type === active}">${LABELS[type]}</button>`)
    .join('');
}

function renderDays(active) {
  const today = new Date();
  const days = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const classes = WEEK[date.getDay()].filter(([, , type]) => {
      if (type === 'yoga' && gym.noYoga) return false;
      return active === 'all' || type === active;
    });
    if (!classes.length) continue;
    const dayName = offset === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'long' });
    const dayDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    days.push(`
      <section class="day">
        <h2 class="day__title">${dayName}, ${dayDate}</h2>
        <table class="table">
          <thead><tr><th scope="col">Time</th><th scope="col">Class</th><th scope="col">Activity</th></tr></thead>
          <tbody>
            ${classes.map(([time, name, type]) => `<tr><td>${time}</td><td class="is-regular">${name}</td><td class="is-regular">${NAMES[type]}</td></tr>`).join('')}
          </tbody>
        </table>
      </section>`);
  }
  document.getElementById('days').innerHTML = days.join('');
}

function init() {
  if (!gym) {
    document.getElementById('no-location').hidden = false;
    return;
  }
  document.getElementById('calendar').hidden = false;
  document.getElementById('calendar-title').textContent = `This Week in ${gym.city}`;

  const types = gym.noYoga ? ['all', 'climbing', 'fitness'] : ['all', 'climbing', 'yoga', 'fitness'];
  const requested = new URLSearchParams(location.search).get('type');
  let active = types.includes(requested) ? requested : 'all';

  renderFilter(active, types);
  renderDays(active);

  document.getElementById('filter').addEventListener('click', (event) => {
    const button = event.target.closest('[data-type]');
    if (!button) return;
    active = button.dataset.type;
    renderFilter(active, types);
    renderDays(active);
    document.querySelector(`[data-type="${active}"]`).focus();
  });
}

init();
