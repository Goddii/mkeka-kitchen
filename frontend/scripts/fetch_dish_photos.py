#!/usr/bin/env python3
"""Fetch real food photography for the Mkeka Kitchen dishes.

For each dish it tries, in order:
  1. A curated chain of Unsplash photo IDs (images.unsplash.com/photo-...).
  2. A deterministic LoremFlickr keyword search as a best-effort fallback
     (may be unavailable in some networks).

Every download is validated (HTTP 200, image magic bytes, min file size)
before it is kept. Saves square 1000x1000 JPEGs to frontend/public/dishes/.

Run from the repo root:
    python3 frontend/scripts/fetch_dish_photos.py
"""
import os
import ssl
import sys
import urllib.request

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "dishes")

UA = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
HEADERS = {
    "User-Agent": UA,
    "Accept": "image/webp,image/jpeg,*/*;q=0.8",
}
CTX = ssl.create_default_context()

MIN_SIZE = 15000  # bytes

# slug -> (unsplash candidate ids, loremflickr keyword, deterministic lock)
DISHES = {
    "nyama-choma": (
        ["1555939594-58d7cb561ad1", "1544025162-d76694265947", "1504674900247-0877df9cc836"],
        "grilled meat,bbq",
        11,
    ),
    "ugali-sukuma": (
        ["1546069901-ba9599a7e63c", "1540189549336-e6e99c3679fe", "1512621776951-a57141f2eefd"],
        "collard greens,stew",
        12,
    ),
    "pilau-biriyani": (
        ["1583454110551-21f2fa2afe61", "1512058564366-18510be2db19", "1511690743698-d9d85f2fbf38"],
        "biryani,rice",
        13,
    ),
    "githeri-deluxe": (
        ["1547592180-85f173990554", "1476224203421-9ac39bcb3327", "1499636136210-6f4ee915583e"],
        "bean stew",
        14,
    ),
    "mutura-platter": (
        [
            "1544025162-d76694265947",
            "1504674900247-0877df9cc836",
            "1603360946369-dc9bb6258143",
            "1552332386-f8dd00dc2f85",
            "1529193591184-b1d58069ecdd",
        ],
        "grilled sausage",
        15,
    ),
    "samaki-kupaka": (
        [
            "1519708227418-c8fd9a32b7a2",
            "1467003909585-2f8a72700288",
            "1559742811-822873691df8",
            "1615141982883-c7ad0e69fd62",
            "1601050690597-df0568f70950",
        ],
        "fish curry",
        16,
    ),
    "mukimo": (
        [
            "1608835291093-394b0c9431d6",
            "1587450873262-903190dfc9df",
            "1590161822146-1a4772f2e5c2",
            "1519014816548-bf5fe059798b",
        ],
        "mashed potatoes",
        17,
    ),
    "chapati-ndengu": (
        [
            "1509440159596-0249088772ff",
            "1549931319-a545dcf3bc73",
            "1565299507177-b0ac66763828",
        ],
        "chapati,flatbread",
        18,
    ),
    "mandazi-chai": (
        ["1551024506-0bccd828d307", "1567620905732-2d1ec7ab7445", "1544787219-7f47ccb76574"],
        "doughnuts,tea",
        19,
    ),
    "kuku-paka": (
        ["1559847844-5315695dadae", "1565557623262-b51c2513a641", "1499636136210-6f4ee915583e"],
        "chicken curry",
        20,
    ),
    "mango-juice": (
        ["1513558161293-cdaf765ed2fd", "1553530666-ba11a7da3888", "1610970881699-44a5587cabec"],
        "mango juice",
        21,
    ),
    "dawa-tangawizi": (
        ["1507499739997-097706ad8914", "1613478223719-2ab802602423", "1513558161293-cdaf765ed2fd"],
        "ginger lemon drink",
        22,
    ),
    "chai-masala": (
        ["1497534446932-c925b458314e", "1544787219-7f47ccb76574", "1517701550927-30cf4ba1dba5"],
        "masala chai tea",
        23,
    ),
}

# Mapping for drinks that share a candidate with a main dish: skip duplicates.
USED = set()


def looks_like_image(raw):
    if len(raw) < MIN_SIZE:
        return False
    return raw.startswith(b"\xff\xd8\xff") or raw.startswith(b"RIFF") or raw.startswith(b"\x89PNG")


def download(url, timeout=12):
    req = urllib.request.Request(url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
            body = resp.read()
            if resp.status != 200 or not looks_like_image(body):
                return None
            return body
    except Exception:
        return None


def main():
    os.makedirs(OUT, exist_ok=True)
    report = []
    for slug, (candidates, keyword, lock) in DISHES.items():
        path = os.path.join(OUT, f"{slug}.jpg")
        body = None
        source = None

        for cid in candidates:
            if cid in USED:
                continue
            url = (
                f"https://images.unsplash.com/photo-{cid}"
                f"?q=80&w=1000&h=1000&fit=crop&fm=jpg"
            )
            body = download(url)
            if body:
                USED.add(cid)
                source = f"unsplash:{cid}"
                break

        if body is None:
            url = f"https://loremflickr.com/1000/1000/{keyword}?lock={lock}"
            body = download(url)
            source = f"loremflickr:{keyword}"

        if body:
            with open(path, "wb") as fh:
                fh.write(body)
            report.append(f"  ✓ {slug}.jpg  ({source}, {len(body) // 1024} KB)")
        else:
            report.append(f"  ✗ {slug}.jpg  FAILED (no source)")
            sys.exit(1)
        print(report[-1], flush=True)

    print(f"Fetched {len(DISHES)} photos into {os.path.abspath(OUT)}", flush=True)


if __name__ == "__main__":
    main()
