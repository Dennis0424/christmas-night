# Art brief: images to generate with ChatGPT

Every person, Santa and object becomes a paper card cut from a generated image. To get those cards, you generate **sheets**: each sheet is one image with several pieces on a flat magenta background. I then cut the sheet into pieces (`extract_cutouts.py`) and stand each piece in the world on a hinge (`imageCard`). The cut edge, paper grain, shadows and motion come from the kit, so the images only need the printed art.

## How to do it

1. **Start with sheet 01 (the boy) only.** Put it in `art/sheets/`, then tell me. I'll put it into the scene so you can see whether the approach works before you make the others.
2. For each sheet:
   - Open a new ChatGPT image chat.
   - Attach the 3 style images from `art/style-refs/`: `figure-sheet.jpg`, `material-close.jpg` and `snow-hamlet-night.jpg`.
   - After sheet 01 comes out well, attach it as well and list it first.
   - Paste the **STYLE** block below, then the sheet's **SUBJECT** block.
3. Ask for a landscape image (1536×1024). Save it as a PNG with the exact file name given, for example `art/sheets/01-boy-outdoor.png`.
4. Check the image against the **Reject if** list. Regenerate at most twice; if it still misses, keep the best one and tell me what is wrong.

## STYLE (paste this every time, unchanged)

```
The attached images are style references from one handmade paper world. Make a new image in exactly their visual
language, copying only the craft: thin flat die-cut cardstock pieces, as thin as a playing card, each printed with a
flat layered paper-collage illustration (3-5 inks in clear value steps, big countable motifs, a quiet paper fibre),
a thin dark-brown cut line round every silhouette with a pale highlight just inside it on the upper-left edges only.
Chunky toy proportions, nothing thin or spiky. Matte, no gloss, no shine.
Do NOT make it sculpted, rounded, clay, felt, foam, plush or 3D-rendered. Do NOT copy the references' subjects,
layouts or palettes, and leave out the man in the yellow coat.

This is a CUTOUT SHEET: the pieces are laid out flat and frontal in a grid, with wide empty gaps between them. No
piece touches or overlaps another. The background is one flat, pure magenta (#FF00FF) with no texture, gradient,
shadow or vignette (unlike the references' blue paper). No cast shadows, no glow, no perspective, no ground. Every
standing piece has a flat bottom edge. No text, letters, numbers or logos anywhere.

Palette (a snowy Christmas night): Christmas red #c8332b, gold #e6b548, cream #f4ead6, pine green #2f5d4a,
deep green #2f7a55, blue #3f6fb0, teal #2f6f7a, mustard #d9a03a, warm brown #6b3a22, skin #f1d9b8, snow white-blue
#eef2f9, ink #2b2233 for dark lines. Never magenta or hot pink inside a piece.
```

## The sheets

Read the grid left to right, top to bottom. Each sheet lists every cell, so pieces are not left out or added.

### Tier 1: characters (the biggest win)

**01-boy-outdoor.png**: the hero ("me"), about 10 years old.
```
SUBJECT: a parts sheet for one boy, about 10 years old, built as separate cut pieces like the attached figure sheet.
Short messy brown hair, round friendly face with rosy cheeks and simple dot eyes, a teal knitted bobble hat, a long
red knitted scarf (his signature), a mustard-yellow winter coat with big cream toggle buttons, dark-blue trousers,
brown snow boots, red mittens.
Grid 3 columns x 3 rows:
Row 1: head with hat and scarf knot, FRONT | the same head, SIDE view facing right | the same head, BACK.
Row 2: coat torso without arms, FRONT | coat torso, SIDE facing right | coat torso, BACK.
Row 3: one arm in the coat sleeve with a red mitten | one leg with trouser and boot, side view | the loose end of
the red scarf, streaming, on its own.
```

**02-boy-indoor.png**: the same boy at home, used in Chapter I.
```
SUBJECT: the SAME boy as the attached boy sheet (same face and hair), now indoors on Christmas Eve, no hat: a cream
knitted jumper with a red and green snowflake band across the chest, the red scarf loose round his neck, dark-blue
trousers, thick red-and-cream striped socks.
Grid 4 columns x 3 rows:
Row 1: head without hat, FRONT | head, SIDE facing right | head, BACK | (empty).
Row 2: jumper torso without arms, FRONT | jumper torso, SIDE facing right | jumper torso, BACK | (empty).
Row 3: one arm hanging straight down in the jumper sleeve with a bare hand | one leg with trouser and striped sock,
SIDE view | the same leg, FRONT view | the same arm bent, holding a red Christmas bauble.
```

