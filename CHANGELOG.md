# Changelog

Each edition below is a version of the 3D adaptation. Infocom's original story remains Release 119, serial 880429.

## 0.7.4 — 2027-01-02

Aiming at the thief now offers **Attack**. The old **Close** prompt wasted a turn and could give the thief time to recover.

### Enemy encounters

- Removed **Close** from the thief’s actions on mobile and desktop. You can still examine him, give him items and choose a weapon through Inventory.
- Added tests for leaving and returning after combat, including a save on move 13 and a return to the Troll Room on move 63. The original story still determines whether an opponent is unconscious or dead.

## 0.7.3 — 2027-01-02

On mobile and desktop, the 1.25-second exit countdown now runs while you walk. Keep moving forward and you’ll normally enter the next room as you reach the edge.

### Walking through exits

- The countdown starts about 3.625 metres from the edge at walking speed or with a full push on the joystick. It starts 6.625 metres away when sprinting and closer with a lighter push.
- The game checks the walkable path, so you can pass a direction marker and keep moving to the edge. The open kitchen window, stairs and open trapdoor use their own thresholds.
- Release forward, turn away or strafe to cancel. If you start close to the exit, keep pressing forward at the edge for the rest of the 1.25 seconds.

## 0.7.2 — 2027-01-02

On mobile, tap **Menu** to slide five shortcuts into view. The **Options** cog beside it opens the pause menu. You can now read object names and exit directions where you’re looking.

### Mobile controls

- **Menu** starts closed. Tap the down arrow to reveal **Travel**, **Inventory**, **Nearby**, **Action** and **Journal**. Tap the up arrow to hide them again. Your choice carries over from room to room.
- **Options** pauses the game and gives you access to sound, saves, settings, controls and the journal. With a keyboard, press **O** for Options or **J** for Journal.
- Aim at an object to see its name below the centre dot and on the action button. You can swipe through the name to keep looking around.
- Direction markers stay visible when you aim at them, including diagonal exits.

## 0.7.1 — 2027-01-01

The current action is now within reach of your right thumb. The joystick sits higher on the left and fades when you lift your thumb.

### Mobile controls

- Tap the translucent button at the bottom right to perform the action shown. Hold it until the hint reads **Release for options**, then lift your thumb to see other choices.
- Tap a direction such as **Go South** to travel. Hold it and release to see routes without spending a turn.
- The joystick brightens as soon as you touch it. In portrait, story text appears above the centre dot so your thumbs leave it visible.
- **Controls** is still available in **Menu**. Removing its shortcut leaves five buttons at the upper right.

Desktop controls and existing saves are unchanged.

## 0.7.0 — 2027-01-01

Explore with both thumbs. Move with the joystick at the lower left, swipe the scene to look around and tap the action above the centre dot. The mobile game keeps the page at its original scale while you play.

### Walking and looking

- Push the stick forward or back to walk, or sideways to strafe. A light push makes small adjustments. Release either thumb and the other keeps working.
- Face an exit and keep pushing forward for 1.25 seconds to cross. Release, turn or strafe during the countdown to cancel. After arriving, lift your thumb and push again.
- Opening a menu, rotating the device or leaving the page stops movement. A two-finger gesture won't activate an object when you lift your thumbs.

### Actions and menus

- Tap the large action above the crosshair, or tap an object directly. Hold the action until it says **Actions** and release for other choices.
- The six shortcuts move to the upper right, with icons and labels in place of keyboard hints. They stack in portrait and form a row in landscape.
- **Menu** now includes **Sound** and **Journal** on mobile. The fullscreen button is gone from the touch layout. **Controls** explains touch gestures.
- Swipe the field map to explore, then tap a room for routes. You can still scroll menus with one finger and enlarge captions in Settings.
- Three dots under a long description mean there’s more to read. The next lines appear automatically. Moving, looking around or opening a menu pauses the reading time.
- Desktop controls and existing saves carry over.

### Longer sessions

- Leaving a room now frees its scenery for reuse or cleanup. This reduces memory use on long trips through the house and underground.

## 0.6.0 — 2027-01-01

Walk straight toward a marked exit and hold **W** to go through. When **Go East** changes to **Going East**, a bar gives you 1.25 seconds to stop. Release forward, turn away or strafe to cancel. Press forward again after arriving to keep exploring.

### Moving between rooms

