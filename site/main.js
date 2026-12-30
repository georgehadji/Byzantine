// The page that sings: plays the hymn and lights each neume while it sounds.
// page-13.json has one row for each neume: seconds, printed line, then left, top, width and height in percent of the picture.
const $ = (selector) => document.querySelector(selector);
const audio = new Audio(), book = $('.page'), play = $('.play'), seek = $('#seek'), scroller = $('.scroller'), hymn = $('.hymn'), lit = $('.lit');
// Until the list comes, or without it, the hymn plays; only the light is missing.
let neumes = [];
fetch(new URL('page-13.json', import.meta.url)).then((reply) => reply.json()).then((rows) => { neumes = rows; }).catch(() => {});
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
let shown = -1;

/** Lights one neume, and on a phone brings it into view. */
function light(i) {
  if (i === shown) return;
  const line = neumes[shown]?.[1];
  shown = i;
  lit.hidden = i < 0;
  if (i < 0) return;
  const [, on, left, top, width, height] = neumes[i];
  lit.style.cssText = `left:${left}%;top:${top}%;width:${width}%;height:${height}%`;
  const x = lit.offsetLeft - scroller.scrollLeft, room = scroller.clientWidth;
  if (on !== line || x < 0 || x > room * 0.6) {
    scroller.scrollTo({ left: lit.offsetLeft - room * 0.2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
}

function show() {
  const now = audio.currentTime;
  light(neumes.findLastIndex(([from]) => from <= now + 0.02));
  seek.value = now;
}
/** The time as words, only when the reader asks: a screen reader would say every change over the music. */
const tell = () => seek.setAttribute('aria-valuetext', clock(audio.currentTime));
function follow() {
  show();
  if (!audio.paused) requestAnimationFrame(follow);
}
const start = () => audio.play().catch(() => { $('.failed').hidden = false; });

function voice(name) {
  const { currentTime, paused } = audio;
  audio.src = new URL(`audio/${name}.mp3`, import.meta.url).href;
  audio.currentTime = currentTime;
  if (!paused) start();
}
audio.preload = 'none';
voice($('[name=voice]:checked').value);

play.addEventListener('click', () => (audio.paused ? start() : audio.pause()));
audio.addEventListener('play', () => { $('.failed').hidden = true; book.classList.add('playing'); play.ariaLabel = play.dataset.pause; follow(); });
audio.addEventListener('pause', () => { book.classList.remove('playing'); play.ariaLabel = play.dataset.play; tell(); });
audio.addEventListener('ended', () => { audio.currentTime = 0; seek.value = 0; light(-1); });
seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); show(); tell(); });
seek.addEventListener('focus', tell);
for (const input of document.querySelectorAll('[name=voice]')) input.addEventListener('change', () => voice(input.value));

// Where the page is wider than its frame, the arrow keys can move it too.
new ResizeObserver(() => { scroller.tabIndex = scroller.scrollWidth > scroller.clientWidth ? 0 : -1; }).observe(scroller);

// A press on the page starts from the nearest neume.
hymn.addEventListener('click', ({ clientX, clientY }) => {
  if (!neumes.length) return;
  const { left, top, width, height } = hymn.getBoundingClientRect();
  const x = ((clientX - left) / width) * 100, y = ((clientY - top) / height) * 100;
  const away = ([, , l, t, w, h]) => Math.hypot(Math.max(l - x, 0, x - l - w), 3 * Math.max(t - y, 0, y - t - h));
  const [from] = neumes.reduce((best, neume) => (away(neume) < away(best) ? neume : best));
  audio.currentTime = from;
  show();
  start();
});
