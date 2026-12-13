"""works/ 와 hero/ 원본을 웹용으로 변환한다. GitHub Actions에서 자동 실행된다.
works/001.jpg ... (큰 번호가 맨 앞) → assets/works/NNN.jpg + NNN_t.jpg + works.json
hero/pc-N.jpg, hero/mobile-N.jpg → assets/hero/ + hero.json
"""
import io, json, re, sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
EXT = {'.jpg', '.jpeg', '.png', '.webp'}
SRGB = ImageCms.createProfile('sRGB')


def to_rgb(im):
    im = ImageOps.exif_transpose(im)
    icc = im.info.get('icc_profile')
    if im.mode == 'CMYK' or icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc)) if icc else None
            if src is not None:
                return ImageCms.profileToProfile(im, src, SRGB, outputMode='RGB')
        except Exception:
            pass
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert('RGB')


def save(im, path, q):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, 'JPEG', quality=q, progressive=True, optimize=True)


def fit(im, long_side):
    w, h = im.size
    s = long_side / max(w, h)
    return im.resize((round(w * s), round(h * s)), Image.LANCZOS) if s < 1 else im


def works():
    src = ROOT / 'works'
    out = ROOT / 'assets' / 'works'
    files = sorted([p for p in src.iterdir() if p.suffix.lower() in EXT and re.fullmatch(r'\d+', p.stem)],
                   key=lambda p: int(p.stem), reverse=True) if src.exists() else []
    keep, items = set(), []
    for p in files:
        n = p.stem
        big, th = out / f'{n}.jpg', out / f'{n}_t.jpg'
        keep |= {big.name, th.name}
        if not (big.exists() and th.exists() and big.stat().st_mtime >= p.stat().st_mtime):
            im = to_rgb(Image.open(p))
            save(fit(im, 2000), big, 82)
            save(ImageOps.fit(im, (600, 600), Image.LANCZOS), th, 78)
        with Image.open(big) as b:
            items.append({'n': n, 'w': b.width, 'h': b.height})
    if out.exists():
        for old in out.iterdir():
            if old.name not in keep:
                old.unlink()
    (ROOT / 'assets' / 'works.json').write_text(json.dumps(items), encoding='utf-8')
    return len(items)


def hero():
    src = ROOT / 'hero'
    out = ROOT / 'assets' / 'hero'
    nums = []
    if src.exists():
        for p in src.iterdir():
            m = re.fullmatch(r'pc-(\d+)', p.stem)
            if m and p.suffix.lower() in EXT:
                mob = next((q for q in src.iterdir() if q.stem == f'mobile-{m[1]}' and q.suffix.lower() in EXT), None)
                if not mob:
                    continue
                n = int(m[1])
                save(ImageOps.fit(to_rgb(Image.open(p)), (1920, 960), Image.LANCZOS), out / f'pc-{n}.jpg', 80)
                save(ImageOps.fit(to_rgb(Image.open(mob)), (720, 720), Image.LANCZOS), out / f'mobile-{n}.jpg', 80)
                nums.append(n)
    if out.exists():
        keep = {f'{k}-{n}.jpg' for n in nums for k in ('pc', 'mobile')}
        for old in out.iterdir():
            if old.name not in keep:
                old.unlink()
    (ROOT / 'assets' / 'hero.json').write_text(json.dumps(sorted(nums)), encoding='utf-8')
    return len(nums)


if __name__ == '__main__':
    print('works', works(), 'hero', hero())