- Walk through the open kitchen window in either direction, climb the White House stairs or look down and approach the open trapdoor to descend.
- Opening a window, collecting items and fighting still take an explicit action. You can use **E**, click a marker or open **Travel** to move immediately. **Settings → Walk through exits** lets you turn walking between rooms off.
- A menu or a loss of focus cancels a crossing. Walking within a room and stopping before an exit cost no turns.

### Controls and lighting

- **T** opens Travel. **Space** still works. Wait moves to **M**. Existing custom shortcuts carry over.
- The bottom bar adds **E Action** and **C Controls**. Press **C** again to return to the game. **J** still opens the journal from the keyboard.
- On small screens the shortcuts wrap into two rows. Long room descriptions show whole lines, even at the largest caption size.
- Loading screens say **Loading**. Look up the kitchen stairs to see the sunlit steps fade into a dark attic.

### Scene fixes

- The boat now rests along the bank at White Cliffs Beach, leaving the north path clear.
- The troll keeps a steady grip on the axe until the sword strikes, even if you attack midway through a breath.

## 0.5.0 — 2027-01-01

Look through the kitchen window, cross the sunlit floorboards and take the brass lantern underground. This edition rebuilds the scenery and lighting in all 110 locations and the ending. Infocom’s Release 119 still controls the story, puzzles and 350 points.

