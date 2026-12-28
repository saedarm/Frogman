# Frogman

You are a Navy frogman, and also a toad. Raid a harbor in Cobaya, a made-up island, at night. Built with [Photo2Game](https://github.com/saedarm/Photo2Game) from a group chat screenshot and a drawing. Neither picture is in the game or its files.

## Run it

    python -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Controls

| Key | Action |
|---|---|
| WASD or arrows | Move, swim |
| Mouse | Look |
| Shift or C | Dive. Drones can't see you down there |
| Space | Jump. While under, leap out of the water |
| Left click or E | Tongue: eats scouts, grabs drums and hooks, pulls you to gunners |
| Right click or F | Fire the rocket |
| R | Ride the rocket. Space bails out |
| Esc, M | Menu, mute |

On a phone, the left side moves, the right side looks, and there are buttons for the rest. Game controllers work too.

## Where things are

| File | Job |
|---|---|
| js/game.js | Rules. Drone routes are in `ROUTES`, tuning numbers are at the top |
| js/world.js | Water, sky and the harbor |
| js/actors.js | The toad, the drones, the Overseer and his eagle |

## Test

    npm install
    npx playwright install chromium
    npm test

A bot mashes random buttons, then sneaks through the level, fights the boss and reaches the ending.
