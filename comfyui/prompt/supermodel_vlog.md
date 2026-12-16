# prompt
```
{camera}

{face}

Use the exact face, facial features, and natural hairstyle of <Face 1>.
Match only the slim body proportions of <Body 1> without copying its face, hair, or outfit.

She has a tall, slim fashion-model build with natural proportions, unretouched skin, subtle under-eye tiredness, visible pores, and fine stray hairs.

Off-duty outfit: {outfit}.

{scene}

Unedited 9:16 vertical front-facing smartphone video filmed on location: authentic low-contrast phone exposure, natural indoor or street-light color cast, slight natural facial asymmetry, moist eyes, realistic handheld micro-shake, complete head cleanly inside the frame, zero beauty filter, and zero airbrushed or CGI texture.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, studio glamour lighting, runway stage, heavy beauty filter, plastic skin, airbrushed texture, stiff mannequin pose, horizontal frame, cropped head, extra fingers, deformed phone, deformed hands, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     超模“赶场/卸妆/幕后喘气”第一人称口播 Vlog 模板。
     专为原生 1080x1920（windows=2, pin 模式, 无负向词）+ 开启音频（audio=generate）优化。
     尽量少用或不用 <Body 1> 身材参考图，传 0~1 张 <Face 1> 即可。 -->

# default_style car

# outfit:car 保姆车赶场
- an oversized faded charcoal cotton hoodie zipped halfway over a plain white ribbed tank top, hair clipped up loosely with a plastic claw clip and lingering runway eyeliner
- a roomy vintage dark-brown leather jacket over a wrinkled grey crewneck t-shirt, minimal gold hoop earrings, and smudged evening eye makeup
- an oversized beige menswear wool trench coat draped casually over a black turtleneck, loose messy bun with stray wisps framing her face

# scene:car 保姆车赶场
- 晚高峰车内吐槽 [前置近景自拍, 车内固定机位] | Seated in the backseat of a dark sedan stuck in evening city traffic as warm streetlights and blurred brake lights drift past the window. At first she rubs the back of her neck, glances tiredly into the phone lens, and speaks close to the mic: <d>[English] Four fittings today, zero lunch, and we are stuck in Paris traffic.</d> Then she lets out a quiet sigh, offers a wry crooked smile, and leans back against the leather headrest. Ambient cabin road hum, muffled city traffic, subtle fabric rustle, and natural breathing.
- 秀前车上喝冰美式 [前置近景自拍, 车内固定机位] | Riding in the backseat of a moving black SUV at dusk before an evening show, holding a clear plastic iced-coffee cup with condensation on the sides. At first she looks candidly at the phone screen and says: <d>[English] Call time is in fifteen minutes and my heels are already killing me.</d> Then she takes a quick sip through the straw, winces playfully at the cold coffee, and looks out the rain-streaked window. Low vehicle engine rumble, faint ice cubes clinking in the cup, and close phone-mic voice.
- 夜归车内拆发夹 [前置近景自拍] | Sitting in the dim backseat of a chauffeur car late at night with passing streetlamp glow sweeping across her face. With one hand she pulls a black hairpin out of her messy updo, shakes her hair loose slightly, and says warmly: <d>[English] Honestly the best part of fashion week is taking out forty hairpins.</d> Then she rests her chin near her wrist and laughs softly to herself. Quiet night car interior ambience, soft sigh, and natural hair movement.

# outfit:hotel 酒店卸妆休息
- an oversized washed-navy university sweatshirt with rolled sleeves, fresh bare skin with tiny gel under-eye patches, and hair gathered messily in a fabric scrunchie
- a plush white hotel cotton bathrobe wrapped loosely at the shoulders, damp hairline after washing her face, and zero jewelry
- a soft heather-grey boxy cotton t-shirt with a slightly stretched collar, hair tucked behind her ears with two crease-free makeup clips

# scene:hotel 酒店卸妆休息
- 敷眼膜聊试镜 [前置近景自拍, 车内固定机位] | Sitting cross-legged on the edge of an unmade white hotel bed under a warm bedside lamp with a cluttered suitcase open behind her. Wearing under-eye patches, she leans slightly toward the phone and speaks candidly: <d>[English] People think modeling is glamorous, meanwhile I just got cut from two castings.</d> Then she laughs softly, shrugs one shoulder, and tucks a stray strand of hair behind her ear. Quiet hotel room tone, soft bedsheet rustle, and relaxed close-mic voice.
- 卸妆一半看镜头 [前置近景自拍] | Standing near a softly lit hotel bathroom doorway in mixed daylight and warm vanity light, holding a damp cotton pad near one cheek with half-removed runway eyeliner. First she speaks directly to the camera with dry humor: <d>[English] Ten hours in heavy runway makeup and my skin is begging for mercy.</d> Then she wipes her cheekbone gently and smiles wryly into the lens. Subtle indoor room ambience, light cloth movement, and natural breath.
- 深夜吃薯条吐槽 [车内固定机位, 前置近景自拍] | Seated on a patterned hotel room carpet leaning against the sofa, with an open paper takeout box sitting on the low table beside her. She glances toward the lens conspiratorially and whispers with a grin: <d>[English] Do not tell my agent, I ordered fries right after the finale walk.</d> Then she chuckles quietly and shakes her head. Faint room air-conditioning hum, crinkle of paper packaging, and playful natural voice.

# outfit:corner 秀场角落喘口气
- an unbuttoned tailored black wool blazer thrown over a simple white cotton tee and jeans between backstage changes, backstage lanyard still hanging around her neck
- an oversized grey zip-up hoodie worn over a plain black mock-neck top, loose wavy hair slightly flattened from fitting sessions

# scene:corner 秀场角落喘口气
- 候场角落低声唠嗑 [前置近景自拍, 边走边录Vlog] | Leaning against a painted concrete backstage corridor wall beside stacked bottled-water crates and taped power cables on the floor, blurred crew members moving in the deep background. She speaks rapidly in a hushed voice close to the phone mic: <d>[English] Two minutes until lineup, everyone backstage is losing their minds right now.</d> Then she raises her eyebrows playfully, exhales slowly, and checks the hallway ahead. Muffled backstage crowd murmur, distant footsteps, and candid whispered speech.
- 散场走廊换平底鞋 [前置近景自拍, 边走边录Vlog] | Walking slowly down a bright fluorescent-lit concrete venue hallway after stepping off the catwalk, carrying a canvas tote over one shoulder. First she looks at the front camera looking relieved and says: <d>[English] Survived the runway without tripping, now please hand me my sneakers.</d> Then she lets out a genuine tired laugh and shifts the tote strap on her shoulder. Echoing corridor footsteps, distant door latches, and relaxed breathing.

# camera
- 前置近景自拍 | 9:16 vertical frame, authentic front-facing smartphone selfie video held at arm's length slightly above eye level, framing her face, shoulders, and upper torso with natural handheld micro-shake and realistic deep phone focus.
- 车内固定机位 | 9:16 vertical frame, smartphone propped slightly below eye level on a car console or hotel table, steady candid fixed-lens framing with occasional natural posture shifts toward and away from the lens.
- 边走边录Vlog | 9:16 vertical frame, walking handheld smartphone selfie-vlog shot with realistic footsteps bob, framing her from chest up as hallway walls and distant lights drift smoothly past behind her.

# face
- 乌克兰 · 东欧立体超模 | She is a striking Ukrainian fashion model with high cheekbones, expressive blue-grey eyes, defined Slavic bone structure, dark-brown hair, and natural fair-to-light-olive skin; never of African descent.
- 俄罗斯 · 冰山冷艳金发超模 | She is a poised Russian fashion model with a sculpted diamond face, icy blue eyes, refined narrow nose, sleek platinum-blonde hair, and porcelain-fair skin; never of African descent.
- 法国 · 巴黎雀斑自然超模 | She is a chic French fashion model with an oval Parisian face, visible natural freckles across her nose, hazel eyes, effortless chestnut waves, and warm fair skin; never of African descent.
- 意大利 · 地中海明艳超模 | She is a captivating Italian fashion model with a defined jawline, lush natural eyebrows, dark-brown eyes, voluminous espresso waves, and sun-kissed light-olive skin; never of African descent.
- 瑞典 · 北欧高挑金发超模 | She is a radiant Swedish fashion model with a clean Nordic oval face, bright sky-blue eyes, sculpted cheekbones, straight honey-blonde hair, and fair Scandinavian skin; never of African descent.
- 中国 · 东方高级骨相超模 | She is a striking Chinese fashion model with refined East Asian bone structure, almond dark eyes, graceful neck, glossy jet-black hair, and natural warm-ivory skin; never of African descent.
- 日本 · 东京清透高级超模 | She is a delicate Japanese fashion model with a soft heart-shaped East Asian face, dark expressive eyes, straight dark-brown hair, and clear porcelain skin; never of African descent.
- 韩国 · 首尔精致冷白皮超模 | She is a sleek Korean fashion model with a slender V-line East Asian face, bright dark eyes, long dark hair, and natural fair skin; never of African descent.
- 欧亚混血 · 立体深邃超模 | She is an exquisite Eurasian mixed-heritage fashion model blending European and East Asian features, with deep-set amber-brown eyes, high cheekbones, dark-chestnut hair, and warm fair-beige skin; never of African descent.
- 美国 · 加州阳光健美超模 | She is a natural American fashion model with a defined editorial jawline, bright green eyes, warm genuine grin, golden-blonde waves, and fair-to-golden-beige skin; never of African descent.