[Watch the 51-second walkthrough](https://zork.guygregory.com/walkthrough/) with optional English captions. Jump straight to the [rug and trapdoor](https://zork.guygregory.com/walkthrough/#living-room) or the [sword strike in the Troll Room](https://zork.guygregory.com/walkthrough/#troll-room).

Drag to look around, move with **WASD** and click the mailbox to get started. Press **R** for nearby objects, **Tab** for inventory and **M** to travel.

### The White House and forest

- The mailbox flag drops as the lid swings open. A sliding tray brings the leaflet within reach. Close the lid and the tray slides back inside, taking the leaflet with it if you left it there.
- Weathered clapboards, boarded windows and wildflowers surround the house. Look through the streaked glass for hydrangeas and the path past the kitchen. A brass ring lifts the sash.
- The new oak staircase has turned spindles and painted panels. From the attic landing you can see sunlight fall on the kitchen floor.
- The rug slides over a recessed brass pull and flush iron straps. New timber ledges seal the trapdoor edges, and light reaches the cellar stairs as the door opens.
- Brass reading lamps light 222 individual book spines in the living room. The books stay in order as the story changes.
- Rebuilt the climbable oak from roots to canopy. A songbird can visit its branches or the surrounding forest.

### Underground

- The Gallery has a new treasure painting of Aragain Falls. The empty frames have engraved labels and torn linen. In the Studio, look for the White House in a charcoal study pinned to the easel.
- The chasms have daylight shafts, limestone shelves and a southwest stair leading to the East-West Passage. Click the crack to go south.
- Cut shafts of daylight through sixteen cave ceilings. The lantern catches the edges of the deep axe marks in the Troll Room.
- Added clusters of translucent calcite along the maze walls. Water collects on the stalactites and falls into the clear spaces between the crystals. Each drop bends the light and sends ripples across the floor.
- Added a view over the balcony in the Dome Room. The rope winds around the rail, falls and swings to a stop.
- In the Egyptian Room, daylight passes between the lotus columns onto the sarcophagus. Look up for six framed ceiling paintings.
- Added rough timber supports to the mine. Look for split ends, chipped edges and iron plates bolted through both sides of the posts.
- Gave the mines working machinery, dressed the chambers with carvings and metalwork, and added excavated sand, worn steps, broken masonry and moving dust.
- The rusted lip now wraps around the tool tray in the Maintenance Room. This fixes a flicker under the rack.

### Water and shoreline

- Reworked the canyon, river, reservoir, falls and dam. Water levels, reflections, gates and spray follow changes in the story. Look for the opening in the White Cliffs from the new inflatable boat.
- Water at Aragain Falls breaks into uneven streams. The spray trails behind the falling water and spreads as it descends toward the pool.
- In shallow water, stones shift with your angle of view. Sunlight concentrates in moving patterns on the bed.
- Your boots leave prints on the beach, by the stream and in the Sandy Cave. Digging covers up prints on the mound. Tracks last until you leave the area or reload.

### Characters and equipment

- Modelled the inhabitants, their clothing and equipment. The explorer in the mirror walks and crouches with you, and carries the light you have in hand.
- The sword rings as it crosses the troll’s chest. If the blow knocks him out, he recoils, releases his axe and falls. You hear his body hit the floor, then the axe clatters against the rock.
- The troll and thief stay in view through a finishing blow. Black fog closes over them after contact. Slow frames, reduced motion and pauses preserve the order of the impact sounds.
- Look for the scar through the troll’s brow and the chipped tip of one tusk. Characters follow you with their eyes. Their eyelids move over the curved surface that reflects your light.
- Added close-up models for tools and treasures, glass that bends the view behind it and a separate camera pass for carried equipment.
- Set down the lit brass lantern and watch the shadows it casts from the floor. Strike a match and you can see it burn between your fingers for one turn.
- Matched footfalls, hand movement and camera sway to the distance walked. Sway settles as you catch your breath. Turn it off in Settings or use your system’s reduced motion setting.

### Lighting and reflections

- Hold **G** to compare a scene with and without bounced light. Release it to restore the lighting. This costs no game turns.
- Added light that bounces between surfaces, shadows from individual fixtures, and local reflections that change as you walk. Small objects cast contact shadows on their supports.
- The lighting engine separates open sky from light reflected off the floor and walls. Recesses receive less fill light than exposed surfaces.
- Sky reflections spread softly over the worn floorboards in the house. From the crest of the rainbow you can see reflections of the rails and the coloured steps in polished metal.
- Sun shadows soften with distance. Wet stone catches reflected light and ripples spread from footsteps and drips. The river, reservoir and wet deck reflect the scenery at their own heights.
- The lantern lights suspended mist and casts a gentler light on nearby faces. In the maze, shallow limestone rims collect at the edges of dripping pools.
- Close up, you can see the depth of the joints between boards, bricks and tiles. The lip of each joint can cast a shadow into the recess.
- Fine ridges spread bright glints across the surface, reducing sparkle as you turn.
- Fixed a speck on the compressor in the Machine Room that could appear on some graphics drivers.
- You can see into the flames on torches, candles and braziers. Sparks rise from the embers. Firelight keeps flickering on the walls when you turn away.
- Added exposure adaptation and optional HDR display output on compatible systems. Ordinary screens can use HDR lighting too.

### Controls, maps and saves

- The mouse and keyboard share one action prompt. Point at an object or aim the centre dot at it. Hold the interaction key until the prompt reads **Actions**, then release it for other choices.
- Sharpened direction labels and made the view clickable through captions. Captions step aside while you look around and the reading timer pauses under menus.
- The six field maps now have pen illustrations, contours and a compass rose. Select a location to highlight the paths you have travelled to and from it.
- The dead end in the coal mine now appears on the field map and retains the sounds of the mine. The four dead ends in the maze remain uncharted.
- You can export and import a save from either end of the dam walkway.

### Sound

- Added 25 sound effects, including the shovel, rope, glass, machinery, heavy footfalls and the winding of a clockwork bird. Timed cues wait for you when you open a menu.
- Drops in Damp Cave strike the ground in time with the ripples. Your boots sound different on stone, tile, grit, sand, wet ground, wood, grass and leaves. Footsteps and drops draw on 16 alternate performances.
- The kitchen window lets in sounds from the meadow. Torches, braziers, the trapdoor and distant machinery have their own positions in the room.
- Added echoes based on each room’s shape. Try listening to your footsteps in the house, the maze and the temple.

### Performance and compatibility

- Selecting **New Game** starts loading the models, materials and lighting for West of House alongside the engine.
- Shortened the wait for a new scene or an inventory close-up by retrieving compiler logs only when a shader fails to link.
- Reduced the time spent identifying the object under the pointer in scenes with thousands of pieces, including the dam.
- Added adaptive rendering, a scene loading indicator and recovery from a lost graphics context. Adaptive quality now responds to sustained slowdowns. On very slow machines, it can pause background animation while the camera is still. Press **H** to hide the interface for a clear view.
- Desktop browsers require WebGL 2, a keyboard and a mouse. Graphics quality depends on the browser and device. Software rendering uses a lighter scene and updates on demand.
- Movement inside each location is continuous. Use an exit or the Travel panel to change locations. The field map leaves the maze uncharted.
- Saves from 0.4.0 remain compatible. Use Export in the pause menu to keep a separate copy before moving to another browser.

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
