# Zork I · The Great Underground Empire

[Play the desktop build](https://zork.guygregory.com) · An independent first-person interpretation of Infocom’s interactive adventure. Work in progress.

The original Release 119 story runs in a Web Worker via ifvms.js. The presentation reads object relationships, flags, exits and scores from the story memory at input boundaries. The player chooses actions with the mouse or keyboard. The original parser receives the corresponding commands internally.

## Playing

Drag to look or use arrow keys. WASD moves within the current location. Point at objects and press E, or hold E for alternatives. Select compass markers or press M to travel. R lists nearby objects. Tab opens inventory, V opens speech and gestures, F toggles your lantern and J shows the journal. F5 and F9 save and load. Escape opens the pause menu. Saves live in the current browser’s IndexedDB.

## Development

Use Node 24 and run `npm ci`, then `npm run dev`. Run `npm run check` for type checks and game tests. `npm run build` outputs dist. `npm run publish:pages` checks and builds docs for GitHub Pages on main. Keep the CNAME and .nojekyll files in public. The published build needs no external API credentials.

The bundled ZIP is the source archive uploaded to this repository. The story and interpreter are copied into public so playing does not require a compiler. Treat the object IDs and bit masks as specific to serial 880429. The 3D layer uses shared procedural scenery across many locations. Some items have placeholder shapes and some original actions still need dedicated physical interactions. Full-score play and performance on all browsers remain under test.

## Attribution

* Original adventure by Marc Blank, Dave Lebling, Bruce Daniels and Tim Anderson, published by Infocom. Source release © 2025 Microsoft, [MIT licence](public/LICENSE.txt). This independent project claims no ownership of the original trademarks.
* [ifvms.js](public/ifvms.txt), Three.js, idb-keyval, Cinzel and EB Garamond. See [notices](public/notices.txt).
* [Poly Haven](https://polyhaven.com) CC0 textures and evening_meadow sky. Tree cutouts rendered in Blender from fir_tree_01, tree_small_02 and pine_tree_01. Title artwork generated with OpenAI.
* Original instrumental cues generated with ElevenLabs Music v2.5. See audio.jsonl for the production ledger. ElevenLabs cap is 80,000 credits inclusive of all attempts. Generated effects are reserved for Sound Effects v3.
