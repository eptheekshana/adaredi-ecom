import math
import os
import subprocess
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

W, H = 1280, 720
FPS = 30
FRAMES_PER_CYCLE = 150  # 5.0s per colorway -> 15.0s total (450 frames)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REAL_DIR = os.path.join(ROOT, "public", "images", "real")
OUT_DIR = os.path.join(ROOT, "public", "videos")
OUT_MP4 = os.path.join(OUT_DIR, "preparing-bedding.mp4")

THEMES = [
    {
        "name": "Sage Peony Blossom • 100% Cotton",
        "photo": os.path.join(REAL_DIR, "sage-peony-blossom.jpg"),
        "wall_top": (234, 246, 238),
        "wall_bot": (214, 235, 221),
        "floor": (244, 237, 226),
        "rug": (198, 224, 206),
        "throw": (238, 124, 118),
        "throw_dark": (204, 92, 88),
        "accent": (45, 106, 79),
    },
    {
        "name": "Lavender Butterfly Dream • 100% Cotton",
        "photo": os.path.join(REAL_DIR, "lavender-butterfly-dream.jpg"),
        "wall_top": (245, 236, 252),
        "wall_bot": (230, 214, 245),
        "floor": (246, 239, 234),
        "rug": (222, 198, 238),
        "throw": (139, 92, 246),
        "throw_dark": (109, 62, 212),
        "accent": (109, 40, 217),
    },
    {
        "name": "Mint & Violet Lily • 100% Cotton",
        "photo": os.path.join(REAL_DIR, "mint-violet-lily.jpg"),
        "wall_top": (230, 248, 246),
        "wall_bot": (205, 236, 234),
        "floor": (243, 239, 230),
        "rug": (186, 228, 224),
        "throw": (99, 102, 241),
        "throw_dark": (74, 77, 206),
        "accent": (14, 116, 144),
    },
]


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def ease_out_cubic(t):
    t = clamp(t)
    return 1.0 - pow(1.0 - t, 3)


def ease_in_out_cubic(t):
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - pow(-2 * t + 2, 3) / 2


def ease_out_back(t, s=1.45):
    t = clamp(t)
    c3 = s + 1.0
    return 1.0 + c3 * pow(t - 1.0, 3) + s * pow(t - 1.0, 2)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_pt(p1, p2, t):
    return (lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t))


def extract_seamless_swatch(photo_path, size=640):
    img = Image.open(photo_path).convert("RGB")
    iw, ih = img.size
    crop = img.crop((int(iw * 0.22), int(ih * 0.28), int(iw * 0.74), int(ih * 0.70)))
    crop = ImageEnhance.Color(crop).enhance(1.22)
    crop = ImageEnhance.Brightness(crop).enhance(1.04)
    half = size // 2
    tile = crop.resize((half, half), Image.Resampling.LANCZOS)

    out = Image.new("RGB", (size, size))
    out.paste(tile, (0, 0))
    out.paste(tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (half, 0))
    out.paste(tile.transpose(Image.Transpose.FLIP_TOP_BOTTOM), (0, half))
    out.paste(
        tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT).transpose(
            Image.Transpose.FLIP_TOP_BOTTOM
        ),
        (half, half),
    )
    return out


