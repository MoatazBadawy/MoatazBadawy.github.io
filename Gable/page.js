// Shows the light behind the # of the link: a street of its city at night, the windows that are lit, and the words.
import { cities, pictures, texts, windows } from './game.js';
import { read } from './light.js';
import { pageTexts } from './texts.js';

/** What the game opens. See the manifest of the Android app. */
const PAGE = 'moatazbadawy.github.io/Gable/';
const GAME = 'com.algazale.gablecity';

/** Behind the code, when a phone has looked for the game and found none. */
const NO_GAME = '!';

/** When the first window goes on, and how long it takes until all of them shine, in milliseconds, as in the game. */
const WAY_IN = 700;
const TO_LIGHT = 1700;

/** For somebody who comes without a light: a house, in the first city. */
const NOBODYS = { city: 0, picture: 2 };

const byId = (id) => document.getElementById(id);

/** That of the reader, if the game speaks it. What a friend has written themselves stays as they have written it. */
const language =
  (navigator.languages || [navigator.language])
    .map((tag) => tag.toLowerCase().split('-')[0])
    .find((tag) => Object.keys(texts).includes(tag)) || 'en';
const say = Object.assign({}, texts[language], pageTexts[language]);

function show() {
  const found = read(location.hash);
  const light = found && found.light;
  const isKnown =
    light && cities[light.city] && (light.windows || pictures[light.picture]) && (light.words || say.wishes[light.wish]);
  if (isKnown) {
    const isOwn = light.words !== undefined;
    tell(say.forYou, isOwn ? light.words : say.wishes[light.wish], isOwn ? sizeOf(light.words) : '', say.leftOn);
    document.title = `✨ ${say.forYou} · ${say.name}`;
    draw(light, light.windows ? say.ownPicture : say.pictures[light.picture]);
  } else if (found) {
    // The page is as new as the newest game, so a light that it doesn't know comes from a page that is too old.
    tell(say.name, found.why === 'broken' ? say.broken : say.newer, 'why', '');
    draw({ city: (light && cities[light.city] && light.city) || 0, windows: [] }, '');
  } else {
    tell(say.name, say.aboutGame, 'why', '');
    draw(NOBODYS, say.pictures[NOBODYS.picture]);
  }
  offerGame(isKnown);
}

/** Anybody can write anything into a link. It is only ever shown as text. */
function tell(title, words, kind, below) {
  document.title = say.name;
  byId('title').textContent = title;
  byId('words').textContent = words;
  byId('words').className = kind;
  byId('below').textContent = below;
}

/** As in the game: the more it is, the smaller. */
function sizeOf(words) {
  return words.length <= 24 ? 'own' : words.length <= 60 ? 'own long' : 'own longest';
}

function draw(light, seen) {
  const city = cities[light.city];
  for (const place of ['top', 'low', 'far', 'quay', 'water', 'gleam'])
    document.documentElement.style.setProperty(`--${place}`, city[place]);
  document.querySelector('meta[name=theme-color]').content = city.top;

  const sky = document.querySelector('.sky');
  const street = byId('street');
  sky.classList.remove('there', 'on');
  // A dark street has nothing to say to somebody who can't see it.
  street.setAttribute('aria-label', seen);
  street.setAttribute('aria-hidden', String(!seen));
  const lit = light.windows || pictures[light.picture];
  byId('lights').textContent = '';
  byId('lights').append(...lit.map((window, i) => lightIn(windows[window], (i / lit.length) * 0.8 * TO_LIGHT)));

  const houses = new Image();
  houses.src = `streets/${city.name}.webp`;
  const pictureIsThere = houses.decode().catch(() => {});
  const farIsThere = import(`./streets/${city.name}.js`).catch(() => ({ default: '' }));
  Promise.all([pictureIsThere, farIsThere]).then(([, far]) => {
    byId('far').setAttribute('d', far.default);
    byId('houses').setAttribute('href', houses.src);
    sky.classList.add('there');
    setTimeout(() => sky.classList.add('on'), WAY_IN);
  });
}

/** A lit window. Its light shines a little into the dark, and it goes on after [delay] milliseconds. */
function lightIn([x, y, width, height], delay) {
  const light = shape('g', { class: 'light' });
  light.style.transitionDelay = `${delay}ms`;
  for (let k = 1; k <= 4; k++) light.append(box('glow', x - k * 6, y - k * 6, width + k * 12, height + k * 12, 9 + k * 6));
  light.append(
    box('pane', x, y, width, height, 9),
    box('bar', x + width / 2 - 2, y, 4, height),
    box('bar', x, y + height / 2 - 2, width, 4),
  );
  return light;
}

function box(kind, x, y, width, height, rx = 0) {
  return shape('rect', { class: kind, x, y, width, height, rx });
}

function shape(name, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

/** Each star is always in the same place, and it is the same one as in the game. */
function drawStars() {
  const stars = document.querySelector('.stars');
  for (let i = 0; i < 46; i++) {
    const [cx, cy] = [noise(i * 3), noise(i * 3 + 1)].map((part) => `${(part * 100).toFixed(2)}%`);
    stars.append(shape('circle', { cx, cy, r: (0.7 + noise(i * 3 + 2)).toFixed(2) }));
  }
}

function noise(n) {
  let t = Math.imul(n ^ -0x61c88647, -0x7a143595);
  t ^= t >>> 13;
  t = Math.imul(t, -0x3d4d51cb);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

/**
 * A tap on the link in a chat opens the game by itself. Some chats have a browser of their own for it, and that can't.
 * There it takes one more tap. When a phone finds no game, it comes back here with a sign behind the code.
 */
function offerGame(isKnown) {
  const open = byId('open');
  const code = location.hash.slice(1).replace(/[^0-9A-Za-z].*$/, '');
  open.hidden = !isKnown || !/Android/i.test(navigator.userAgent);
  if (location.hash.endsWith(NO_GAME)) {
    open.textContent = say.noGame;
    open.removeAttribute('href');
    history.replaceState(null, '', `#${code}`);
    return;
  }
  const back = encodeURIComponent(`${location.origin}${location.pathname}#${code}${NO_GAME}`);
  open.textContent = say.openGame;
  open.href = `intent://${PAGE}#${code}#Intent;scheme=https;package=${GAME};S.browser_fallback_url=${back};end`;
}

document.documentElement.lang = language;
document.documentElement.dir = language === 'ar' || language === 'ur' ? 'rtl' : 'ltr';
byId('name').textContent = say.name;
drawStars();
show();
addEventListener('hashchange', () => {
  // The same light as before: the phone has only said that there is no game.
  if (location.hash.endsWith(NO_GAME)) offerGame(true);
  else show();
});
