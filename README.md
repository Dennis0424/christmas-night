# Christmas Night

[![Christmas Night: the papercraft village at night](og.jpg)](https://dennis0424.github.io/christmas-night/)

### ▶ [Open it: dennis0424.github.io/christmas-night](https://dennis0424.github.io/christmas-night/) (sound on)

A Christmas card you can walk around in. A 3½-minute story plays first: a boy decorates his home on Christmas Eve,
counts down to midnight, watches the fireworks and Santa crossing the moon, and the whole village celebrates. Then the
snowy village is yours to explore. Every piece is a printed paper cutout that folds up on a hinge, drawn live in the
browser with three.js. No app, no download.

## In the village

- Go home: hang ornaments on the tree, open the presents, sit by the fire with cocoa
- Roll and stack a snowman at the Snowman Playground, then take on the village kids in a snowball fight
- Find the 10 hidden presents and hand them to the villagers
- Hot chocolate and a treat at each stall in the market; hang a bauble on the giant tree
- Skate on the ice rink and sing "Deck the Halls" with the carolers
- Watch the northern lights and shooting stars through the telescope at the viewpoint
- Write a wish at the Wishing Tree and read everyone else's

## Controls

**Laptop:** WASD walk · Shift run · Space jump · E use · F snowball · C camera · drag to look around · Esc skips the story

**Phone:** hold it sideways and tap to begin; the stick walks (push it to the edge to run), the buttons do the rest

## Send it to someone

Add their name to the link (`+` for a space), and the story's closing message is addressed to them:

```
https://dennis0424.github.io/christmas-night/?to=Mei&from=Sam
```

## Where it runs

Any recent browser with 3D graphics (WebGL2), on a laptop or a phone. If a browser has 3D graphics turned off, the
page says how to turn them back on and offers the recorded story ([christmas-night.mp4](christmas-night.mp4)) instead.

## Run it yourself

```bash
python3 -m http.server 8123
```

Then open http://localhost:8123/ (it needs to be online once, for three.js). How it's built and how to test it:
[PLAN.md](PLAN.md).