**03-santa.png**: seen far away crossing the moon, and closer while waving.
```
SUBJECT: Santa Claus and his sleigh for a Christmas night sky, classic and warm: red suit with white fur trim, big
white beard, rosy cheeks, black belt with a gold buckle. The sleigh is curved red-and-gold wood with gold scroll
ornaments and curled gold runners, with a brown sack of wrapped presents in the back.
Grid 3 columns x 2 rows:
Row 1: the whole sleigh with Santa seated, SIDE view facing right, his near arm missing (it is a separate piece) |
Santa's near arm on its own, raised and waving, red sleeve with fur cuff and white glove | Santa's head and
shoulders, FRONT, smiling.
Row 2: the sack of presents on its own | the empty sleigh, SIDE facing right | a single big gold sleigh bell.
```

**04-reindeer.png**: the team, drawn in gallop frames so they can run.
```
SUBJECT: Santa's reindeer, all drawn in SIDE view facing right, flying at a gallop: warm brown coat (#a8703f) with a
cream belly and chest, dark-brown hooves, pale-tan branching antlers, a red harness strap with gold bells round the
chest.
Grid 3 columns x 2 rows:
Row 1: reindeer gallop frame 1, legs stretched out front and back | frame 2, legs gathered under the body | frame 3,
legs crossing in the middle.
Row 2: Rudolph, the same reindeer with a glowing round red nose, frame 1 | Rudolph frame 2 | Rudolph frame 3.
All six the same size, the same body shape, only the legs change.
```

**05-villagers-adults.png**
```
SUBJECT: four adult villagers on a snowy Christmas night, each a full figure standing, warm and friendly, toy
proportions (big head, short body).
Grid 4 columns x 2 rows. Row 1 FRONT views, Row 2 the same four people in SIDE view walking, facing right:
1. a tall man in a long deep-green coat, flat cap and grey scarf;
2. a woman in a red coat with a cream beret and a gold scarf;
3. an old man with a white beard, brown coat and walking cane;
4. an old woman in a blue coat with a knitted teal shawl, carrying a basket of bread.
```

**06-villagers-kids-dog.png**
```
SUBJECT: village children and a dog on a snowy Christmas night, full figures, toy proportions.
Grid 4 columns x 2 rows:
Row 1: a girl in a mustard-yellow coat and red bobble hat, FRONT | the same girl, SIDE walking facing right | a small
boy in a blue snowsuit and green hat, FRONT | the same boy, SIDE walking facing right.
Row 2: a child sitting on a wooden sled, SIDE facing right | a child holding a snowball over their head ready to
throw, FRONT | a fluffy brown-and-cream dog with a red collar, SIDE running facing right | the same dog sitting, FRONT.
```

**07-carolers.png**
```
SUBJECT: Christmas carolers on a snowy night, full figures standing, toy proportions, singing with open mouths.
Grid 3 columns x 2 rows, all FRONT:
Row 1: a man in a top hat and long dark coat holding an open songbook | a woman in a cloak with a hood holding a
lantern on a pole | a girl in a cape holding an open songbook.
Row 2: a man in a red coat holding a handbell | a couple arm in arm, one piece | a little boy in a scarf holding a
candle.
```

**08-snowman-parts.png**: for the Snowman Playground, where you build the snowman and swap its hat and scarf.
```
SUBJECT: a snowman kit, each part a separate piece, snow drawn cream-white with pale blue-grey shading.
Grid 4 columns x 3 rows:
Row 1: a big bottom snowball | a middle snowball with three coal buttons | a head snowball with coal eyes, a carrot
nose and a coal smile | a small rolled snowball.
Row 2: a black top hat with a red band | a red bobble hat | a green knitted hat | a tin bucket used as a hat.
Row 3: a red scarf | a green-and-cream striped scarf | a left stick arm with twig fingers | a right stick arm.
```

### Tier 2: inside the house (Chapter I)

**09-room-furniture.png**
```
SUBJECT: furniture for a cosy wooden cabin living room at Christmas, each piece FRONT view, flat-bottomed.
Grid 3 columns x 2 rows:
Row 1: a wooden desk with a computer monitor (blank cream screen) and a keyboard | a wooden desk chair, side view
facing right | a desk lamp with a gold shade.
Row 2: a tall bookshelf full of colourful books and a small plant | a soft red sofa with cream cushions | a small
round side table.
```

