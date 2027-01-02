// Leme Simulator: a week in the life of an architecture student. The day, the tasks, walking, camera, screen.
// The game itself is in play/, in this order. Each file says at its top what it does; what they share is in play/state.js.
import './play/week.js'; // The save, the settings, the tasks of each day and what counts towards them.
import './play/stage.js'; // The canvas, the renderer, the scene, ctx (what places get to build with), the picture and the hands.
import './play/loading.js'; // Builds the places: the ones for the first picture at once, the others while one already walks. Shaders go to the graphics card piece by piece.
import './play/light.js'; // Sky light and sun by the hour, and the first round of building.
import './play/leme.js'; // Leme: body, clothes, the wardrobe, and where P (the player) stands.
import './play/nearby.js'; // Who and what is around: people, cats, the light beam and the ring that show the way; ctx.eye and ctx.warp for places.
import './play/sound.js'; // Sound effects and music.
import './play/input.js'; // Keys, mouse, touch stick and the round buttons.
import './play/hud.js'; // The bar at the top, the task card, toasts, fading.
import './play/find.js'; // What to point the arrow at, which area this is, what E does here, and finishing a task.
import './play/falls.js'; // Falling, hurting, jumping.
import './play/emotes.js'; // Dances, training, and the emote wheel.
import './play/touch.js'; // Everything between two bodies: back pats, pushing, punching, going limp, getting up again.
import './play/talk.js'; // Waving, the phone, E, and api: what a talk or a task may do (say, ask, give, pass time).
import './play/tasks.js'; // The tasks themselves, going to bed, the week and its grade.
import './play/menu.js'; // Menu, saves, help and settings.
import './play/map.js'; // The big map and the little one.
import './play/walk.js'; // Walking: speed, steps, stairs, walls, sitting.
import './play/people.js'; // People near the player: who gets a body, where they walk, what they say in passing.
import './play/camera.js'; // The camera behind, in front or through the eyes.
import './play/frame.js'; // One picture after the other: the bar, getting unstuck, the checks that Leme is visible, speed, the main loop.
import './play/start.js'; // Hooks up hands and features, the title, and the rooms that are built later.
import './play/console.js'; // window.__leme: for tests and for the browser console. Never for the game itself.
