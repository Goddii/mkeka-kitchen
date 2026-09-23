# Mkeka Kitchen: Image Brief for MiMo

35 images in 6 groups. Each entry gives the **filename** to save as, the **size/ratio**, and a **prompt** you can paste. Put finished files in `frontend/assets-src/<group>/` (not in git), then run `python3 frontend/scripts/process_images.py --clean`. It removes the watermark, crops and compresses the images, and writes them to `frontend/public/generated/`.

**Priority order:** Group A and B first (they fix the hero), then C and D (catering sections), then E and F.

## Round 2: images to regenerate (review of round 1, 2026-09-23)

Round 1 is processed and live: services (c), gallery (d), packages (f), the mobile kitchen, and 5 plates (pilau, githeri, samaki, mango juice, chai). Every file carried a **pollinations.ai watermark**; the pipeline crops the bottom 6% to remove it. Two settings would help next time:

- **Resolution:** request at least **1600 px** on the long side (round 1 came back at 686–1024 px). If the tool has a "no logo/watermark" option, turn it on.
- **Name the food visually.** The model doesn't know Kenyan dish names, so describe what's on the plate.

| File | Problem in round 1 | Prompt (use with the Group B prefix) |
|------|--------------------|--------------------------------------|
| `b/nyama-choma.png` | A red stew, not grilled meat | Chunks of charcoal-grilled goat meat with dark charred edges, piled on a round dark stone plate, a small heap of diced tomato-and-onion salad, lime wedges, a white maize-meal dome on the side |
| `b/mutura-platter.png` | A grapefruit on a board | Thick round slices of dark brown grilled sausage on a wooden board, green chillies, a small bowl of tomato-onion salad, lemon wedge |
| `b/ugali-sukuma.png` | Cauliflower on greens | A smooth white dome of firm maize porridge (ugali) on a square white plate, sautéed chopped dark-green collard greens beside it, a small bowl of beef stew |
| `b/kuku-paka.png` | Dumplings | Chicken drumsticks and pieces in a smooth golden-yellow coconut curry sauce in a shallow white bowl, coriander leaves, white rice on the side |
| `b/chapati-ndengu.png` | One thick pancake | Three thin folded golden flatbreads with brown blistered spots, beside a bowl of green lentil (mung bean) curry with coriander |
| `b/mandazi-chai.png` | Unrecognisable | Six golden-brown fried triangular doughnuts on a white plate, a cup of milky tea on a saucer next to them |
| `b/mukimo.png` | Not green | A mound of bright green mashed potato mixed with corn kernels and beans, on a grey stoneware plate, slices of beef stew beside it |
| `b/dawa.png` | Lemons on a plate | Overhead of a short glass tumbler with ice cubes, lime wedges and golden honey, a wooden honey dipper beside it |
| `a/kitchen-desktop.jpg` | Empty white room, 886 px | See Group A: plain light-grey wall filling the centre, refrigerator at the far left edge, white island with two black stools entering lower right, black cone pendant lamp on the right, oak floor. **2400×1800.** |
| `f/mkeka-texture.jpg` | A room scene, not a texture | Flat top-down close-up of a woven sisal mat filling the entire frame edge to edge, beige with thin terracotta stripes, no objects, no shadows, even light |
| `e/team.jpg` (optional) | 3 people, not Kenyan | Group of seven Kenyan caterers, men and women, black aprons over white shirts, in a commercial kitchen, smiling |

Put the new files in `frontend/assets-src/<group>/` (replace the old ones, and remove them from `assets-src/_rejected/`), then run `python3 frontend/scripts/process_images.py --clean`. Tell me and I'll switch the remaining dishes over.

## Global style: add this to the end of every prompt

> Photorealistic editorial food and lifestyle photography, natural soft daylight, warm neutral colour grade, true-to-life Kenyan cuisine, shallow depth of field where appropriate, high detail, clean composition, no text, no logos, no watermarks, no people's faces looking at the camera unless stated.

## Rules that keep the set consistent

