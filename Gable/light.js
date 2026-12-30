// Reads the light behind the # of a link. These are the rules of the game: Gift, OwnLight, LongNumber, Script and
// OwnWords in core/domain. WebLightTest there compares the two, light by light.
//
// Nothing of it ever leaves this page. A browser doesn't even tell the website what is behind the #.
import { scripts } from './letters.js';

/** As in Gift: what a number is made of, and how it was mixed. */
const STREETS = 64;
const PLACES = 32;
const LAST = PLACES * PLACES * PLACES * STREETS - 1;
const THEIR_OWN = PLACES - 1;
const BACK = 649301;
const SHIFT = 777;
const CHECKS = 476;
const DIGITS = 9;

/** As in OwnLight. */
const LONG_CHECKS = 1000003;
const FORMATS = 8;
const SCRIPTS = 16;
const MOST_LETTERS = 128;
const WINDOWS = 36;
const LETTERS = '0123456789BCDFGHJKLMNPQRSTVWXZbcdfghjklmnpqrstvwxz';

/** As in OwnWords. */
const LONGEST = 100;

/**
 * What is in a code: `{ light }`, or `{ why }` when it can't be opened. That is "broken" when a part of it is missing,
 * and "newer" when this page is too old for it. Null when there is no code at all.
 *
 * A light has a `city`, a `street`, a `picture` or its own `windows`, and a `wish` or its own `words`. The city, the
 * picture and the wish are places in the lists of the game.
 */
export function read(hash) {
  const code = (/^(?:#|%23)?([0-9A-Za-z]+)/i.exec(hash) || [])[1];
  if (!code) return null;
  return /^\d{1,9}$/.test(code) ? fromNumber(Number(code)) : fromLetters(code);
}

function fromNumber(number) {
  const mixed = Math.floor(number / CHECKS);
  const check = ((mixed % 467) * 31 + Math.floor(mixed / 467) * 7 + 15) % CHECKS;
  if (mixed > LAST || number % CHECKS !== check) return { why: 'broken' };
  const all = Math.imul(mixed - SHIFT, BACK) & LAST;
  const city = all >> 16;
  // Until v0.17.0-beta the rest of such a light stood in the message, where nobody saw it. A link has all of it.
  if (city === THEIR_OWN) return { why: 'broken' };
  return { light: { city, street: all % STREETS, picture: (all >> 11) % PLACES, wish: (all >> 6) % PLACES } };
}

function fromLetters(code) {
  const number = LongNumber.of(code);
  if (!number) return { why: 'broken' };
  const check = number.take(LONG_CHECKS);
  if (number.check(LONG_CHECKS) !== check) return { why: 'broken' };
  if (number.take(FORMATS) !== 0) return { why: 'newer' };
  const light = {};
  if (number.take(2) === 0) light.wish = number.take(PLACES);
  else {
    const script = number.take(SCRIPTS);
    if (!scripts[script]) return { why: 'newer' };
    light.words = readable(lettersOf(scripts[script], number.take(MOST_LETTERS), number));
    if (!light.words) return { why: 'newer' };
  }
  if (number.take(2) === 0) light.picture = number.take(PLACES);
  else {
    light.windows = [];
    for (let window = WINDOWS - 1; window >= 0; window--) if (number.take(2) === 1) light.windows.unshift(window);
  }
  light.city = number.take(PLACES);
  light.street = number.take(STREETS);
  return { light };
}

/** The text that was put into the number with a script. The commoner a letter is, the less room it took. */
function lettersOf(script, count, number) {
  const places = [];
  for (const part of script) {
    if (typeof part === 'string') for (const letter of part) places.push([letter.codePointAt(0), letter.codePointAt(0)]);
    else places.push(part);
  }
  const shares = places.map((_, i) => 1 + Math.floor(60000 / ((i + 4) * (i + 14))));
  const whole = shares.reduce((sum, share) => sum + share, 0);
  const letters = [];
  while (letters.length < count) {
    let at = number.take(whole);
    let place = 0;
    while (at >= shares[place]) at -= shares[place++];
    number.put(at, shares[place]);
    const [first, last] = places[place];
    letters.push(first + number.take(last - first + 1));
  }
  return letters;
}

/** Anybody can make a link. So there is nothing in the words that one can't see, or that turns others round. */
function readable(letters) {
  const text = letters
    .map((letter) => String.fromCodePoint(letter))
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/gu, '')
    .trim();
  return text.length <= LONGEST ? text : '';
}

/** A whole number that is longer than any that JavaScript has, in pieces of 16 bits, the smallest first. */
class LongNumber {
  constructor() {
    this.pieces = [];
  }

  static of(text) {
    const number = new LongNumber();
    for (const sign of Array.from(text).reverse()) {
      const place = LETTERS.indexOf(sign);
      if (place < 0) return null;
      number.put(place, LETTERS.length);
    }
    return number;
  }

  put(part, choices) {
    let over = part;
    for (let i = 0; i < this.pieces.length; i++) {
      const now = this.pieces[i] * choices + over;
      this.pieces[i] = now % 65536;
      over = Math.floor(now / 65536);
    }
    for (; over > 0; over = Math.floor(over / 65536)) this.pieces.push(over % 65536);
  }

  take(choices) {
    let rest = 0;
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const now = rest * 65536 + this.pieces[i];
      this.pieces[i] = Math.floor(now / choices);
      rest = now % choices;
    }
    while (this.pieces[this.pieces.length - 1] === 0) this.pieces.pop();
    return rest;
  }

  check(choices) {
    const mixed = this.pieces.reduce((sum, piece) => Math.imul(sum ^ piece, 16777619), 17);
    return ((mixed % choices) + choices) % choices;
  }
}
