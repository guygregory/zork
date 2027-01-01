# Building and checking a scene

The game draws a room from the state of the original Release 119 interpreter. [Afterlight’s development notes](https://developers.openai.com/blog/building-afterlight-with-astra) inspired the workflow. Set up a repeatable shot, trace indirect light offline, then let the browser calculate the light and reflections that change with the player. The game uses Three.js for WebGL 2, math, glTF decoding and standard materials. The scene builders, lighting tools, shaders, motion, picking, collision and frame scheduling are in this repository.

This guide contains room names and examples of puzzle states. An ordinary build uses the art and light fields checked into `public/`. To play or work on the interface, install Node 24, run `npm ci` and `npm run dev`. No asset downloads, API keys or C++ compiler are needed for that build.

## Start with the view

Run commands in this guide from the repository root. The render tests launch their own temporary Vite server and use Chromium. Set `CHROME` to the path of the executable if it is outside `/usr/bin/chromium`.

```sh
# West of House, the kitchen and the dam lobby, looking four ways
ROOM_IDS=64,27,120 WIDTH=960 HEIGHT=600 HDR=1 MSAA=1 PAN=1 CLEAR=1 \
  CAPTURE_DIR=/tmp/rooms npm run test:world

# Near the kitchen door, looking west into the living room
ROOM_IDS=27 POSE='[0,4,0.02,3.14159]' WIDTH=960 CLEAR=1 HDR=1 \
  CAPTURE_DIR=/tmp/door npm run test:world

# The same approach before and after the dam controls change
STEPS=157,166 WIDTH=960 CLEAR=1 HDR=1 CAPTURE_DIR=/tmp/dam npm run test:world
```

[tests/atlas.mjs](tests/atlas.mjs) starts from the game file, follows the solution and explores side routes using saved states. `ROOM_IDS` selects from those visits. `STEPS` selects turns in [the test route](tests/solution.txt), starting at zero, and takes priority over `ROOM_IDS`. For an alternate route, pass a step and append commands in `ACTIONS`, separated by semicolons. None of this adds a level selector to the public build.

* `POSE` is a JSON array of X, Z, pitch and yaw. Positions are in metres and angles in radians. Y points up. A level camera with zero yaw looks down negative Z. The initial view in [src/arrival.ts](src/arrival.ts) is specific to each location. `POSES` accepts a JSON object keyed by room number or `step-166`.
* `CLEAR=1` hides the in-world exit markers. `STATS=1` prints calls, triangles, lights and resource estimates. The test uses an explicit `WIDTH` at native resolution. An omitted width selects a faster, reduced-resolution pass.
* `FINALE=1 ROOM_IDS=0` selects the final view. `RESTORE=1` tests WebGL context loss and recovery. `PORT` lets you run another diagnostic without reusing the same server port.

### Compare bounced light

In play, hold **G** to remove the bounced contribution from the baked probes, nearby surfaces and the carried light's secondary illumination. Release to restore it. Direct lighting, ambient sky, surface reflections, contact shading and shafts of light stay in the scene. The camera keeps its last exposure while the key is held.

| Holding G | Released |
| --- | --- |
| [![Dam lobby with bounced light disabled](screenshots/dam-lobby-without-bounce.jpg)](screenshots/dam-lobby-without-bounce.jpg) | [![Dam lobby with light bouncing from the tile onto the desk and walls](screenshots/dam-lobby.jpg)](screenshots/dam-lobby.jpg) |

Look at the underside of the tours desk and the wall above the lockers. The reflection of the arched window stays on the wet floor in both views.

For a repeatable comparison, run the following command. It draws each pose three times with the same simulation time, verifies that shaded pixels brighten, and compares the third draw against the first. The two saved views use the same tone mapping.

```sh
BOUNCE=1 RADIANCE=1 ROOM_IDS=27,120 WIDTH=1152 HEIGHT=720 HDR=1 MSAA=1 CLEAR=1 \
  CAPTURE_DIR=/tmp/relight npm run test:world
```

Look behind the starting camera and up at the ceiling. Walk right up to objects. Sight along reflective floors and inspect both sides of doors. Check the framing of the next decision with markers enabled. A view can look right from the start and still have a shrub growing through the back of a cabinet.

## Place the geometry

1. Find the object number in [rooms.json](rooms.json). [src/vm.js](src/vm.js) reads flags and containment from the story. Keep puzzle rules there in the original interpreter. The renderer can show a distant sack through a window, but it only offers actions on objects in the current state.
2. Follow the dispatch from [src/world.ts](src/world.ts). [src/craft.ts](src/craft.ts) supplies the shared builders. Put pivots at actual hinges, shafts and joints. Use a seeded stream for local wear and debris so an inventory change cannot rearrange a room. Give a selectable root its story ID just once. Decorative copies seen through openings should have no target.
3. Check the walkable surface, supports and sightlines. Register obstacles and ground heights together. [src/clearance.ts](src/clearance.ts) checks the space between hip and eye against irregular ledges. [src/targeting.ts](src/targeting.ts) handles interaction rays. Both need the full instance order, even if most instances are outside the frame.
4. Match the light source to an opening or a visible luminaire. [src/atmosphere.ts](src/atmosphere.ts) sets the sun angle, haze, exposure, probe volume and wetness. Build real gaps between window frames and bars. Use a stationary local light for a fixed lamp. Mark lights that move with a character or prop as portable. Mark changing assemblies `userData.transient` for the lighting export.
5. Rebuild every view that shares the changed static geometry. For example the dam lobby looks out over the crest, and the crest looks back through the entrance. Verify both in play. Separate rooms still load at the threshold, and long views often use smaller copies of the adjoining space.

## Rebuild the lighting

The offline tools use Linux, Node 24, a C++17 compiler with OpenMP, Intel Embree 4, ImageMagick with WebP support, and Chromium. The compiler looks for `embree4/rtcore.h` and links `-lembree4`. Set `CXXFLAGS` and `EMBREE_LIBS` for another installation path. Each invocation replaces the selected output files. Use a separate working tree for low-sample trials.

```sh
# Low-cost lighting trial
ROOM_IDS=120,178 SAMPLES=48 npm run bake

# Final quality for the same rooms, including lamp visibility
ROOM_IDS=120,178 SAMPLES=1536 OMP_NUM_THREADS=3 npm run bake

# Full rebuild, including the ending
npm run bake
```

The default runs all passes. `PASS=light` updates indirect light and sky visibility, `PASS=sky` updates the sky term on its own, `PASS=gloss` updates local radiance and `PASS=shadows` updates the stationary light depths and index. `PASS=echoes` rebuilds the room responses. To iterate on the tracer while keeping the same input meshes, export once and set `SCENES` to the resulting directory. Re-export after edits to materials, geometry, source positions or light levels.

```sh
export ROOM_IDS=27,75,85
export SCENES="$(mktemp -d)"
node tools/extract.mjs "$SCENES"
PASS=shadows npm run bake
PASS=light npm run bake
PASS=gloss npm run bake
PASS=echoes npm run bake
unset SCENES ROOM_IDS
```

[tools/extract.mjs](tools/extract.mjs) runs the scene builders in a browser. It expands instance transforms and records stationary triangles, their texture coordinates, tint, cutouts, emissive surfaces, lamp positions and the sky. [tools/bake.cpp](tools/bake.cpp) builds a ray acceleration structure with Embree. It follows up to five diffuse bounces. It evaluates source visibility at the secondary hits. Direct light on the receiver remains available for the live renderer to evaluate. The stained glass at the altar filters the sunlight along actual intersections with its aperture.

| Output | Data at production quality |
| --- | --- |
| `public/lighting/r<ID>.webp` | 168 × 1488. A 28 × 16 × 28 grid integrates 1,536 directions per probe into six ambient lobes. A denser floor plane and six surface projections use 768 rays per receiver. The atlas also contains an environment panorama. |
| `public/skylight/s<ID>.webp` | 168 × 1488. A lossless companion to the light atlas. At each probe, 768 first rays measure direct skylight and the fraction of the surrounding space open within 2.1 m. Floor and wall receivers use 384 rays. The panorama rows are empty. |
| `public/gloss/g<ID>.webp` | 400 × 400. A five-by-five array of local radiance maps at 2.28 m spacing. Each map has a 64 × 64 octahedral image with eight pixels of folded border and 64 rays per texel. |
| `public/shadows/l<ID>.webp` | A lossless 192-pixel-wide atlas of radial depths. Four sources share each row of tiles, one per channel. A room without stationary lights needs no file. |
| `src/probes.json` and `src/fixtures.json` | Available lighting fields and the positions and ranges used to match lamps to their depth channels. |

Preserve the alpha channels. They hold distances for matching a surface, correcting the parallax of a reflection or testing a shadow. The six projections only contribute where orientation and distance agree, so a moving object can stand in front of a lit wall without inheriting its shadow pattern. At most 16 stationary lights share an atlas. If the tracer reports that a lamp is inside a solid, inspect the emitter and casing before changing the light intensity.

The first segment of a path measures the sky directly visible from the receiver, including colour filters along the way. RGB stores this estimate using the same square root encoding as the diffuse atlas. The alpha channel stores local visibility. It ranges from 1/8 at contact to 1 in the open. The shader uses that value to attenuate the hemisphere fill. It subtracts the sky estimate from the total, then raises the indirect exposure gently on dark surfaces. Direct sky remains when comparing with **G**. The camera, shadow maps and exposure stay fixed during the comparison test.

At the top of the rainbow the nearest solid rock lies well outside the reflection grid. [The crossing export](tools/bridge.mjs) keeps the brass triangles of the banisters and samples the coloured transmission of the actual treads with a deterministic cutout screen. It runs only for the crest. From either bank the rainbow can disappear, so the permanent lighting there excludes it.

## Reflections of sound

The [mixer](src/sound.ts) plays a background recording and a small collection of local sounds in each scene. A source can share a story object's position, a fixture's world coordinates or a point fixed to the listener. Opening the kitchen window raises the gain and cutoff frequency of the outdoor sound without starting the clip again. Repeated turns retain playback and room changes fade each source out. The browser discards a late decode after a room change or mute.

At each foot strike, [the ground sampler](src/grain.ts) evaluates the two scales of the floor shader's repeating noise at the toe. This approximates the main water mask and accounts for pools below drips. Local scratches and debris only affect the rendered surface. The droplet clock emits one positioned sound as a bead strikes, without replaying missed drops on resume.

The same triangles serve a separate [acoustic pass](tools/echoes.h). For each location the tracer sends 12,288 rays out from an ear-sized region at the entrance. Each surface hit can contribute a return if the path back to the listener is clear. Sum travel distances, divide by 343 m/s and store the energy in low and high bands. The early bins span two milliseconds. Later bins grow wider. The [material estimates](tools/echoes.mjs) describe the main construction of the room. Perforated foliage absorbs more sound than bare stone.

A 38 Hz fourth-order high-pass filter on the effects and ambience buses keeps subsonic rumble out of the limiter. The score has a separate playback path. Test all room responses, the filter and browser convolution at 44.1, 48 and 96 kHz with `npm run test:acoustics`.

[The browser](src/acoustics.ts) turns those envelopes into a short [stereo impulse response](src/impulse.ts) at the device sample rate. It adds the result of convolution to the positioned sound effects. The direct sound follows moving sources, while the diffuse tail is an approximation shared by the whole location. The music and recorded ambience remain separate. Use `npm run test:acoustics` to check Web Audio output at 44.1, 48 and 96 kHz. Set `CAPTURE_DIR` to save the same three footsteps in four spaces as 48 kHz interleaved stereo float32 PCM.

## What changes each frame

* [Materials](src/lighting.ts) reconstruct the third tangent-space normal component. The blue channel in a `.nr.webp` map supplies roughness. [Surface variation](src/variation.ts) blends samples from a triangular lattice on rock, sand and plaster. Colour, normal and roughness use the same shifts and gradients. Masonry courses and floorboards keep their alignment.
* On 24 [tiled materials](tools/art/relief.json), alpha in the normal map stores the measured relief in 33 levels. The four numbers in each profile give the low point, modelled surface and high point on a 0 to 255 scale in the lossless 16-bit source scan, then the thickness in millimetres used by this game. [Parallax occlusion mapping](src/parallax.ts) follows a ray to the first visible surface. Albedo, normal and roughness use the coordinates of the hit and the original pixel footprint. A second ray tests the path to the sun. The geometric silhouette, baked lighting and collision shape use the original mesh. The software setting omits the parallax calculation. Use `npm run test:materials` to verify the displacement and its registration after compression.
* On a curved boulder, two vertices on a single triangle may face entirely different directions. The rock shader projects the material along all three axes and combines the colours and surface gradients at each pixel. To inspect it in raking lantern light, use `STEPS=12 POSE='[-1.432,-1.844,-0.109,0.657]' CLEAR=1`. The [axe marks](src/sanctuaries.ts) have a separate mesh with narrow grooves and raised lips.
* [Outcrops](src/outcrop.ts) use a second grain scale beyond walking distance. The coloured strata, rock gradients and the mouths of the river passages are registered to the survey shared by the adjacent landings. A wet cliff and its reflection sample the same coordinates. Walk right up to the White Cliffs passage in room 184, then look west from the boat in room 45.
* The [mountain horizon](src/heightfield.ts) samples a continuous height field around the viewer. Broad folds split into smaller ridges down the slopes. The [glacial deposits](src/moraine.ts) at their foot use the same horizon seen from the nearby forest. Check a complete turn to catch seams, including a turn in the reduced geometry setting.
* In the [chasm](src/rift.ts), the rim of the fissure, walls of the shaft and underside of the vault form a single surface. Each [limestone column](src/flowstone.ts) has a continuous fluted profile. The shelf underneath follows the line of the deposits. For the views across the gap and up into the sunlight, use `STEPS=57` with the standard camera and then with `POSE='[1.418,-0.851,0.826,2.037]'`.
* Sixteen [cave vaults](src/karst.ts) join the last ring of the surrounding wall to a fractured skylight. Its shaft follows the angle of the sun. Check the rim from underneath and the beam from the other side of the room. Room 155 also has roots at the opening.
* [Wrapped geometry](src/wrapped.ts) keeps separate texture coordinates across the cut of a closed grid. It welds vertex positions and calculates area-weighted normals on joined indices before restoring the draw order. The boat, cave skylight and distant mountains use this. On the [inflatable boat](src/raft.ts), the water beads and welds follow the surface coordinates as the boat rolls.
* [Sun shadows](src/penumbra.ts) in the highest lighting tier use the depth of nearby blockers to estimate the size of the penumbra. The solar half-angle is 0.00465 radians. The filter scales its search separately for each axis of the light camera, so the long view through the kitchen does not stretch its shadows. The direct renderer keeps the fixed filter.
* [Dappled light](src/dapple.ts) follows the dominant wave of the wind shader. For flexible leaves the red channel of the sun's colour attachment still contains the blocker depth. Green and blue hold the sine and cosine of the wave phase weighted by the leaf's flexibility, with alpha marking those casters. The penumbra filter uses those same depth reads to shift the sample disk. This approximation omits the faster leaf flutter. It requires no extra sun pass, is limited by the penumbra radius and stays off for software rendering and reduced motion.
* [Object contacts](src/contact.ts) project a loose item's actual footprint onto its support, including shelves and table tops. They update with the interpreter state. For the screen-space pass, sample the depth at the exact pixel centre. An interpolated comparison on a sloping floor can draw dark lines in empty space.
* [Local shadows](src/shadows.ts) follow the stationary light positions. The sun and carried beam have separate live shadow maps. [Reflected lantern light](src/lamplight.ts) samples the beam and visible colours to build a small volume with a dominant direction. It checks for intervening walls before transferring colour. This approximates one bounce. Light from a hidden surface may be missing.
* [Local reflections](src/gloss.ts) use the baked distance and direction fields. A [mirrored camera](src/reflections.ts) also draws above the water or wet floor under an oblique clipping plane. Wet floors, the river below the dam and the reservoir above it each keep their own view and clip plane. Water outside the camera frustum skips its draw. A stationary camera can reuse a reflection for 80 milliseconds unless the water level or lens changes. Very small shifts count against a subpixel limit measured from the last draw. A scissor above the reflected horizon omits unreachable rows while allowing for distortion by waves and filtering near the edge. [Transmission](src/refraction.ts) preserves the opaque scene’s colour and depth for refracted rays. The glass staircase can sample a further snapshot after the water and spray.
* A [refracted ray](src/underwater.ts) uses a water index of 1.333. It projects a point on the bed into the opaque depth buffer, estimates the vertical error and refines the path up to four times. Absorption uses the path length inside the water. At screen edges and behind foreground objects, fade to the original view instead of bending a boat or railing through the surface. [Sunlight](src/focusing.ts) samples the wind field at the estimated entry of a light ray. The area change of a small bundle of rays brightens and dims the bed. This local approximation omits unresolved short waves, secondary paths and contributions from outside the image. Check level and sloping beds, obstructions and bundle area with `npm run test:optics`.
* Some imported models assign all three corners of a triangle the same UV. On the compressor in the Machine Room, the anisotropic filter returned a nonfinite colour at pixel (1119, 274) on one Mesa driver. If a [colour lookup](src/variation.ts) fails, the shader interpolates the four surrounding texels directly. Run `RADIANCE=1 HDR=1 MSAA=1 WIDTH=1152 HEIGHT=720 ROOM_IDS=89 CLEAR=1 PAN=1 npm run test:world` to inspect the four directions. The test checks both the floating-point buffer and the final film output.
* [Small highlights](src/highlights.ts) sample the local change in surface slope across a pixel. Two independent slopes broaden a narrow GGX highlight. Measure the area they span in tangent space. A single crease has zero area, and very steep changes usually signal a texture seam. Suppress the latter to avoid halos in the wet caves. Water flattens both slopes. Apply the filter to direct light once. The mesh normal and the reflected views have their own filters. `STATS=1 npm run test:optics` compares the filtered result with 144 samples per pixel at three roughness values. Check both the error at each pixel and the total reflected energy. Simply dimming the brightest highlights can reduce the first while losing the second.
* For worn floorboards the planar reflection has five taps stretched along the screen's vertical axis. The footprint depends on the surface roughness, pixel density and angle of view. Compressing only the bright tail before the taps combine stops tiny patches of sky showing up as harsh discs. Water and puddles keep the tighter lobe.
* [The bookcases](src/bindings.ts) have two independent layouts. Each bank of rounded, ribbed spines shares a draw call. One texture holds the tooling and 222 title stamps. The shader samples each layer with its own coordinates and varies the metal and finish at the gold leaf. The shelf checks cover the contact points, gaps, triangles and the atlas cells.
* Both floors use the same [oak stair](src/oakstairs.ts), with the kitchen and attic origins separated by 4.28 metres vertically. The [roof](src/garret.ts) continues over the stairwell. The [window frames](src/casement.ts) look onto one [shared garden](src/windowgarden.ts) per location. The lower sill faces the path built by the [exterior garden](src/garden.ts). The sides use a shorter strip of the same grass and a row of [hydrangeas](src/flowerbed.ts). Where the kitchen extends past the living room, its footprint cuts through the path and foliage.
* The story can move the axe to the floor and knock its owner out on a single turn. [Encounter animation](src/encounter.ts) records the last upright pose and the grip in world space. The next scene blends the shoulders, feet, head and light positions through the fall, and moves the same axe to its resting point on the rock.
* [Combat timing](src/effects.ts) starts on the first frame of the swing. With the drawn sword, contact is at 250 ms, the grip opens at 333 ms, the body lands at 792 ms and the axe lands at 958 ms. The last two beats match the two transients in the landing recording played at 0.857×. The renderer samples the contact pose even if a frame spans it. The simulation clock pauses with the menu. On a static renderer Web Audio preserves the gap between the two impacts.
* Use `STEPS=13,14 npm run test:motion` to check the previous stance, the blade crossing the aim point, the dropped axe and the cloud after the finishing blow. The test pauses the swing after contact and checks that the landing cue waits for the fall. `npm run test:audio` checks the actual Web Audio start times with the same story outcome. The contact shadow appears at landing. The animation changes no interpreter state. `STEPS=13,14 npm run test:motion` checks the moment of impact and the subsequent cloud of fog.
* The [trapdoor](src/hatch.ts) sits in a stepped frame. An iron pocket in the middle plank brings the entire pull ring below the carpet. Tongues inside the boards cover their seams, and the ledges overlap the lid so you cannot see the sky between the boards or around the rim. The fill light follows the area uncovered by the rotating lid. The stairwell persists until the door closes. Use `STEPS=8,9,shut CAPTURE_DIR=/tmp/doorway npm run test:motion` for the slide, opening and closing views. The [geometry checks](tests/hatch.mjs) measure clearance under the moving rug and cast rays through the joints in both directions.
* The [mailbox](src/postbox.ts) has a spring tray, flag and hinged door. A [single travel coordinate](src/mail.ts) controls all three. The leaflet remains a separate target when the box is open. To test both directions with a pause halfway, run `STEPS=mail,stow npm run test:motion`.
* The upper and lower landings at the dam share [one six-flight stair](src/landing.ts). The river changes compass bearing when you descend, following the story. The [west gallery](src/viaduct.ts) wraps around the shore and the south path skirts the turbine tower. Use `npm run test:passages` to check these exits with the compass markers hidden.
* The [falling water](src/plunge.ts) takes about 5.3 seconds to drop the 450 feet described in the story. The six channels share one crest across the canyon. The [airborne spray](src/torrent.ts) leaves that lip and follows another trajectory with linear drag. [Flight time](src/drag.ts) is solved for each terminal speed before the first draw. The shader projects the velocity into the camera plane, so looking down from the top foreshortens the spray. Check the top, side and pool with `ROOM_IDS=47,21,125` and the moving view with `STEPS=120 npm run test:motion`.
* [Spray at Aragain Falls](src/mist.ts) uses the opaque depth texture to end a ray where it hits a rock. The mist and the falling sheets share a frame of reference across all six canyon viewpoints. The direct path uses particles.
* [Mine timbers](src/hewn.ts) run along local Y, with separate end grain at both ends. The wood grain follows the direction of each brace. The last section keeps a straight profile through the jagged cut. The geometry test welds the texture seams and checks each face and edge. Inspect the offcuts and planted ends in the Timber Room with `STEPS=298,314 npm run test:world`.
* [Sash windows](src/casement.ts) use a separate UV frame for each sliding panel. The [glass](src/windowglass.ts) measures rain streaks, residue and wear from the muntins and rails. The [brass lift](src/fastener.ts) clears the sill throughout the slide. The bake uses a simplified plate for the fastener. The live shadow includes the lever and fixings.
* [First-person equipment](src/carry.ts) has a separate draw with a 65° vertical field of view. The camera returns to the player’s lens setting for the room and interaction rays. The right glove has three sculpts. Its fingers curl around the lantern bail, grip a torch or taper, or pinch a [burning match](src/matchstick.ts). The lantern swings around the axis through its studs. A lit match occupies the hand for one turn while other burning items still illuminate the room.
* [Fire](src/combustion.ts) integrates absorption and emission at 24 points along each view ray inside a flame. The torch, coals and tapers share a repeating three-dimensional turbulence texture. The normal of each chip of charcoal affects its glow. The first visible gas sets the depth test against the wick. Sparks stretch along their projected velocity. Update flame brightness before packing the stationary lamps, including when the fire is outside the camera view. The two lobes of the carried torch use instantaneous and average power respectively. Reduced motion fixes the clock.
* [Suspended mist](src/lamphaze.ts) scatters a little of the carried light back towards the eye. The half-resolution atmosphere pass takes 14 samples along the view ray, using the actual shadow camera, beam angle and colour. It stops at the visible surface and uses the world clock to keep the density field still while paused.
* When a player puts down the lit lantern, its emitter stays inside the bulb. Indoors, six depth views cover its surroundings. The shadow refreshes when a prop or creature moves. The layout test follows the lantern through the Timber Room on both visits, moves the camera and checks the source against the model.
* The carried lamp uses a [finite source](src/falloff.ts) for its two lobes. Surface shading, the reflection volume, airborne mist and water share the same range curve. The beam spreads slightly at arm’s length to preserve contrast on faces and close walls. At 1.45 metres the attenuation and slope match the original falloff. The lamp test samples a neutral surface at nine distances.
* In the Dome Room, the [view from the gallery](src/lean.ts) depends on pitch, heading, stance and distance from the balustrade. Saved positions retain the feet. The [falling rope](src/payout.ts) pays out in complete rings of each thread, with the free end at the last visible ring. Use `STEPS=71 CAPTURE_DIR=/tmp/rope npm run test:motion` to check the line and its interaction targets.
* [Calcite](src/spar.ts) uses separate normals on each face. [Transmitted light](src/cleavage.ts) samples through the material with an approximate refractive index of 1.63. The nearest [stalactites](src/geology.ts) use the centre of the transformed terminal ring as their drip site. A single clock drives the bead, falling water, spray and expanding rings.
* [Walking](src/gait.ts) advances the feet and hands together, after collision resolution. Camera sway adds a small dip at contact and a decaying breathing cycle after a run. The footstep sound and water disturbance have the same timing even with camera motion disabled.
* On [soft ground](src/tracks.ts), each shoe lands at the same point that would trigger a ripple. The surface shader mirrors one sole, tilts the normal around the rim and darkens the compressed sand. The right half of the same texture indexes the last 255 strikes in 12.5 cm cells. Each cell lists up to four contacts, newest first. Turning around or opening the inventory leaves the marks in place. Leaving the location or restoring a save clears them. `STEPS=125 npm run test:motion` walks backwards over the sand, stopping after the first print and resuming for the other foot.
* [Cut openings](src/aperture.ts) in the stream and reservoir use the same edge crossings in the rendered geometry and the light bake. The [stream shaft](src/terrain.ts) follows the clipped vertices up through the rock and folds outwards above the vault. The extra thickness shields the joints between the lower ceiling and adjacent boulders from light leaks. The [water surface](src/water.ts) filters sunlight with the same blocker distances as the adjoining rock. Light transmitted to the riverbed reuses the surface filter radius.
* The [drop shader](src/bead.ts) traces the ray through [both surfaces of each drop](src/snell.ts). It integrates motion over a short exposure along the falling particle's path. `npm run test:optics` compares the GPU results with analytic bending angles for a water sphere.
* In the maze, the [placement test](src/catchment.ts) checks the space under each tip against individual rock and crystal faces before batching. A narrow column must be clear for the falling drop and a wider patch for its splash. The [rimstone](src/rimstone.ts) forms along the damp boundary around individual drops. The CPU samples the two scales of the floor texture when it builds the shelf and when boots land in water. The shader uses the same field for the wet edge and ripples.
* The [reservoir](src/lake.ts) shares a common light direction and aperture layout across the banks and bed. The shore animation reads the previous water height before rebuilding. The point where the [wet line](src/tidemark.ts) meets the rock, the reflection clip plane and the displaced surface then use that same height. The [water shader](src/water.ts) samples the sun shadow near the refracted eye ray to light sediment below the surface. To see the lake drain, use `STEPS=drawdown CAPTURE_DIR=/tmp/shore npm run test:motion`.
* The troll's [tusks](src/ivory.ts) emerge through the lower lip and curve back. The worn one has a chipped tip. The [crest and brow hairs](src/pelt.ts) follow the skull and leave a break at the scar.
* [Character eyes](src/iris.ts) use separate meshes for the globe and each lid. The shader traces a refracted ray to the iris for a view-dependent shift beneath the corneal highlight. The shoulders, neck and eyes turn by different amounts and relax when you move behind the character.
* The [explorer](src/traveller.ts) appears only in the mirror. Each boot keeps a position in the room. [Two-segment legs](src/mirrorStep.ts) solve the hip and knee angles for that position, even during turns and crouching. The reflected light comes from the wick, then returns to the main camera’s light position. These moving pieces stay out of the bake.
* [Broken mirrors](src/fragments.ts) use one live reflection of the opposite wall. The fragments have their own position, flight duration and rotation. Directions that miss the live image sample the nearby reflection probes. The broken wall uses the same [Voronoi subdivision](src/fracture.ts).
* [The film pass](src/hdr.ts) keeps linear light in half-float buffers, estimates contact shading and nearby colour transfer in screen space, samples the sun shadow along the view ray, and combines the scattered light and bloom. [Eye adaptation](src/exposure.ts) measures centre-weighted log luminance relative to the arrival view. The ACES transform supplies the base grade for sRGB and HDR.
* [HDR presentation](src/display.ts) requires the high dynamic range media query, hardware WebGPU and an extended-range canvas. The film pass preserves up to four times paper white from the exposed scene. A dithered hybrid log-gamma signal crosses between the two graphics APIs on the GPU. A small WebGPU shader expands it into an RGBA16F target. If presentation fails, the renderer draws the sRGB version of the same frame. `npm run test:display` uses a controlled floating-point attachment for the last pass on an SDR build machine. Confirm the physical display mapping on HDR hardware.
* [Frame pacing](src/pacing.ts) reads asynchronous GPU times when available. Adaptive quality usually turns off multisampling before reducing resolution. Four consecutive samples of at least 200 ms trigger the lowest adaptive resolution directly. When rendering takes at least 750 ms per sample repeatedly, preserve the stationary frame until an input, a pending animation or a sound cue requires another draw. Count only real draws toward recovery. Six samples at 50 ms or faster resume continuous animation. A change of resolution or adaptive mode clears this history. The high setting can use up to four samples when both colour and depth support it, up to 2.5 million pixels. Native resolution disables adaptive scaling. The direct path is available without floating-point framebuffers. Software rendering uses a reduced workload and redraws on demand.
* [Opening scenery](src/loading.ts) starts loading alongside the engine when the player selects New Game. This includes the diffuse, skylight, reflection and lamp shadow maps. `npm run test:landscape` checks the preload list against the actual files requested on arrival. [Shader preparation](src/preflight.ts) overlaps image uploads with parallel compilation on drivers that support it, including software WebGL. Entering a room, lighting a lantern and setting it down can all change the shaders across an entire scene. Yielding between groups of uploads lets the browser paint the loading indicator. In production, the main and inspection renderers check each new WebGL program after drawing and retrieve the program log only if the link failed. This avoids three synchronous log requests for each successful program. Development servers keep Three’s full diagnostics.
* [Interaction rays](src/targeting.ts) use a hierarchy of bounding boxes for static sets of instances. The ray is transformed into the parent’s frame, which can move. The closest hit still comes from testing the actual triangles, including when the player walks right up to them. Rebuild the hierarchy if the relative transforms change. Moving instances take the individual path.
* [Batching](src/batch.ts) merges compatible static geometry. [Visibility](src/visibility.ts) retains off-camera instances that still cast into a shadow map being updated. The renderer restores the source transforms after each draw. [The landscape cache](src/landscape.ts) retains the current wooded setting between turns and rebuilds the story props separately. [The asset cache](src/library.ts) estimates decoded memory and evicts unused resources. Its budget excludes driver allocations and framebuffers.

## Rebuild optional art

[Art credits](public/art.txt) lists the sources. [The art manifest](tools/art/sources.json) gives the selected model and material budgets. These tools fetch the specified CC0 source files on first use. Set `ART_CACHE` to reuse local originals. Run the packer with an asset name to work on one item, or omit arguments to rebuild the full set.

```sh
npm ci --prefix tools/art
node --max-old-space-size=6144 tools/art/pack.mjs boulder_01
node tools/art/skies.mjs
node tools/art/collection.mjs
node tools/art/stone.mjs
node tools/art/credits.mjs
```

For the custom figures, use Python 3.12 with the pinned packages. [The sculptor](tools/art/carve.py) extracts meshes from signed distance fields, smooths and simplifies them, and invokes [the GLB encoder](tools/art/compress.mjs). Keep the pivots in local space so the eyes, clothing and attached objects can move independently.

```sh
python3 -m venv /tmp/zork-sculpt
/tmp/zork-sculpt/bin/python -m pip install -r tools/art/requirements.txt
/tmp/zork-sculpt/bin/python tools/art/carve.py
```

## Check a change

Use `npm run check` for types, story and unit tests. Run `npm run test:graphics` and `npm run test:shadows` after a bake. They check the files as decoded by a browser and exercise the shaders with controlled geometry, including an opaque divider and coloured glass. The [development command list](README.md#development) covers the whole-game and image tests.

For a geometry change, run `FINITE=1 npm run test:layout` to check vertex buffers, triangle indices and transforms on the route and in the closing scene. Then inspect the room at arrival, crouching and beside the altered surface. For a draw optimisation, use `npm run test:rendering` and `npm run test:landscape` to compare pixels before and after the optimisation. `npm run test:penumbra` swaps the heights of two blockers and advances the wind clock with the sun view frozen. Only the high, flexible caster should have a moving edge. `npm run test:stability` checks tiny camera shifts for surfaces fighting at nearly the same depth. A passing readback test cannot judge composition or guarantee a frame rate on another GPU. Review the actual images as well.
