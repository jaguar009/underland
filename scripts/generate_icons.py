import math
import os
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "icons")
os.makedirs(OUT_DIR, exist_ok=True)


def render_icon(size: int, maskable: bool = False) -> Image.Image:
    S = max(1024, size * 4)
    cx, cy = S / 2, S / 2
    scale = 0.78 if maskable else 0.90

    img = Image.new("RGBA", (S, S), (7, 7, 10, 255))

    # 1. Deep Burton ink vignette background with faint Underland mist
    bg = Image.new("RGBA", (S, S), (7, 7, 10, 255))
    bd = ImageDraw.Draw(bg)
    for r in range(int(S * 0.74), 0, -4):
        t = 1.0 - (r / (S * 0.74))
        red = int(7 + 20 * (t ** 2.1))
        green = int(7 + 22 * (t ** 2.2))
        blue = int(10 + 34 * (t ** 1.9))
        bd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(red, green, blue, 255))
    img = Image.alpha_composite(img, bg)

    # Subtle gothic harlequin diamond watermark in corners
    pattern = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pattern)
    step = int(S * 0.08)
    for gx in range(-step, S + step, step):
        for gy in range(-step, S + step, step):
            if ((gx // step) + (gy // step)) % 2 == 0:
                dist = math.hypot(gx + step / 2 - cx, gy + step / 2 - cy) / (S * 0.65)
                alpha = int(max(0, min(16, (dist - 0.35) * 26)))
                if alpha > 0:
                    pd.rectangle((gx, gy, gx + step, gy + step), fill=(242, 234, 216, alpha))
    img = Image.alpha_composite(img, pattern)

    # Cheshire teal + Crimson dual ambient glow
    aura = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ad = ImageDraw.Draw(aura)
    wcy = cy + S * 0.04 * scale
    ar1 = S * 0.28 * scale
    ad.ellipse((cx - ar1, wcy - ar1 * 1.15, cx + ar1, wcy + ar1 * 0.85), fill=(92, 194, 198, 65))
    ar2 = S * 0.22 * scale
    ad.ellipse((cx - ar2, wcy + S * 0.02 * scale - ar2, cx + ar2, wcy + S * 0.02 * scale + ar2), fill=(184, 29, 56, 75))
    aura = aura.filter(ImageFilter.GaussianBlur(radius=S * 0.075))
    img = Image.alpha_composite(img, aura)

    # 2. Antique Pocket Watch (White Rabbit's Clock)
    watch = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    wd = ImageDraw.Draw(watch)

    wr = S * 0.355 * scale
    # Bow loop at top
    bow_r = S * 0.062 * scale
    bow_cy = wcy - wr - bow_r * 1.15
    wd.ellipse(
        (cx - bow_r, bow_cy - bow_r, cx + bow_r, bow_cy + bow_r),
        outline=(217, 178, 111, 235),
        width=max(4, int(S * 0.015 * scale)),
    )
    # Crown stem
    stem_w = S * 0.044 * scale
    stem_top = wcy - wr - bow_r * 0.55
    wd.rounded_rectangle(
        (cx - stem_w, stem_top, cx + stem_w, wcy - wr + S * 0.015 * scale),
        radius=max(3, int(S * 0.012)),
        fill=(217, 178, 111, 240),
        outline=(122, 88, 42, 200),
        width=max(2, int(S * 0.004)),
    )

    # Watch obsidian face
    wd.ellipse((cx - wr, wcy - wr, cx + wr, wcy + wr), fill=(11, 10, 16, 248))
    # Outer brass bezel rings
    wd.ellipse(
        (cx - wr, wcy - wr, cx + wr, wcy + wr),
        outline=(217, 178, 111, 235),
        width=max(4, int(S * 0.012 * scale)),
    )
    inner_r = wr * 0.89
    wd.ellipse(
        (cx - inner_r, wcy - inner_r, cx + inner_r, wcy + inner_r),
        outline=(242, 234, 216, 95),
        width=max(2, int(S * 0.004)),
    )

    # 12 gothic clock ticks + 4 cardinal gilded lozenges
    for i in range(12):
        ang = math.radians(i * 30 - 90)
        cardinal = i % 3 == 0
        r1 = inner_r * (0.87 if cardinal else 0.92)
        r2 = inner_r * 0.99
        x1, y1 = cx + r1 * math.cos(ang), wcy + r1 * math.sin(ang)
        x2, y2 = cx + r2 * math.cos(ang), wcy + r2 * math.sin(ang)
        col = (217, 178, 111, 220) if cardinal else (242, 234, 216, 115)
        wd.line((x1, y1, x2, y2), fill=col, width=max(2, int(S * (0.006 if cardinal else 0.0035))))

    # 3. Victorian Keyhole Portal in the center of the Pocket Watch
    kh_r = wr * 0.30
    kh_cy = wcy - wr * 0.14
    kh_bot = wcy + wr * 0.56
    kh_top_w = kh_r * 0.52
    kh_bot_w = kh_r * 1.15

    # Keyhole dark velvet interior
    kh_mask = Image.new("L", (S, S), 0)
    kmd = ImageDraw.Draw(kh_mask)
    kmd.ellipse((cx - kh_r, kh_cy - kh_r, cx + kh_r, kh_cy + kh_r), fill=255)
    kmd.polygon(
        [
            (cx - kh_top_w, kh_cy + kh_r * 0.65),
            (cx + kh_top_w, kh_cy + kh_r * 0.65),
            (cx + kh_bot_w, kh_bot),
            (cx - kh_bot_w, kh_bot),
        ],
        fill=255,
    )

    # Keyhole fill (mystical night indigo)
    kh_fill = Image.new("RGBA", (S, S), (22, 19, 34, 255))
    watch.paste(kh_fill, (0, 0), kh_mask)

    # Crisp brass outline around keyhole
    kh_outline = []
    # Circular arc from 55 deg down to -235 deg (going over the top)
    for step_i in range(49):
        a = math.radians(58 - 296 * (step_i / 48.0))
        kh_outline.append((cx + kh_r * math.cos(a), kh_cy + kh_r * math.sin(a)))
    kh_outline.extend(
        [
            (cx - kh_bot_w, kh_bot),
            (cx + kh_bot_w, kh_bot),
            kh_outline[0],
        ]
    )
    wd.line(kh_outline, fill=(217, 178, 111, 215), width=max(2, int(S * 0.0065)), joint="curve")

    img = Image.alpha_composite(img, watch)

    # 4. Glowing Cheshire Crescent Moon inside top of keyhole
    moon_mask = Image.new("L", (S, S), 0)
    mmd = ImageDraw.Draw(moon_mask)
    mr = kh_r * 0.62
    mcx, mcy = cx, kh_cy + kh_r * 0.02
    # Horizontal Cheshire grin-like crescent moon!
    mmd.ellipse((mcx - mr, mcy - mr, mcx + mr, mcy + mr), fill=255)
    mmd.ellipse((mcx - mr * 0.92, mcy - mr * 1.42, mcx + mr * 0.92, mcy + mr * 0.42), fill=0)

    moon_glow = Image.new("RGBA", (S, S), (92, 194, 198, 0))
    moon_glow.paste((92, 194, 198, 165), (0, 0), moon_mask)
    moon_glow = moon_glow.filter(ImageFilter.GaussianBlur(radius=S * 0.022))
    img = Image.alpha_composite(img, moon_glow)

    moon_solid = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    moon_solid.paste((130, 224, 226, 255), (0, 0), moon_mask)
    img = Image.alpha_composite(img, moon_solid)

    # Tiny ivory twin stars above the Cheshire crescent (subtle eyes / stars)
    stars = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for sx_off in (-mr * 0.36, mr * 0.36):
        sx = mcx + sx_off
        sy = mcy - mr * 0.34
        sr = S * 0.017 * scale
        ir = sr * 0.28
        sd.polygon(
            [
                (sx, sy - sr),
                (sx + ir, sy - ir),
                (sx + sr, sy),
                (sx + ir, sy + ir),
                (sx, sy + sr),
                (sx - ir, sy + ir),
                (sx - sr, sy),
                (sx - ir, sy - ir),
            ],
            fill=(242, 234, 216, 235),
        )

    # 5. Painted Crimson Rose-Blood Teardrop in lower keyhole
    dcx = cx
    dcy = kh_cy + kh_r * 1.56
    dr = kh_r * 0.48
    tip_y = dcy - dr * 1.50

    drop_glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dgd = ImageDraw.Draw(drop_glow)
    dgd.ellipse((dcx - dr * 1.7, dcy - dr * 1.7, dcx + dr * 1.7, dcy + dr * 1.7), fill=(227, 59, 87, 130))
    drop_glow = drop_glow.filter(ImageFilter.GaussianBlur(radius=S * 0.024))
    img = Image.alpha_composite(img, drop_glow)

    drop_pts = []
    for k in range(49):
        a = math.radians(-28 + 236 * (k / 48.0))
        drop_pts.append((dcx + dr * math.cos(a), dcy + dr * 0.18 + dr * math.sin(a)))
    drop_pts.append((dcx, tip_y))
    sd.polygon(drop_pts, fill=(212, 37, 68, 255))
    # Specular rose glint
    hr = dr * 0.30
    sd.ellipse((dcx - dr * 0.32 - hr * 0.5, dcy - hr * 0.5, dcx - dr * 0.32 + hr, dcy + hr), fill=(248, 128, 148, 185))

    # 6. Delicate Burton Clock Hands pointing past keyhole
    # Hour hand (~10 o'clock) & Minute hand (~2 o'clock) delicately emerging outside keyhole
    for ang_deg, r_start, r_end, width_f in [(-145, wr * 0.56, wr * 0.80, 0.008), (-35, wr * 0.56, wr * 0.84, 0.006)]:
        rad = math.radians(ang_deg)
        x1, y1 = cx + r_start * math.cos(rad), wcy + r_start * math.sin(rad)
        x2, y2 = cx + r_end * math.cos(rad), wcy + r_end * math.sin(rad)
        sd.line((x1, y1, x2, y2), fill=(217, 178, 111, 225), width=max(2, int(S * width_f)))
        # Tiny spear tip diamond
        tip_r = S * 0.014 * scale
        sd.ellipse((x2 - tip_r * 0.5, y2 - tip_r * 0.5, x2 + tip_r * 0.5, y2 + tip_r * 0.5), fill=(242, 234, 216, 235))

    img = Image.alpha_composite(img, stars)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def main():
    targets = [
        ("favicon-32.png", 32, False),
        ("apple-touch-icon.png", 180, False),
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
    ]
    for filename, sz, maskable in targets:
        out_path = os.path.join(OUT_DIR, filename)
        icon = render_icon(sz, maskable=maskable)
        if filename == "apple-touch-icon.png":
            flat = Image.new("RGB", (sz, sz), (7, 7, 10))
            flat.paste(icon, (0, 0), icon)
            flat.save(out_path, "PNG", optimize=True)
        else:
            icon.save(out_path, "PNG", optimize=True)
        print(f"Generated Tim Burton Wonderland {filename} ({sz}x{sz})")


if __name__ == "__main__":
    main()
