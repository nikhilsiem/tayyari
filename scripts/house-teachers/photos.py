"""Photo-realistic portraits for Brightor's fictional tutors (generated people who do not exist).

  python scripts/house-teachers/photos.py fetch [ids...]  -> candidates in $OUT/<name>-<seed>.jpg (free, keyless Pollinations service; check the model licence before commercial use)
  python scripts/house-teachers/photos.py align <name> <seed> -> public/avatar/house/<name>.jpg + "face" boxes in the .md

Each tutor's "photo" front-matter field describes the person. align() uses MediaPipe face landmarks to rotate, scale and
crop so the eyes sit where the talking-avatar animation expects them (eyes at y=0.47, 0.14 apart), which also crops off
the generator's corner watermark, then writes the measured mouth and eye boxes into the tutor's front matter.
Needs: pip install mediapipe opencv-python-headless numpy, and face_landmarker.task in $OUT (MediaPipe model).
"""
import json, os, re, sys, glob, time, urllib.parse, urllib.request
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../.."))
OUT = os.environ.get("OUT", "/tmp/house-photos")
SIZE = 768
EYE_L, EYE_R = (0.43 * SIZE, 0.47 * SIZE), (0.57 * SIZE, 0.47 * SIZE)
SEEDS = [int(x) for x in os.environ.get("SEEDS", "11").split(",")]  # more seeds = more candidates to pick from


def tutors():
    out = {}
    for f in sorted(glob.glob(os.path.join(HERE, "*.md"))):
        s = open(f, encoding="utf8").read()
        m = re.match(r"^---\n([\s\S]*?)\n---\n", s)
        p = json.loads(m.group(1))
        out[p["id"].split("-")[0]] = (f, p, s, m)
    return out


def prompt(p):
    return (
        f"photorealistic studio headshot portrait of a fictional {p['photo']}, a friendly school teacher, "
        "modest clothing with a high neckline, gentle closed-lip smile, looking straight into the camera, head upright and centred, head and shoulders, "
        "plain soft pastel background, soft even light, sharp focus, 85mm photo"
    )


def fetch(names):
    os.makedirs(OUT, exist_ok=True)
    t = tutors()
    for n in names or list(t):
        for seed in SEEDS:
            dst = os.path.join(OUT, f"{n}-{seed}.jpg")
            if os.path.exists(dst):
                continue
            q = urllib.parse.quote(prompt(t[n][1]))
            url = f"https://image.pollinations.ai/prompt/{q}?width=1024&height=1024&seed={seed}"
            for _ in range(3):
                try:
                    data = urllib.request.urlopen(url, timeout=180).read()
                    open(dst, "wb").write(data)
                    print("ok", dst, flush=True)
                    break
                except Exception as e:  # the free tier rate-limits anonymous use: back off and retry
                    print("retry", n, seed, e, flush=True)
                    time.sleep(60)
            time.sleep(5)


def landmarks(img):
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions

    det = vision.FaceLandmarker.create_from_options(
        vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=os.path.join(OUT, "face_landmarker.task")), num_faces=1)
    )
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=img[:, :, ::-1].copy()))
    if not r.face_landmarks:
        raise SystemExit("no face found")
    h, w = img.shape[:2]
    return np.array([(q.x * w, q.y * h) for q in r.face_landmarks[0]])


def box(pts):
    x0, y0 = pts.min(0)
    x1, y1 = pts.max(0)
    r = lambda v: round(float(v) / SIZE, 3)
    return {"cx": r((x0 + x1) / 2), "cy": r((y0 + y1) / 2), "w": r(x1 - x0), "h": r(max(y1 - y0, 0.02 * SIZE))}


# MediaPipe face-mesh indices: eye outlines and the outer lip line.
LEFT_EYE = [33, 133, 159, 145, 160, 144, 158, 153]  # the person's right eye = image left
RIGHT_EYE = [362, 263, 386, 374, 385, 380, 387, 373]
LIPS = [61, 291, 0, 17, 13, 14, 37, 267, 84, 314]


def align(name, seed):
    import cv2

    f, p, s, m = tutors()[name]
    img = cv2.imread(os.path.join(OUT, f"{name}-{seed}.jpg"))
    # paint out the generator's small corner watermark (bottom-right) from the surrounding pixels
    h, w = img.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    mask[int(h * 0.945) : h - 2, int(w * 0.72) : w - 2] = 255
    img = cv2.inpaint(img, mask, 9, cv2.INPAINT_TELEA)
    lm = landmarks(img)
    a, b = lm[LEFT_EYE].mean(0), lm[RIGHT_EYE].mean(0)
    # similarity transform taking the two eye centres to their target spots
    src = np.array([a, b], dtype=np.float32)
    dst = np.array([EYE_L, EYE_R], dtype=np.float32)
    M, _ = cv2.estimateAffinePartial2D(src, dst)
    out = cv2.warpAffine(img, M, (SIZE, SIZE), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    lm2 = landmarks(out)
    face = {"mouth": box(lm2[LIPS]), "eyes": {"left": box(lm2[LEFT_EYE]), "right": box(lm2[RIGHT_EYE])}}
    cv2.imwrite(os.path.join(ROOT, "public/avatar/house", f"{name}.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 88])
    p["face"] = face
    head = "{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in p.items()) + "\n}"
    open(f, "w", encoding="utf8").write("---\n" + head + "\n---\n" + s[m.end():])
    print(name, seed, json.dumps(face))


if __name__ == "__main__":
    cmd, *args = sys.argv[1:]
    fetch(args) if cmd == "fetch" else align(args[0], int(args[1]))
