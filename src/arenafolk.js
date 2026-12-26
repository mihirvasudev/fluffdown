import { Avatar } from './avatar.js';
import { restPose, setArm } from '../shared/pose.js';
// The people who run the haunted funfair, and what they think of you. Short jokes only: you are busy.
const L = (o) => ({ build: 0, pattern: 1, eyes: 0, hat: 0, face: 0, top: 0, legs: 0, back: 0, ...o });
export const FOLK = {
  gran: { name: 'Granny Crumb', bg: '#ff8fb8', look: L({ species: 2, build: 2, c1: 10, c2: 9, eyes: 1, hat: 3, face: 2, top: 1, c3: 9, c4: 8, legs: 3 }), arm: [40, 150, 60, 20] },
  mort: { name: 'Mortimer', bg: '#8a94d8', look: L({ species: 3, build: 0, c1: 15, c2: 14, eyes: 3, top: 2, c3: 7, c4: 13 }), arm: [120, 172, 120, 172] },
  vince: { name: 'Vince Velour', bg: '#ffc91f', look: L({ species: 5, build: 0, c1: 8, c2: 2, eyes: 1, hat: 7, face: 1, top: 2, c3: 0, c4: 11, legs: 2 }), arm: [150, 172, 60, -40] },
  prof: { name: 'Professor Fizz', bg: '#7dff5a', look: L({ species: 7, build: 1, c1: 4, c2: 1, eyes: 5, face: 4, top: 5, c3: 15, c4: 8 }), arm: [70, 160, 70, 160] },
};
const cache = {};
/** Draw everybody once, one per breath, so nothing stutters. */
export function paintFolk(W) {
  const l = Object.keys(FOLK).filter((k) => !cache[k]); const next = () => { const k = l.shift(); if (!k) return; const f = FOLK[k], a = new Avatar(f.look), p = restPose(); setArm(p, 0, f.arm[0], f.arm[1]); setArm(p, 6, f.arm[2], f.arm[3]); a.setPose(p); a.setFace(k === 'mort' ? 'oops' : 'happy', 99); a.update(0.016, 0.5); cache[k] = W.portrait(a, 'top', 200); a.dispose(); if (l.length) setTimeout(next, 140); }; next();
}
export const picture = (k) => cache[k];
const G = 'gran', M = 'mort', V = 'vince', P = 'prof';
/** What they say, by what just happened. */
export const LINES = {
  start: [[M, 'T-t-tickets please. Then run.'], [G, 'Hands up, dearies. Then punch!'], [V, 'Relax. I look fantastic.'], [P, 'I only spilled ONE potion.'], [M, 'The fair is closed. Tell THEM that.'], [G, 'Save me a seat and a cake.']],
  wave: [[M, 'They’re back! With friends!'], [G, 'More guests? I’ll put the kettle on.'], [V, 'Finally, an audience.'], [P, 'Fascinating. Hit them again.'], [M, 'I’m not crying. It’s ghost sweat.'], [V, 'Do try to be splattered stylishly.'], [G, 'Wipe your feet, you lot!'], [P, 'I counted them. I wish I hadn’t.'], [M, 'Can I hide behind you?'], [G, 'In my day we had TWO heads.']],
  party: [[P, 'Pumpkins! So many pumpkins!'], [G, 'Ooh, soup for a week!'], [M, 'Why are they so FAST?'], [V, 'Tiny dancers. Terrible dancers.']],
  gloop: [[M, 'That’s not a hill. IT BLINKED.'], [G, 'He needs a bath. And a napkin.'], [V, 'Crown’s nice. Rest is soup.'], [P, 'Technically, he’s my lunch.']],
  cluck: [[G, 'That chicken owes me money!'], [V, 'He stole my cape. And my moves.'], [M, 'It’s laying… GRENADES?'], [P, 'Do NOT eat the eggs.']],
  jack: [[M, 'Don’t open the box. DON’T O…'], [P, 'So THAT’S what was in it.'], [V, 'Pop goes my evening.'], [G, 'Close the lid, dear. Firmly.']],
  frost: [[M, 'That snowman is LOOKING at me!'], [G, 'I knitted him that scarf!'], [V, 'Finally, somebody colder than me.'], [P, 'Aim for the carrot. It’s science.']],
  frosty: [[M, 'His tummy is on FIRE!'], [P, 'A coal heart! Hit it! HIT IT!'], [G, 'Look up, dears! Icicles!'], [V, 'Hot temper. Cold everything else.']],
  head: [[M, 'His head has LEGS?! No. WORSE.'], [G, 'Somebody pick up that head.'], [V, 'I also lose my head at parties.'], [P, 'Fascinating. It still complains.']],
  mini: [[M, 'That one has a NAME!'], [G, 'I used to babysit him.'], [V, 'Oh no. My ex.'], [P, 'Extra large! With extra teeth!']],
  mini16: [[M, 'He never lets ME in.']], mini17: [[G, 'Her crust is far too dry.']], mini19: [[P, 'So much metal. So little knight.']], mini20: [[G, 'I used to babysit him.']], mini21: [[G, 'She cheats at bingo.']], mini23: [[V, 'He never plays MY songs.']],
  mad: [[M, 'You made it ANGRY?!'], [G, 'Run, dear! RUN!'], [P, 'When it jumps, you run.'], [V, 'Temper, temper.']],
  bossdead: [[G, 'Cake for everybody!'], [M, 'I was brave! I hid bravely!'], [V, 'And the crowd goes me!'], [P, 'I’ll need a very big jar.'], [G, 'Who’s mopping THAT up?']],
  clear: [[G, 'Lovely. Have a biscuit.'], [M, 'Is it over? It’s not over.'], [V, 'Intermission! Admire me.'], [P, 'Quick! Buy something bubbly!'], [G, 'Spend it, dear. You can’t take it with you.'], [M, 'I’ll just… stay under here.'], [V, 'Seven out of ten. Mostly the hair.']],
  portal: [[P, 'Step in. What could go wrong?'], [M, 'That hole wasn’t there before!'], [V, 'Backstage door. Very exclusive.'], [G, 'Mind the gap, dearies!']],
  dim0: [[M, 'Home! Still haunted, though.'], [G, 'There’s no place like it.']],
  dim1: [[G, 'I’m never leaving.'], [P, 'Everything is edible. EVERYTHING.'], [V, 'Pink. Finally, my colour.'], [M, 'My t-teeth hurt.']],
  dim2: [[P, 'Punch one. Watch it goooo.'], [M, 'Where did down go?'], [V, 'My hair has never looked bigger.'], [G, 'Hold on to your teeth!']],
  dim3: [[V, 'NOW it’s a party.'], [M, 'The floor is WHAT?'], [G, 'Lovely and warm, this.'], [P, 'Don’t lick the lava.']],
  dim4: [[M, 'They’re so small! And so ANGRY!'], [G, 'Aww. Stomp them.'], [V, 'At last, I’m a giant.'], [P, 'You’re big. They’re small. Science!']],
  chaos0: [[V, 'EVERYBODY! Hands up! Teeth in!'], [V, 'My song! Nobody move! No, MOVE!'], [G, 'I taught them that step.']],
  chaos1: [[P, 'Oops. Wrong lever.'], [V, 'Finally, heads the size of mine.'], [G, 'Such big, healthy brains.']],
  chaos2: [[G, 'CAKE! From the SKY!'], [G, 'I may have used too much yeast.'], [M, 'Even the weather hates us.']],
  chaos3: [[M, 'Free tickets? Is this a TRAP?'], [V, 'Yes, yes, throw money.'], [G, 'Quick, stuff your pockets!']],
  hurt: [[G, 'Eat something, you look pale.'], [M, 'You’re leaking stars!'], [P, 'Back away! With dignity!'], [V, 'Not the face!']],
  down: [[M, 'GET UP! I can’t do this alone!'], [G, 'No napping, dear.'], [V, 'What a dramatic exit. Now undo it.'], [P, 'Have you tried standing?']],
  matedown: [[G, 'Your friend fell over! Go, go!'], [M, 'Your friend! On the floor! HELP!'], [V, 'Somebody pick that up.'], [P, 'Stand close to fix your friend.']],
  saved: [[G, 'Good as new. Nearly.'], [M, 'You’re my hero. Our hero. HERO.'], [V, 'Touching. I nearly smiled.']],
  frenzy: [[V, 'THAT’S what I call STAGE PRESENCE!'], [M, 'You’re GLOWING! Is that bad?'], [G, 'Give them what for, dear!'], [P, 'Do not touch. Extremely FIZZY.']],
  slap: [[G, 'That’s for not saying please.'], [M, 'Was that YOUR hand?!'], [V, 'Encore!'], [P, 'High five! With consequences.']],
  spell: [[P, 'Page nine! You read my book!'], [M, 'You can do MAGIC?'], [V, 'Jazz hands. Deadly ones.'], [G, 'Ooh, do it again!']],
  up: [[M, 'Where did he go? Oh. UP.'], [G, 'Bye bye, love!'], [V, 'Ten for height. Two for landing.']],
  gulp: [[P, 'Side effects: yes.'], [P, 'That one was for my feet.'], [G, 'Drink up, it’s good for you.'], [M, 'You DRANK it? The glowing one?']],
  buy: [[M, 'No refunds. Please don’t yell.'], [V, 'Ooh, shiny. Like me.'], [P, 'Warranty? Never heard of her.'], [G, 'Is that a toy or a kitchen?']],
  ride: [[M, 'Keep your arms inside. Or don’t.'], [G, 'Wheeeee!'], [P, 'Safety tested once.']],
  poor: [[M, 'That’s not enough tickets. S-sorry.'], [V, 'Come back when you’re rich.'], [G, 'Splat a few more first, dear.']],
  duel: [[V, 'Two enter. One gets my autograph.'], [M, 'Can’t we all just share?'], [G, 'Play nicely. Or loudly.'], [P, 'May the best mess win.']],
  hit: [[V, 'Right in the outfit!'], [G, 'Good arm, dear.'], [M, 'That looked STICKY.'], [P, 'Bullseye! Splatseye!']],
  gothit: [[V, 'You wear goo well.'], [G, 'Up you get, dear.'], [M, 'I felt that from HERE.'], [P, 'Try dodging. It’s popular.']],
  end: [[M, 'The fair is saved! I can sleep! In 1893!'], [G, 'Medals for everybody. Chocolate ones.'], [V, 'I couldn’t have done it without me.']],
};
const last = {};
/** A line for this moment, never the same twice in a row. */
export function line(key) { const l = LINES[key]; if (!l) return null; let i; do i = Math.floor(Math.random() * l.length); while (l.length > 1 && i === last[key]); last[key] = i; return l[i]; }
