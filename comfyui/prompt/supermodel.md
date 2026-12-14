# prompt
```
{camera}

{face}

Use the exact face, facial features, expression, and identity from <Face 1> for her face without any face swap mismatch or altered facial identity, keeping her natural hair style and color from <Face 1>, walking calmly and smoothly down the center of the long runway.

Follow the exact body proportions, silhouette, waist-to-hip ratio, and full 38E bust volume from <Body 1> without any body mismatch or altered proportions, maintaining a tall, well-proportioned, athletic yet feminine hourglass figure with a slender waist and long legs—never flat-chested, deflated, or small-busted. Take only the body shape from <Body 1>: never copy its face, hairstyle, clothing, or background; her face always comes from <Face 1>.

Victoria's Secret supermodel runway outfit: {outfit}
The garment is tailored with either a wide sweetheart neckline or a structured square neckline anchored by supportive shoulder straps, featuring a double-layered structured bodice with thick, smooth flat foam lining sewn completely inside—seamless and invisible from the outside, creating a completely smooth, uniform, rounded matte fabric surface with zero fabric tension peaks, zero sharp apex highlights, and no stickers, patches, or covers on the exterior. The neckline cleanly frames her collarbone and upper bust contour while cleavage opens at the center only up to half the bust height, and each cup stays fully covered by thick, opaque outer fabric that never clings or shifts.

As she walks with a steady, unhurried stride, her body moves with authentic human weight and natural gravity—showing only a gentle, organic, low-frequency rhythm synchronized with her footsteps, firmly stabilized by the structured bodice lining, with zero unnatural high-frequency jiggling, no exaggerated bouncing, and no stiff mannequin movement.

Sleek dark runway floor reflecting soft stage lights, with a tall vertical LED screen in the background displaying {scene}

Live-action 35mm footage of a real woman filmed on location: visible skin pores, slight natural facial asymmetry, moist eyes, and continuous human motion under the venue's stage lighting, with no plastic skin, no airbrushed texture, no distorted anatomy, and zero frame flickering or CGI look.
```
# negative_prompt
```
different face from <Face 1>, face copied from <Body 1>, clothing copied from <Body 1>, body mismatch with <Body 1>, altered body proportions from <Body 1>, Black woman, African descent, afro-textured hair, flat chest, deflated bust, small bust, nudity, nsfw, nipples, poke-through, nipple outline, sharp apex highlights, fabric tension peaks, tight clingy satin, thin fabric, wet cling fabric, sheer cloth, see-through top, visible pasties, stickers on chest, patches on bust, more than half bust bare, wardrobe malfunction, close-up shot, medium close-up, tight framing, cropped head, cut off feet, horizontal frame, plastic skin, airbrushed texture, unnatural high-frequency jiggling, exaggerated bouncing, cartoonish jelly physics, stiff mannequin, distorted anatomy, frame flickering, CGI look
```

<!-- 中文说明（不进模型）：
     人种：白人 / 东亚人 / 欧亚混血。不要出现黑人。
     凸点原因：38E、薄缎、乳沟、胸贴、以及正向里点名 nipple/凸点，都会让模型把乳头画在布面上。快速模式不看负向。
     现在改成整件厚实束身衣罩住整个胸部，领口不低于罩杯上沿，布面一条光滑弧线。不要写 cleavage、bralette、pasties、38E、nipple。
     {outfit}/{scene} 每次生成随机抽。 -->

# default_style vs

# outfit:vs 维密
- a Victoria's Secret angel look: a structured black wool-blend bomber worn open over a thick double-layered matte black bustier with smooth flat foam lining sewn inside, uniform smooth outer fabric, high-waisted opaque black tailored shorts, crystal wing harness, and black stilettos
- a Victoria's Secret fashion-show set: a fully lined structured crimson velvet blazer dress with thick smooth flat foam lining inside, a center cleavage slit only up to half bust height, uniform matte outer fabric, slim black belt, and nude stilettos
- a Victoria's Secret glam loungewear runway look: a heavy matte blush duchesse-satin structured camisole with thick smooth flat foam lining sewn inside, uniform smooth outer fabric, matching high-waisted tailored trousers, a heavy matte robe open at the sides only, and clear mules
- a Victoria's Secret sporty luxe look: a heavyweight white ribbed-knit crop hoodie over a thick double-layered matte athletic crop top with smooth flat lining inside, high-waisted opaque black bike shorts, white sneakers, and a small logo belt bag
- a Victoria's Secret evening angel look: a floor-length heavy matte champagne duchesse-satin column gown with a structured boned bodice and thick smooth flat lining inside, a controlled center cleavage opening only up to half bust height, high side slit below the hip, crystal straps, and metallic heels
- a Victoria's Secret pink-nation runway look: a structured hot-pink gabardine trench worn open over a thick double-layered matte pink bodysuit with smooth flat lining sewn inside, uniform smooth outer fabric, and black pointed pumps
- a Victoria's Secret crystal bustier look: a structured navy duchesse-satin boned bustier with thick smooth flat foam lining sewn inside, uniform smooth outer fabric, high-waisted opaque navy wide-leg trousers, a crystal belt, and silver stilettos
- a Victoria's Secret white angel look: a heavy matte ivory duchesse-satin mini dress with a structured boned bodice and thick smooth flat lining inside, sweetheart neckline with center cleavage only up to half bust height, white feather bolero, and white platform heels
- a Victoria's Secret leather-luxe look: a structured chocolate leather moto jacket over a thick double-layered matte cream bustier top with smooth flat lining sewn inside, high-waisted opaque brown leather mini skirt, and ankle boots
- a Victoria's Secret emerald runway look: a fully lined heavy matte emerald duchesse-satin structured wrap top with thick smooth flat lining sewn inside, matching high-waisted opaque midi skirt, gold hoop earrings, and gold heels
- a Victoria's Secret holiday look: a structured deep-red velvet romper with thick smooth flat foam lining sewn inside, uniform matte outer fabric, thin black bow at the waist, opaque tights, and black stilettos
- a Victoria's Secret silver couture look: a thick double-layered matte metallic-silver structured catsuit with smooth flat foam lining sewn inside from neckline through the bust, uniform smooth outer fabric, slim crystal choker, and silver heels

