// The page that sings: plays the hymn and lights each neume while it sounds.
// page-13.json has one row for each neume: seconds, printed line, then left, top, width and height in percent of the picture.
const $ = (selector) => document.querySelector(selector);
const audio = new Audio(), book = $('.page'), play = $('.play'), seek = $('#seek'), scroller = $('.scroller'), hymn = $('.hymn'), lit = $('.lit'), near = $('.near'), bar = $('.bar'), more = $('.more p'), failed = $('.failed'), time = $('.time b');
// Until the list comes, or without it, the hymn plays; only the light is missing.
let neumes = [];
fetch(new URL('page-13.json', import.meta.url)).then((reply) => reply.json()).then((rows) => { neumes = rows; }).catch(() => {});
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const put = (mark, [, , left, top, width, height]) => { mark.style.cssText = `left:${left}%;top:${top}%;width:${width}%;height:${height}%`; };
// The neume that is lit, the printed line last brought into view, and until when the reader moves the page alone.
let shown = -1, reached = -1, free = 0, holding = false;

/** Lights one neume and brings it into view across the page. While the hymn plays, the window follows it down too. */
function light(i, playing) {
  if (i === shown) return;
  const was = lit.getBoundingClientRect();
  // Someone who has scrolled away from the light is left where they are.
  const watched = shown < 0 || (was.bottom > 0 && was.top < innerHeight);
  if (playing && shown >= 0 && !calm.matches) {
    const trace = lit.cloneNode();
    lit.after(trace);
    trace.animate({ opacity: [0.7, 0] }, { duration: 350, easing: 'ease-out' }).onfinish = () => trace.remove();
  }
  shown = i;
  lit.hidden = i < 0;
  if (i < 0) { reached = -1; return; }
  put(lit, neumes[i]);
  if (performance.now() < free) return;
  const behavior = calm.matches ? 'auto' : 'smooth', across = lit.offsetLeft - scroller.scrollLeft, line = neumes[i][1];
  if (across < 0 || across > scroller.clientWidth * 0.6) scroller.scrollTo({ left: lit.offsetLeft - scroller.clientWidth * 0.2, behavior });
  if (!playing || !watched || line === reached) return;
  reached = line;
  // Only on a phone does the bar stand over the neumes.
  const is = lit.getBoundingClientRect(), ceiling = getComputedStyle(scroller).order === '0' ? bar.offsetHeight : 0;
  // The words stand under the neumes, so a line needs about twice the height of its light.
  if (is.top < ceiling || is.bottom + is.height > innerHeight) scrollBy({ top: is.top - ceiling - 16, behavior });
}

/** Shows a time: the place where the hymn is, or the one under the finger that holds the slider. */
function show(now, playing) {
  light(neumes.findLastIndex(([from]) => from <= now + 0.02), playing);
  if (!holding) seek.value = now;
  if (time.textContent !== clock(now)) time.textContent = clock(now);
}
/** The time as words, only when the reader asks: a screen reader would say every change over the music. */
const tell = () => seek.setAttribute('aria-valuetext', clock(seek.value));
function follow() {
  if (audio.paused) return;
  if (!holding) show(audio.currentTime, true);
  requestAnimationFrame(follow);
}
const start = () => audio.play().catch((error) => { if (error.name !== 'AbortError') failed.hidden = false; });

function voice(name) {
  const { currentTime, paused } = audio;
  audio.src = new URL(`audio/${name}.mp3`, import.meta.url).href;
  audio.currentTime = currentTime;
  if (!paused) start();
}
audio.preload = 'none';
voice($('[name=voice]:checked').value);

