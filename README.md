# Zork I · The Great Underground Empire

[Play on mobile or desktop](https://zork.guygregory.com) · [Watch the 51-second walkthrough](https://zork.guygregory.com/walkthrough/) · [Release notes](https://github.com/guygregory/zork/releases/latest) · [Changelog](CHANGELOG.md) · [Original source archive](zork1-master.zip)

![A white clapboard house beyond a mailbox at sunset](public/house.webp)

Explore the Great Underground Empire in first person. Start beside the mailbox, find a way inside the house and collect treasures for the trophy case. This independent adaptation runs the original Infocom story in your browser. It requires WebGL 2 and supports touch or a mouse and keyboard. No account, server-side game logic, microphone or text entry is needed.

| West of House | Three stops on the field map |
| --- | --- |
| [![First-person view of the mailbox and boarded house](screenshots/west-of-house.jpg)](screenshots/west-of-house.jpg) | [![Visited rooms and recorded routes](screenshots/field-map.jpg)](screenshots/field-map.jpg) |

| Sunlight in the kitchen | The dam lobby by torchlight |
| --- | --- |
| [![Light through a kitchen window falls across the boards and the table](screenshots/kitchen.jpg)](screenshots/kitchen.jpg) | [![Wet tiles catch the light beneath the dam’s arched windows](screenshots/dam-lobby.jpg)](screenshots/dam-lobby.jpg) |

On desktop, hold **G** in either room to see how sunlight bouncing off the floor lights the rest of the room. [Compare the dam lobby at the same exposure](RENDERING.md#compare-bounced-light).

The [walkthrough](https://zork.guygregory.com/walkthrough/) includes 12 scenes with sound, optional English captions and links to individual chapters. Jump to the [rug and trapdoor](https://zork.guygregory.com/walkthrough/#living-room) or the [troll encounter](https://zork.guygregory.com/walkthrough/#troll-room). The game loads independently of the video.

## Controls

### Phone and tablet

Move the stick on the left with one thumb and swipe the scene with the other to look around. Push gently to line up a doorway, or push farther to walk faster. Release the stick to stop and it fades back into the scene. Two fingers can move independently without zooming the page.

Aim the dot at an object to see its name below the dot and on the **bottom-right button**. Swipe across the name to keep looking around. Tap the button for the action shown. To see more choices, hold until the hint says **Release for options**, then lift your thumb. For a direction like **Go South**, a tap travels immediately and a hold opens the route list. The direction stays visible when you aim at it. You can also tap an object directly. Use **Nearby** to find small objects, reach **Speech & gestures** or inspect something out of view.

Tap the down arrow on **Menu** to slide out **Travel**, **Inventory**, **Nearby**, **Action** and **Journal**. Tap the up arrow to tuck them away. The shortcuts start hidden and stay open or closed as you move between rooms. In Travel, drag the field map to see more of a region, then tap a room to see its routes.

The **Options** cog pauses the game. Use it for sound, saves, settings, controls and the journal. Adjust **Look speed** and **Caption size** in Settings.

[Portrait controls](screenshots/mobile-portrait.jpg) · [Landscape controls](screenshots/mobile-landscape.jpg)

### Keyboard and mouse

| Input | Action |
| --- | --- |
| Drag or arrow keys | Look around |
| WASD, left Shift, left Ctrl | Move, run, crouch |
| E or left click | Use the primary action |
| Hold E and release, or right click | Browse actions for an object |
| R | Browse everything nearby |
| Tab | Open inventory and combine items |
| T or Space | Travel and see the explored area |
| C | Show or dismiss Controls |
| V | Speak, gesture or perform special actions |
| F | Toggle the brass lantern |
| M | Wait |
| J | Read the journal |
| H | Hide or restore the heads-up display |
| Hold G | Preview the scene without bounced diffuse light |
| O | Open Options and pause the game |
| Esc | Pause or dismiss a panel |
| F5 and F9 | Quick save and quick load |

Point at an object with the mouse or aim the centre dot at it. **E** acts on the object named by the prompt. Hold until the prompt reads **Actions**, then release to see other choices.

**Walking between rooms**

Face a marked exit and push the stick firmly forward or hold **W**. When **Go East** changes to **Going East**, keep moving forward. The bar fills over the last 1.25 seconds of your approach. Release the stick or key, turn away or strafe to cancel. Walking inside a location costs no turns. Press forward again after arrival to keep walking.

The game measures the path to the walkable edge. A full push on the joystick or a normal walk covers 3.625 metres in 1.25 seconds. Sprinting covers 6.625 metres. A lighter push starts the bar closer to the edge. In a small room or after stopping near the exit, keep pressing forward at the edge until the bar fills.

You can also climb through the open kitchen window and use the White House stairs this way. Look down as you approach the open trapdoor. Opening a door, handling an object or fighting still requires an action. Switch off **Walk through exits** in Settings if you prefer to travel manually.

**Choosing a route**

On wide desktop screens the compass shows your heading and gold diamonds mark directions you can try. Tap or click an exit marker, use the action while aiming at it or choose a direction under **Travel** to go immediately. Use Travel to try a blocked path, feel your way in the dark or navigate the boat. Select **Field map** under Travel to review the six regional maps as you discover them. Arrows show trips recorded in one direction. You can use a known exit to an adjacent room. The maze stays uncharted.

Pick an item in the inventory and choose a second object under **Use with** to combine, give, throw or use a tool. You can drag a portable item's model to turn it around. Settings lets you adjust the field of view and, on desktop, change key bindings.

Story captions fade while you turn or walk. They leave the view clickable, including the ground below the text. On mobile, three dots mean more lines will follow automatically. Stand still to read them. Read the full text under **Menu → Journal** on mobile or press **J** on desktop. A mouse wheel also scrolls long captions.

On desktop, try holding **G** in the kitchen, then release it. The direct sun stays in place on the floor. Look at the wall beside the window to see how much light the floor sends back into the room. Exposure holds steady during the comparison. Press **H** first for an unobstructed view.

To keep the camera steady while you walk, turn **Camera sway** off in Settings. The game also respects your device’s reduced motion preference.

Use **Options → Sound** on mobile or the speaker button on desktop to mute the whole game. Settings has independent controls for music, sound effects and ambience. Use headphones to hear the direction of nearby objects and creatures.

The game saves automatically in IndexedDB. The pause menu has ten manual slots, a portable JSON export and a matching import tool. Browser storage is local to the site and device. Export a save before clearing site data or moving to another device. Import only your own saves.

## Fidelity and current limits

The Release 119 story file (serial 880429) is taken from the ZIP in this repository. It controls the original puzzles, turns, combat, random events, deaths, score and ending. The 3D world follows the story’s rooms, compass directions and changing object states. Movement within a room is continuous. Choosing an exit loads the next location, including when it is already visible in the distance. The White House, rivers, excavations, underground machinery and inhabitants are interpretations of the text. The engine shares scenery between views and uses simpler geometry for distant objects. On phones the game adjusts to portrait and landscape. Rendering speed and maximum detail depend on the device. A full-score test exercises a particular route with a fixed random stream. Normal play is random, so the same route can play out differently.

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
| `npm run bake` | Rebuild lighting, lamp visibility and echoes for the rooms and ending using Embree 4, g++, OpenMP and ImageMagick. See the [rendering guide](RENDERING.md) |
| `npm run build` | Build dist for local preview |
| `npm run test:browser` | After building dist, replay the 350-point route through menu buttons in Chromium and check that previous rooms are released. Set TOUCH=1 to play the full route by touch in portrait (port 4174). The desktop replay uses port 4173. |
| `npm run smoke` | Exercise controls, the opening sequence and save recovery against a running dev server, or set URL for another build |
| `npm run test:navigation` | After building dist, exercise walking, cancellation, buttons, shortcuts and the White House stairs in Chromium. Set URL to test another build. |
| `npm run test:mobile` | Test two simultaneous touches, page zoom, the shortcut drawer, object names, exit markers, actions, movement, the map and walk-through travel against dist or URL |
| `npm run test:audio` | Verify Web Audio playback, sword and landing timing, positioning, volume controls, transitions and all 71 sound effect decodes against dist or URL |
| `npm run test:acoustics` | Check 111 room responses and compare the browser’s stereo convolution at three sample rates |
| `npm run test:storage` | Verify manual save and restore, export, invalid file rejection and reimport against a running server |
| `npm run test:map` | Check six regional maps, travel actions and label fit at two desktop and three phone sizes |
| `npm run test:world` | Use a temporary server on port 5179 to render all 110 locations in Chromium and check browser and WebGL errors |
| `HDR=1 ROOM_IDS=64,27,33,52,178,47 npm run test:world` | Test the floating-point lighting path in six rooms on port 5181 |
| `npm run test:layout` | Check the arrival positions and replay the route against the collision geometry. Use `LEGACY=1` for earlier save positions |
| `npm run test:passages` | Aim at stairs and walkways with direction markers hidden and verify each command against Release 119 |
| `npm run test:props` | Render the inventory models and check their framing |
| `npm run test:equipment` | Check both ends of the field-of-view slider with the lantern, sword, torch, match and candles |
| `npm run test:motion` | Step the animation clock through doors, traps, water, machinery and encounters |
| `npm run test:graphics` | Validate models, materials, decoded lighting atlases, stationary lights and attribution |
| `npm run test:materials` | Check texture variation, height scans, oblique views and the shadows cast by raised edges |
| `npm run test:optics` | Check refraction through water, droplets and the brightness of highlights over fine ridges |
| `npm run test:shadows` | Check lamp visibility, colour transfer across a partition and exposure response in WebGL |
| `npm run test:occlusion` | Check contact shading against empty floors at multiple render scales |
| `npm run test:penumbra` | Exchange two blockers at different heights and check the shadow edges on stone, water and the bed |
| `npm run test:programs` | Compile and link all scene materials in both quality tiers, including those outside the camera’s field of view |
| `npm run test:interface` | Check direction labels against light and dark surfaces and test scrolling, automatic caption pages on phones and pausing the story captions |
| `npm run test:display` | Check the WebGPU highlight transfer, graphics-device loss and the sRGB fallback |
| `npm run test:rendering` | Compare the same views with and without instance culling and reflection clipping |
| `npm run test:landscape` | Check opening downloads, then compare cached and rebuilt forest views after carrying out actions |
| `npm run test:stability` | Test for flicker as the viewpoint moves ten micrometres, facing both ways |
| `node tests/render.mjs` | Capture representative rooms from the dev server to /tmp |
| `npm run publish:pages` | Run checks and regenerate docs for GitHub Pages |

Set SOURCE_URL for the save test to export from an older build and import into URL. Set CAPTURE_DIR to save a screenshot of each room during the world test. The test suite takes genuine snapshots of the adventure by following the winning route and exploring optional branches from saves.

Playwright uses /usr/bin/chromium by default. Set CHROME to use a different executable. The browser replay injects a repeatable random stream into its **local test worker only**. No test command entry or debug controls are exposed on the public site.

The site's configured publishing source is **main /docs**. Commit the regenerated docs directory with the source changes. GitHub runs its Pages build and deployment on push. Preserve the CNAME and .nojekyll files in public. Verify the deployed build at https://zork.guygregory.com.

## Releases

Each release commit must include the version in package.json and package-lock.json, a dated entry at the top of [CHANGELOG.md](CHANGELOG.md), and the matching tested build under docs. The first paragraph is the player-facing summary. Put the list of changes and any known limitations below it.

1. Run `npm run publish:pages`, `npm run build`, `npm run test:browser`, `npm run test:mobile`, `npm run test:navigation`, `npm run test:audio` and `npm run test:world`. Preview the release notes with `npm run release:notes`.
2. Commit the changes to main and push. Verify the GitHub Pages deployment for that commit and run `URL=https://zork.guygregory.com/ npm run smoke`.
3. Run `npm run release` using an authenticated GitHub CLI with permission to create releases. The command checks that the working tree is clean and HEAD matches the remote main commit. It publishes and verifies the matching version tag, player-facing notes and links to the versioned changelog and game download.
4. Use `npm run release:verify` to check the public notes, tag and published files. Verify the ZIP contents and any separate attachments. Use a fresh version number for subsequent releases. Never move an existing tag to another commit.

The offline test uses a temporary Git repository and a simulated GitHub CLI. It checks that an unpushed commit and duplicate version are refused, the changelog matches the release, and an upload failure leaves the release intact.

The GitHub source ZIP always contains the built game in `docs/`. The command also tries to attach a smaller web ZIP, a SHA-256 checksum and the full changelog. If GitHub denies uploads, the public release, download and changelog links stay available. Use `npm run release:bundle` at the release commit to prepare the separate files locally without publishing. The script prints their location.

The web ZIP can be served from any static HTTP server. For a local copy, extract it and run `python3 -m http.server 8080 --bind 127.0.0.1` from the extracted directory. Visit [localhost](http://127.0.0.1:8080/). The worker and story require HTTP. Transfer saves through Export and Import if switching origins.

## Production assets

The renderer combines Three.js with custom scene builders, shaders, visibility tests and an offline Embree light baker. The [rendering guide](RENDERING.md) explains how to reproduce a view, edit a room and rebuild its light. The scenery, packed materials, music and sound effects ship with the game. The browser loads them as needed.

**HDR lighting** uses half-precision floating point for the world, reflections and light shafts. It also adds contact shadows, bloom and exposure adaptation. These work on ordinary sRGB screens. On a compatible high-dynamic-range screen, **HDR display** can send the brighter highlights through WebGPU. The game falls back to sRGB if the browser or display cannot present them. **Adaptive quality** can reduce sampling and resolution on slower hardware. During severe stalls it can also pause background animation while the camera is still. Software rendering defaults to the lighter path and can take much longer to load. For the best experience, enable graphics acceleration in your browser. Use **Settings** to control quality, field of view and eye adaptation.

The original score has 16 instrumental cues generated with ElevenLabs Music v2.5. Listen to individual tracks in Credits. The sound design uses 71 recordings for 55 cues, generated with ElevenLabs Sound Effects v2. The ElevenLabs connector did not accept v3 when these clips were made. Nine background recordings crossfade as you move between locations. Open the kitchen window to hear the meadow through the sash. Listen for the cellar beneath the open trapdoor, the pumps across the river and the crackle of the tenth loop at a torch or brazier. Eight types of footstep distinguish surfaces from dry leaves to pools of water. Drips and seven of the walking surfaces rotate between performances, avoiding immediate repeats. The game adds reflections from the surrounding surfaces with Web Audio. These change as you enter different rooms. The songbird’s wingbeats, the Cyclops’s footsteps and the sound of the wall breaking follow the animation clock, including pauses. All audio is bundled in this repository. [Listen to a short mix of 13 recordings](samples/foley-v0.4.0.mp3).

The [audio ledger](audio.jsonl) records the generation IDs, selected files, prompts, durations and reported costs. Each effect has a primary take ID and, where applicable, extra performances under `alternates`. Its four candidates are listed under `takes`. The cost of a group includes all four takes. Sum the top-level costs once. The 16 tracks cost 7,200 credits and the effects cost 1,704 according to the provider’s integer generation charges. The total is 8,904 of the 80,000 project credits, leaving 71,096. The unrounded pricing data is also recorded for each take. The budget test uses the higher of the reported charge and the rounded-up price for each take. This more conservative calculation gives 9,008 credits used.

The [effect manifest](src/sfx.json) holds the individual clip levels and start offsets. Run `python tools/effects.py` to check the local library and credit balance without spending credits. All current clips are present. The optional v3 generation path is for missing cues only. It requires an explicit `--generate` flag and private `ELEVENLABS_API_KEY` and `VERIFIED_V3_MAX_CREDITS_PER_SECOND` settings. Reconcile interrupted requests before generating more. Keep credentials out of the client and repository.

## Credits and licences

* Zork I by Marc Blank, Dave Lebling, Bruce Daniels and Tim Anderson, published by Infocom. Source release © 2025 Microsoft, [MIT licence](public/LICENSE.txt). This independent adaptation claims no ownership of the original trademarks.
* [ifvms.js](public/ifvms.txt), Three.js, three-mesh-bvh, meshoptimizer, idb-keyval, Cinzel, EB Garamond and [UnifrakturMaguntia](public/unifrakturmaguntia.txt). See [third-party notices](public/notices.txt).
* CC0 models, scans, skies and materials from [Poly Haven](https://polyhaven.com), and Open Access works from [The Metropolitan Museum of Art](https://www.metmuseum.org). See [art credits and source links](public/art.txt). Title artwork generated with OpenAI.
