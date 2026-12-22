import math
import os
import shutil
import subprocess
from PIL import Image, ImageChops, ImageFilter

W, H = 1280, 720
FPS = 30

BRAIN = "/home/eptheekshana/.gemini/antigravity/brain/d81f66ec-50c3-4a1b-9ca9-109ff943a91e"
FRAMES_SRC = [
    os.path.join(BRAIN, "frame_1_bare_mattress_1797488192340.jpg"),
    os.path.join(BRAIN, "frame_2_billowing_sheet_1797488266172.jpg"),
    os.path.join(BRAIN, "frame_3_fitted_sheet_tucked_1797488334150.jpg"),
    os.path.join(BRAIN, "frame_4_two_pillows_placed_1797488367362.jpg"),
    os.path.join(BRAIN, "frame_5_finished_cozy_bed_1797488400710.jpg"),
]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_MP4 = os.path.join(ROOT, "public", "videos", "preparing-bedding.mp4")
POSTER_JPG = os.path.join(ROOT, "public", "images", "hero", "real-bed-poster.jpg")


def clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def smoothstep(t):
    t = clamp(t)
    return t * t * (3.0 - 2.0 * t)


def make_directional_mask(progress, mode="vertical", feather=0.28):
    """
    Creates an L mask (0..255) sweeping smoothly across W x H with wide soft feathering.
    """
    # Build at 1/8th resolution and upscale smoothly for fast silky gradients
    mw, mh = 160, 90
    mask = Image.new("L", (mw, mh), 0)
    px = mask.load()

    pos = progress * (1.0 + feather * 2) - feather
    for y in range(mh):
        ny = y / (mh - 1)
        for x in range(mw):
            nx = x / (mw - 1)
            if mode == "vertical":
                coord = ny
            elif mode == "diagonal":
                coord = nx * 0.45 + ny * 0.55
            else:
                coord = nx
            val = clamp((pos - coord) / feather + 0.5)
            px[x, y] = int(smoothstep(val) * 255)

    return mask.resize((W, H), Image.Resampling.BICUBIC)


def apply_cinema_dolly(img, global_t):
    """
    Continuous, ultra-smooth slow cinema camera push-in & gentle breath pan
    so every frame feels like live 30fps studio footage.
    """
    # Smooth loopable cosine zoom: 1.01 -> 1.065 -> 1.01 across 0..1
    zoom = 1.038 - 0.028 * math.cos(global_t * math.pi * 2.0)
    pan_x = math.sin(global_t * math.pi * 2.0) * 0.012

    iw, ih = img.size
    crop_w = iw / zoom
    crop_h = ih / zoom
    cx = (iw - crop_w) * (0.5 + pan_x)
    cy = (ih - crop_h) * 0.5
    return img.crop((cx, cy, cx + crop_w, cy + crop_h)).resize(
        (W, H), Image.Resampling.BICUBIC
    )


