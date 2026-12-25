# Handover: Fluffdown moves its page to Cloudflare, and gets the fun update

| | |
|---|---|
| Date | 2026-12-25 19:00 IST |
| Written by | Claude Code session for the owner of the repository |
| Repository | https://github.com/mihirvasudev/fluffdown |
| Branch | `handover/2026-12-25-fluffdown-checkpoint` — https://github.com/mihirvasudev/fluffdown/tree/handover/2026-12-25-fluffdown-checkpoint |
| Based on | `main` at `329698d` (2026-12-25), which is the live version |
| Last work commit | `ff7ab1d7a7c04f2aac1003b6c174f9fad93fd610` — Merge branch 'edge' into edge-tools |
| Pull request | None |
| Status | Paused at the owner's wish on 2026-12-25 |

## 0. Read first

- **What this is:** Fluffdown (https://fluffdown.com) is a browser game played with the body, touch or keys. Two pieces of work are open. (A) Move the page and its files to Cloudflare, so that they load fast far from India. (B) The fun update: six robot rivals with one flaw each, and funnier dance, tennis and fight.
- **Where it stands:** (A) is written and rehearsed on one computer, not released. One small tool is broken. (B) is spread over ten branches, not joined and not finished. The live site still runs `main`.
- **Do next:** repair `npm run where` on `edge-tools` (section 3, step 1). It is the only failing test there that is not explained by the test computer.
- **Watch out:** `edge` and `fun-update` start from two different versions of the same commit (`3afe454` and `1039330`), so joining them gives conflicts in files where both sides look alike. See section 9.
- **Needs a human decision:** no decision blocks step 1. See section 6 for later ones.

This branch is `edge-tools` plus this paper. Every other branch is pushed as its author left it.

## 1. Goal and context

- Requests, in the owner's words: "Yes, move it" (the page to Cloudflare), "LETS MAKE IT SUPER FUN", "THE MAIN THING IS FUN THO, AND KEEP THINGS SIMPLE OKAY", "keep building and improving everything discussed, then keep deploying".
- Why (A): one small server in India sends the page, all files and holds every player's line. The town took over 4 seconds to appear in America. First answer of the live page, median of about 50 homes on 2026-12-25: Brazil 1032 ms, USA 714, Turkey 592, Spain 483, Great Britain 437, Vietnam 431, Germany 413, Indonesia 272, India 217.
- Why (B): the game looked good but was rarely funny, the robot was a new stranger in every match, and it beat 97 of 100 invented newcomers.
- Scope, in: page and files at Cloudflare's free plan, the game line straight to the Azure server; six rivals; first minutes, dance, tennis, fight.
- Scope, out: no Worker script, no cookies, no visitor counting by Cloudflare, no paid service, no change of address.
- Related: `README.md`, chapters "Put it live on Azure" and "The page next door". No issues, pull requests or earlier handovers.

## 2. What is done

| Item | Branch and files | Verified? (how) |
|---|---|---|
| The page finds the game line under a second name, and a new version may arrive in two steps | `edge`: `src/line.js`, `public/line.js`, `src/newer.js`, `src/net.js`, `server/files.js`, `server/wire.js`, `server/relay.js` | Verified by tests, section 8. Not run in Chrome in the final state |
| Release tool finds the line by itself, tool for Cloudflare, stricter live check | `edge-tools`: `tools/azure.mjs`, `tools/edge.mjs`, `tools/net.mjs`, `tools/check.mjs` | Verified by tests with stand-ins. Its author reports a complete rehearsal with a local copy of Cloudflare's file server. Never run against the real Cloudflare |
| Privacy page and README name Cloudflare | `edge-tools`: `public/privacy.html`, `README.md` | Read, not checked by a lawyer |
| Who the six rivals are, whom you meet next, how proud they are | `fun-update`: `shared/rivals.js` | Author's tests |
| The robot plays by its pride in tennis and dance | `fun-brain`: `shared/robot.js`, `shared/match.js`, `tools/careers.mjs` | Author's tests and simulation |
| The stage for jokes, and what each rival wears | `fun-show`: `src/gags.js`, `src/rivals.js` | Author's tests |
| Tennis jokes: Flump and Dozy, Pardon and Clonk, Blip and Copycat | `fun-gags-a`, `fun-gags-b`, `fun-gags-c`: `src/gags/*.js` | Tests, section 8. Final state of a and c seen as drawings, not in Chrome |
| Tennis court uses rivals and jokes | `fun-tennis`: `src/tennis.js`, `src/tennis.css`, `src/drama.js` | Work in progress. Not seen in the real page |
| The loading picture is a toy and has the four game buttons | `fun-start`: `index.html`, `src/start.js`, `src/start.css` | Tests, section 8 |
| Dance: no right tap is lost, falls are funny | `fun-dance`: `src/dance.js`, `src/falls.js`, `src/groove.js`, `src/judge.js` | Tests, section 8 |
| Super fight: a proud rival leaves himself open | `fun-fight`: `shared/bout.js`, `src/fight.js`, `src/fightgags.js` | Tests, section 8 |

How (A) works. `LINE_HOST` at build time writes `<meta name="line">` with one or two names into every page. A page of the same family of names (fluffdown.com and everything under it) opens its WebSocket at the first name and uses the second name only for a second knock. Any other page (localhost, a copy, Azure's own address) talks to where it came from. Home tells its version in the hello message and at `/healthz`. The page reloads only when its own address really serves that version. Home believes `cf-connecting-ip` only from Cloudflare's own address ranges.

How (B) works. The page may ask for a rival. The referee decides everything; a joke only shows what is already decided.

```text
page to home   {t:'robot', game, song, who:'dozy', pride:0..5, fast:true}
               {t:'ask', id, game, pride}            a robot tapped in town
home to page   match.rival = {..., bot:true}         rivalOf(rival) in shared/rivals.js says who it is
tennis         {t:'ev', k:'gag', who:1, yes:'trip'|'save', at}
dance          {t:'ev', k:'gag', who:1, yes:'trip', i, n}
```

Without `who` and `pride` everything is as before, so old pages keep working. A win means pride +1 and the next rival. A loss means pride -2 and the same rival again. The page keeps this in `localStorage.fd_rivals`.

## 3. What is not done — next steps (in order)

1. **Repair `npm run where`** — file: `tools/where.mjs`, line 12 (`NEED`) and line 25. `vite.config.js` now imports `./server/files.js`, but the tool copies only `src`, `shared`, `package.json`, `vite.config.js` and the pages. Add `server`, and mind the `NEED.slice(0, 4)` in line 25. Older versions must still build. Done when: `node --test test/where.test.js` passes on `edge` and `edge-tools`.
2. **Check (A) in a real browser** — build with `LINE_HOST`, play from a page on another name than home, on a phone size too. Done when: page, town, one match, a reconnect and a new version in two steps work, and the complete test suite passes on the final commit.
3. **Fresh eyes on (A)** — three separate reviews: players and old tabs, security (origins, `cf-connecting-ip`, policy), the release itself including every way back. Done when: every confirmed finding is repaired and has a test.
4. **Release through Azure** — home first, then the match servers, then `npm run check`. The owner's release folder with `.azure-last/` is needed for the way back (section 11). Done when: the live check is green and a match on the US and the European match server works.
5. **Move to Cloudflare** — follow `README.md`, "The page next door", in that order: `try.` address first, measure, then the real name. Done when: the page is byte for byte the same, sets no cookie, a missing file gives 404 and is not kept, times are better in America, and the way back has been tried.
6. **Finish the tennis court** — `fun-tennis`. Join it with the three gag branches and play whole matches in Chrome. Decide the open point "a save is cut off by the close-up" (known bugs below). Done when: all piles (trip, save, cheer, enter, again, wait, lose, win) have been seen in the real page on a phone size.
7. **A critic and a repair for the rivals** — a person or session who has not built them looks at every joke in Chrome. Done when: each joke is understood without sound, on a screen 390 points wide, the first time.
8. **Test and repair `fun-start`, `fun-dance`, `fun-fight`** in Chrome and on a real phone.
9. **Join everything** in the order of section 9, then build what needs all parts: the page asks for the next rival (`src/main.js`), quick rematch, rivals as the robots of the town (`src/town.js` line 55 sends `ask`), results without a dark veil, jokes for dance. Done when: the complete suite and the relay tests pass, then release home and match servers together.

Known bugs and failing checks left behind:

- `test/where.test.js`, "a place in the built game leads to the line it was written on", fails on `edge` and `edge-tools`: `Cannot find module .../server/files.js`. Cause: step 1.
- GitHub's workflow `test` on `main` is cancelled after 10 minutes (`timeout-minutes: 10` in `.github/workflows/test.yml`), at least for the last five pushes since 2026-12-24. So it proves nothing at the moment. Likely cure, not tried: a longer limit, or `relay.test.js` in a job of its own.
- When a rival saves your super shot, his own close-up can cut the joke off. Two cures were tried in throwaway copies and are in no branch. (1) In `super()` of `src/tennis.js` stop the show only if no gag with a hit is running, and stop it in `direct()` when the camera goes down to the floor. (2) In `dare()` of `shared/robot.js` keep the timing of such a save just below the counter limit.
- Each rival has one waiting joke. With a slow server of the ball it comes too often; at most twice a match would be better.
- `fun-gags-a`: one Dozy joke filled the whole picture with one colour for about a quarter of a second in an earlier version. Look at it again.
- `src/tennis.js` keeps the versus card up for 1.7 s, too long for `fast:true`.
- Nobody has listened to the new sounds. Nothing of (B) was measured on a real phone.

## 4. Decisions made

| Decision | Chosen | Rejected alternatives and why | Decided by | Date |
|---|---|---|---|---|
| Move the page to Cloudflare | Yes, free plan | Staying: over 4 s in America. The page gets a little slower in India, and the owner knows it | Owner | 2026-12-25 |
| Script at Cloudflare | None, files only | A Worker script: counts against a daily limit and can fail | Claude | 2026-12-25 |
| The game line | Straight to Azure under `live.fluffdown.com` | Through Cloudflare: a detour for every message | Claude | 2026-12-25 |
| Missing files | `404.html`, a year of caching only for named files | A wildcard rule: a browser would remember a hole for a year | Claude, measured | 2026-12-25 |
| Order of a release | Home, match servers, page. Back in the opposite order | Page first: it would find an old home | Claude | 2026-12-25 |
| How newcomers win | Rivals with a flaw that gets worse when they lead | A weaker robot: feels like pity | Claude | 2026-12-25 |
| Between two people | No rival jokes | They would look like a fault of the line | Claude | 2026-12-25 |
| Story surprises | Not in this public repository before they are live | Pushing every branch: the comments describe them | Owner's rule, applied by Claude | 2026-12-25 |

## 5. Dead ends (do not repeat)

- Uploading ready-squeezed `.br` files to Cloudflare. They cannot be used there; it squeezes by itself.
- Two matching rules in Cloudflare's `_headers`. Their values are joined with a comma. Take the inherited one away with `! Cache-Control`.
- Waiting for a low load average before heavy tests on a shared computer. The number stayed high while half the cores were idle, so helpers waited for hours. Measure real processor use.
- Running `test/edge.test.js` and `test/release.test.js` on a machine without `zip` and `unzip`. 17 tests fail with `spawnSync zip ENOENT`. A small Python stand-in was not enough either.
- Running invisible test browsers from the same Chrome app the owner uses. They swallowed links the owner opened. Use a separate browser through the variable `CHROME` where a tool offers it.
- `cf workers triggers routes list` does not exist in cf 1.3.0. Routes come through `cf deploy` or the dashboard.

## 6. Open questions for a human

- [ ] Any Cloudflare protection that has to be switched off for the move must be confirmed by the owner first (README, "The page next door", step 4). Recommended: switch off only what changes the page or stops visitors. Blocks step 5.
- [ ] Dance: somebody who hits one card in eight still wins 96 to 100 of 100 against every rival in the simulation. Too easy? Options: leave it, or make `tug()` in `shared/match.js` stricter. Recommended: watch real players first. Blocks nothing.
- [ ] Commit titles on the gag branches describe jokes. Squash them before they reach `main`? Recommended: yes, one neutral commit per branch.

## 7. How to run it

Prerequisites: Node 22 or newer (used: 22.23.5 on macOS, 24.23.0 on Linux), `zip` and `unzip` for the release tests.

```bash
npm ci --ignore-scripts
npm run dev                      # http://localhost:5190, for this computer only
npm run build && npm start       # production, one process, PORT sets the port
```

The server reads the page when it starts. Restart it after every build.

Build the page the way it is meant to go live, with the line under its own name:

```bash
LINE_HOST="live.fluffdown.com fluffdown.azurewebsites.net" npm run build
```

Environment variables (names only): `PORT`, `DATA_FILE` (save file), `PUBLIC_HOST`, `LINE_HOST`, `TRUST_PROXY`, `ROLE`, `RELAYS`, `RELAY_SECRET` and `STATS_KEY` (secrets, set in Azure by the release tool), `AZ_NAME`, `AZ_HOST`, `AZ_LINE` (release), `CLOUDFLARE_ZONE_ID` (Cloudflare tool), `SQUEEZE_DIR` and `VITE_CACHE` (own cache folders when several builds run side by side), `CHROME` (browser for tools).

Test data: none needed. The game has no accounts.

## 8. Verification status

"Suite" is every file in `test/` except `relay.test.js`. It ran in three groups on Linux, Node 24.23.0, together with `npx vite build`, which succeeded each time.

| Check | Commit | Result (2026-12-25) |
|---|---|---|
| `edge`, suite | `ff87139` | 692 passed, 1 failed (`where`), 1 skipped |
| `edge`, `test/relay.test.js` | `ff87139` | 32 of 32 passed |
| `edge-tools`, suite | `571a9a1` | 697 passed, 18 failed, 1 skipped. 17 failures: no `zip` on that machine. 1: `where` |
| `edge-tools`, `test/edge.test.js` and `test/release.test.js` on macOS | `ff7ab1d` | 12 of 12 and 10 of 10 passed |
| `edge-tools`, `test/relay.test.js` | `571a9a1` | 32 of 32 passed |
| `edge-tools`, complete suite on its last commit | `ff7ab1d` | Not run. It adds to `571a9a1` only the last commit of `edge` |
| `fun-start`, suite | `9c4e43b` | 618 passed, 0 failed, 1 skipped |
| `fun-fight`, suite | `e330856` | 685 passed, 0 failed, 1 skipped |
| `fun-gags-c`, suite | `637442e` | 751 passed, 0 failed, 1 skipped |
| `fun-dance`, suite | `83dc558` | 635 passed, 0 failed, 1 skipped |
| `fun-tennis`, suite | `c55633e` | 677 passed, 0 failed, 1 skipped |
| `fun-gags-a`, suite | `b2f9db2` | 751 passed, 0 failed, 1 skipped |
| `fun-gags-b`, suite | `7da67d8` | 751 passed, 0 failed, 1 skipped |
| `fun-update`, `fun-brain`, `fun-show` on their own | | Not run for this handover. Their authors reported green tests, but five in `test/friends.test.js` failed on `fun-brain` on a very busy computer and passed alone |
| Relay tests of the fun branches | | Not run for this handover |
| Real Chrome, real phones, sound by ear | | Not done for the final commits |
| Live site | `329698d` | `https://fluffdown.com/healthz` answered `{"ok":true,"homes":true}` at 18:55 IST |

Tests that sometimes fail on a busy computer. Run the file alone before calling it a fault: `speed.test.js` ("a match goes to the match server"), `town.test.js` ("one person with six robots wakes a sleeper"), `online.test.js` (two strangers within 6 s).

Quick check that your setup matches:

```bash
npm ci --ignore-scripts
node --test test/line.test.js test/newer.test.js   # expected: all pass
node --test test/where.test.js                     # expected until step 1 is done: one failure, server/files.js not found
```

## 9. Git map

- Commits of this branch over `main`: `git log --oneline origin/main..origin/edge-tools`, then this paper.
- Branches pushed with this handover:

| Branch | Tip | Built on |
|---|---|---|
| `edge` | `ff87139` | `main` + `3afe454` |
| `edge-tools` | `ff7ab1d` | `edge` |
| `fun-update` | `c86a909` | an older `main` + `1039330` |
| `fun-brain` | `5ddf5a9` | `fun-update` |
| `fun-show` | `1aae1fc` | `fun-update` |
| `fun-gags-a` | `b2f9db2` | `fun-show` |
| `fun-gags-b` | `7da67d8` | `fun-show` |
| `fun-gags-c` | `637442e` | `fun-show` |
| `fun-tennis` | `c55633e` | `fun-show` + `fun-brain` |
| `fun-start` | `9c4e43b` | `fun-update` |
| `fun-dance` | `83dc558` | `fun-update` |
| `fun-fight` | `e330856` | `fun-show` + `fun-brain` |

- Merge order: release `edge-tools` first. Then `main` into `fun-update`, then `fun-brain`, `fun-show`, `fun-gags-a`, `fun-gags-b`, `fun-gags-c`, `fun-tennis`, `fun-start`, `fun-dance`, `fun-fight`.
- Conflicts found with `git merge-tree` on 2026-12-25 (nothing was merged):
  - `edge-tools` with `fun-update`: `public/line.js`, `server/stats.js`, `src/main.js`, `src/net.js`, `src/town.js`. The cause is the pair `3afe454` / `1039330`.
  - `edge-tools` with `fun-tennis` or `fun-fight`, also: `public/privacy.html`, `server/index.js`, `server/stats.html`, `test/stats.test.js`, `tools/stats.mjs`.
  - `edge-tools` with `fun-start`, also: `public/privacy.html`, `server/stats.html`, `src/boot.js`, `src/stats.js`, `test/slow.test.js`.
  - `fun-gags-a` with `fun-gags-c`: `src/rivals.js`.
  - `fun-dance` with `fun-fight`: `src/avatar.js`. The author of `fun-show` says the version of `fun-dance` already holds all their changes. Not verified.
  - When `USES` in `vite.config.js` conflicts, join the two lists.
- Branches that are not pushed: section 11.
- Worktree used: a temporary folder on the original computer; not needed to continue.
- Stashes: None.

## 10. Files touched

This branch over `main`:

| Path | What changed / why |
|---|---|
| `src/line.js`, `public/line.js`, `src/net.js`, `src/town.js`, `src/main.js`, `src/stats.js` | Where home is, one rule for all |
| `src/newer.js`, `src/boot.js`, `src/oops.js` | A new version in two steps; errors never stop the game |
| `src/audio.js`, `src/guide.js`, `src/training.js`, `src/tracking.js`, `src/islandplay.js`, `src/page/` | Repairs of errors from real devices, faster start on a thin line |
| `server/files.js`, `server/index.js`, `server/relay.js`, `server/wire.js`, `server/stats.js`, `server/stats.html` | Policy, versions, origins, who is calling, counting |
| `tools/azure.mjs`, `tools/edge.mjs`, `tools/net.mjs`, `tools/check.mjs`, `tools/where.mjs`, `tools/stats.mjs` | Release, Cloudflare, live check, place of an error |
| `.github/workflows/live.yml` | Waits longer while a release is on its way |
| `public/privacy.html`, `README.md`, `index.html`, `package.json`, `vite.config.js`, `.gitignore` | Papers, line in the page, `npm run edge` |
| `test/*.test.js` | `edge`, `line`, `newer`, `release`, `oops`, `slow`, `where`, `stats`, `homes`, `games` |

The fun branches: `git diff --stat origin/main...origin/<branch>`.

## 11. Not in git

- **Four local branches with story surprises:** `fun-hic`, `fun-zomb`, `hide-menu`, `zombie-nobody-home`. They stay with the owner until they are live. A complete git bundle of all branches lies on the owner's computer. Without it, parts of the fun update are missing, and `fun-hic` also touches `src/dance.js` and `vite.config.js`.
- **A private handover** beside that bundle: exact release command, helper sessions, computers, design papers. Ask the owner.
- **`.azure-last/`** of the release folder: the way back to the version before. The release tool stops without it.
- **Logins:** Azure (`az login`), Cloudflare (`npx cf@1.3.0 auth login`), GitHub, ElevenLabs. The owner signs in personally.
- **Settings in Azure:** `STATS_KEY`, `RELAY_SECRET` and the names from section 7.
- **`sound-raw/`:** raw recordings. The finished ones are in `public/audio`.
- **Recordings of real people playing:** private, on the owner's computer only. Never into git, tests or reports.
- **`zombies-artbook/`:** untracked design folder in the owner's checkout, left out because it may hold surprises.
- **Background jobs:** None. Everything was stopped for the pause.

## 12. Rules and constraints

- Start nothing until the owner ends the pause of 2026-12-25.
- Never push to `main` before a release, never force. This repository is public.
- Finished, tested and repaired parts may go live without asking each time (owner's standing wish). Paid services, posts, e-mails and anything outside Fluffdown need a new yes.
- No story surprises in public code, comments, commit messages, pictures or messages to the owner. The owner wants to find them by playing.
- Fun first, one rule per world, nothing to study. The owner's lists are seeds, not tick lists.
- Only a player's fun name, country and flag are visible. No free chat, only fixed phrases. No rude gestures. The camera picture never leaves the device.
- Jokes are always on the robot, never on the player. Nothing red, no scolding. Reduced motion gets the same joke without shaking. Never a flash or flicker.
- Only the domain fluffdown.com may be touched at Cloudflare. Never print tokens, keys or account numbers.
- Old pages and new servers must work together, and the other way round.
- Source of these rules: the owner's instructions up to 2026-12-25. The repository has no `CLAUDE.md` or `AGENTS.md`.

## 13. Log

- 2026-12-25 — Floating islands went live (`329698d`). The Cloudflare move was built and rehearsed. Rivals, tennis jokes, loading picture, dance and fight were built in separate branches. The owner paused the work in the evening. Twelve branches and this paper were pushed as a checkpoint.

## 14. Resume prompt

Paste this into a new Claude Code session in a checkout of the repository:

```text
Continue the work handed over in docs/handover/2026-12-25-fluffdown-checkpoint.md
on branch handover/2026-12-25-fluffdown-checkpoint.
Run: git fetch origin && git switch handover/2026-12-25-fluffdown-checkpoint
Then run /handover resume docs/handover/2026-12-25-fluffdown-checkpoint.md
(or, without the skill: read that file fully, verify that the branch contains ff7ab1d,
run the quick check in section 8, report any drift, then start with section 3 step 1).
Follow section 12 rules. Ask before deciding anything listed in section 6.
```
