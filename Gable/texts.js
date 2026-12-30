// What only the page says. Everything else on it comes from the game, in game.js.
//
// openGame is for phones with Android: a chat that shows links in a window of its own can't open the game by itself.
// noGame takes its place when there is no game on the phone, or one that is too old for links.
export const pageTexts = {
  en: { openGame: 'Open it in the game', noGame: 'The newest version of the game isn’t on this phone yet. Ask your friend for it!' },
  ar: { openGame: 'افتحه في اللعبة', noGame: 'أحدث نسخة من اللعبة ليست على هذا الهاتف بعد. اطلبها من صديقك!' },
  de: { openGame: 'Im Spiel öffnen', noGame: 'Auf diesem Handy ist noch nicht die neueste Version des Spiels. Frag einfach danach!' },
  fr: { openGame: 'L’ouvrir dans le jeu', noGame: 'La dernière version du jeu n’est pas encore sur ce téléphone. Demandez-la à la personne qui vous a écrit\u00A0!' },
  hi: { openGame: 'गेम में खोलें', noGame: 'इस फ़ोन में गेम का सबसे नया वर्ज़न अभी नहीं है। अपने दोस्त से माँग लीजिए!' },
  nl: { openGame: 'Openen in het spel', noGame: 'De nieuwste versie van het spel staat nog niet op deze telefoon. Vraag er even naar!' },
  pl: { openGame: 'Otwórz w grze', noGame: 'Na tym telefonie nie ma jeszcze najnowszej wersji gry. Poproś o nią osobę, która zostawiła to światło!' },
  tr: { openGame: 'Oyunda aç', noGame: 'Oyunun en yeni sürümü henüz bu telefonda yok. Arkadaşınızdan isteyin!' },
  ur: { openGame: 'گیم میں کھولیں', noGame: 'اس فون میں ابھی گیم کا نیا ترین ورژن نہیں ہے۔ اپنے دوست سے مانگ لیجیے!' },
  zh: { openGame: '在游戏里打开', noGame: '这部手机上还没有最新版的游戏，向朋友要一份吧！' },
};