def main():
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    os.makedirs(os.path.dirname(POSTER_JPG), exist_ok=True)

    # Save Frame 5 (finished dressed bed) as high-res poster image & copy all 5 stages into public/images/hero/
    shutil.copyfile(FRAMES_SRC[4], POSTER_JPG)
    for idx, p in enumerate(FRAMES_SRC, start=1):
        shutil.copyfile(
            p,
            os.path.join(ROOT, "public", "images", "hero", f"real-stage-{idx}.jpg"),
        )

    # Load at generous overscan resolution (1440x810) so cinema dolly zoom stays razor sharp
    OW, OH = 1440, 810
    imgs = [
        Image.open(p).convert("RGB").resize((OW, OH), Image.Resampling.LANCZOS)
        for p in FRAMES_SRC
    ]

    # Pre-extract pillow layer difference between Frame 3 (tucked sheet) and Frame 4 (pillows placed)
    # for natural downward pillow drop-in motion!
    diff34 = ImageChops.difference(imgs[3], imgs[2]).convert("L")
    pillow_mask_hi = diff34.point(lambda v: clamp((v - 14) / 28.0) * 255).filter(
        ImageFilter.GaussianBlur(8)
    )

    # Timeline: 15.0 seconds = 450 frames @ 30fps
    # Seg 0 (0.0s - 2.8s, 84f):  Hold Stage 1 (Bare Quilted Mattress) -> Unfurl into Stage 2 (Billowing Sheet)
    # Seg 1 (2.8s - 6.0s, 96f):  Stage 2 (Billowing Sheet in Air, slight float) -> Settle down into Stage 3 (Fitted Sheet Tucked)
    # Seg 2 (6.0s - 9.2s, 96f):  Stage 3 (Tucked Sheet) -> Two Matching Pillows glide/settle into Stage 4
    # Seg 3 (9.2s - 12.4s, 96f): Stage 4 (Pillows Placed) -> Unfurl Coral Cotton Throw into Stage 5
    # Seg 4 (12.4s - 15.0s, 78f):Hold Stage 5 (Finished Cozy Bed) -> Smooth dissolve back to Stage 1
    TOTAL_FRAMES = 450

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
        "slow",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        OUT_MP4,
    ]

    print("Encoding 450 photorealistic 720p HD frames (15.0s @ 30fps)...")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    for f in range(TOTAL_FRAMES):
        t_sec = f / FPS
        global_t = f / TOTAL_FRAMES

        if t_sec < 2.8:
            # Bare Mattress -> Billowing Sheet Toss (transition over 1.5s..2.8s)
            if t_sec < 1.45:
                comp_hi = imgs[0]
            else:
                p = smoothstep((t_sec - 1.45) / 1.35)
                mask = make_directional_mask(p, mode="diagonal", feather=0.35).resize(
                    (OW, OH), Image.Resampling.BILINEAR
                )
                comp_hi = Image.composite(imgs[1], imgs[0], mask)

        elif t_sec < 6.0:
            # Billowing Sheet in Air -> Settles & Tucks onto Mattress (transition over 4.1s..5.8s)
            if t_sec < 4.05:
                comp_hi = imgs[1]
            else:
                p = smoothstep((t_sec - 4.05) / 1.75)
                mask = make_directional_mask(p, mode="vertical", feather=0.38).resize(
                    (OW, OH), Image.Resampling.BILINEAR
                )
                comp_hi = Image.composite(imgs[2], imgs[1], mask)

        elif t_sec < 9.2:
            # Tucked Fitted Sheet -> Two Matching Floral Pillows Drop & Settle onto Headboard
            if t_sec < 7.0:
                comp_hi = imgs[2]
            elif t_sec < 8.6:
                p = smoothstep((t_sec - 7.0) / 1.6)
                dy = int((1.0 - p) * -42)
                shifted_f4 = Image.new("RGB", (OW, OH))
                shifted_f4.paste(imgs[3], (0, dy))
                shifted_mask = Image.new("L", (OW, OH), 0)
                shifted_mask.paste(
                    pillow_mask_hi.point(lambda a: int(a * p)), (0, dy)
                )
                base_blend = Image.blend(imgs[2], imgs[3], p * p)
                comp_hi = Image.composite(shifted_f4, base_blend, shifted_mask)
            else:
                comp_hi = imgs[3]

        elif t_sec < 12.4:
            # Pillows Placed -> Coral Woven Throw Drapes Across Foot of Bed
            if t_sec < 10.1:
                comp_hi = imgs[3]
            else:
                p = smoothstep((t_sec - 10.1) / 1.8)
                mask = make_directional_mask(p, mode="horizontal", feather=0.36).resize(
                    (OW, OH), Image.Resampling.BILINEAR
                )
                comp_hi = Image.composite(imgs[4], imgs[3], mask)

        else:
            # Finished Cozy Bed Hero Hold -> Smooth loop dissolve back to Bare Mattress
            if t_sec < 13.85:
                comp_hi = imgs[4]
            else:
                p = smoothstep((t_sec - 13.85) / 1.15)
                comp_hi = Image.blend(imgs[4], imgs[0], p)

        final_frame = apply_cinema_dolly(comp_hi, global_t)
        proc.stdin.write(final_frame.tobytes())

    proc.stdin.close()
    err = proc.stderr.read().decode("utf-8", errors="ignore") if proc.stderr else ""
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg failed ({ret}): {err}")

    kb = os.path.getsize(OUT_MP4) / 1024
    print(f"✓ Encoded photorealistic real-bedding video: {OUT_MP4} ({kb:.1f} KB)")


if __name__ == "__main__":
    main()