**10-room-fireplace.png**
```
SUBJECT: the hearth corner of a cosy cabin at Christmas, each piece FRONT view, flat-bottomed.
Grid 3 columns x 2 rows:
Row 1: a stone fireplace with a wooden mantel and an empty dark firebox | three flame shapes, orange-gold-red, as one
piece | a stack of logs.
Row 2: a round wooden wall clock with a cream face, plain marks instead of numbers, no hands | a wooden cupboard with
two doors closed | the same cupboard with doors open, showing boxes of decorations.
```

**11-trees.png**
```
SUBJECT: Christmas fir trees, FRONT view, flat-bottomed, crowns built as stacked tiers of cut paper branches.
Grid 3 columns x 1 row:
1: a small bare indoor fir in a red pot, no decorations | 2: the same fir fully decorated with baubles, gold tinsel,
warm lights and a gold star | 3: a giant village fir decorated with big red and gold baubles, lights and a gold star
on top.
```

**12-decorations.png**
```
SUBJECT: Christmas decorations, each a separate piece, FRONT view.
Grid 5 columns x 3 rows:
Row 1: a red bauble | a gold bauble | a blue bauble | a green striped bauble | a cream bauble with a red star.
Row 2: a gold bell with a red bow | a candy cane | a big red ribbon bow | a five-pointed gold star tree topper | a
short gold garland strand.
Row 3: a red stocking with a cream cuff | a green stocking | a pine wreath with a red bow | a mug of hot cocoa with
whipped cream | a mistletoe sprig.
```

**13-presents.png**
```
SUBJECT: wrapped Christmas presents, FRONT view, flat-bottomed, each with a ribbon and a bow.
Grid 4 columns x 2 rows:
Row 1: a tall red box with a gold ribbon | a wide cream box with a green ribbon | a small blue box with a cream
ribbon | a gold box with a red ribbon.
Row 2: a green box with red polka dots | a striped red-and-cream box | a stack of two boxes | an opened present, lid
off, with gold paper spilling out.
```

### Tier 3: the village (only if tiers 1 and 2 work well)

**14-village-items.png**
```
SUBJECT: Christmas village street pieces, FRONT view, flat-bottomed.
Grid 4 columns x 2 rows:
Row 1: a wooden market stall with a red-and-cream striped awning and a counter of gingerbread | a black iron street
lamp with a warm lit glass | a paper lantern on a pole | a wooden bench with snow on the seat.
Row 2: a wooden sled | a short wooden fence with snow on top | a signpost with three blank arrow boards | a hot drinks
cart with a copper pot.
```

### Tier 4: filling the village

The map feels empty between the zones, and the rink, wishing tree and viewpoint are bare snow. Make these in order:
15, 16 and 17 fill the roads and the woods, and 18 and 19 fill the round-2 zones. Attach sheet 14 as well, as the
village style anchor, and sheets 05 and 06 for the people on sheet 18.

**15-yard-items.png**: clutter for the yards and roadsides.
```
SUBJECT: snowy village yard pieces, FRONT view unless stated, flat-bottomed, snow on every top surface.
Grid 4 columns x 2 rows:
Row 1: a red mailbox on a wooden post | a stacked woodpile of round logs | a wooden barrel | a stack of two wooden
crates with pine sprigs on top.
Row 2: a wooden bird-feeder house on a post | a wooden wheelbarrow full of snow, SIDE facing right | a round stone
well with a little wooden roof | a wooden sign on a post with a carved snowflake, no text.
```

**16-nature.png**: these replace the plain bushes, rocks and birches in the woods.
```
SUBJECT: snowy winter plants and stones, FRONT view, flat-bottomed, chunky shapes, snow caps on top.
Grid 4 columns x 2 rows:
Row 1: a round snow-capped bush | a holly bush with dark-green leaves and red berries | a snow-covered grey rock | a
tree stump with a snow cap.
Row 2: a bare white birch tree with a thick trunk and snow along its branches | a small snowy fir | a wide low snowy
hedge | a pile of snowballs.
```

**17-wildlife.png**: animals that wander and run from the boy.
```
SUBJECT: woodland animals on a snowy night, warm and friendly, toy proportions, SIDE view facing right unless stated.
All animals of a kind the same size and body shape, only the pose changes.
Grid 4 columns x 2 rows:
Row 1: a red fox standing | the same fox trotting | a brown deer with small antlers, standing | the same deer grazing,
head down.
Row 2: a white snow hare sitting | the same hare mid-hop | a round brown owl perched, FRONT | a red-breasted robin.
```

