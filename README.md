# Top Down

A top-down mini racer for desktop and mobile, made with three.js. Twelve tracks, twelve cars, races and time trials.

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
- `MAPS.md` and `MAPS-NEXT.md`: how each track was planned
- `LIGHT.md`: the rules for light and glow, which every track follows, and for detail, sharpness and the lens blur

## Put a change online

Play it at https://postworkculture.github.io/top-down/. Every push to `main` runs all the tests, and the new version only goes online if they pass.

1. Finish and test the change, and release it to `play` first.
2. From this folder, commit only the files you changed: `git add <files>`, then `git commit -m "What changed" -- <files>`. Several people work in this folder, so never use `git add -A`, and never switch branches, reset, stash or force a push.
3. `git push origin main`, then `gh run watch` to see that the tests passed and it went online.

This repo is public: no personal details, and nothing we may not share.
