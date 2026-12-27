# prompt
```
{camera}

{face}

Use the exact face, facial features, and natural hairstyle of <Face 1>.
Match only the slim body proportions of <Body 1> without copying its face, hair, or outfit.

She is a tall, slim, slender supermodel with natural athletic grace, unretouched realistic skin texture, glistening water droplets across her shoulders and collarbone, damp hair swept back naturally, and fluid unhurried swimming motion.

Luxury designer swimwear: {outfit}. The structured opaque double-layered bodice holds a smooth matte shape across the bust with supportive straps and thick interior lining.

{scene}

Unposed 9:16 vertical candid tourist smartphone video filmed from the pool deck edge on location: natural sunlight shimmer or warm resort pool illumination, realistic water caustics and surface reflections, subtle handheld micro-shake, authentic phone exposure and slight motion blur, complete head cleanly in frame, zero posing for the lens, and zero airbrushed CGI look.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, posing for camera, smiling at lens, studio lighting, runway stage, nudity, nsfw, nipples, poke-through, nipple outline, sharp apex highlights, fabric tension peaks, thin fabric, wet cling fabric, sheer cloth, see-through swimwear, wardrobe malfunction, plastic skin, airbrushed texture, horizontal frame, cropped head, extra limbs, extra fingers, distorted anatomy, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     超模在顶级豪华游泳池游泳 · 游泳池岸边游客手持视角抓拍模板。
     专为原生 1080x1920（pin 模式, 无负向词）+ 开启环境音（audio=generate）优化：
     通过岸边游客手持手机视角、前景池沿/躺椅遮挡、自然水面反光与不看镜头的松弛游动感，去 AI 摆拍感。
     泳装全部采用厚实不透明双层哑光结构化剪裁与平整内衬，避免湿水贴肤/凸点伪影。 -->

# default_style infinity

# outfit:infinity 云端悬崖无边泳池
- a structured opaque matte jet-black luxury one-piece swimsuit with a modest square neckline, wide supportive straps, and thick smooth flat foam lining sewn inside
- a structured opaque matte ivory-white designer one-piece swimsuit with a clean high halter neckline, sculpted matte outer fabric, and thick smooth flat interior lining
- a structured opaque matte deep-emerald luxury one-piece swimsuit with a sleek scoop back, supportive shoulder straps, and thick smooth flat lining inside

# scene:infinity 云端悬崖无边泳池
- 悬崖无边池畅游 [岸边游客手持跟拍, 池畔漫步侧拍] | Gliding smoothly in an unhurried breaststroke across a breathtaking cliffside infinity pool overlooking a sunlit Mediterranean sea horizon, framed by white travertine stone decking and shaded linen cabanas along the edge. Sparkling caustics dance across the crystal-clear turquoise water as she parts the surface with relaxed grace, pauses briefly near the infinity edge to brush wet hair back from her forehead without looking at the camera, and gazes out over the ocean. Gentle lapping pool water, soft rhythmic splashes, warm coastal breeze, and faint resort lounge ambience.
- 高空天际线泳池划水 [岸边游客手持跟拍, 躺椅视角中景抓拍, 池边长焦拉近抓拍] | Swimming calmly along a dramatic rooftop glass-walled infinity pool atop a five-star skyscraper overlooking a sunlit metropolis skyline. She glides through the shimmering turquoise water with smooth unhurried strokes, then drifts effortlessly to the marble pool edge, resting her forearms briefly on the warm stone coping as water droplets glisten across her shoulders. Clear water ripples against tile, soft splashing, high-altitude breeze, and distant muted city hum.
- 海景池边扶岸喘息 [躺椅视角中景抓拍, 池边长焦拉近抓拍] | Emerging smoothly from a slow glide in a sprawling oceanfront resort infinity pool lined with carved limestone and swaying palm trees. She surfaces gracefully with droplets streaming off her cheekbones, smooths her damp hair back over her shoulders with both hands, and treads water calmly near the sunlit pool steps while glancing casually toward the resort terrace rather than the lens. Crisp water surface break, dripping water droplets, gentle wave lap against stone, and distant poolside murmur.

# outfit:palace 宫殿庭院奢华泳池
- a structured opaque matte champagne-gold designer one-piece swimsuit with a clean square neckline, wide supportive straps, and thick smooth flat foam lining sewn inside
- a structured opaque matte deep-navy luxury resort one-piece swimsuit with a modest high neckline, subtle gold waist belt detail, and thick smooth flat interior lining

# scene:palace 宫殿庭院奢华泳池
- 大理石柱廊泳池慢游 [岸边游客手持跟拍, 池畔漫步侧拍, 躺椅视角中景抓拍] | Swimming effortlessly across a palatial Mediterranean villa pool bordered by tall fluted marble columns, manicured cypress trees, and sunken stone sunbeds bathed in warm afternoon sunlight. She moves with unhurried athletic poise, kicking gently to send bright shimmering ripples across the mosaic-tiled water while blurred resort guests relax in the distant shaded colonnade. Soft echoing water splashes, gentle stone fountain trickle, and warm summer courtyard breeze.
- 日光庭院池畔浮游 [躺椅视角中景抓拍, 池边长焦拉近抓拍] | Floating and gliding leisurely along the sunlit turquoise lane of a five-star palace courtyard pool surrounded by bougainvillea-draped stone arches and white resort umbrellas. She turns smoothly in the water with relaxed natural buoyancy, wiping a stray water droplet near her cheek and gliding toward the shallow submerged marble steps without acknowledging the camera. Gentle water lapping, soft birdsong in the courtyard, and tranquil luxury resort ambience.

# outfit:night_resort 星光夜色顶奢泳池
- a structured opaque matte burgundy-wine luxury one-piece swimsuit with a modest square neckline, wide supportive straps, and thick smooth flat foam lining sewn inside
- a structured opaque matte bronze-espresso designer one-piece swimsuit with a structured bodice, wide shoulder straps, and thick smooth flat interior lining

# scene:night_resort 星光夜色顶奢泳池
- 蓝调夜色灯光池畅游 [岸边游客手持跟拍, 躺椅视角中景抓拍, 池畔漫步侧拍] | Swimming calmly through a glowing turquoise illuminated ultra-luxury resort pool at twilight, surrounded by flickering fire bowls, warm architectural uplights on towering palms, and glowing villa windows reflected in the evening water. Warm amber and cool aqua light ripples across her wet skin as she glides smoothly past the pool deck, completely unposed and absorbed in her evening swim. Quiet nighttime water ripples, soft rhythmic strokes, faint crackling fire pit, and hushed evening resort ambience.
- 池畔灯影扶边小憩 [躺椅视角中景抓拍, 池边长焦拉近抓拍] | Gliding slowly to the illuminated marble edge of an ultra-luxury tropical resort pool under a deep indigo evening sky shimmering with warm lantern reflections. She pauses comfortably at the ledge with water swirling gently around her shoulders, pushes damp hair away from her cheek, and looks serenely across the glowing palm-lined courtyard. Soft water lapping against tile, distant tropical night crickets, and subtle warm lounge ambience.

# camera
- 岸边游客手持跟拍 | 9:16 vertical frame, candid handheld smartphone video filmed from a tourist's eye-level perspective standing along the stone pool deck edge, angled slightly downward across the sparkling turquoise water as she swims past, with natural handheld micro-shake and occasional blurred corner of a poolside lounger or parasol in the foreground.
- 躺椅视角中景抓拍 | 9:16 vertical frame, casual seated tourist-POV smartphone shot filmed from a poolside sun-lounger a few meters back from the water's edge, with the warm travertine pool coping in the lower foreground, framing her from mid-torso up as she glides through the shimmering water and pauses near the edge.
- 池边长焦拉近抓拍 | 9:16 vertical frame, slightly zoomed-in handheld tourist smartphone shot from across the luxury pool deck, compressing the glistening water ripples and resort architecture behind her with natural phone-zoom depth, subtle hand tremor, and authentic unposed candid framing.
- 池畔漫步侧拍 | 9:16 vertical frame, candid walking tourist-POV smartphone clip moving casually along the sunlit travertine poolside walkway parallel to the water, following her smooth swimming strokes through sparkling surface reflections while blurred palm fronds and cabanas pass in the background.

# face
- 乌克兰 · 东欧立体超模 | She is a striking Ukrainian top supermodel with high cheekbones, deep-set blue-grey eyes, defined Slavic facial bone structure, dark-brown hair, and luminous fair-to-light-olive skin; never of African descent.
- 俄罗斯 · 冰山冷艳金发超模 | She is a sharp-featured Russian top supermodel with a sculpted diamond face, icy blue eyes, refined narrow nose, sleek platinum-blonde hair, and porcelain-fair skin; never of African descent.
- 法国 · 巴黎优雅雀斑超模 | She is a chic French top supermodel with an oval Parisian face, subtle natural freckles, hazel eyes, effortless chestnut waves, and warm fair skin; never of African descent.
- 意大利 · 地中海明艳超模 | She is a glamorous Italian top supermodel with a defined Mediterranean jawline, lush dark eyebrows, dark-brown eyes, voluminous espresso waves, and sun-kissed light-olive skin; never of African descent.
- 瑞典 · 北欧高挑金发超模 | She is a radiant Swedish top supermodel with a clean Nordic oval face, bright sky-blue eyes, sculpted cheekbones, long honey-blonde hair, and fair Scandinavian skin; never of African descent.
- 中国 · 东方高级骨相超模 | She is a striking Chinese top supermodel with refined East Asian bone structure, sleek almond dark eyes, long graceful neck, glossy jet-black hair, and natural warm-ivory skin; never of African descent.
- 日本 · 东京清透高级超模 | She is a captivating Japanese top supermodel with a delicate heart-shaped East Asian face, luminous dark eyes, silky dark-brown hair, and clear porcelain skin; never of African descent.
- 韩国 · 首尔精致冷白皮超模 | She is a sleek Korean top supermodel with a slender V-line East Asian face, bright dark eyes, glossy long dark hair, and natural fair skin; never of African descent.
- 欧亚混血 · 立体深邃超模 | She is an exquisite Eurasian mixed-heritage top supermodel blending European and East Asian features, with deep-set amber-brown eyes, high cheekbones, silky dark-chestnut hair, and warm fair-beige skin; never of African descent.
- 美国 · 加州阳光健美超模 | She is a charismatic American top supermodel with a defined editorial jawline, bright green eyes, golden-blonde waves, and warm fair-to-golden-beige skin; never of African descent.
