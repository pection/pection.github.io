/*
 * The two moving parts of the GeoFACT page: the line that leans by a model's bias score,
 * and the country names that trade places. The leaning itself is in geobias.css.
 */
import { $, $$, calm, whenSeen } from 'paper';

const bar = $('.top'), hero = $('#hero');

/* The bar has no background of its own while the page is at the very top. */
const clear = () => bar.classList.toggle('clear', scrollY < 8);
addEventListener('scroll', clear, { passive: true });
clear();

$('#models').disabled = false;
$('#models').addEventListener('change', ({ target }) => {
  hero.style.setProperty('--lean', target.value);
  const reading = document.createElement('p');
  reading.append(Object.assign(document.createElement('strong'), { textContent: target.value }), ' ',
    Object.assign(document.createElement('span'), { textContent: `points of bias for ${target.dataset.name}. ${target.dataset.about}` }));
  $('#readings').replaceChildren(reading);
});

/* Swap the names: each one travels to its new place from where the other one stands now. */
const names = $$('.names mark');
function trade() {
  if (calm.matches) return;
  const [a, b] = names.map(name => name.getBoundingClientRect()), ease = { duration: 900, easing: 'cubic-bezier(.5, 0, .1, 1)' };
  names[0].animate({ translate: [`${b.left - a.left}px ${b.top - a.top}px`, '0 0'] }, ease);
  names[1].animate({ translate: [`${a.left - b.left}px ${a.top - b.top}px`, '0 0'] }, ease);
}
const feelings = $$('.tone mark');
const feel = () => { if (!calm.matches) feelings.forEach((word, i) => word.animate({ opacity: [0, 1], scale: [.7, 1] }, { duration: 420, delay: i * 160, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' })); };
$$('[name="case"]').forEach((input, i) => input.addEventListener('change', () => (i ? feel : trade)()));
whenSeen($('.names .pair'), trade, .7);
