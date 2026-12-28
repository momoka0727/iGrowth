# iGrowth 横幅

使用内置 imagegen 生成 `public/meadow.png`，将前景角色和文案分开渲染。生成提示词如下。

Use case: illustration-story. Asset type: edge-to-edge pixel art PANORAMIC scenery background for a cozy retro personal planner game banner. Generate an ultra wide 3:1 landscape image 2304x768. Full bleed, no text, no letters, no icons, no UI, NO characters. Original, gorgeous, authentic chunky 16-bit hand-placed pixel art with visible square stair-stepped pixels of a consistent size (as if 460x154 native resolution enlarged with nearest neighbour). Wholesome clear spring morning.
Composition: lush sunny grassy hilltop looking over a peaceful valley of rolling layered jade and turquoise hills and blue mountains, a winding little glimmering blue river leading to distant tiny houses. The focal point on the far RIGHT (at x=86%) is a lovely cozy cottage with a bright vermilion-orange tiled pitched roof, cream walls, dark brown timber, little chimney puff, round attic window, front door, surrounded by one big leafy apple tree at right edge and a short wooden fence. A golden path curves from cottage down to lower right. Horizon at 63 percent from top. On left keep the top 60% gently airy pale sky blue for later text overlay, some fluffy creamy white cumulus clouds with stepped powder-blue shadows mostly middle and right. 3 tiny V-shaped flying birds around 45% across. Foreground lower quarter bright yellow-green sunlit grassy meadow slopes with tiny white daisies with golden centers, some pink and yellow wildflowers, clusters of grass blades and tufts, leafy bushes tucked into bottom corners. Leave a clean open grassy spot at 65% across in foreground for a game sprite to be placed later. Keep cottage fully inside middle 70% vertically, for cropping. Carefully designed lovely game environment with charming tiny details, bright and fresh colors, gentle pastel distance, crisp and graphic foreground. No gradients, no outlines around the frame, no blur, no text or watermarks, no people or animals.

## 可选背景

使用内置 imagegen 分别生成以下五张图，保留原始尺寸 2172 × 724，转换为 WebP（质量 89）。每张图的完整提示词由共用段落和对应场景段落组成。

Use case: illustration-story. Create one original ultra-wide panoramic landscape illustration, aspect ratio 3:1, 2304x768. Full bleed scenery for a cozy personal planner with pixel mascots. Just the flat artwork. NO text, lettering, numbers, UI, icons, characters, animals, watermarks, borders or framing. Important layout: the left 38% should have an unusually calm low-contrast expanse for future typography. Keep the foreground from 48% to 85% across the canvas open and level, like a stage for small sprites to stand on later, ground at 85% down from the top. Compose for some cropping on both ends.

### 海边灯塔

[`public/backgrounds/coast.webp`](../public/backgrounds/coast.webp)

Summer on a turquoise coast. Sunlit, crisp 16-bit arcade pixel art with chunky square pixel clusters, sharp nearest-neighbor edges, turquoise shadows, warm cream and bright vermilion accents. Clear pale aqua sky with bold stepped puffy white clouds and sunlight glittering on the azure sea. A charming red and white striped lighthouse with a red-roofed keeper's hut on a rocky island at the right (82% across). A single small white sailboat in the middle distance. Pale sand along the bottom quarter, white foam where gentle turquoise waves roll onto the shore, little seashells and a starfish at the lower corners. Cheerful, airy seaside holiday.

### 樱花列车

[`public/backgrounds/sakura.webp`](../public/backgrounds/sakura.webp)

A dreamy Japanese spring train ride. Delicate pastel watercolor and colored-pencil storybook illustration on subtly textured paper. Blush pink, ivory, misty lilac, muted sage. In the far distance a snowcapped conical mountain peeks through pale morning mist near the middle. An elegant retro mint green two-car train crossing a short vermilion bridge over a reflecting river to the right, framed by an arching bough of luminous cherry blossoms from the top right. Pink petals float through the air. The left is open hazy apricot sky. In the lower quarter a quiet level grass embankment dotted with fallen petals, small clusters of flowers at the very edges. Light, spacious composition with lyrical hand-painted detail.

修正电车与桥面透视时，使用上一步的无标注原图和以下编辑提示词。

