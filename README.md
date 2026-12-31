# Zork I · The Great Underground Empire

[Play the desktop adventure](https://zork.guygregory.com) · [Release notes](https://github.com/guygregory/zork/releases/latest) · [Changelog](CHANGELOG.md) · [Original source archive](zork1-master.zip)

![A white clapboard house beyond a mailbox at sunset](public/house.webp)

Explore the Great Underground Empire in first person. Start beside the mailbox, find a way inside the house and collect treasures for the trophy case. This independent adaptation runs the original Infocom story in your browser. It requires WebGL 2, a keyboard and a mouse. No account, server-side game logic, microphone or text entry is needed.

| West of House | Three stops on the field map |
| --- | --- |
| [![First-person view of the mailbox and boarded house](screenshots/west-of-house.jpg)](screenshots/west-of-house.jpg) | [![Visited rooms and recorded routes](screenshots/field-map.jpg)](screenshots/field-map.jpg) |

## Controls

| Input | Action |
| --- | --- |
| Drag or arrow keys | Look around |
| WASD, left Shift, left Ctrl | Move, run, crouch |
| E or left click | Interact |
| Hold E and release, or right click | Browse actions for an object |
| R | Browse everything nearby |
| Tab | Open inventory and combine items |
| M or Space | Travel and see the explored area |
| V | Speak, gesture or perform special actions |
| F | Toggle the brass lantern |
| T | Wait |
| J | Read the journal |
| Esc | Pause or dismiss a panel |
| F5 and F9 | Quick save and quick load |

The compass shows your heading. Gold diamonds mark directions you can try. Walking inside a location is free. Select an exit marker or a direction under Travel to enter another room. The original game controls when turns advance. Select **Field map** under Travel to review the six regional maps as you discover them. Arrows show trips recorded in one direction. You can use a known exit to an adjacent room. The maze stays uncharted. Pick an item in the inventory and choose a second object under **Use with** to combine, give, throw or use a tool. You can drag a portable item's model to turn it around. Change key bindings and field of view under Settings.

The speaker button mutes the whole game. Settings has independent controls for music, sound effects and ambience. Use headphones to hear the direction of nearby objects and creatures.

The game saves automatically in IndexedDB. The pause menu has ten manual slots, a portable JSON export and a matching import tool. Browser storage is local to the site and device. Export a save before clearing site data or moving to another device. Import only your own saves.

## Fidelity and current limits

The Release 119 story file (serial 880429) is taken from the ZIP in this repository. It controls the original puzzles, turns, combat, random events, deaths, score and ending. The renderer uses procedural room templates and selected landmarks. The presentation is a playable desktop work in progress. Rooms change at logical boundaries. Some objects and characters use simplified geometry. A full-score test exercises a particular route with a fixed random stream. Normal play is random, so the same route can play out differently.

Game logic runs in a Web Worker through ifvms.js. The adapter reads version-specific object flags, containment, exits, global variables and score. It submits the original commands behind contextual controls. The ZIL catalogue reconciles all 110 room identifiers and 315 travel entries, including four boat landings, with the compiled object table. The catalogue and test route contain spoilers.

## Development

Install Node 24, then run the following from the repository root.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run check` | Type check, verify rooms, test persistence, audit audio, reach every room, complete the 350-point story test and rehearse a release offline on Unix |
| `npm run catalogue` | Rebuild rooms.json from the supplied ZIP with unzip |
| `npm run bake` | Trace three bounces of indirect light for the house, cavern and temple room shells using g++, OpenMP and ImageMagick |
| `npm run build` | Build dist for local preview |
| `npm run test:browser` | After building dist, launch a preview on port 4173 and replay the adventure through menu buttons in Chromium |
| `npm run smoke` | Exercise controls, the opening sequence and save recovery against a running dev server, or set URL for another build |
| `npm run test:audio` | Verify Web Audio playback, positioning, volume controls, transitions and all 30 decodes against dist or URL |
| `npm run test:storage` | Verify manual save and restore, export, invalid file rejection and reimport against a running server |
| `npm run test:map` | Check six regional maps, travel actions and label fit at two desktop sizes |
| `npm run test:world` | Use a temporary server on port 5179 to render all 110 locations in Chromium and check browser and WebGL errors |
| `HDR=1 ROOM_IDS=64,27,33,52,178,47 npm run test:world` | Test the floating-point lighting path in six rooms on port 5181 |
| `node tests/render.mjs` | Capture representative rooms from the dev server to /tmp |
| `npm run publish:pages` | Run checks and regenerate docs for GitHub Pages |

Set SOURCE_URL for the save test to export from an older build and import into URL. Set CAPTURE_DIR to save a screenshot of each room during the world test. The test suite takes genuine snapshots of the adventure by following the winning route and exploring optional branches from saves.

Playwright uses /usr/bin/chromium by default. Set CHROME to use a different executable. The browser replay injects a repeatable random stream into its **local test worker only**. No test command entry or debug controls are exposed on the public site.

The site's configured publishing source is **main /docs**. Commit the regenerated docs directory with the source changes. GitHub runs its Pages build and deployment on push. Preserve the CNAME and .nojekyll files in public. Verify the deployed build at https://zork.guygregory.com.

## Releases

Each release commit must include the version in package.json and package-lock.json, a dated entry at the top of [CHANGELOG.md](CHANGELOG.md), and the matching tested build under docs. The first paragraph is the player-facing summary. Put the list of changes and any known limitations below it.

1. Run `npm run publish:pages`, `npm run build`, `npm run test:browser`, `npm run test:audio` and `npm run test:world`. Preview the release notes with `npm run release:notes`.
2. Commit the changes to main and push. Verify the GitHub Pages deployment for that commit and run `URL=https://zork.guygregory.com/ npm run smoke`.
3. Run `npm run release` using an authenticated GitHub CLI with permission to create releases. The command checks that the working tree is clean and HEAD matches the remote main commit. It publishes and verifies the matching version tag, player-facing notes and links to the versioned changelog and game download.
4. Use `npm run release:verify` to check the public notes, tag and published files. Verify the ZIP contents and any separate attachments. Use a fresh version number for subsequent releases. Never move an existing tag to another commit.

The offline test uses a temporary Git repository and a simulated GitHub CLI. It checks that an unpushed commit and duplicate version are refused, the changelog matches the release, and an upload failure leaves the release intact.

The GitHub source ZIP always contains the built game in `docs/`. The command also tries to attach a smaller web ZIP, a SHA-256 checksum and the full changelog. If GitHub denies uploads, the public release, download and changelog links stay available. Use `npm run release:bundle` at the release commit to prepare the separate files locally without publishing. The script prints their location.

The web ZIP can be served from any static HTTP server. For a local copy, extract it and run `python3 -m http.server 8080 --bind 127.0.0.1` from the extracted directory. Visit [localhost](http://127.0.0.1:8080/). The worker and story require HTTP. Transfer saves through Export and Import if switching origins.

## Production assets

The renderer uses Three.js and custom shaders, offline irradiance atlases, physically based materials, shadow maps, a moving lantern, animated water and locally rendered vegetation. The light baker models shared static shells. Detailed furniture and moving objects are lit at runtime. The custom lighting pass uses a 16-bit floating-point framebuffer and three sizes of highlight diffusion when available, followed by ACES tone mapping to sRGB. Auto mode bypasses the extra passes for software rendering. Repeated solid details share instanced geometry. The room geometry includes cave portals based on the original compass bearings and hand-placed landmarks that reflect the story flags. Native HDR monitor output and a mobile release remain future work.

The original score has 16 instrumental cues generated with ElevenLabs Music v2.5. Listen to individual tracks in Credits. The sound design uses 30 recordings generated with ElevenLabs Sound Effects v2. Eight ambient loops crossfade according to the location, even if an encounter changes the music. The engine positions interactions and creatures relative to the camera. Footsteps follow the ground material and distance walked. All audio is bundled in this repository. [Listen to a short mix of 13 recordings](samples/foley-v0.4.0.mp3).

The [audio ledger](audio.jsonl) records the generation IDs, selected files, prompts, durations and reported costs. The selected ID for each effect is at the top level. Its four candidates are listed under `takes`. The cost of a group includes all four takes. Sum the top-level costs once. The 16 tracks cost 7,200 credits and the effects cost 996 according to the provider's integer generation charges. The total is 8,196 of the 80,000 project credits. The unrounded pricing data is also recorded for each take. The budget test uses the higher of the reported charge and the rounded-up price for each take.

The [effect manifest](src/sfx.json) holds the individual clip levels and start offsets. Run `python tools/effects.py` to check the local library and credit balance without spending credits. All current clips are present. The optional v3 generation path is for missing cues only. It requires an explicit `--generate` flag and private `ELEVENLABS_API_KEY` and `VERIFIED_V3_MAX_CREDITS_PER_SECOND` settings. Reconcile interrupted requests before generating more. Keep credentials out of the client and repository.

## Credits and licences

* Zork I by Marc Blank, Dave Lebling, Bruce Daniels and Tim Anderson, published by Infocom. Source release © 2025 Microsoft, [MIT licence](public/LICENSE.txt). This independent adaptation claims no ownership of the original trademarks.
* [ifvms.js](public/ifvms.txt), Three.js, idb-keyval, Cinzel and EB Garamond. See [third-party notices](public/notices.txt).
* [Poly Haven](https://polyhaven.com) CC0 materials and evening_meadow sky. Tree cutouts rendered in Blender from fir_tree_01, tree_small_02 and pine_tree_01. Title artwork generated with OpenAI.
