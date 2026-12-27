const root = document.documentElement;
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Sections come into focus as they enter the screen.
const seen = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -40px' });
document.querySelectorAll('.reveal').forEach(el => seen.observe(el));

// Background: a faint grid of marks, with patches that drift through it.
const canvas = $('field');
const ctx = canvas.getContext('2d');
const marks = ['+', 'x', '=', '%'];
function size() {
  const scale = devicePixelRatio || 1;
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
function draw(t = 0) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = getComputedStyle(root).getPropertyValue('--text');
  ctx.font = '9px monospace';
  const side = (innerWidth - 740) / 2;
  if (side < 30) return;
  for (let y = 8, r = 0; y < innerHeight; y += 12, r++) {
    for (let x = 8, c = 0; x < innerWidth; x += 11, c++) {
      if (x > side && x < innerWidth - side) continue;
      const wave = Math.sin(x / 74 + y / 90 + t / 5000) + Math.sin(x / 48 - y / 61 - t / 7000);
      const patch = wave > 1.25;
      ctx.globalAlpha = patch ? 0.2 : 0.06;
      ctx.fillText(patch ? marks[(r * 7 + c * 3) % 4] : '/', x, y);
    }
  }
}
let last = -100;
function drift(t) {
  if (still.matches) return draw();
  if (t - last > 90) { draw(t); last = t; }
  requestAnimationFrame(drift);
}
addEventListener('resize', () => { size(); draw(last); });
size();
requestAnimationFrame(drift);

// Sound: a short tick on controls, off until the visitor turns it on.
let audio;
function tick() {
  if ($('sound').getAttribute('aria-pressed') !== 'true') return;
  audio ??= new AudioContext();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = 900;
  gain.gain.setValueAtTime(0.05, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.05);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.05);
}
$('sound').addEventListener('click', e => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', on);
  tick();
});

$('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  draw(last);
  tick();
});

const tabs = [...document.querySelectorAll('[role=tab]')];
function open(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  tick();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => open(tab));
  tab.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = tabs[(i + 1) % tabs.length]; // shortcut: two tabs only, use the arrow direction if a third is added
    open(next);
    next.focus();
  });
});

const email = $('email').querySelector('span');
const address = email.textContent;
$('email').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(address); email.textContent = 'Copied'; }
  catch { location.href = `mailto:${address}`; }
  setTimeout(() => { email.textContent = address; }, 1500);
  tick();
});

// Contribution map: real GitHub data. The section stays hidden if the service is down.
async function contributions() {
  const res = await fetch('https://github-contributions-api.jogruber.de/v4/akritiiguptaa?y=last');
  if (!res.ok) return;
  const { contributions: days } = await res.json();
  const offset = new Date(days[0].date).getUTCDay();
  let month = '';
  days.forEach((d, i) => {
    const cell = document.createElement('b');
    cell.dataset.l = d.level;
    cell.title = `${d.date}: ${d.count}`;
    if (d.count) cell.textContent = d.count;
    if (i === 0) cell.style.gridRow = offset + 1;
    $('days').append(cell);
    if (d.date.slice(8) === '01' && d.date.slice(0, 7) !== month) {
      month = d.date.slice(0, 7);
      const label = document.createElement('span');
      label.textContent = new Date(d.date).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
      label.style.gridColumn = Math.floor((i + offset) / 7) + 1;
      $('months').append(label);
    }
  });
  const total = days.reduce((sum, d) => sum + d.count, 0);
  $('total').textContent = `${total} contributions in the last year`;
  $('days').setAttribute('aria-label', $('total').textContent);
  $('map').hidden = false;
  const box = document.querySelector('.scroll');
  box.scrollLeft = box.scrollWidth;
}
contributions().catch(() => {});
