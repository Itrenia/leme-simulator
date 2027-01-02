# Changelog

What is new in Leme Simulator, newest first. Play: https://itrenia.github.io/leme-simulator/

Every change to the game adds a line under its date, in the same commit.

## 2 Jan 2027

#

### Fixed
- Leme no longer turns invisible at the pond on phones.
- The punch bag in the gym can be hit from right in front of it with the keys.

## New
- "Everything you can do" in the menu: a guide to 129 things in 13 chapters. Each one says how it works, can lead you there or put you there, and ticks itself off when you have done it. A new game starts with the first eleven steps.
- A shorter menu (6 lines) and simpler settings: sound and graphics first, the rest on three pages behind them. Nothing was taken away.
- Play together: up to 12 friends with the same code on one campus. "Play together" in the menu makes a code and a link. You see each other's Leme, say ready phrases (T), go to each other and visit each other's room. Everybody keeps their own week.
- Friends see each other do the 5x30 now, all on the same beat. Before, they only saw you standing there.
- A boxing ring on the lawn. Step up, the pairs are drawn, two fight and the others watch: punch, heavy punch, guard, dodge, three rounds. The champion wears the belt until somebody takes it, and every win puts a cup in the room.
- Make Leme your own: hair, hair colour, skin, glasses and build, and a seventh outfit that you put together yourself. In the wardrobe, or "Change your Leme" in the menu. What you pick shows at once, and "Surprise me" picks for you.
- Make the room your own: walls, bed cover, curtains, rug, picture, plants, ceiling light and string lights. Half of the room is free now: a sofa, a model table, games, a gym, a guest bed, or nothing. In the room, or "Change your room" in the menu.
- Run as long as you like: no more running out of breath, and being tired no longer slows you down. Tap Shift three times for ultra speed. On a phone: push the stick all the way out, and out again.
- Leme lives alone now. The roommate moved out, with his messages and his favours. The guitar stayed.

### For whoever builds it
- The code is readable now: one formatting, folders, and the 4,000 lines of `main.js` are 23 files with one job each. New places, features and stickers are one file that adds itself to the list.
- New tools: a change can be checked in seconds without a browser, and a clean-up can be proven to change nothing. Start with [AGENTS.md](AGENTS.md).
- A second body system that was never switched on is gone (1.8 MB less).

### Fixed
- Shorter freezes while the other rooms are still being built: the longest is about a third shorter. People appear one by one instead of all in the same moment.
- Some things lost the wear of their surface when picked up. The $2 note in the studio could be found twice. The laundry pole stayed quiet on the same day a week later. Keys no longer stick in the cars and in badminton after switching windows.

### Faster
- Much smoother on laptops and computers without a strong graphics card: about twice the frame rate in the studio, canteen and library, and clearly more on the plaza. The picture is exactly the same.
- How: walls and floors are laid down first, so nothing hidden behind them is lit and shaded any more, and a lamp only costs the pixels it really reaches.
- Add `?depth=0` to the address to switch the first part off and compare.
- New graphics setting "Lowest", for computers that can hardly draw 3D: plain light without gloss, two lamps, no shadow map, no smoothed edges, fewer pixels. About three times as fast as "Low". A computer without a graphics card picks it by itself, and the game tells you about it once if "Low" is still too slow. Or add `?tier=potato` to the address.

### Looks
- Rain no longer leaves white mirror puddles all over the lawns. Paving and roads still get them.
- Stars come out only once the sky is really dark, not in the pink of dusk, and they are small round points now instead of dashes.
- Raindrop rings on the ground are soft and fade as they widen, instead of drawn white outlines.
- Your hostel room: the camera stays inside the room now instead of backing out through the door, on computers and phones. The game opens on a proper view of the room.
- The Late Mart glass no longer turns the whole view milky, and the camera stays on your side of it.
- You can no longer walk or cycle right up to the far office and housing blocks around the campus. The offices also got a ground floor and softer lit windows at night.
- People, chairs, stools and bean bags sit on soft floor shadows now: indoors, at dusk, at night and on phones.
- At night the courtyard outside a lit studio is dark, instead of being lit like day by the room lamps.
- Your clothes no longer turn black inside lit rooms at night.

### People
- The students in the lecture theatre and the cohort classroom are real-looking people now, with different hair, skin and clothes, instead of identical dummies with square eyes.
- They shift in their seats, check their phones and chat, and the ones sitting next to you have full faces and hands.
- New: the back pat. Walk up close behind somebody who is standing and look at their back: the button offers "Pat ... on the back". Leme does it with both hands, and it looks like tying a ribbon on their back. They have something to say about it.

