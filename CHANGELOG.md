# Changelog

Each edition below is a version of the 3D adaptation. Infocom's original story remains Release 119, serial 880429.

## 0.4.0 — 2026-12-31

Listen for the mailbox hinge, the creak of the house and the rush of water underground. This release adds 30 sound effects and ambience recordings to the existing 16-track score. Saves from versions 0.2.0 and 0.3.0 remain compatible.

[Listen to the 23-second sound preview](https://raw.githubusercontent.com/guygregory/zork/v0.4.0/samples/foley-v0.4.0.mp3) · MP3, 552 KiB

To start playing, drag to look around, use **WASD** to move and click the mailbox. Press **R** for nearby objects, **Tab** for inventory and **M** for travel and the field map.

### Sound in the world

- Added eight looping environments for the meadow, woods, house, caves, mines, river, falls and dam. Ambience fades between locations and continues through changes in the music.
- Added distinct footsteps on grass, wood and rock. The cadence follows distance and running speed. Footsteps stop when you board a boat.
- Added 19 cues for objects, encounters and events. A sound can come from the position of an object or creature. Entering darkness can bring a sound from behind you.
- Connected the effects to the results of story actions. A failed attempt to reopen the mailbox stays silent, for example. Restoring a save does not repeat the last interaction.

### Audio controls

- Adjust **Music volume**, **Sound effects** and **Ambience** separately in Settings. Changing the effects level previews the mailbox sound.
- The speaker button now mutes all three channels together. Unmuting after travel restores the current location's ambience.
- The score uses ElevenLabs Music v2.5. All 30 effects use ElevenLabs Sound Effects v2. The game serves the audio files locally without contacting ElevenLabs during play.

### Compatibility

- This desktop release requires WebGL 2, a keyboard and a mouse. Headphones help with directional sounds.
- The original Release 119 story, 350-point scoring, room boundaries and save format are unchanged. Some locations share scenery and ambient recordings.

## 0.3.0 — 2026-12-31

Explore the Great Underground Empire in first person using the original story, with a compass, more detailed environments and direct controls for climbing, boating and using objects together. Desktop saves from 0.2.0 remain compatible.

To get started, drag to look around, use **WASD** to move and click the mailbox. Press **R** for nearby objects, **Tab** for inventory and **M** for travel and the field map.

### Exploring the world

- Added six regional field maps. They show only the places and routes you have discovered and leave the maze uncharted.
- Added a compass that shows your heading and marks possible exits. Move the pointer over an object to see its primary action.
- Added direct interactions for the climbable tree, stairs, ladder, grating and barrow entrance. The Travel menu now includes the original boat landing commands.
- Shaped cave walls and tunnels around the story’s exits, including diagonal passages. Updated the white house, forest, dam, mirror chambers, mine shaft, gallery, dome, tomb and riverbank.
- Added moving water and spray at Aragain Falls, reflective mirrors, more detailed creatures and a brass lantern that can be seen while exploring underground.
- Added surface detail and optional HDR lighting with a fallback for software rendering. The final image is displayed in sRGB.

### Controls and fixes

- Show the most relevant actions first when combining two objects. Other combinations remain available under Other actions.
- Offer object choices when the story asks which item to use. Controls reflect reassigned keys.
- Fixed the interaction target on the first frame, the camera orientation when leaving a lit interior, and dismissal of the end screen.
- Fixed the map recording duplicate passages and prevented hidden entrances from appearing prematurely.
- Kept the original turn, combat, score, death and puzzle systems. Added tests that reach all 110 rooms through play and check 315 travel entries against the supplied source.

### Current limits

- Designed for desktop browsers with WebGL 2, a keyboard and a mouse. Travel changes locations at the original room boundaries.
- The game includes 16 original tracks made with ElevenLabs Music v2.5. Sound Effects v3 clips are pending. The controls for those effects stay hidden until clips are available.
- The art uses shared procedural geometry and handcrafted landmarks. Mobile controls and native HDR display output are future work.

## 0.2.0 — 2026-12-31

First public desktop build, published on GitHub Pages.

- Ran the bundled Zork I Release 119 story in a browser worker, using the original source archive in this repository.
- Added a 3D world, first-person controls, contextual commands, inventory inspection, journal, map and treasure scoring.
- Added autosaves, ten manual save slots, quick save and restore, and portable save files.
- Added an original score, locally stored materials and indirect light baking.
- Verified a 350-point route with a repeatable test-only random stream.