**18-rink.png**: the Ice Skating Rink zone.
```
SUBJECT: an ice-skating rink on a snowy Christmas night: skaters as full figures with toy proportions (big head, short
body), and rink-side pieces, flat-bottomed.
Grid 4 columns x 2 rows:
Row 1: a girl in a red coat skating, SIDE facing right, arms out | a man in a green coat skating, SIDE facing right,
scarf flying | a couple skating hand in hand, SIDE facing right, one piece | a small child wobbling on skates, FRONT,
arms out.
Row 2: a long low wooden rink barrier with snow on top, FRONT | a wooden bench with a pair of ice skates on it | a
wooden skate-hire hut with a counter and a red-and-cream awning, FRONT | a tall pole with a round lantern.
```

**19-wishing-tree-viewpoint.png**: the Wishing Tree and the Mountain Viewpoint zones.
```
SUBJECT: two village places on a snowy Christmas night, FRONT view, flat-bottomed, snow on top surfaces.
Grid 4 columns x 2 rows:
Row 1: a big old oak tree with a thick trunk, bare branches with snow, hung with red ribbons and many blank cream
paper tags | a single blank cream paper tag on a red string | a red ribbon bow | a small wooden table with a basket of
blank tags.
Row 2: a brass telescope on a post | a long wooden lookout railing with snow on top | a long low stone wall with snow
on top | a small wooden lookout shelter with a peaked snowy roof and a bench inside.
```

### Tier 5: the boy in round 2

Round 2 lets him carry a mug of hot chocolate and skate. Both show the jointed doll today, which looks stiff next to
the full-body frames. These three sheets give him full-body frames for both. Attach `01-boy-outdoor-poses.png` and
`01-boy-outdoor-front-back-walk.png` first, as the identity and layout anchors, and `art/cutouts/12-decorations/mug.png`
for the mug. Same boy, same outfit, same size on the sheet and the same feet line as those sheets.

**01-boy-outdoor-cocoa-poses.png**: the layout of `01-boy-outdoor-poses.png`, now holding the mug.
```
SUBJECT: the SAME boy as the attached pose sheet, same outdoor outfit, now holding the attached red mug of hot
chocolate in both mittens at chest height, a small curl of cream paper steam above it. Same size, pose and layout as
the attached pose sheet; only the arms change.
Grid 3 columns x 2 rows:
Row 1: standing FRONT, mug held in front of his chest | standing SIDE facing right, mug in front of him | standing
BACK, elbows bent forward, the mug hidden, the steam curl showing above his shoulder.
Row 2: walking SIDE facing right, three steps of one stride like the attached sheet (contact | passing | opposite
contact), the mug held steady in front in every frame, only the legs move.
```
Cut names: `stand-front, stand-side, stand-back, walk-contact, walk-pass, walk-opposite`.

**01-boy-outdoor-cocoa-front-back-walk.png**: the layout of `01-boy-outdoor-front-back-walk.png`, with the mug.
```
SUBJECT: the SAME boy, same outdoor outfit, holding the attached mug in both mittens at his chest, walking.
Same size and layout as the attached front-and-back walk sheet; the mug and arms stay still, only the legs move.
Grid 4 columns x 2 rows:
Row 1: walking toward the viewer, FRONT, four steps of one stride: contact | passing | opposite contact | passing back.
Row 2: walking away, BACK, the same four steps, the mug hidden, the steam curl above his shoulder.
```
Cut names: `walk-front-contact, walk-front-pass, walk-front-opposite, walk-front-return, walk-back-contact,
walk-back-pass, walk-back-opposite, walk-back-return`.

**01-boy-outdoor-skate.png**: on the rink.
```
SUBJECT: the SAME boy, same outdoor outfit, but with ice skates (brown boots with silver blades) instead of his
boots, skating happily. Same figure size as the attached pose sheet, flat bottom edge along the blades.
Grid 2 columns x 2 rows:
Row 1: skating toward the viewer, FRONT, arms a little out for balance | skating SIDE facing right, pushing off:
weight on the front blade, back leg stretched behind, arms out.
Row 2: gliding SIDE facing right, both blades on the ice, knees a little bent, arms out | skating away, BACK, arms a
little out.
```
Cut names: `skate-front, skate-push, skate-glide, skate-back`.

