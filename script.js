const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Sections come into focus as they enter the screen.
const seen = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -40px' });
document.querySelectorAll('.reveal').forEach(el => seen.observe(el));

// Background: small leaf marks that sway beside the text column.
const canvas = document.getElementById('leaves');
const ctx = canvas.getContext('2d');
let leaves = [];
function plant() {
  const scale = devicePixelRatio || 1;
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  leaves = [];
  const side = (innerWidth - 780) / 2;
  if (side < 40) return;
  for (let x = 12; x < side; x += 24) {
    for (let y = 12; y < innerHeight; y += 24) {
      const fade = 1 - x / side;
      if (Math.random() < fade * 0.75) leaves.push([x, y, fade], [innerWidth - x, y, fade]);
    }
  }
}
function draw(t = 0) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = getComputedStyle(root).getPropertyValue('--accent');
  for (const [x, y, fade] of leaves) {
    ctx.globalAlpha = fade * 0.3;
    ctx.beginPath();
    ctx.ellipse(x, y, 5, 1.8, 0.9 + Math.sin(t / 1400 + x / 90 + y / 130) * 0.6, 0, 7);
    ctx.fill();
  }
}
let last = 0;
function sway(t) {
  if (still.matches) return draw();
  if (t - last > 40) { draw(t); last = t; }
  requestAnimationFrame(sway);
}
addEventListener('resize', () => { plant(); draw(); });
plant();
requestAnimationFrame(sway);

// Theme
const theme = document.getElementById('theme');
const label = () => { theme.textContent = root.dataset.theme === 'light' ? 'dark' : 'light'; };
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  label();
  draw();
});
label();

// The bug
const bug = document.getElementById('bug');
const caught = document.getElementById('caught');
let count = 0;
bug.addEventListener('click', () => {
  if (bug.classList.contains('squashed')) return;
  bug.classList.add('squashed');
  count += 1;
  caught.textContent = count === 1 ? '1 bug caught' : `${count} bugs caught`;
  setTimeout(() => bug.classList.remove('squashed'), 2500);
});
