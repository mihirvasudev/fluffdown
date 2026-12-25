# Fluffdown

A cartoon town where you walk about, meet people and robots, and play games with your hands or your whole body. Your phone or webcam moves your character; rivals only ever see the avatar, doing moves from the game's own list.

- **Dance battle**: copy the moves, then go wild in your solo.
- **Tennis**: swing your arm. How you swing decides the shot.
- **Zombies**: two of you against wave after wave in a haunted funfair, with toy blasters, punches and magic.
- **Blaster duel**: the same funfair, the two of you against each other.
- **Super fight**: punch, block, duck and power up in the ring.
- **Your own floating island**: go through the purple door in the square. Plant the seeds you win, choose sun, moon or rain, pull up twelve very silly things for your room, and let friends drop in and water.

**Play it now: https://fluffdown.com**

    npm install
    npm run dev      # http://localhost:5190, for this computer only
    npm test
    npm run phone    # play on your phone through a temporary https link (needs cloudflared)
    npm run sound    # make the music and effects with ElevenLabs (needs `elevenlabs auth login` and ffmpeg)
    npm run build && npm start   # production: one Node process, PORT env var

## Put it live on Azure
    AZ_NAME=your-site-name npm run azure
Needs `az login`. Creates resource group `rg-fluffdown` with one small always-on Linux web app (App Service B1, paid), and updates the same site when run again. `npm run azure -- --pack` only builds the package. Keep it at one worker: the lobby is in memory.

Cameras need `https` (or localhost), so host it behind TLS. The server needs WebSockets and a single long-running instance (lobby state is in memory; blocks and reports are saved to `DATA_FILE`).

## The page next door (optional)
The page and its files can come from Cloudflare instead, near every visitor, while the town, the matches and the ranking stay on your own server, which we call home. The free plan is enough, because there are only files there and no script. Leave this out and nothing changes: everything comes from one address.

You need your address at Cloudflare, leading to your Azure app, and a second name for home, the line: `live.your-site.com`, "DNS only", added to the app with a certificate of its own. `npm run azure` finds that name by itself and builds a page that calls home there. (`AZ_LINE` says other names, or `none`.)

Once, in this order:
1. At dash.cloudflare.com, for the zone of `your-site.com`: SSL/TLS on "Full (strict)", "Always Use HTTPS" on, Browser Cache TTL on "Respect Existing Headers". Web Analytics, Rocket Loader, Email Obfuscation, Bot Fight Mode, Browser Integrity Check, Speed Brain and Network Error Logging off: they put something into the page, stop a visitor with a question, or make browsers do more than we ask. The next step checks these.
2. `npx cf@1.3.0 auth login`, then `npm run edge -- --try`: the page at `try.your-site.com`, hidden from search engines. Look at it, play from there.
3. `npm run edge` sends the page and its files. Nobody sees them yet.
4. Workers Routes: six routes without a Worker, so that Cloudflare hands these on to home: `your-site.com/play*`, `/ranks*`, `/tally*`, `/healthz*`, `/relay*` and `/stats*`.
5. SSL/TLS, Edge Certificates: there must be an active one for `your-site.com`. Then DNS: its record from "DNS only" to "Proxied". Five minutes later: `npm run edge -- --check`.

Every new version goes home, match servers, page. Back goes the other way round:

    npm run azure                 # with AZ_NAME and AZ_HOST, as always
    npm run azure -- --relays     # only if you have match servers
    npm run edge

    npm run edge -- --back
    npm run azure -- --back

`npm run edge` takes the very files that home has. It first sends the new files along with the old page, waits until they answer, and only then shows the new page. So nobody gets a page whose files are not there yet. The files of the last five versions stay, because open tabs still ask for them; they are kept in `.edge-keep/` of the folder you send from. `npm run edge -- --off` gives the page back to home altogether, within seconds.

One thing to know: Azure can only renew its own certificate for `your-site.com` while that name leads straight to it. `npm run check` tells you three weeks before it ends. Then set the DNS record to "DNS only" until Azure has renewed it, and back.

