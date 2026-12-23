/* Small behaviour for the home page. Without this script the page shows everything, and no clock, filter or copy button. */

/* The time in Bangkok. */
const clock = document.querySelector('.clock');
if (clock) {
  const time = clock.querySelector('time');
  const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
  const tick = () => { time.textContent = format.format(new Date()); };
  tick();
  setInterval(tick, 10000);
  clock.hidden = false;
}

/* The work, all of it or by role. */
const gallery = document.querySelector('.gallery');
const filters = [...document.querySelectorAll('.filter button')];
filters.forEach(button => button.addEventListener('click', () => {
  const { role } = button.dataset;
  filters.forEach(other => other.setAttribute('aria-pressed', other === button));
  gallery.classList.toggle('some', role !== '');
  for (const work of gallery.children) work.hidden = role !== '' && work.dataset.role !== role;
}));

/* The copy button in the contact section. */
document.querySelectorAll('[data-copy]').forEach(button => {
  const label = button.textContent;
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'Copied';
    } catch { // no permission, or no https
      button.textContent = 'Copy did not work';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = label; }, 2000);
  });
});
