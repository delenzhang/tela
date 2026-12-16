# prompt
```
{camera}

{face}

Use the exact face, facial features, and natural hairstyle of <Face 1>.
Match only the slim body proportions of <Body 1> without copying its face, hair, or outfit.

She is a tall, slender off-duty top supermodel with natural proportions, unretouched realistic skin texture, lingering runway makeup or minimal street styling, and natural rapid walking motion.

Off-duty street outfit: {outfit}.

{scene}

Unposed 9:16 vertical telephoto candid street footage filmed on location: compressed shallow depth of field, realistic high-ISO grain, natural ambient street lighting or harsh intermittent camera flash falloff, occasional blurred foreground edges of passersby or camera lenses, complete head cleanly in frame, zero posing for the lens, and zero airbrushed CGI look.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, posing for camera, smiling at lens, studio lighting, runway stage, plastic skin, airbrushed texture, horizontal frame, cropped head, extra limbs, extra fingers, deformed car, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     时装周散场 / 狗仔长焦偷拍与街拍围堵模板。
     专为原生 1080x1920（pin 模式, 无负向词）优化：通过“不看镜头+反差私服+长焦前景遮挡+高感光噪点”去 AI 摆拍感。
     建议 webui 开启“生成环境音（audio=generate）”以生成快门连拍声、街头人声和车门声。 -->

# default_style night_exit

# outfit:night_exit 深夜秀场散场
- an oversized vintage black leather trench coat thrown loosely over a casual grey cotton hoodie, relaxed tailored dark trousers, chunky leather boots, and a worn black leather shoulder tote while still wearing bold runway eyeliner
- a boxy oversized charcoal wool menswear coat layered over an off-duty white t-shirt, straight-leg jeans, and white sneakers, hair slightly tousled after the show with dramatic evening eye makeup still intact
- a thick matte camel shearling jacket worn open over a sleek black knit turtleneck and tailored slacks, carrying a leather handbag and a paper coffee cup

# scene:night_exit 深夜秀场散场
- 夜晚闪光灯下快步穿行 [长焦半身偷拍, 近距闪光灯抢拍] | Exiting a grand stone fashion-week venue onto a damp cobblestone Paris sidewalk at night, with blurred silhouettes of photographers, raised smartphones, and soft crowd edges crossing briefly in the foreground. She does not pose for the lens; instead she walks briskly with her eyes angled slightly downward, briefly raising one hand near her collar to shield against harsh intermittent camera flashes, then glances calmly ahead toward the street. Rapid DSLR shutter bursts, overlapping crowd murmur, footsteps on wet stone, and distant city traffic.
- 雨夜披大衣钻进保姆车 [长焦全身街拍, 长焦半身偷拍] | Hurrying across a rain-slicked Milan street outside a glowing venue marquee toward an open black luxury sedan door waiting at the curb. Light drizzle catches in the harsh streetlights and camera flashes as she keeps her shoulder bag tucked close under her arm, steps briskly past a blurred security escort's shoulder, and ducks gracefully toward the open car door at the end of the shot. Dense camera flash pops, light rain patter, heels clicking on damp pavement, and a car door latch sound.
- 低头避开镜头快速离开 [长焦半身偷拍, 近距闪光灯抢拍] | Walking steadily along a narrow historic European arcade lined with warm shopfront bokeh and scattered flashbulbs in the background. First she tucks a windblown strand of hair behind her ear while tightening her coat lapels against the night chill, keeping an unposed composed expression. Then she picks up her pace smoothly as bright flashes flicker across the stone columns behind her. Crisp shutter clicks, evening street chatter, and brisk footsteps.

# outfit:day_street 白日时装周街拍
- a sharp tailored oversized beige trench coat over a fitted white rib-knit top, vintage washed blue jeans, narrow dark sunglasses pushed up on her head, and pointed leather boots
- a cropped boxy black leather moto jacket paired with wide-leg cream pleated wool trousers, minimalist gold hoop earrings, and flat leather loafers
- an oversized pinstripe navy blazer worn casually over a plain black tank top and relaxed denim, small crossbody bag and iced coffee in hand

# scene:day_street 白日时装周街拍
- 米兰白天广场疾走抓拍 [长焦全身街拍, 长焦半身偷拍] | Striding briskly across a sunlit European stone plaza outside a fashion-week pavilion, soft afternoon light casting crisp realistic shadows while blurred street-style photographers trail at the edge of the frame. She looks casually off-axis as if checking for her driver, adjusts her shoulder bag strap mid-stride, and walks cleanly past classical stone arches without acknowledging the camera. Daytime city traffic, distant chatter, crisp footsteps on stone, and rapid camera shutters.
- 边走边看手机找车 [长焦半身偷拍] | Walking down a tree-lined Parisian avenue in crisp overcast autumn daylight, holding a smartphone in one hand and a paper coffee cup in the other while blurred pedestrians pass along the sidewalk. At first she glances down briefly at her phone screen with a natural neutral expression, then looks up toward the curb ahead and quickens her step slightly. Soft autumn breeze in leaves, passing car whoosh, light shutter clicks, and natural footsteps.
- 街角过马路被连拍 [长焦全身街拍, 长焦半身偷拍] | Crossing a painted European city crosswalk between fashion presentations in bright natural daylight, her loose coat hem catching the breeze as blurred yellow cabs and pedestrians fill the distant background. Keeping a relaxed unhurried off-duty stride, she brushes hair away from her cheek and walks smoothly onto the sidewalk curb. Urban street noise, distant car horn, brisk footsteps, and occasional DSLR shutter clicks.

# outfit:car_arrival 酒店座驾上下车
- an oversized plush espresso-brown faux-fur coat thrown over a simple black knit dress and opaque tights, carrying a structured mini leather bag
- a tailored slate-grey wool overcoat over a casual ivory cashmere sweater, tailored black trousers, and low leather heels

# scene:car_arrival 酒店座驾上下车
- 酒店门口下车入场 [长焦全身街拍, 近距闪光灯抢拍] | Stepping gracefully out of a sleek black chauffeured sedan parked along a hotel awning in evening city light, with blurred bystanders and hotel doorman edges framing the foreground. She swings her legs neatly out onto the pavement, pulls her coat closed effortlessly with one hand, and walks swiftly toward the warm glass hotel entrance as camera flashes pop behind her. Car door shutting softly, rapid camera shutters, and evening street murmur.
- 上车前短暂回头看一眼 [长焦半身偷拍, 近距闪光灯抢拍] | Pausing briefly beside an open black SUV door on a dimly lit city curb surrounded by warm bokeh streetlamps and flickering press flashes. At first she steps toward the vehicle interior, then pauses for a split second to look calmly back over her shoulder toward someone calling her name off-camera with a subtle unforced half-smile before ducking inside. Overlapping photographers calling out, rapid shutter clicks, and vehicle engine idle hum.

# camera
- 长焦半身偷拍 | 9:16 vertical frame, compressed 200mm telephoto paparazzi medium tracking shot filmed from across the street, framing her from waist up with shallow bokeh, occasional blurred foreground passersby crossing the lens edge, and subtle handheld telephoto tremor.
- 长焦全身街拍 | 9:16 vertical frame, telephoto full-body street-tracking shot from a low sidewalk perspective, keeping her head and shoes in frame as she strides briskly past blurred urban architecture and photographers.
- 近距闪光灯抢拍 | 9:16 vertical frame, tight press-line three-quarter tracking shot from chest up, capturing harsh intermittent camera flashes, natural skin texture, and authentic crowded street-side depth.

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