# scene:vs 维密
- a Victoria's Secret fashion-show LED wall of giant pink roses and soft spotlights
- a dark runway LED poster of crystal wings against a black velvet backdrop
- a glowing pink-and-gold Victoria's Secret logo wall with falling confetti lights
- a midnight city skyline LED panel with soft bokeh lights behind the runway
- a champagne-and-diamond sparkle LED backdrop for a holiday angel show

# camera
- 远景全身T台 | 9:16 vertical frame, wide establishing full-body shot from far down the runway, capturing the expansive indoor fashion venue, high ceiling light rig, and full catwalk depth with generous headroom and feet completely in frame.
- 低角度仰拍全身 | 9:16 vertical frame, dramatic ultra-low-angle tracking shot filmed near the glossy runway floor tilted upward, emphasizing towering legs and full silhouette against the overhead spotlights with feet and head in frame.
- 中景半身推镜 | 9:16 vertical frame, cinematic medium three-quarter dolly-in shot framed from mid-thigh upward, smoothly pushing closer toward her upper body and face as she walks, rich couture bodice detail and shallow venue bokeh.
- 侧面90°横移跟拍 | 9:16 vertical frame, 90-degree side-profile lateral tracking shot gliding parallel to the runway, showing her full walking silhouette and stride posture as the glowing LED wall and stage lights slide past in parallax.
- 环绕半圈运镜 | 9:16 vertical frame, smooth 180-degree orbital Steadicam shot sweeping gracefully from her front three-quarter angle around her side toward her back as she walks and poses on the runway.
- 高机位俯拍下降 | 9:16 vertical frame, elevated high-angle crane shot starting above the runway looking down at her full figure, smoothly descending to eye level as she advances down the center of the catwalk.

# face
- 乌克兰 · 东欧雕塑感超模 | She is a stunning Ukrainian top supermodel beauty with high cheekbones, deep-set expressive blue-grey eyes, defined sculpted Slavic facial bone structure, sleek dark-brown hair, and luminous fair-to-light-olive European skin; never of African descent.
- 俄罗斯 · 冰山冷艳金发超模 | She is a striking Russian top supermodel beauty with a sculpted diamond face, icy blue eyes, refined narrow nose, cool poised expression, sleek platinum-blonde hair, and porcelain-fair European skin; never of African descent.
- 法国 · 巴黎优雅慵懒超模 | She is a chic French top supermodel beauty with an oval Parisian face, subtle natural freckles, expressive hazel eyes, effortless chestnut-brown waves, and warm fair European skin; never of African descent.
- 意大利 · 地中海明艳超模 | She is a glamorous Italian top supermodel beauty with a defined Mediterranean jawline, lush dark eyebrows, captivating dark-brown eyes, voluminous espresso-brown waves, and sun-kissed light-olive European skin; never of African descent.
- 瑞典 · 北欧高挑金发超模 | She is a radiant Swedish top supermodel beauty with a clean Nordic oval face, bright sky-blue eyes, sculpted cheekbones, long straight honey-blonde hair, and fair luminous Scandinavian skin; never of African descent.
- 中国 · 东方高级骨相超模 | She is a breathtaking Chinese top supermodel beauty with refined East Asian bone structure, sleek almond dark eyes, graceful swan neck, glossy jet-black hair, and luminous fair warm-ivory skin; never of African descent.
- 日本 · 东京清透高级超模 | She is a captivating Japanese top supermodel beauty with a delicate heart-shaped East Asian face, luminous dark eyes, soft refined jawline, silky straight dark-brown hair, and clear porcelain-fair skin; never of African descent.
- 韩国 · 首尔精致冷白皮超模 | She is a stunning Korean top supermodel beauty with a slender V-line East Asian face, bright expressive eyes, refined editorial features, glossy long dark hair, and radiant fair porcelain skin; never of African descent.
- 欧亚混血 · 立体深邃超模 | She is an exquisite Eurasian mixed-heritage top supermodel beauty blending European and East Asian features, with deep-set amber-brown eyes, high cheekbones, silky dark-chestnut hair, and warm fair-beige skin; never of African descent.
- 美国 · 加州阳光健美超模 | She is a dazzling American top supermodel beauty with a defined square-jawed editorial face, bright green eyes, radiant confident smile, voluminous golden-blonde waves, and warm fair-to-golden-beige European skin; never of African descent.
