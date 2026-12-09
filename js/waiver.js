/* Waiver page: validate and sign. Only the signed date is saved, never the name, email or birth date. */

const gym = currentLocation();
const $ = (id) => document.getElementById(id);

function ageOn(birthDate, today = new Date()) {
  let age = today.getFullYear() - birthDate.getFullYear();
  const beforeBirthday =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

function parseBirthDate() {
  const value = $('birth-date').value;
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function updateGuardianField() {
  const birth = parseBirthDate();
  $('guardian-field').hidden = !(birth && ageOn(birth) < 18);
}

function setError(id, message) {
  const input = $(id);
  $(`${id}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  return !message;
}

function validate() {
  const name = $('full-name').value.trim();
  const email = $('email').value.trim();
  const birth = parseBirthDate();
  const signature = $('signature').value.trim();

  const results = [
    setError('full-name', name ? '' : 'Enter your full name.'),
    setError('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter an email like name@example.com.'),
    setError('birth-date', !birth ? 'Enter your date of birth.' : birth > new Date() ? 'Your date of birth must be in the past.' : ''),
    setError('guardian', $('guardian-field').hidden || $('guardian').value.trim() ? '' : 'A parent or guardian must be named for anyone under 18.'),
    setError('signature', !signature ? 'Type your full name to sign.' : signature.toLowerCase() !== name.toLowerCase() ? 'Your signature must match your full name.' : ''),
    setError('agree', $('agree').checked ? '' : 'Check the box to agree to the waiver.'),
  ];
  return results.every(Boolean);
}

function showSigned(justSigned) {
  const { waivers = {}, order } = readState();
  $('waiver-form').hidden = true;
  $('signed-title').textContent = `${gym.city} Waiver Signed`;
  $('signed-text').textContent = justSigned
    ? `You signed on ${waivers[gym.id]}. Tell the front desk your name when you arrive and head straight in.`
    : `You already signed this waiver on ${waivers[gym.id]}. There is nothing else to do.`;

  const next = order
    ? { href: 'account.html', label: 'MY ACCOUNT' }
    : { href: 'payment.html', label: `SEE ${gym.city.toUpperCase()} DEALS` };
  $('signed-actions').innerHTML = `<a class="chip chip--card" href="${next.href}">${next.label}<i class="fas fa-angle-right" aria-hidden="true"></i></a>`;

  const signed = $('signed');
  signed.hidden = false;
  if (justSigned) {
    signed.focus();
    signed.scrollIntoView();
  }
}

/* Lab 21: on phones (up to 639px) the form shows one step at a time, as in Lab 19 screen 3B:
   1 read the waiver, 2 full name, 3 email and date of birth, 4 sign. Wider screens show it all. */
const STEP_OF = { 'full-name': 2, email: 3, 'birth-date': 3, guardian: 3, signature: 4, agree: 4 };
const wizard = { active: () => false, show: () => {} };

function setUpWizard() {
  const form = $('waiver-form');
  const nav = form.querySelector('.wizard-nav');
  const sign = $('sign-button');
  const next = $('wizard-next');
  const back = $('wizard-back');
  const phone = window.matchMedia('(max-width: 639px)');
  let step = 1;

  const show = (n) => {
    step = n;
    form.querySelectorAll('[data-step]').forEach((el) => el.classList.toggle('is-current', Number(el.dataset.step) === n));
    form.querySelectorAll('.wizard-bars span').forEach((bar, i) => bar.classList.toggle('is-done', i < n));
    $('wizard-step-label').textContent = `STEP ${n} OF 4`;
    back.hidden = n === 1;
    next.hidden = n === 4;
    sign.hidden = phone.matches && n !== 4;
    if (phone.matches && n === 4) nav.appendChild(sign);
    else form.appendChild(sign);
  };

  // Check only the fields up to this step, and don't show errors for later steps yet.
  const stepIsValid = (n) => {
    validate();
    let ok = true;
    Object.entries(STEP_OF).forEach(([id, s]) => {
      if (s > n) setError(id, '');
      else if (s === n && $(id).getAttribute('aria-invalid')) ok = false;
    });
    return ok;
  };

  next.addEventListener('click', () => {
    if (!stepIsValid(step)) {
      const firstError = form.querySelector('[aria-invalid="true"]');
      if (firstError) firstError.focus();
      return;
    }
    show(step + 1);
    form.scrollIntoView();
    const first = form.querySelector('.wizard-q.is-current');
    if (first) { first.tabIndex = -1; first.focus(); }
  });
  back.addEventListener('click', () => { show(step - 1); form.scrollIntoView(); });

  const setMode = () => {
    form.classList.toggle('is-wizard', phone.matches);
    show(step);
  };
  phone.addEventListener('change', setMode);
  setMode();
  wizard.active = () => phone.matches;
  wizard.show = show;
}

function init() {
  if (!gym) {
    $('no-location').hidden = false;
    return;
  }
  $('waiver').hidden = false;
  $('waiver-title').textContent = `Sign ${gym.city} Waiver`;
  $('sign-button').innerHTML = 'SIGN WAIVER<i class="fas fa-angle-right" aria-hidden="true"></i>';

  if (hasSignedWaiver(gym)) {
    showSigned(false);
    return;
  }

  // Clear a field's error as soon as the visitor changes that field.
  ['full-name', 'email', 'birth-date', 'guardian', 'signature', 'agree'].forEach((id) => {
    const clear = () => setError(id, '');
    $(id).addEventListener('input', clear);
    $(id).addEventListener('change', clear);
  });

  $('birth-date').addEventListener('change', updateGuardianField);
  setUpWizard();
  $('waiver-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validate()) {
      const firstError = document.querySelector('[aria-invalid="true"]');
      if (wizard.active() && firstError) wizard.show(STEP_OF[firstError.id]);
      if (firstError) firstError.focus();
      return;
    }
    const { waivers = {} } = readState();
    const signedOn = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    writeState({ waivers: { ...waivers, [gym.id]: signedOn } });
    showSigned(true);
  });
}

init();
