# CUT

A hot-seat party game for 2 to 6 players on one keyboard, about splitting a score and lying about your share. It was built for OpenGame Game Jam #1 and it runs at https://opengame.io/g/ick2gb8gkt.

## What the jam asked for

A complete game, not a prototype. `index.html` at the build root. Desktop, mouse and keyboard. 45fps at 1080p. Correct behaviour at five screen sizes. Entries were judged on five criteria weighted equally: originality, depth, fun, performance and visual quality.

## What the game is

Five jobs, one bag of money each. Everybody promises their cut out loud, then everybody sets their real cut in private, and all the cuts are flipped together.

If the cuts fit inside the bag, everyone keeps what they took and the leftover goes into a crew fund. If they don't fit, the deal collapses, nobody gets paid and the heat goes up. Three heat and the crew is done, walking away with whatever they banked.

After the cuts are locked the table gets one question: who took more than they promised? A right call pays cred, a wrong one costs it. At the end the crew fund goes to whoever has the most cred, so a liar can out-earn the table and still hand the pot to somebody else.

Jobs two, three and four each carry a twist, printed on the job slip before anyone commits. Blind means nobody sees a promise until every promise is in. Snitch's cut sends the leftover to the best call-out. Low ball sends it to the smallest taker. Jobs one and five are always straight.

Each player is dealt a private angle that pays out at the end: Professional for keeping their word, Snake per lie, Muscle for the biggest cut, Fixer for right calls, Ghost for never being the biggest taker in a paid job, Anchor for keeping the crew working. Nobody knows who holds which.

Art, sound and code are all in this repo and were made for this build. There are no external assets and no network calls at runtime.

## How to run it

It is plain HTML, CSS and JavaScript with no build step. Open `index.html` in Chrome. Everything works from the file system.

To serve it instead:

    python3 -m http.server 8000

then open http://localhost:8000.

Controls: left and right arrows change a number, or pick a name at the call-out. Space or Enter confirms. M mutes, Esc goes back to the title. The mouse works for every screen, and the whole game can be played without one: at the title, Tab to Start and press Enter, then Tab to a seat and press Enter to switch it between a person, a bot and empty.

## The check harness

`tools/playthrough.js` drives a full five-job game in headless Chrome and reports what it saw: the phase sequence, console errors, failed requests, load and first frame times, frame rate on the table and reveal beats, layout overflow at 1920x1080, 1366x768, 2560x1440, 3440x1440 and 1024x640, whether the game can be finished with the mouse alone, and how many Web Audio nodes the run creates. It also writes screenshots of each phase.

    npm install
    npm run check

It needs Chrome at `/usr/bin/google-chrome`. Set `MODE=coop` to play a crew that keeps its word, or leave it on the default greedy mode.

## Measured on this build

Local runs, headless Chrome at 1920x1080: 58 to 60fps on the table and reveal beats, page load 94 to 147ms, first frame 143 to 165ms, no console errors, no failed requests, the full phase sequence roles, intro, promise, cut, locked, demand, call, point, reveal, result, between (five times), over. The document fits the viewport at all five sizes with nothing outside it. A full game creates roughly 350 Web Audio nodes for effects, table babble and music. Four hundred dealt jobs put the bag between $100,000 and $240,000, which matches each job tag and the event printed on the job slip.

OpenGame's own review is a separate check and it is not reproduced here.