- **Plates (Group B):** shot from **exactly overhead (90°)**, one plate centred, filling about 80% of the frame, on a **plain flat light grey background (#ECEBE8)** with a soft natural shadow. This lets me cut the plate out cleanly. If MiMo can export a transparent PNG, even better.
- Vary the plate shapes as the reference does: round ceramic, square white, dark stoneware, enamel.
- The food must look **Kenyan and authentic**, not generic "African" styling.
- Any people are **fictional**. For a real caterer these get swapped for their real team and events.

---

## A. Environment: the hero backdrop (2 images) ★ highest priority

| File | Size | Prompt |
|------|------|--------|
| `a/kitchen-desktop.jpg` | 2400×1800 (4:3) | Wide interior photograph of a bright modern minimalist kitchen, camera at chest height looking straight at a large plain light-grey painted wall that fills the centre and upper two-thirds of the frame and stays **completely empty** (space for website text). A tall stainless-steel refrigerator is partly visible at the far left edge. A white quartz kitchen island enters from the lower right corner with two black round-seat bar stools. A single matte-black cone pendant lamp hangs from the ceiling on the right third. Warm oak wood floor across the bottom fifth. A small potted plant on the island. Soft even daylight from the left, subtle shadows, calm and airy, lots of negative space. |
| `a/kitchen-mobile.jpg` | 1080×1920 (9:16) | Same kitchen as above in a vertical composition: plain light-grey wall filling the upper 60% and left empty, black pendant lamp top right, white island with one black stool in the lower right, oak floor at the bottom, a sliver of refrigerator on the left edge. Same lighting and colours. |

## B. Hero plates: top-down (13 images) ★ highest priority

Size **1600×1600 (1:1)**. Prefix every prompt with:
> Overhead flat-lay photo, camera exactly 90° above, a single plate centred and filling 80% of the frame, on a plain flat light grey (#ECEBE8) background with a soft natural drop shadow,

| File | Plate | Prompt (after the prefix) |
|------|-------|--------------------------|
| `b/nyama-choma.png` | round dark stoneware | Kenyan nyama choma: charred grilled goat meat chunks, a side of fresh kachumbari (diced tomato, red onion, coriander), a lime wedge and a small mound of ugali |
| `b/kuku-paka.png` | round white ceramic | Kuku paka: coastal Kenyan chicken pieces in golden coconut-curry sauce, garnished with coriander, a side of white rice |
| `b/pilau-biriyani.png` | round enamel with blue rim | Swahili pilau rice, deep brown, with tender beef pieces, whole spices (cardamom, cinnamon stick, cloves) visible, kachumbari on the side |
| `b/samaki-kupaka.png` | oval white | Samaki wa kupaka: whole grilled tilapia glazed in orange coconut sauce, lime slices, coriander, coconut rice |
| `b/mutura-platter.png` | rectangular wooden board | Kenyan mutura sausage sliced on a board with kachumbari, green chilli and a lemon wedge |
| `b/githeri-deluxe.png` | round terracotta bowl on a plate | Githeri: maize and red kidney beans stewed with tomato, carrots and avocado slices on top |
| `b/ugali-sukuma.png` | square white | A smooth dome of white ugali, sautéed sukuma wiki (collard greens) with tomato and onion, a small portion of beef stew |
| `b/mukimo.png` | round grey stoneware | Mukimo: bright green mashed potatoes with pumpkin leaves, maize and beans, served with slices of beef stew |
| `b/chapati-ndengu.png` | round white | Folded layered chapati with a bowl of ndengu (green gram) curry garnished with coriander |
| `b/mandazi-chai.png` | round white with a saucer | Golden triangular mandazi on a plate and a cup of milky chai next to it |
| `b/mango-juice.png` | tall glass from above | Fresh mango and passion fruit juice in a clear glass, passion fruit halves and mango cubes beside it |
| `b/dawa.png` | short glass from above | Kenyan "dawa" drink: lime wedges, honey and ice in a short glass, a wooden honey stirrer |
| `b/chai-masala.png` | enamel mug from above | Spiced masala chai in a white enamel mug with a blue rim, cardamom pods and cinnamon beside it |

## C. Services / event types (5 images)

Size **2000×1333 (3:2)**, landscape, no faces towards the camera.

| File | Prompt |
|------|--------|
| `c/weddings.jpg` | An elegant outdoor Kenyan wedding reception buffet under a white tent at golden hour: long table with polished chafing dishes, pilau, nyama choma and salads; fairy lights, flowers and gold accents; guests softly blurred in the background |
| `c/corporate.jpg` | A corporate conference lunch in a bright Nairobi hotel function room: neat buffet line with labelled dishes, uniformed servers in black aprons, professionals in business attire queuing, clean modern setting |
| `c/private-parties.jpg` | A garden birthday or graduation party in a Kenyan home compound: colourful décor, a grazing table of samosas, mandazi, skewers and fruit, a relaxed celebratory mood |
| `c/memorials.jpg` | A respectful, calm community gathering meal outside a church hall in rural Kenya: long tables with white cloths, large serving pots of rice, stew and greens, soft overcast light, dignified and warm |
| `c/office-meals.jpg` | Neatly packed individual lunch boxes on an office table, each with pilau, chicken and kachumbari, branded kraft paper boxes (no logo), a laptop in the background, modern Nairobi office |

## D. Gallery: past events (8 images)

Size **1600×2000 (4:5)** for a masonry grid.

| File | Prompt |
|------|--------|
| `d/gallery-01-buffet.jpg` | Close-up of a catering buffet line: steam rising from open chafing dishes of pilau and beef stew, a server's gloved hand with tongs |
| `d/gallery-02-grill.jpg` | A live nyama choma station at an outdoor event: a chef in a white jacket turning meat over a charcoal grill, smoke and warm light, face turned away |
| `d/gallery-03-canapes.jpg` | A silver tray of elegant canapés: mini samosas, beef skewers, cucumber bites, held by a waiter at a cocktail event |
| `d/gallery-04-tent-dusk.jpg` | Wide shot of a white event tent at dusk in a green garden, round tables set with linen and centrepieces, warm lights glowing |
| `d/gallery-05-dessert.jpg` | A dessert table with a two-tier white cake, fruit tarts, mandazi bites and fresh tropical fruit |
| `d/gallery-06-kitchen-crew.jpg` | Behind the scenes in a commercial kitchen: cooks in hairnets stirring huge sufuria pots of pilau, stainless steel surfaces, busy but clean |
| `d/gallery-07-table-setting.jpg` | Overhead view of a wedding table setting: white plates, gold cutlery, green napkins, a small kikoy-pattern runner, flowers |
| `d/gallery-08-plating.jpg` | Hands plating food on white plates in a row along a steel pass, garnishing with coriander, motion and precision |

## E. About and trust (3 images)

| File | Size | Prompt |
|------|------|--------|
| `e/head-chef.jpg` | 1600×2000 (4:5) | Portrait of a confident Kenyan woman head chef in her 40s wearing a white chef jacket, arms crossed, smiling, in a bright clean commercial kitchen, soft window light (**fictional person**) |
| `e/team.jpg` | 2400×1350 (16:9) | Group photo of a diverse Kenyan catering team of 7 in matching black aprons and white shirts, standing in a clean commercial kitchen, relaxed and friendly (**fictional people**) |
| `e/hygiene.jpg` | 2000×1333 (3:2) | Close-up of a cook's gloved hands washing fresh vegetables in a stainless-steel sink, spotless kitchen, emphasis on cleanliness and fresh produce |

## F. Brand texture and packages (4 images)

| File | Size | Prompt |
|------|------|--------|
| `f/mkeka-texture.jpg` | 2048×2048, **seamless tile** | Seamless tileable texture of a traditional Kenyan woven sisal mat (mkeka), natural beige and soft terracotta stripes, flat overhead, even lighting, subtle and low contrast, suitable as a website background |
| `f/package-kawaida.jpg` | 1600×1200 (4:3) | Overhead of a simple, generous Kenyan buffet spread: pilau, beef stew, chapati, kachumbari, sukuma wiki in white serving dishes on a light wooden table |
| `f/package-sherehe.jpg` | 1600×1200 (4:3) | Overhead of a festive Kenyan buffet: nyama choma platter, kuku paka, pilau, samosas, fruit platter and juices, on a linen tablecloth with small flowers |
| `f/package-karamu.jpg` | 1600×1200 (4:3) | Overhead of a premium plated banquet: whole grilled fish, lamb, coconut rice, elegant salads and desserts on fine white china, gold cutlery, luxury setting |

---

## What I'll do with them

1. Remove backgrounds from the Group B plates and export transparent WebP/AVIF at 320/640/960 px.
2. Replace `kitchen-reference.jpg` (taken from the reference video) with `a/kitchen-*.jpg`, using a `<picture>` element for mobile and desktop.
3. Compress everything and generate `srcset` sizes.
4. Build the OG share image (1200×630) myself from the plates and the texture. No need to generate it.

**Not needed from MiMo:** logo (I'll draw it as SVG), icons, testimonial avatars (initials are more honest for sample reviews), and screenshots.