### A faster start
- The title screen comes up about half a second sooner, and the whole campus is there about three and a half seconds sooner (measured on a laptop-class graphics chip). The graphics card gets its work while the campus is still being built, not after.
- Much less stutter right after "Start Monday" and when you first walk into a room: a room appears when it is complete, with its shaders ready.

## 31 Dec 2026

### Ubi Driving Centre: get your licence
- New train stop from Upper Changi: the Ubi Driving Centre, open 8 am to 9 pm.
- The circuit is the real one: its roads, bends, crossroads with lights, zebra crossings and buildings are from the public map (OpenStreetMap). Where the slope and the parking lots sit is a guess, and the S and crank lanes are a little wider than real.
- A real little car to drive: gas, brake, steering, reverse gear, signals. Keys on a computer, a thumb and pedals on a phone. From above when you reverse.
- Nine things to do on the test route: directional change, vertical parking, S course, slope, parallel parking, a zebra crossing, emergency brake, crank course, and back to the building.
- Scored like the real test: 20 demerit points or one immediate failure ends it. The kerb costs 10. The examiner has his own brake.
- At the counter: the basic theory test (8 questions, 7 to pass), lessons where nothing can fail, watching the instructor drive the whole route, the practical test, free practice after the licence.
- Pass, and you get a photo licence in a new phone app, and a sticker.
- Other learners drive round the circuit, wait at the lights and stall now and then.
- Around it: striped kerbs, arrows and STOP on the road, parked training cars, a canteen, a bus stop outside, lit windows and street lamps at night.

### Invisible glass and the camera
- Fixed: ground floor glass of the academic buildings was invisible from inside, so you walked into nothing. It looks like glass now, with frames and a dotted strip.
- The Fab Lab doors are as wide as they look.
- The camera stays out of walls and columns.
- No more getting wedged behind pin-up boards in the studio.
- Everybody you face can be talked to.
- The bicycle rack is off the road, and the Campus Centre is calmer at night.

### Fixes for the train, police, drive and save codes
- The officer finds a way to you instead of getting stuck behind furniture.
- In the pond the camera looks down at you, so you see yourself swim.
- Dad's car waits at the kerb of the drop-off, not on the zebra crossing.
- Dinner, church, Simei, home and Stef's place have proper walls and floors, and fit phones held either way.
- On a phone held sideways the drive and all scenes show a bigger picture.
- Save codes: the button says "Copied", and a damaged code can no longer stop the game from starting.

### The campus comes alive
- Crowds: about 300 people walk the campus on a computer, 80 on a phone. Alone, in pairs and in groups, chatting, on phones, sitting on benches and grass.
- Busy before 9 and at lunch, quiet late at night. Umbrellas in the rain.
- Walk up to anybody in the crowd: talk, wave or push.
- Club fair on the main walkway: seven stalls, a banner, bunting and a tube man.
- Coffee cart (buy kopi), a busker to tip, a dance crew, a model show, a delivery bot.
- On the lawns: a games field, a picnic, kites, and an open air film after 7.30 pm.
- New things to do: knock ten tins, hopscotch, hang from a bar, kick a takraw ball, push a hand truck, 16 new seats.
- Phones get a lighter version: fewer people, no steam, bubbles or delivery bot.

## 30 Dec 2026

### Friends, train and police
- Five friends are characters on campus now, each with their own habit. You play as Leme.
- Outfits do something: speed, jump, mood, energy, pay or prices.
- Family dinner, and a friend in a ranked match.
- Ride the train: church with evening service and holiness, Simei once you pass a crit, and Leme's house.
- Drive to Stef with a cake.
- Police with warnings, fines and chases, and a holding cell.
- Race all friends over 100 metres.
- Itreniagram group chat in the phone.
- Move your week to another device or link with a save code.
- Talk to anybody you face.
- The 3D printer is on the map.
- Fixed: missing things and picture errors on slow devices.
- Fixed: the camera stays out of walls in tight places.
- Changed: falling into the pond is a splash now.

### Phones
- Starts faster: files load together, and unused data is no longer fetched.
- No more long freeze when arriving at Dunman High.
- New settings: frame rate, sharpness, view distance, shadows, button size, vibration, frame counter, full screen.
- Automatic quality reacts sooner and remembers what the device can do.
- Home screen icon, and the screen stays on while playing.
- Fixed: on upright phones a new game started with a view of a wall.

### Project
- First version in this repo. Everything before it was made elsewhere.
- Only people with access can open pull requests.