def warp_texture_to_quad(tex_rgba, q0, q1, q2, q3):
    """
    Maps tex_rgba corners (top-left, top-right, bottom-right, bottom-left)
    onto destination quad (q0, q1, q2, q3) on a W x H RGBA canvas using MESH subdivision
    so diagonals don't shear visibly.
    """
    min_x = max(0, int(min(q0[0], q1[0], q2[0], q3[0])) - 2)
    max_x = min(W, int(max(q0[0], q1[0], q2[0], q3[0])) + 2)
    min_y = max(0, int(min(q0[1], q1[1], q2[1], q3[1])) - 2)
    max_y = min(H, int(max(q0[1], q1[1], q2[1], q3[1])) + 2)
    bw = max(1, max_x - min_x)
    bh = max(1, max_y - min_y)

    # PIL QUAD takes destination bbox (0,0,bw,bh) -> source 8-tuple (NW, SW, SE, NE)
    # Instead, let's subdivide into an 8x8 bilinear grid and draw with Image.Transform.MESH?
    # Actually PIL MESH maps target_box -> source_quad! Target box must be axis-aligned rectangle!
    # Wait: PIL Image.Transform.PERSPECTIVE maps arbitrary quad -> arbitrary quad cleanly!
    # Let's compute perspective coefficients from destination quad (shifted by min_x, min_y) -> source rect!
    tw, th = tex_rgba.size
    dst = [
        (q0[0] - min_x, q0[1] - min_y),
        (q1[0] - min_x, q1[1] - min_y),
        (q2[0] - min_x, q2[1] - min_y),
        (q3[0] - min_x, q3[1] - min_y),
    ]
    src = [(0, 0), (tw, 0), (tw, th), (0, th)]
    coeffs = find_perspective_coeffs(dst, src)
    if coeffs is None:
        return None, (min_x, min_y)
    warped_rgb = tex_rgba.convert("RGB").transform(
        (bw, bh),
        Image.Transform.PERSPECTIVE,
        coeffs,
        Image.Resampling.BILINEAR,
    )
    alpha_src = tex_rgba.getchannel("A")
    warped_a = alpha_src.transform(
        (bw, bh),
        Image.Transform.PERSPECTIVE,
        coeffs,
        Image.Resampling.BILINEAR,
    )
    warped = warped_rgb.convert("RGBA")
    warped.putalpha(warped_a)
    return warped, (min_x, min_y)


def find_perspective_coeffs(dst_pts, src_pts):
    # Solve 8x8 linear system A * x = B using Gaussian elimination in pure Python
    A = []
    B = []
    for (dx, dy), (sx, sy) in zip(dst_pts, src_pts):
        A.append([dx, dy, 1, 0, 0, 0, -sx * dx, -sx * dy])
        B.append(sx)
        A.append([0, 0, 0, dx, dy, 1, -sy * dx, -sy * dy])
        B.append(sy)

    n = 8
    for col in range(n):
        pivot = col
        for row in range(col + 1, n):
            if abs(A[row][col]) > abs(A[pivot][col]):
                pivot = row
        if abs(A[pivot][col]) < 1e-9:
            return None
        A[col], A[pivot] = A[pivot], A[col]
        B[col], B[pivot] = B[pivot], B[col]

        div = A[col][col]
        for j in range(col, n):
            A[col][j] /= div
        B[col] /= div

        for row in range(n):
            if row != col and abs(A[row][col]) > 1e-12:
                factor = A[row][col]
                for j in range(col, n):
                    A[row][j] -= factor * A[col][j]
                B[row] -= factor * B[col]
    return B


# Isometric 3D Bed Coordinates (1280 x 720 studio composition)
# Head-left (HL), Head-right (HR), Foot-right (FR), Foot-left (FL) of Mattress Top
HL = (470, 232)
HR = (935, 316)
FR = (668, 535)
FL = (195, 424)
MATT_H = 58  # Vertical thickness of plush mattress