## How it fits together
- `shared/` rules used by both sides: `games.js` lists every game with its referee and all the words the screens use for it. Referees: `match.js` (dance, tennis), `arena.js` with its map `fair.js` (zombies, blaster duel), `bout.js` (super fight). Also move charts, poses and the list of moves others can see (`pose.js`), town map, walking and phrases (`town.js`), one town square with its robot locals (`square.js`), name/outfit catalogue.
- Your own floating island: `shared/garden.js` (rules), `shared/isle.js` (an island with people on it), `server/homes.js` (the disk), `server/isles.js` (whose home is whose). On screen: `src/door.js` the purple door, `src/crossing.js` the way through it (it hides the loading), `src/islandplay.js` and `src/garden.js` the island, `src/things.js` the twelve things, `src/book.js` the book, `src/visit.js` friends' islands. The islands are open all year. Only the planting ring round the fountain rests from 1 December to 6 January, when the Christmas tree stands there: the server goes by its own date, a page by the date on which it was loaded.
- `src/monsters.js` the Zombies menu. It also leads to the new zombie worlds: short stories to play alone, with one raised hand. Each is a page of its own (`your-turn.html` with `src/page/` and the rules in `shared/page.js`) that loads nothing of the town, as the town loads nothing of it. What all of them have in common is in `src/page/`, too: `hands.js` fingers, keys and camera, `porch.js` the buttons round the picture and the way home, `count.js` opened and finished. A world whose page is not in this folder (`nobody-home.html`) is left out of the build and has no card in the menu.
- `server/` matchmaking, friend rooms (`rooms.js`: they stay open through dropped lines and refreshes), friends (`friends.js`: both have to agree, and codes come from the word list), town squares (up to 16 people each, blocked players never share one), moderation.
- `src/main.js` joins it up: town, match, results. The first page is only the town; each game is its own file, fetched when the town is idle or when somebody taps it. With no server, the same referee runs in the page.
- `server/relay.js` a match server: the same program with `ROLE=relay`, placed in another part of the world. `server/far.js` sends a match there when that is clearly closer to everybody in it, with a signed ticket (`ticket.js`). If it cannot be reached, the main server referees. Without any, everything runs on the main server.
- `src/town.js`, `src/townworld.js`, `src/people.js` the town on screen. Each person is drawn once from the 3D character into a sheet of frames, so a crowd stays cheap on a phone.
- Before the first game one question: camera, or touch (keys on a computer). It is remembered, never asked twice, and a small button in every search, lesson and match changes it at once; with touch the camera is never asked for and nothing for tracking is downloaded. Keys, taps and swipes always work, also with the camera on. With the camera, `src/tracking.js` works out whether it sees a whole body, one free arm (the other holds the phone) or just a hand, and the games judge accordingly. `shared/hands.js` turns bare hands into pointing, a fist, an open palm and punches.
- `src/guide.js` the hands-on lesson before somebody's first dance or tennis match. It is also under How to play.
- `test/games.test.js` lets robots play every game to the end.
- `shared/rivals.js` six robots with a name and a character each. In tennis, in the dance and in the super fight the robot in the other seat is one of them: beat him and the next one comes. The referee decides what happens and tells the page; the page only picks how it looks. `src/rivals.js` dresses them, `src/gags.js` is the stage for their scenes and says at the top how one is written, `src/gags/` has one file per rival, fetched only when he comes, and `src/fightgags.js` has the scenes of the super fight. `node --test test/gags.test.js` plays all of them. How well a rival plays follows your wins and losses in six steps, remembered only in your browser; `node tools/careers.mjs` tries the steps out with invented players.
- To look at one: `http://localhost:5190/?rival=dozy&pride=2` always brings him on that step, and `&gag=` with the names of some gags plays those first. Only on your own computer.
- `src/hic.js` the hiccups: once in a match, for 10 to 20 seconds, the picture of both players changes. Only the picture: rules, timing and points stay as they are, and nothing is sent, because both pages work out the same one from the start time and the referee's messages. `src/hic/` has one file per game. `http://localhost:5190/?hic=moon,4` asks for one by its name, 4 seconds after the start, only on your own computer. A file that is missing there is simply left out of the build.
- The first evening against the zombies is a short one with an end, for whoever has not finished one before. After that comes the long one, and a button starts it at a later wave. The page says with its first step which evening it is (`EVENING` in `shared/arena.js`); `shared/arenafriend.js` has the rules of the robot friend, `src/arenashow.js` how little the screen says in a first match.
- The loading picture in `index.html` has the town's four buttons on it, and a tap on one counts before the game has arrived (`public/line.js`, `src/start.js`).
- `src/lane.js` the move cards. `shared/songs.js` eighteen songs and their moves; `npm run sound` makes the recordings with ElevenLabs.
- `src/` Three.js world, ink-and-flat-colour cartoon shader (`ink.js`), drawn faces (`face.js`), characters, phone helpers (`phone.js`), camera tracking (MediaPipe in a worker).
- `tools/sound.mjs` asks ElevenLabs for each song in sections that match the dance chart, measures the real tempo, then stretches and shifts it so beats land on the judged beats. Raw takes stay in `sound-raw/`, so reruns only make what is missing; `npm run sound -- moon hit` redoes those two. Any missing file falls back to live-synthesised sound.
- ElevenLabs music rights depend on your plan. Check their music terms before charging for the game or growing it.

