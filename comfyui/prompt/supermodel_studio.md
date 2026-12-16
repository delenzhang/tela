# prompt
```
{camera}

{face}

Use the exact face, facial features, and natural hairstyle of <Face 1>.
Match only the slim body proportions of <Body 1> without copying its face, hair, or outfit.

She is a tall, slender professional fashion model with natural athletic proportions, realistic collarbone and shoulder movement, visible skin pores, slight natural sheen under studio hot lights, and fine flyaway hairs.

Editorial studio outfit: {outfit}.

{scene}

Live-action 9:16 vertical behind-the-scenes studio footage filmed on location: raw ungraded camera color, crisp realistic fabric texture, authentic studio flash and continuous tungsten light falloff, complete head cleanly inside the frame, natural human weight and posture shifts, zero airbrushed skin, and zero CGI sheen.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, stiff frozen mannequin, static expression throughout, plastic skin, heavy retouching, horizontal frame, cropped head, extra fingers, distorted hands, extra limbs, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     影棚硬照 / 试镜现场“一秒破功”反差模板。
     专门适配原生 1080x1920（pin 双窗口）：前半段冷峻摆拍定格，后半段听到喊停瞬间笑场松弛下来。
     建议 webui 开启“生成环境音（audio=generate）”以匹配快门声、鼓风机声和笑声。 -->

# default_style windfan

# outfit:windfan 鼓风机硬照破功
- an oversized sculptural slate-grey double-breasted wool blazer worn belted loosely over tailored charcoal wide-leg trousers and pointed leather boots
- a structured crisp ivory poplin asymmetrical shirt dress with deep cuffs, minimalist silver ear cuffs, and sleek black slingbacks
- a heavy matte espresso-brown leather trench coat worn open over a fine ribbed cream mock-neck knit top and tailored black slacks

# scene:windfan 鼓风机硬照破功
- 鼓风机吹发破功大笑 [中景半身跟拍, 特写面部切换] | Standing on a clean white seamless paper backdrop marked with black gaffer floor tape, with the edge of a silver studio C-stand and softbox visible at the frame border. For the first half of the shot, an off-camera wind fan blows her hair forcefully backward as she holds an intense, icy high-fashion editorial gaze with an angular chin tilt. Then, upon hearing an off-camera signal, she immediately breaks character, laughs genuinely with crinkled eyes, uses one hand to brush messy flyaway strands off her face, and relaxes her shoulders. Steady studio wind-fan hum, crisp camera shutter clicks, and a soft natural laugh.
- 冷脸定格后揉脖子 [中景半身跟拍, 全身斜侧棚拍] | Positioned on a neutral warm-grey seamless paper sweep with faint shoe scuffs and taped position marks on the floor. At first she freezes in an austere, sharp architectural pose with her chin lifted and gaze locked coldly toward the main studio lens as bright strobe flashes pop twice. Moments later she drops the pose completely, exhales loudly, rolls her tired neck and shoulders, and smiles casually toward a crew member off-camera. Sharp strobe shutter clicks, subtle footsteps on paper, and relaxed exhale.

# outfit:polaroid 试镜拍立得切换
- a simple fitted black long-sleeve crew-neck top tucked into straight-leg vintage blue denim jeans and minimal black ankle boots, zero jewelry
- a plain crisp white ribbed cotton tank top paired with high-waisted tailored black wool trousers, clean bare-skin look with pulled-back hair

# scene:polaroid 试镜拍立得切换
- 试镜冷脸转微笑 [特写面部切换, 中景半身跟拍] | Standing against a plain white plaster casting-studio wall lit by flat natural north window light and a single bare bounce card beside her. For the first two seconds she holds a neutral, unsmiling model-casting profile and turns smoothly front-on with piercing calm eye contact. Then her expression warms instantly into an approachable, candid everyday smile as she tucks hair behind her ear and nods lightly at someone behind the camera. Quiet casting-room ambience, single Polaroid camera click, and soft clothing rustle.
- 转身展示轮廓后笑场 [全身斜侧棚拍, 中景半身跟拍] | Standing on scuffed wooden floorboards in front of a plain cream casting backdrop, wearing minimal bare-skin makeup. Initially she stands tall with crisp runway poise, turning slowly ninety degrees to show her clean side profile with steady professional composure. Then she loses balance a tiny bit on her heel, catches herself smoothly, laughs quietly in mild embarrassment, and shakes her head playfully. Faint creak of wooden floorboards, soft laugh, and natural room tone.

# outfit:strobe 闪光灯高定棚拍
- a dramatic structured black velvet tailored tuxedo suit with satin lapels worn over an opaque matte silk camisole and strappy black heels
- a flowing heavyweight champagne silk-crepe asymmetric draped gown with a structured bodice and minimalist metallic sandals
- a sharp tailored pinstripe navy menswear vest and matching high-waisted pleated trousers with sleek loafers

# scene:strobe 闪光灯高定棚拍
- 高定连拍后长舒一口气 [全身斜侧棚拍, 中景半身跟拍] | Standing inside a moody dark-charcoal studio set with a tall black flag panel and parabolic umbrella light edge visible in the background. During the opening moments she shifts smoothly through two sharp high-fashion poses—one hand resting casually in her pocket, chin angled sharply—punctuated by bright crisp camera strobe bursts. Then the shoot wraps, her rigid posture melts immediately, she slumps her shoulders slightly with a relieved grin, and walks casually toward the edge of the set. Rapid studio flash pops, low electronic buzz, and relaxed footsteps.
- 甩发抓拍后整理衣领 [中景半身跟拍, 特写面部切换] | Framed against a muted concrete-textured studio backdrop under crisp directional key lighting and warm rim glow. At first she whips her head sharply to one side, catching mid-motion hair silhouette with fierce editorial intensity under rapid flash pulses. Immediately afterward she blinks rapidly from the bright strobe, laughs softly while smoothing her collar with both hands, and chats casually toward the side of the frame. Crisp DSLR shutter bursts, gentle cloth rustle, and candid studio chatter murmur.

# camera
- 中景半身跟拍 | 9:16 vertical frame, candid behind-the-scenes medium shot framed from mid-thigh upward at eye level, slight authentic handheld operator sway capturing her sharp editorial pose transitioning into a relaxed smile, studio light stands softly visible near the edge.
- 特写面部切换 | 9:16 vertical frame, tight chest-up editorial portrait camera framing her cheekbones, eyes, skin pores, and flyaway hair cleanly, capturing the instant micro-expression shift from icy focus to warm genuine laughter.
- 全身斜侧棚拍 | 9:16 vertical frame, three-quarter full-body behind-the-scenes angle showing the seamless paper backdrop, taped floor marks, studio light stand edge, and her full posture change from rigid pose to relaxed walk-off.

# face
- 乌克兰 · 东欧雕塑感超模 | She is a striking Ukrainian top model with high cheekbones, deep-set blue-grey eyes, sculpted Slavic bone structure, sleek dark-brown hair, and luminous fair-to-light-olive skin; never of African descent.
- 俄罗斯 · 冰山冷艳金发超模 | She is a sharp-featured Russian top model with a sculpted diamond face, icy blue eyes, refined narrow nose, sleek platinum-blonde hair, and porcelain-fair skin; never of African descent.
- 法国 · 巴黎优雅雀斑超模 | She is a chic French top model with an oval Parisian face, subtle natural freckles, hazel eyes, effortless chestnut waves, and warm fair skin; never of African descent.
- 意大利 · 地中海明艳超模 | She is a glamorous Italian top model with a defined Mediterranean jawline, lush dark eyebrows, dark-brown eyes, voluminous espresso waves, and sun-kissed light-olive skin; never of African descent.
- 瑞典 · 北欧高挑金发超模 | She is a radiant Swedish top model with a clean Nordic oval face, bright sky-blue eyes, sculpted cheekbones, long honey-blonde hair, and fair Scandinavian skin; never of African descent.
- 中国 · 东方高级骨相超模 | She is a striking Chinese top model with refined East Asian bone structure, sleek almond dark eyes, long graceful neck, glossy jet-black hair, and natural warm-ivory skin; never of African descent.
- 日本 · 东京清透高级超模 | She is a captivating Japanese top model with a delicate heart-shaped East Asian face, luminous dark eyes, silky dark-brown hair, and clear porcelain skin; never of African descent.
- 韩国 · 首尔精致冷白皮超模 | She is a sleek Korean top model with a slender V-line East Asian face, bright expressive eyes, glossy long dark hair, and radiant fair skin; never of African descent.
- 欧亚混血 · 立体深邃超模 | She is an exquisite Eurasian mixed-heritage top model blending European and East Asian features, with deep-set amber-brown eyes, high cheekbones, silky dark-chestnut hair, and warm fair-beige skin; never of African descent.
- 美国 · 加州阳光健美超模 | She is a charismatic American top model with a defined square-jawed editorial face, bright green eyes, confident smile, voluminous golden-blonde waves, and warm fair-to-golden-beige skin; never of African descent.