def build_room_and_bare_bed(theme):
    base = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    draw = ImageDraw.Draw(base)

    # 1. Colorful pastel studio wall gradient (top 62%)
    wall_h = 435
    for y in range(wall_h):
        t = y / wall_h
        r = int(lerp(theme["wall_top"][0], theme["wall_bot"][0], t))
        g = int(lerp(theme["wall_top"][1], theme["wall_bot"][1], t))
        b = int(lerp(theme["wall_top"][2], theme["wall_bot"][2], t))
        draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    # Floor
    draw.rectangle([0, wall_h, W, H], fill=(*theme["floor"], 255))
    draw.line([(0, wall_h), (W, wall_h)], fill=(255, 255, 255, 190), width=3)

    # Colorful circular woven rug under bed
    draw.ellipse([110, 355, 1080, 675], fill=(*theme["rug"], 255))
    draw.ellipse([140, 372, 1050, 658], outline=(255, 255, 255, 140), width=3)

    # Sunlit Window on Left Wall
    draw.rounded_rectangle([55, 48, 225, 295], radius=16, fill=(255, 253, 245, 255), outline=(255, 255, 255, 255), width=6)
    draw.line([(140, 48), (140, 295)], fill=(235, 228, 215, 255), width=5)
    draw.line([(55, 172), (225, 172)], fill=(235, 228, 215, 255), width=5)

    # Nightstand + Ceramic Vase + Botanical Sprigs
    draw.polygon([(275, 285), (390, 305), (390, 395), (275, 375)], fill=(250, 247, 242, 255))
    draw.polygon([(275, 285), (320, 265), (430, 284), (390, 305)], fill=(255, 253, 250, 255))
    draw.ellipse([330, 228, 368, 282], fill=(224, 203, 180, 255))
    draw.ellipse([322, 195, 348, 232], fill=(*theme["accent"], 220))
    draw.ellipse([350, 188, 378, 228], fill=(*theme["throw"], 230))

    # Bed Drop Shadow
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.polygon(
        [(175, 515), (465, 320), (965, 405), (680, 635)],
        fill=(35, 30, 25, 75),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    base = Image.alpha_composite(base, shadow)
    draw = ImageDraw.Draw(base)

    # Sculpted Oak Headboard (behind HL -> HR)
    hb_poly = [
        (462, 118),
        (955, 202),
        (955, 365),
        (462, 280),
    ]
    draw.polygon(hb_poly, fill=(198, 164, 125, 255))
    draw.polygon(
        [(474, 130), (942, 211), (942, 350), (474, 268)],
        fill=(214, 182, 144, 255),
    )

    # Oak Bed Platform Rails (under mattress)
    oak_top_off = MATT_H - 4
    oak_bot_off = MATT_H + 34
    # Front-Left Oak Rail (FL -> FR)
    draw.polygon(
        [
            (FL[0] - 8, FL[1] + oak_top_off),
            (FR[0] + 4, FR[1] + oak_top_off),
            (FR[0] + 4, FR[1] + oak_bot_off),
            (FL[0] - 8, FL[1] + oak_bot_off),
        ],
        fill=(188, 152, 112, 255),
    )
    # Right Oak Rail (FR -> HR)
    draw.polygon(
        [
            (FR[0] + 4, FR[1] + oak_top_off),
            (HR[0] + 8, HR[1] + oak_top_off),
            (HR[0] + 8, HR[1] + oak_bot_off),
            (FR[0] + 4, FR[1] + oak_bot_off),
        ],
        fill=(166, 132, 95, 255),
    )
    # Oak Legs
    for lx, ly in [(FL[0] + 6, FL[1] + oak_bot_off), (FR[0] - 6, FR[1] + oak_bot_off), (HR[0] - 10, HR[1] + oak_bot_off)]:
        draw.rounded_rectangle([lx - 9, ly - 4, lx + 9, ly + 32], radius=5, fill=(148, 116, 82, 255))

    # Bare Plush White Quilted Mattress!
    # Foot sidewall (FL -> FR)
    draw.polygon(
        [
            FL,
            FR,
            (FR[0], FR[1] + MATT_H),
            (FL[0], FL[1] + MATT_H),
        ],
        fill=(240, 237, 232, 255),
    )
    # Right sidewall (FR -> HR)
    draw.polygon(
        [
            FR,
            HR,
            (HR[0], HR[1] + MATT_H),
            (FR[0], FR[1] + MATT_H),
        ],
        fill=(226, 222, 216, 255),
    )
    # Top Plush Surface (HL -> HR -> FR -> FL)
    draw.polygon([HL, HR, FR, FL], fill=(253, 251, 248, 255))

    # Subtle Quilted Diamond Stitching Lines on Bare Mattress
    for k in range(1, 7):
        u = k / 7.0
        p_start = lerp_pt(HL, HR, u)
        p_end = lerp_pt(FL, FR, u)
        draw.line([p_start, p_end], fill=(235, 230, 222, 255), width=2)

        q_start = lerp_pt(HL, FL, u)
        q_end = lerp_pt(HR, FR, u)
        draw.line([q_start, q_end], fill=(235, 230, 222, 255), width=2)

    return base


def make_pillow_sprite(swatch_rgb):
    pw, ph = 250, 145
    tex = (
        swatch_rgb.crop((40, 40, 360, 240))
        .resize((pw, ph), Image.Resampling.LANCZOS)
        .convert("RGBA")
    )

    mask = Image.new("L", (pw, ph), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([8, 10, pw - 8, ph - 10], radius=46, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.5))

    # Highlight top half & soft contour bottom half without dark border bleed
    bright = ImageEnhance.Brightness(tex).enhance(1.10)
    shaded = ImageEnhance.Brightness(tex).enhance(0.90)
    grad = Image.new("L", (pw, ph), 0)
    gdraw = ImageDraw.Draw(grad)
    for y in range(ph):
        gdraw.line([(0, y), (pw, y)], fill=int(255 * (y / ph)))
    pil = Image.composite(shaded, bright, grad)
    pil.putalpha(mask)
    return pil


def render_cycle_frame(room_img, swatch_rgb, pillow_sprite, theme, f):
    """
    f in [0..149] (5.0s @ 30fps)
    0..20:   Step 1 - Bare Quilted Mattress
    20..62:  Step 2 - Air-Toss Billowing Floral Cotton Sheet
    62..88:  Step 3 - Tuck 360° Fitted Corners & Smooth Shimmer
    88..116: Step 4 - Drop & Fluff 2 Matching Pillows
    116..142:Step 5 - Unroll Cozy Accent Throw & Sunbeam Sparkle
    142..150:Gentle Breezy Lift Transition
    """
    canvas = room_img.copy()
    swatch_rgba = swatch_rgb.convert("RGBA")
    sw_w, sw_h = swatch_rgba.size

    lift_out = 0.0
    if f >= 142:
        lift_out = ease_in_out_cubic((f - 142) / 8.0)

    # --- STEP 2 & 3: BILLOWING SHEET AIR-TOSS & CORNER TUCK ---
    if f >= 18:
        toss_p = ease_out_cubic((f - 18) / 44.0)  # 0..1 over frames 18..62
        tuck_p = ease_in_out_cubic((f - 58) / 24.0)  # 0..1 over frames 58..82

        # Floating shadow on bare mattress while sheet is airborne
        if toss_p < 1.0:
            air_h = (1.0 - toss_p) * 125.0
            sh_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            sh_draw = ImageDraw.Draw(sh_layer)
            cov = clamp(toss_p * 1.15)
            s_hl = lerp_pt(FL, HL, cov)
            s_hr = lerp_pt(FR, HR, cov)
            sh_draw.polygon(
                [s_hl, s_hr, FR, FL],
                fill=(25, 22, 20, int(75 * (1.0 - toss_p * 0.5))),
            )
            sh_layer = sh_layer.filter(ImageFilter.GaussianBlur(16))
            canvas = Image.alpha_composite(canvas, sh_layer)

        # Subdivide sheet into 12 strips from Head (v=0) to Foot (v=1) for 3D billowing cloth wave!
        strips = 12
        # Sheet unfurls from foot toward head during toss_p
        reach = lerp(0.18, 1.0, ease_out_cubic(clamp(toss_p * 1.18)))

        strip_pts_left = []
        strip_pts_right = []
        for s in range(strips + 1):
            v_norm = s / strips  # 0 = head edge of sheet, 1 = foot edge
            bed_v = lerp(1.0 - reach, 1.0, v_norm)
            p_l = lerp_pt(HL, FL, bed_v)
            p_r = lerp_pt(HR, FR, bed_v)

            # Parabolic air-toss loft + traveling billowing wave!
            air_loft = (1.0 - toss_p) * (95.0 + 45.0 * math.sin(v_norm * math.pi))
            wave = (
                math.sin(v_norm * math.pi * 2.4 - toss_p * 7.5)
                * 26.0
                * (1.0 - toss_p)
            )
            exit_loft = lift_out * (110.0 + 35.0 * math.sin(v_norm * math.pi))
            dy = -(air_loft + wave + exit_loft)

            # Untucked overhang flare before tuck_p pulls corners tight
            flare = (1.0 - tuck_p) * 18.0 * toss_p
            strip_pts_left.append((p_l[0] - flare, p_l[1] + dy))
            strip_pts_right.append((p_r[0] + flare, p_r[1] + dy))

        sheet_alpha = int(255 * (1.0 - lift_out * 0.85))

        for s in range(strips):
            ty0 = int((s / strips) * sw_h)
            ty1 = max(ty0 + 2, int(((s + 1) / strips) * sw_h))
            sub_tex = swatch_rgba.crop((0, ty0, sw_w, ty1))

            # Subtle wave lighting per strip so billows look lush & 3D!
            if toss_p < 1.0:
                slope = (strip_pts_left[s + 1][1] - strip_pts_left[s][1]) / 24.0
                b_fac = clamp(1.0 + (slope - 0.8) * 0.14 * (1.0 - toss_p), 0.82, 1.18)
                sub_tex = ImageEnhance.Brightness(sub_tex).enhance(b_fac)

            if sheet_alpha < 255:
                sub_tex.putalpha(sheet_alpha)

            warped, pos = warp_texture_to_quad(
                sub_tex,
                strip_pts_left[s],
                strip_pts_right[s],
                strip_pts_right[s + 1],
                strip_pts_left[s + 1],
            )
            if warped is not None:
                canvas.alpha_composite(warped, pos)

        # Fitted Side Skirts Wrapping Down Mattress Sides During Step 3 (tuck_p > 0)!
        if tuck_p > 0.02 and lift_out < 0.7:
            skirt_h = MATT_H * tuck_p * (1.0 - lift_out)
            foot_tex = ImageEnhance.Brightness(
                swatch_rgba.crop((0, sw_h - 110, sw_w, sw_h))
            ).enhance(0.86)
            right_tex = ImageEnhance.Brightness(
                swatch_rgba.crop((sw_w - 110, 0, sw_w, sw_h)).transpose(
                    Image.Transpose.ROTATE_90
                )
            ).enhance(0.76)

            w_foot, p_foot = warp_texture_to_quad(
                foot_tex,
                FL,
                FR,
                (FR[0], FR[1] + skirt_h),
                (FL[0], FL[1] + skirt_h),
            )
            if w_foot is not None:
                canvas.alpha_composite(w_foot, p_foot)

            w_right, p_right = warp_texture_to_quad(
                right_tex,
                FR,
                HR,
                (HR[0], HR[1] + skirt_h),
                (FR[0], FR[1] + skirt_h),
            )
            if w_right is not None:
                canvas.alpha_composite(w_right, p_right)

        # Step 3 Smoothing Shimmer Band Across Fitted Sheet
        if 60 <= f <= 86:
            shim_t = (f - 60) / 26.0
            shim_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            sdraw = ImageDraw.Draw(shim_layer)
            b0 = clamp(shim_t - 0.08)
            b1 = clamp(shim_t + 0.08)
            sdraw.polygon(
                [
                    lerp_pt(HL, FL, b0),
                    lerp_pt(HR, FR, b0),
                    lerp_pt(HR, FR, b1),
                    lerp_pt(HL, FL, b1),
                ],
                fill=(255, 255, 255, 68),
            )
            shim_layer = shim_layer.filter(ImageFilter.GaussianBlur(14))
            canvas = Image.alpha_composite(canvas, shim_layer)

    # --- STEP 5: COZY COLORFUL ACCENT THROW RUNNER AT FOOT ---
    if f >= 114:
        th_p = ease_out_cubic((f - 114) / 20.0) * (1.0 - lift_out)
        if th_p > 0.02:
            throw_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            tdraw = ImageDraw.Draw(throw_layer)
            v_start = 0.72
            v_end = lerp(0.73, 0.98, th_p)
            t_tl = lerp_pt(HL, FL, v_start)
            t_tr = lerp_pt(HR, FR, v_start)
            t_br = lerp_pt(HR, FR, v_end)
            t_bl = lerp_pt(HL, FL, v_end)
            tdraw.polygon([t_tl, t_tr, t_br, t_bl], fill=(*theme["throw"], 242))
            # Side drape of throw
            if th_p > 0.6:
                dr = ((th_p - 0.6) / 0.4) * (MATT_H * 0.85)
                tdraw.polygon(
                    [t_bl, t_br, (t_br[0], t_br[1] + dr), (t_bl[0], t_bl[1] + dr)],
                    fill=(*theme["throw_dark"], 242),
                )
            canvas = Image.alpha_composite(canvas, throw_layer)

    # --- STEP 4: TWO MATCHING FLORAL PILLOWS DROP & BOUNCE ---
    for p_idx, (start_f, target_xy, angle) in enumerate(
        [(84, (458, 178), -10.5), (95, (676, 218), -10.5)]
    ):
        if f >= start_f:
            raw_t = (f - start_f) / 18.0
            drop_t = clamp(raw_t)
            bounce = ease_out_back(drop_t, 1.35)
            y_off = (1.0 - bounce) * -145.0 - lift_out * 120.0

            # Gentle squash & stretch on landing
            squash = 1.0
            if 0.72 < raw_t < 1.15:
                squash = 1.0 - 0.10 * math.sin(((raw_t - 0.72) / 0.43) * math.pi)

            rot_pil_rgb = pillow_sprite.convert("RGB").rotate(
                angle, resample=Image.Resampling.BICUBIC, expand=True
            )
            rot_pil_a = pillow_sprite.getchannel("A").rotate(
                angle, resample=Image.Resampling.BICUBIC, expand=True
            )
            rot_pil = rot_pil_rgb.convert("RGBA")
            rot_pil.putalpha(rot_pil_a)
            rw, rh = rot_pil.size
            new_w = max(10, int(rw * (2.0 - squash)))
            new_h = max(10, int(rh * squash))
            scaled_pil = rot_pil.resize((new_w, new_h), Image.Resampling.BILINEAR)

            if lift_out > 0:
                alpha = scaled_pil.getchannel("A").point(
                    lambda a: int(a * (1.0 - lift_out * 0.85))
                )
                scaled_pil.putalpha(alpha)

            px = int(target_xy[0] - (new_w - rw) // 2)
            py = int(target_xy[1] + y_off - (new_h - rh))

            # Pillow contact shadow
            psh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            pdraw = ImageDraw.Draw(psh)
            sh_alpha = int(65 * clamp(drop_t) * (1.0 - lift_out))
            pdraw.ellipse(
                [target_xy[0] + 16, target_xy[1] + 58, target_xy[0] + 245, target_xy[1] + 148],
                fill=(20, 18, 15, sh_alpha),
            )
            psh = psh.filter(ImageFilter.GaussianBlur(12))
            canvas = Image.alpha_composite(canvas, psh)
            canvas.alpha_composite(scaled_pil, (px, py))

    # --- GOLDEN MORNING SUNBEAM RAYS & FLOATING DUST MOTES ---
    beam = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(beam)
    bdraw.polygon(
        [(55, 48), (225, 48), (880, 720), (310, 720)],
        fill=(255, 248, 220, 26),
    )
    for m in range(16):
        mx = (180 + m * 63 + int(f * 1.4)) % (W - 120) + 60
        my = int(120 + ((m * 97 - f * 1.2) % 480))
        r = 2 + (m % 3)
        bdraw.ellipse([mx - r, my - r, mx + r, my + r], fill=(255, 242, 195, 145))
    canvas = Image.alpha_composite(canvas, beam)

    # --- STEP PROGRESS PILL OVERLAY ---
    if f < 20:
        step_txt = "Step 1 of 5  |  Fresh Plush Mattress"
    elif f < 60:
        step_txt = "Step 2 of 5  |  Air-Toss 100% Cotton Sheet"
    elif f < 85:
        step_txt = "Step 3 of 5  |  Tuck Fitted Elastic Corners"
    elif f < 114:
        step_txt = "Step 4 of 5  |  Place 2 Matching Pillow Cases"
    else:
        step_txt = "Step 5 of 5  |  Bed Ready - Sleep Better, Dream Bigger!"

    try:
        hud_font = ImageFont.truetype(
            "/usr/share/fonts/truetype/gentium-basic/GenBkBasB.ttf", 20
        )
    except Exception:
        hud_font = ImageFont.load_default()

    hud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(hud)
    hdraw.rounded_rectangle(
        [36, H - 76, 595, H - 26],
        radius=25,
        fill=(255, 255, 255, 228),
        outline=(*theme["accent"], 140),
        width=2,
    )
    hdraw.ellipse([54, H - 59, 70, H - 43], fill=(*theme["throw"], 255))
    hdraw.text((84, H - 63), step_txt, fill=(31, 29, 26, 255), font=hud_font)
    canvas = Image.alpha_composite(canvas, hud)

    return canvas.convert("RGB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    print("Precomputing room scenes & floral swatches...")
    prepared = []
    for th in THEMES:
        room = build_room_and_bare_bed(th)
        swatch = extract_seamless_swatch(th["photo"])
        pillow = make_pillow_sprite(swatch)
        prepared.append((room, swatch, pillow, th))

    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        OUT_MP4,
    ]

    print("Rendering 450 HD frames (15.0s @ 30fps) directly into H.264 MP4...")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    for cycle_idx, (room, swatch, pillow, th) in enumerate(prepared):
        for f in range(FRAMES_PER_CYCLE):
            frame_rgb = render_cycle_frame(room, swatch, pillow, th, f)
            proc.stdin.write(frame_rgb.tobytes())
        print(f"  ✓ Encoded cycle {cycle_idx + 1}/3 ({th['name']})")

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else ""
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg failed ({ret}): {stderr_out}")

    size_kb = os.path.getsize(OUT_MP4) / 1024
    print(f"✓ Generated {OUT_MP4} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
