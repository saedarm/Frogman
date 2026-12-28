# Frogman

## [▶ Play it in your browser](https://saedarm.github.io/Frogman/)

https://saedarm.github.io/Frogman/ (computer or phone, nothing to install)

You are a Navy frogman, and also a toad. Raid a harbor, a drone carrier and a factory in Cobaya, a made-up island, and find out who sold it the drones. Built with [Photo2Game](https://github.com/saedarm/Photo2Game) from a group chat screenshot and a drawing. Neither picture is in the game or its files.

## Run it on your own computer

    python -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Controls

| Key | Action |
|---|---|
| WASD or arrows | Move, swim |
| Mouse | Look |
| Shift or C | Dive. Drones can't see you down there |
| Space | Jump. While under, leap out of the water |
| Left click or E | Tongue: eats scouts, grabs drums, pulls you to bigger drones, swings from yellow rings |
| Right click or F | Fire the rocket |
| R | Ride the rocket. Space bails out |
| U | Spend cobalt on upgrades |
| Esc, M | Menu, mute |

On a phone, the left side moves, the right side looks, and there are buttons for the rest. Game controllers work too.

## Where things are

| File | Job |
|---|---|
| js/game.js | Shared rules: player, drones, upgrades, saving, first boss |
| js/levels.js | The three levels and the final boss |
| js/world.js | Water, sky, building parts and the harbor |
| js/actors.js | Every character |
| js/sound.js | Effects and music, made in code |
| js/story.js | Every spoken line. Run `tools/voices.py` after changing one |

Progress saves by itself in the browser. The voices are computer generated (Kokoro).

## Test

    npm install
    npx playwright install chromium
    npm test

A bot mashes random buttons, then plays all three levels to the ending. It also checks the shop, saving, and that never diving goes worse than sneaking.
