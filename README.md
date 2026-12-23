# Fluffdown

A cartoon town where you walk about, meet people and robots, and challenge them to dance battles and paddle tennis played with your body. Your phone or webcam moves your character; rivals only ever see the avatar, doing moves from the game's own list.

**Play it now: https://fluffdown.com**

    npm install
    npm run dev      # http://localhost:5190
    npm test
    npm run phone    # play on your phone through a temporary https link (needs cloudflared)
    npm run sound    # make the music and effects with ElevenLabs (needs `elevenlabs auth login` and ffmpeg)
    npm run build && npm start   # production: one Node process, PORT env var

## Put it live on Azure
    AZ_NAME=your-site-name npm run azure
Needs `az login`. Creates resource group `rg-fluffdown` with one small always-on Linux web app (App Service B1, paid), and updates the same site when run again. `npm run azure -- --pack` only builds the package. Keep it at one worker: the lobby is in memory.

Cameras need `https` (or localhost), so host it behind TLS. The server needs WebSockets and a single long-running instance (lobby state is in memory; blocks and reports are saved to `DATA_FILE`).

## How it fits together
- `shared/` rules used by both sides: move charts, referee (`match.js`), poses and the list of moves others can see (`pose.js`), town map, walking and phrases (`town.js`), one town square with its robot locals (`square.js`), name/outfit catalogue.
- `server/` matchmaking, friend rooms (`rooms.js`: they stay open through dropped lines and refreshes), friends (`friends.js`: both have to agree, and codes come from the word list), town squares (up to 16 people each, blocked players never share one), moderation.
- `src/town.js`, `src/townworld.js`, `src/people.js` the town on screen. Each person is drawn once from the 3D character into a sheet of frames, so a crowd stays cheap on a phone.
- Nobody picks a way to play. Keys, taps and swipes always work; if the camera is allowed, `src/tracking.js` works out whether it sees a whole body, one free arm (the other holds the phone) or just a hand, and the games judge accordingly.
- `src/lane.js` the move cards. `shared/songs.js` eighteen songs and their moves; `npm run sound` makes the recordings with ElevenLabs.
- `src/` Three.js world, ink-and-flat-colour cartoon shader (`ink.js`), drawn faces (`face.js`), characters, phone helpers (`phone.js`), camera tracking (MediaPipe in a worker).
- `tools/sound.mjs` asks ElevenLabs for each song in sections that match the dance chart, measures the real tempo, then stretches and shifts it so beats land on the judged beats. Raw takes stay in `sound-raw/`, so reruns only make what is missing; `npm run sound -- moon hit` redoes those two. Any missing file falls back to live-synthesised sound.
- ElevenLabs music rights depend on your plan. Check their music terms before charging for the game or growing it.

- `server/board.js` country ranking: beat a person 3 points, tie 2, lose 1, beat a robot 1. Only server-refereed matches count, 40 points per player per day, new table every Monday (UTC) plus all time. Saved in `DATA_FILE`. Known limit: a cleared browser is a new player, and dance moves are judged on the player's device, so a determined cheat can still inflate a country.
- `src/drama.js` instant verdicts, tennis point splash and the win/lose finale. The announcer lines are in `tools/sound.mjs`.

## Safety by design
- No text, voice, photos or video can be sent. Names, outfits and messages are indexes into a fixed list.
- Body movement never leaves the device. In a dance battle the other player is sent a move number (0 for grooving, 1 to 20 for a move from the game's list) and the server drops anything else; in tennis only the swings of the ball are sent. A rude gesture has no number, so it cannot be shown.
- In the town people can say only the listed phrases and do only the listed actions.
- Block and report during or after a match; you are never paired again. Five different reporters in a week limits a player to friends and a town of robots.
- Known limits: identity is a random id kept in the browser, so clearing storage makes a new player, and people can still walk about in annoying ways in the town (block moves you to another square).
- Tracking models load from Google's model host; the video itself is processed on the device.

## Licence
The code is MIT, see `LICENSE`. The music, effects and announcer in `public/audio` were made for Fluffdown with ElevenLabs and saved as files; the game never calls ElevenLabs while it runs. They are here so the game sounds right when you run it. If you want to use them in something else, check the ElevenLabs terms first. `npm run sound` makes a new set with your own account.

## Running it for real
- `AZ_NAME=fluffdown AZ_HOST=fluffdown.com npm run azure` builds and puts it live. `npm run azure -- --back` (same settings) puts the previous package back.
- `npm run check` plays a few seconds of the live game. GitHub runs it every half hour and emails the owner if it fails.
- The save file is written safely, copied once a day for 7 days (`moderation.json.day0` to `day6`), and restored by itself if damaged.
- Limits, changeable as settings: `MAX_PEOPLE` 3000, `MAX_PER_NET` 80 open from one internet connection, `MAX_NEW_PER_NET` 240 new a minute. The lobby lives in one server's memory, so run exactly one.
- Known limit: a dance player's own device judges their timing. The server checks that moves exist and come at the right moment, and caps ranking points per player and per connection, but a determined cheat can still claim perfect timing.
