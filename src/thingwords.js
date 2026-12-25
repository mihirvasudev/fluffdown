/** What the twelve things are called, and one short line each. Nothing here is needed to play: every picture says it, too. */
export const WORDS = {
  'jelly-armchair': ['Jelly Armchair', 'It wobbles when you look at it.'],
  'disco-lamp': ['Disco Lamp', 'It can’t stop dancing.'],
  'puddle-piano': ['Puddle Piano', 'Best played with wet feet.'],
  trampomelon: ['Trampomelon', 'Jump! The pips jump, too.'],
  'yawning-moon': ['Yawning Moon', 'Careful, now you’ll yawn!'],
  'fish-window': ['Fish Window', 'The fish is watching you.'],
  'beach-ghost': ['Beach Ghost', 'He is scared of you.'],
  'tuck-in-bed': ['Tuck-In Bed', 'Somebody kind lives under it.'],
  'grumble-rug': ['Grumble Rug', 'Grumpy, but very ticklish.'],
  'hothead-toaster': ['Hothead Toaster', 'Your toast is ready to box.'],
  'cuckoo-chop': ['Cuckoo Chop', 'Cuckoo! Hi-ya!'],
  'huffy-kettle': ['Huffy Kettle', 'Cross until it rains.'],
};
export const nameOf = (g) => WORDS[g]?.[0] || 'Something funny', lineOf = (g) => WORDS[g]?.[1] || '';