- `server/board.js` country ranking: beat a person 3 points, tie 2, lose 1, beat a robot 1. Only server-refereed matches count, 40 points per player per day, new table every Monday (UTC) plus all time. Saved in `DATA_FILE`. Known limit: a cleared browser is a new player, and dance moves are judged on the player's device, so a determined cheat can still inflate a country.
- `src/drama.js` instant verdicts, tennis point splash and the win/lose finale. The announcer lines are in `tools/sound.mjs`.

## Safety by design
- No text, voice, photos or video can be sent. Names, outfits and messages are indexes into a fixed list.
- Body movement never leaves the device. In a dance battle the other player is sent a move number (0 for grooving, 1 to 20 for a move from the game's list) and the server drops anything else; in tennis only the shots, in zombies and blaster duels where the character stands, looks and aims and what it uses, and in super fight only the names of moves. Pictures of your hands and body, and their measurements, stay on the device. A rude gesture has no number, so it cannot be shown.
- Only friends can visit an island. Nothing there can be written or arranged. The home belongs to a random secret in the owner's browser, never shown or logged, and "Delete my home" in the settings deletes it at once.
- In the town people can say only the listed phrases and do only the listed actions.
- Block and report during or after a match; you are never paired again. Five different reporters in a week limits a player to friends and a town of robots.
- Known limits: identity is a random id kept in the browser, so clearing storage makes a new player, and people can still walk about in annoying ways in the town (block moves you to another square).
- Tracking models load from Google's model host; the video itself is processed on the device.

## Licence
The code is MIT, see `LICENSE`. The music, effects and announcer in `public/audio` were made for Fluffdown with ElevenLabs and saved as files; the game never calls ElevenLabs while it runs. They are here so the game sounds right when you run it. If you want to use them in something else, check the ElevenLabs terms first. `npm run sound` makes a new set with your own account.

## Running it for real
- `AZ_NAME=fluffdown AZ_HOST=fluffdown.com npm run azure` builds and puts it live. `npm run azure -- --back` (same settings) puts the previous package back. That one is kept in `.azure-last/` of the folder you deploy from, so in a new folder the update stops until you have copied `.azure-last/` there.
- `npm run stats` opens the numbers of the live game (visits, players, games, speed) in your browser. It needs `az login` and reads the key by itself. `npm run stats -- --local` shows what a game on this computer has counted, `npm run stats -- --demo` shows invented numbers. Only daily totals are kept, in `moderation-stats.json` next to `DATA_FILE`, with 5 daily copies that never hold the current day.
- `npm run where main-BqadbED6.js 53:12345` finds the line of our source behind an error on that page. The letters in the name are the version, which it looks up in the git history. For a plain `main.js` say which version was live: `npm run where a00a182 main.js 53`.
- To see whether a post worked, share `https://fluffdown.com/?from=trailer` (also `?from=x` and `?from=reddit`).
- `npm run check` plays a few seconds of the live game. GitHub runs it every half hour and emails the owner if it fails.
- The floating islands are kept in up to 256 small files in `moderation-homes` next to `DATA_FILE`, each with the version before it (`.old`). Only a scrambled form of each secret is in there. A home nobody has come back to for 365 days is deleted. Limits: `MAX_HOMES` 100000 in all, `MAX_NEW_HOMES` 400 a day from one internet connection. Whoever is over a limit can play everything, only it is not kept.
- The save file is written safely, copied once a day for 7 days (`moderation.json.day0` to `day6`), and restored by itself if damaged.
- Limits, changeable as settings: `MAX_PEOPLE` 3000, `MAX_PER_NET` 80 open from one internet connection, `MAX_NEW_PER_NET` 240 new a minute. The lobby lives in one server's memory, so run exactly one.
- Known limit: a dance player's own device judges their timing. The server checks that moves exist and come at the right moment, and caps ranking points per player and per connection, but a determined cheat can still claim perfect timing.