Use case: precise-object-edit. The supplied clean image is the edit target. Correct a single drawing mistake in the right-hand train and its railway bridge. Preserve the full original very wide 3:1 panoramic frame, 2172 by 724, without cropping. Repaint ONLY the train and red bridge in strict SIDE ELEVATION, like a broadside railway illustration viewed straight across the river. The track must be perfectly straight and level horizontally from left to right. Both linked carriages of the mint green and ivory electric train must be seen EXACTLY SIDE ON, showing ONLY their long windowed side walls. No frontal face or rear face visible at all. Make both cars equal in height and length, rectangular, a single straight train, the same scale across the whole train. The train roofline, its windowsills, the cream and green livery stripe, undercarriage, track, red railing and bridge deck must all be parallel, straight and HORIZONTAL, level like the waterline. The wheels of both cars rest on the exact same horizontal rail on the deck, no gaps or tilting. The stone supports stand vertically. Keep the train and bridge in the same place at the right with the same overall footprint and color palette. Maintain the exact existing soft watercolor and colored pencil texture on ivory paper. Keep the rest of the picture intact including the empty left area, mountain, trees, cherry blossoms, river, reflection and grassy foreground. No writing, no labels, no markings, no UI.

在修正透视后的图上延伸桥面和轨道，让左侧桥台接上河岸，使用以下编辑提示词。

Use case: precise-object-edit. Edit this exact 3:1 watercolor panorama, retaining its original full width, 2172 x 724, uncropped. Make one localized repair in the small area immediately LEFT of the train where the red railway bridge currently ends in midair. The track and bridge must actually reach the wooded shore. Draw a seamless horizontal continuation of the existing red steel girder, the thin railing AND the railway track LEFTWARD from their current cut-off end at x=1335, at exactly the same height, all the way to a short solid stone abutment at approximately x=1140 on a raised grassy riverbank. Add one matching vertical stone support under the extended span if needed. Make the abutment visibly seated in the sloping earth and stones of the riverbank with its top supporting the girder, no air gap. Continue the level rails leftward beyond the bridge on the top of the grassy embankment, with a little of the railway visible between trees, then disappearing naturally BEHIND clusters of lush pale pink blossoming cherry trees and shrubs by x=1000. The nearest cherry blossoms must partly occlude the track on land to conceal its endpoint. No exposed cut end, no disconnected rail, no ramp, no abrupt drop. Leave the open pale misty left half of the panorama free of structures. Keep the two train cars and the entire existing section of bridge to the right EXACTLY in their current position, size, style and strict side profile, perfectly horizontal. Preserve the original mountain, sky, petals, trees, river and grassy foreground, and the light pastel watercolor and pencil texture. Only the small area connecting the left end of the bridge to the woodland should change. No text, labels or markings.

### 极光雪夜

[`public/backgrounds/aurora.webp`](../public/backgrounds/aurora.webp)

Enchanting midnight under the northern lights, like a Scandinavian layered cut-paper diorama, crisp silhouettes, small paper shadows and clean shapes. Rich ink-blue sky pierced by pinprick gold stars; wide twisting ribbons of luminous mint and cyan aurora sweep from center to upper right, a small crescent moon over the middle. Lavender snow peaks and a distant mirror lake. Tucked under snow-covered firs on the right is a tiny A-frame cabin glowing warm gold through triangular windows. Soft clean blue-white snowy clearing across the foreground with delicate blue sparkles. Deep, quiet, wintry magic. Left sky simple and dark navy, no large motifs there.

### 雨天书房

[`public/backgrounds/study.webp`](../public/backgrounds/study.webp)

Rainy autumn afternoon inside a cozy attic library. Hand-crafted lo-fi pixel art in warm amber, cinnamon and honey tones with plum shadows. Front-on interior panorama across a broad wooden writing desk spanning the bottom quarter, deliberately empty across its middle. Behind it a huge rain-streaked picture window fills the left and middle with soft misty pale golden light; beyond it an out-of-focus autumn maple canopy and distant rooftops. On the right a glowing classic green glass banker's lamp, shelves of colorful leather books with blank spines, a trailing pothos vine, steaming teacup on stacked books at the far right. Crisp stair-step pixels, richly detailed tiny objects, golden pools of light, restful study atmosphere.

### 云端之城

[`public/backgrounds/skyport.webp`](../public/backgrounds/skyport.webp)

A fanciful retro-futurist city floating above clouds at sunset. Stylish vintage screen-printed travel poster illustration with bold flat shapes, clean graphic edges, slight halftone grain, no typography. Generous soft peach and coral sky on the left, a large pale orange setting sun near the center, beautiful layered billows of rosy clouds with lavender shadows. On the right a fantastic floating island with a compact cluster of slender indigo observatory spires, copper domes and a ringed telescope. A small elegant teal and brass airship floats above the clouds just right of center. The bottom fifth is an open mauve-tiled sky terrace bathed in golden-hour light; a couple of tiny glowing inset lights along its edge. Optimistic, cinematic and playful.
