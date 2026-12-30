# Top Down

A top-down mini racer for desktop and mobile, made with three.js. Twelve tracks, ten motorbikes, races, Big air jump runs judged out of 10, races against a friend, and an open island to explore.

## Run it

```
cd "Top Down"
npm install
npm run dev
```

Then open http://localhost:5189.

`npm test` runs the tests. `npm run build` makes the finished game in `Top Down/dist`. `npm run measure` goes round every track and prints how bright the picture is and how long a frame takes.

## What is where

- `Top Down/src`: the game
- `Top Down/test`: the tests
- `Top Down/tools`: the measuring command
- `DESIGN.md`: every game design choice
- `GEMINI.md`: technical architecture, commands, testing, and release rules
- `MAPS.md` and `MAPS-NEXT.md`: how each track was planned
- `LIGHT.md`: the rules for light and glow, which every track follows, and for detail, sharpness, phones, loading and the lens blur

## Racing a friend

The two browsers talk to each other directly, so there is no server to run. Two free public message services introduce them, with everything encrypted, and are hung up once they are connected. On a few strict networks no direct line is possible, and the game says so.

- `src/gaze.js`: looking around while you ride, to the side and from the horizon to straight above: swipe the picture, slide the Go thumb up off the button, or drag with the mouse
- `src/sky.js`: the sky and the haze far away, which are only there when you look low enough to see them
- `src/tricks.js`: the tricks in the air: flips you hold and let go of, the others, how long each takes and what it pays. `src/trick-pad.js` is the stick they are done with. `src/ragdoll.js`: the ways a rider comes off, and the ragdoll itself, on the skeleton in `src/bones.js`; when he does is in `src/crash.js`
- `src/verge.js`: where you can ride off the side of the road
- `src/explore/`: the open island, with its jumps. See Explore in `MAPS.md`
- `src/link.js`: finding the other browser and keeping the line open. Raise `VERSION` there when the messages, a track, or anything else both screens must agree on, change.
- `src/friend.js`: the race code, who is in, and starting at the same moment
- `src/duel.js`: sharing the race. Everybody drives their own car and the host drives the computer's.
- `src/luck.js`: chance that comes out the same on both screens. New hazards should use it instead of `Math.random`.
- `node test/duel.mjs all` plays a shared race on every track

## Put a change online

Play it at https://postworkculture.github.io/top-down/. Every push to `main` runs all the tests, and the new version only goes online if they pass.

1. Finish and test the change, and release it to `play` first.
2. From this folder, commit only the files you changed: `git add <files>`, then `git commit -m "What changed" -- <files>`. Several people work in this folder, so never use `git add -A`, and never switch branches, reset, stash or force a push.
3. `git push origin main`, then `gh run watch` to see that the tests passed and it went online.

This repo is public: no personal details, and nothing we may not share.
