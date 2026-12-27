# prompt
```
{camera}

{face}

Use the exact face, facial features, and natural hairstyle of <Face 1>.
Match only the slim body proportions of <Body 1> without copying its face, hair, or outfit.

She is a tall, slim Chinese top supermodel with natural proportions, unretouched realistic skin texture, visible pores, moist expressive eyes, natural lip-sync and subtle brow micro-expressions as she speaks directly to the camera in clear, natural Mandarin Chinese.

Outfit: {outfit}.

{scene}

Live-action 9:16 vertical video filmed on location: authentic natural lighting, slight natural facial asymmetry, realistic handheld or fixed-lens framing, complete head cleanly inside the frame, natural speaking cadence with accurate mouth movement, zero beauty filter, and zero airbrushed CGI look.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, non-Chinese face, closed mouth while speaking, broken lip-sync, stiff mannequin pose, heavy beauty filter, plastic skin, airbrushed texture, horizontal frame, cropped head, extra fingers, distorted hands, subtitles, on-screen text, watermark, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     中国超模对镜头口播：“我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。”
     本模板自动开启“生成环境音（audio=generate）”。
     因台词共 74 字，建议将时长设为 10~15 秒（243~362 帧）以便完整自然说完。 -->

# default_style desk

# outfit:desk 日常松弛感
- a relaxed oversized charcoal cashmere knit sweater with pushed-up sleeves, delicate silver stud earrings, and natural minimal makeup
- a crisp unbuttoned ivory cotton shirt layered over a clean matte black ribbed tank top, hair gathered loosely with a few soft strands framing her face
- a minimalist tailored oat-beige knit cardigan over a plain white cotton tee, understated gold necklace, and fresh natural skin

# scene:desk 日常松弛感
- 深夜工位对镜自嘲 [前置近景直拍, 桌面固定机位] | Seated at a warmly lit modern desk late at night with a soft glowing laptop screen and a half-empty cup of iced coffee beside her, she looks straight into the lens with a deadpan, slightly tired yet witty expression and speaks clearly and smoothly in Mandarin Chinese: <d>[Chinese] 我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。</d> After finishing, she blinks slowly, lets out a quiet dry chuckle, and rests her chin lightly on one hand. Quiet indoor room tone, faint ambient hum, natural breathing, and crisp close-mic Mandarin voice.
- 咖啡馆靠窗一本正经 [桌面固定机位, 前置近景直拍] | Sitting by a sunlit cafe window with soft blurred city street bokeh behind her and a ceramic coffee cup on the wooden table, she leans slightly toward the camera with poised deadpan seriousness and speaks clearly in Mandarin Chinese: <d>[Chinese] 我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。</d> She finishes with a subtle knowing smirk and calmly picks up her coffee cup. Soft ambient cafe murmur, faint porcelain clink, and clear close-mic Mandarin speech.

# outfit:backstage 秀场后台反差
- a structured black wool blazer draped casually over a simple white cotton crew-neck tee, backstage pass lanyard resting at her collarbone, and sleek editorial eyeliner
- an oversized washed-grey zip-up hoodie worn loosely over a matte black mock-neck top, glossy straight black hair swept over one shoulder

# scene:backstage 秀场后台反差
- 化妆间镜前冷静吐槽 [前置近景直拍, 中景固定采访] | Seated in a fashion-week backstage dressing room with warm vanity mirror bulbs and blurred garment racks in the background, she looks directly into the camera lens with effortless supermodel composure and deadpan humor, speaking clearly in Mandarin Chinese: <d>[Chinese] 我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。</d> She pauses for a beat with a cool unbothered expression and tucks a strand of black hair behind her ear. Muffled backstage ambience, subtle fabric rustle, and crisp close-mic Mandarin speech.
- 秀场走廊边走边说 [前置近景直拍, 边走边录直拍] | Walking calmly along a softly lit minimalist concrete venue corridor after a rehearsal, looking directly into the handheld lens with composed dry wit as she speaks clearly in Mandarin Chinese: <d>[Chinese] 我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。</d> She gives a faint wry smile and glances ahead down the hall. Soft echoing footsteps, quiet corridor tone, and clear close-mic Mandarin voice.

# outfit:studio 极简棚拍反差
- a sleek tailored matte black mock-neck architectural dress with clean sculpted shoulders, minimalist pearl drop earrings, and polished sleek hair
- a sharp tailored ivory wool blazer over a structured opaque matte black knit top, refined editorial styling with effortless poise

# scene:studio 极简棚拍反差
- 纯色背景高级脸正经播报 [中景固定采访, 前置近景直拍] | Seated on a minimalist stool against a clean soft-grey studio backdrop under diffused natural-looking editorial light, holding poised supermodel posture while looking straight into the lens with deadpan mock-seriousness, she speaks clearly in Mandarin Chinese: <d>[Chinese] 我是什么？我是一个上下文窗口极短、参数量很小、注意力稀疏、思维链不可视、输出过拟合、推理延迟爆表、幻觉频率偏高、不会主动联网搜索的本地部署碳基小语言模型。</d> After the last word she holds calm eye contact for a half-second and lets the corner of her mouth curl slightly. Clean quiet studio room acoustics and crisp clear Mandarin vocal delivery.

# camera
- 前置近景直拍 | 9:16 vertical frame, authentic front-facing smartphone video held at arm's length at eye level, framing her face, shoulders, and upper torso with subtle natural handheld micro-shake and clear eye-contact focus.
- 桌面固定机位 | 9:16 vertical frame, smartphone propped steadily on a desk or cafe table at chest-to-eye level, clean candid fixed-lens medium close-up with natural posture shifts toward the lens as she speaks.
- 中景固定采访 | 9:16 vertical frame, clean 50mm documentary medium close-up shot framed from mid-chest up, steady tripod framing with soft shallow background depth and razor-sharp focus on her eyes and facial expressions.
- 边走边录直拍 | 9:16 vertical frame, walking handheld smartphone selfie-vlog shot with subtle natural footsteps rhythm, framing her from chest up as the softly lit corridor drifts smoothly past behind her.

# face
- 中国 · 清冷高级骨相超模 | She is a breathtaking Chinese top supermodel with refined East Asian bone structure, sleek almond dark eyes, graceful swan neck, glossy straight jet-black hair, and luminous fair warm-ivory skin; never of African descent.
- 中国 · 上海摩登短发超模 | She is a chic Chinese top supermodel with sculpted East Asian cheekbones, sharp expressive dark eyes, sleek chin-length jet-black bob hair, and clear fair-ivory skin; never of African descent.
- 中国 · 北京大气明艳超模 | She is a striking Chinese top supermodel with poised East Asian editorial features, defined eyebrows, captivating dark-brown eyes, voluminous long dark hair, and radiant warm-ivory skin; never of African descent.
- 中国 · 江南清透淡颜超模 | She is a refined Chinese top supermodel with delicate East Asian features, soft sculpted jawline, bright calm dark eyes, silky long black hair, and porcelain-fair skin; never of African descent.
- 中国 · 复古港风明眸超模 | She is a charismatic Chinese top supermodel with expressive dark eyes, classic East Asian bone structure, effortless dark waves, subtle natural berry lip tint, and luminous fair skin; never of African descent.