**Wiring, once cut** (`art/cutouts/<sheet name>/`): in `parts/boy.js`, the `cocoa` pose shows the cocoa frames the
way `stand` and `walk` show the plain ones (stand frames when still, walk frames when walking, by view), instead of
the doll. For skating, `boy.js` exports `skate(on, gliding)`; `play/rink.js` calls it every step while he is on the
ice (`gliding` when the keys are up and he slides), and the turn picks `skate-front`, `skate-back` or the side frame.

### Tier 6: the boy inside the house (Chapter I and the house activity)

Every Chapter I gesture still uses the jointed doll, and its flat paddle arms look stiff in the close shots: typing at
the desk (0-18 s), carrying the box (24-28 s) and the tree (28-31 s), hanging ornaments (32-40 s), looking up at the
star (46 s), and sitting on the sofa with cocoa (55-73 s), which the house activity reuses by the fire. All in the
INDOOR outfit. Attach `02-boy-indoor-poses.png` and `02-boy-indoor-front-back-walk.png` first, as the identity and
layout anchors, plus `art/cutouts/12-decorations/mug.png` and `art/cutouts/11-trees/fir-bare.png`. Same boy, same
size on the sheet, same feet line. Seated frames show him seated with his legs bent as if on a chair, with NO chair,
sofa or desk drawn: the room set supplies those.

**02-boy-indoor-desk.png**: at the computer.
```
SUBJECT: the SAME boy as the attached indoor pose sheet, same jumper and scarf, seated as if on a chair (no chair or
desk drawn), legs bent at the knee, feet flat on the floor line.
Grid 2 columns x 2 rows:
Row 1: seated, seen from BEHIND, both forearms forward and raised to desk height, typing | seated SIDE facing right,
hands forward at desk height, typing, looking ahead.
Row 2: seated SIDE facing right, but turned in his seat toward the viewer, smiling, one hand on his knee | seated
FRONT, facing the viewer, hands on his knees, smiling.
```
Cut names: `type-back, type-side, turn-side, sit-front`.

**02-boy-indoor-carry.png**: carrying things to the tree.
```
SUBJECT: the SAME boy, same indoor outfit, walking SIDE facing right, carrying something in both arms, the arms
wrapped round it. Same stride frames as the attached pose sheet (standing | contact | passing | opposite contact).
Grid 4 columns x 2 rows:
Row 1: carrying a red cardboard box of decorations in front of his chest, baubles and tinsel peeking out of the top:
standing | contact | passing | opposite contact.
Row 2: carrying the attached bare fir tree in a red pot, hugged against his chest, the treetop above his head:
standing | contact | passing | opposite contact.
```
Cut names: `box-stand, box-contact, box-pass, box-opposite, tree-stand, tree-contact, tree-pass, tree-opposite`.

**02-boy-indoor-gestures.png**: trimming the tree and the cocoa on the sofa.
```
SUBJECT: the SAME boy, same indoor outfit, six gestures. Seated ones have no sofa drawn, legs bent as if seated.
Grid 3 columns x 2 rows:
Row 1: seated FRONT, holding the attached mug of hot chocolate in both hands at his chest, a curl of cream steam,
smiling | the same, head tilted back, looking up and to the right, delighted | seated SIDE facing right, holding the
mug in both hands.
Row 2: standing BACK, right arm raised high as if hanging an ornament on a branch | standing SIDE facing right, right
arm raised high and forward, hanging an ornament | standing FRONT, head tilted back looking up, hands together,
amazed.
```
Cut names: `mug-front, mug-lookup, mug-side, reach-back, reach-side, look-up`.

**Wiring, once cut:** in `parts/boy.js`, each doll pose shows its frames, picked by the view the way stand and walk
are: `type` → type-back or type-side; `turn` → turn-side; `carry` → the box frames and `tree` → the tree frames (stand
when still, the stride when walking; hide the drawn box and the carried tree); `mug` → mug-front or mug-side, and
mug-lookup when it has a `look`; `reach` → reach-back or reach-side; `lookUp` → look-up. Keep the doll only for a view
a sheet does not have.

## Reject if

- the pieces are rounded, sculpted, felt, clay or foam instead of thin flat printed card;
- it is glossy or looks like a 3D render, or it is flat vector art with no paper feel;
- there is a white or pale sticker rim all round a piece, or a glow;
- the background is not plain magenta (texture, shadows, gradient), or there is magenta or pink inside a piece;
- pieces touch, overlap or merge, or the count does not match the sheet;
- there is any text, numbers or a logo;
- the boy or Santa looks different from one sheet to the next. Fix that by attaching sheet 01 or 03.