play.addEventListener('click', () => { free = 0; if (audio.paused) start(); else audio.pause(); });
const wait = () => book.classList.toggle('waiting', !audio.paused && audio.readyState < 3);
for (const name of ['play', 'waiting', 'playing', 'pause']) audio.addEventListener(name, wait);
let rest;
audio.addEventListener('play', () => {
  clearTimeout(rest);
  failed.hidden = more.hidden = true;
  book.classList.remove('done');
  book.classList.add('playing', 'begun', 'kept');
  play.ariaLabel = play.dataset.pause;
  float();
  follow();
});
audio.addEventListener('pause', () => {
  book.classList.remove('playing');
  play.ariaLabel = play.dataset.play;
  tell();
  // Away from the page the bar stays a little, for a second thought, and longer for someone who is on it with the keyboard.
  const leave = () => { if (bar.querySelector(':focus-visible')) rest = setTimeout(leave, 4000); else { book.classList.remove('kept'); float(); } };
  rest = setTimeout(leave, 4000);
});
audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  show(0);
  light(-1);
  more.hidden = false;
  book.classList.remove('begun');
  book.classList.add('done');
});

// The slider stays under the finger, and the hymn goes there when it is let go.
const hold = () => { holding = audio.muted = true; };
const drop = () => {
  if (!holding) return;
  audio.currentTime = Number(seek.value);
  holding = audio.muted = false;
  free = 0;
  tell();
};
seek.addEventListener('pointerdown', hold);
seek.addEventListener('input', () => { hold(); show(Number(seek.value)); tell(); });
for (const name of ['change', 'pointerup', 'pointercancel']) seek.addEventListener(name, drop);
seek.addEventListener('focus', tell);
for (const input of document.querySelectorAll('[name=voice]')) input.addEventListener('change', () => voice(input.value));

// While a reader moves the page, and for three seconds after, it does not move by itself.
const leaveAlone = () => { free = performance.now() + 3000; };
addEventListener('touchmove', ({ target }) => { if (target !== seek) free = Infinity; }, { passive: true });
for (const name of ['touchend', 'touchcancel']) addEventListener(name, () => { if (free === Infinity) leaveAlone(); });
addEventListener('wheel', leaveAlone, { passive: true });
scroller.addEventListener('keydown', leaveAlone);

// Past the end of the page that sings, the bar stays on the screen for as long as there is something to pause.
let room = 0;
function float() {
  if (!book.classList.contains('away')) book.style.setProperty('--bar', `${room = bar.offsetHeight}px`);
  book.classList.toggle('away', book.classList.contains('kept') && book.getBoundingClientRect().bottom - 36 < room);
}
for (const name of ['scroll', 'resize']) addEventListener(name, float, { passive: true });

// Where the page is wider than its frame, the arrow keys can move it too.
new ResizeObserver(() => { scroller.tabIndex = scroller.scrollWidth > scroller.clientWidth ? 0 : -1; }).observe(scroller);

// A press on the page starts from the nearest neume, which answers as soon as it is touched or pointed at.
function nearest({ clientX, clientY }) {
  const { left, top, width, height } = hymn.getBoundingClientRect();
  const x = ((clientX - left) / width) * 100, y = ((clientY - top) / height) * 100;
  const away = ([, , l, t, w, h]) => Math.hypot(Math.max(l - x, 0, x - l - w), 3 * Math.max(t - y, 0, y - t - h));
  return neumes.reduce((best, neume) => (away(neume) < away(best) ? neume : best));
}
const point = (event) => { if (neumes.length) { put(near, nearest(event)); near.hidden = false; } };
hymn.addEventListener('pointerdown', point);
hymn.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') point(event); });
for (const name of ['pointerleave', 'pointercancel']) hymn.addEventListener(name, () => { near.hidden = true; });
hymn.addEventListener('click', (event) => {
  if (!neumes.length) return;
  free = 0;
  audio.currentTime = nearest(event)[0];
  show(audio.currentTime);
  start();
});

// The name of the hymn, for the lock screen and the keys of a headset.
if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: book.dataset.hymn, artist: $('h1 span').textContent });

// After the download is pressed, the next step stands where the eyes are.
$('.cover .button').addEventListener('click', () => { const [needs, next] = $('.needs').children; needs.hidden = true; next.hidden = false; });

// The menu of a phone lies over the page: a choice, a press outside it or Escape closes it.
const menu = $('.menu');
menu.querySelector('nav').addEventListener('click', () => { menu.open = false; });
addEventListener('pointerdown', ({ target }) => { if (!menu.contains(target)) menu.open = false; });
addEventListener('keydown', ({ key }) => { if (key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
