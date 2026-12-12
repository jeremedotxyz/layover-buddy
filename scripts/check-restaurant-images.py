#!/usr/bin/env python3
"""Check Layover Buddy restaurant imagery coverage.

Verifies that every logoURL / photoURLs entry in seed_restaurants.json points
at a real image file bundled in LayoverBuddy/Resources/RestaurantImages/,
validates the image bytes, and reports coverage (logos, featured photos).

Usage: python3 scripts/check-restaurant-images.py
Exit code 0 = every referenced file exists and is a valid image.
Exit code 1 = a referenced file is missing or invalid.
"""
import json
import os
import struct
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = os.path.join(ROOT, "LayoverBuddy", "Resources", "seed_restaurants.json")
IMG_DIR = os.path.join(ROOT, "LayoverBuddy", "Resources", "RestaurantImages")

def featured_restaurants(restaurants):
    """Editor's pick for each airport.

    Highest rating wins. Ties keep seed order, matching DiscoverView's
    stable `sorted { $0.rating > $1.rating }`.
    """
    by_airport = {}
    for restaurant in restaurants:
        by_airport.setdefault(restaurant["airportCode"], []).append(restaurant)
    picks = []
    for code in sorted(by_airport):
        ordered = sorted(
            enumerate(by_airport[code]),
            key=lambda item: (-item[1]["rating"], item[0]),
        )
        picks.append(ordered[0][1])
    return picks


def image_info(path):
    """Return (format, width, height) or None if not a valid PNG/JPEG."""
    with open(path, "rb") as f:
        head = f.read(32)
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", head[16:24])
        return ("PNG", w, h)
    if head[:2] == b"\xff\xd8":
        f = open(path, "rb")
        f.seek(2)
        while True:
            marker = f.read(2)
            if len(marker) < 2 or marker[0] != 0xFF:
                return None
            if marker[1] in (0xD8, 0xD9):
                continue
            length = struct.unpack(">H", f.read(2))[0]
            if marker[1] in (0xC0, 0xC1, 0xC2):
                data = f.read(5)
                h, w = struct.unpack(">HHH", b"\x00" + data)[1:]
                return ("JPEG", w, h)
            f.seek(length - 2, 1)
    return None


def main():
    with open(SEED) as f:
        restaurants = json.load(f)

    errors, warnings = [], []
    logos_found = logos_missing = 0
    photos_found = photos_missing = 0
    featured_ok, featured_bad = [], []
    featured = {r["id"] for r in featured_restaurants(restaurants)}
    referenced = set()

    for r in restaurants:
        rid, name = r["id"], r["name"]
        logo = r.get("logoURL")
        if logo:
            referenced.add(logo)
            path = os.path.join(IMG_DIR, logo)
            if not os.path.isfile(path):
                errors.append(f"MISSING logo file for {name} ({rid}): {logo}")
                logos_missing += 1
            elif image_info(path) is None:
                errors.append(f"INVALID image for {name} ({rid}): {logo}")
                logos_missing += 1
            else:
                logos_found += 1
        else:
            logos_missing += 1
            warnings.append(f"no logo: {name} ({rid})")

        photos = r.get("photoURLs") or []
        for p in photos:
            referenced.add(p)
            path = os.path.join(IMG_DIR, p)
            if not os.path.isfile(path):
                errors.append(f"MISSING photo file for {name} ({rid}): {p}")
                photos_missing += 1
            elif image_info(path) is None:
                errors.append(f"INVALID image for {name} ({rid}): {p}")
                photos_missing += 1
            else:
                photos_found += 1
        if rid in featured:
            (featured_ok if photos else featured_bad).append(f"{name} ({rid})")

    # Orphan files: bundled but referenced by nothing (images only — sources.md
    # is the traceability manifest, not an image).
    on_disk = set(os.listdir(IMG_DIR)) if os.path.isdir(IMG_DIR) else set()
    for orphan in sorted(on_disk - referenced):
        if not orphan.startswith(".") and os.path.splitext(orphan)[1].lower() in (".png", ".jpg", ".jpeg"):
            warnings.append(f"orphan file (not referenced in seed): {orphan}")

    total = len(restaurants)
    print(f"restaurants: {total}")
    print(f"logos: {logos_found} found / {logos_missing} missing")
    print(f"photos: {photos_found} found / {photos_missing} missing")
    print(f"featured: {len(featured_ok)}/{len(featured)} have a photo")
    for f in featured_bad:
        print(f"  FEATURED WITHOUT PHOTO: {f}")
    for e in errors:
        print(f"  ERROR: {e}")
    if warnings:
        print(f"({len(warnings)} warnings — run with -v to list)")
        if "-v" in sys.argv:
            for w in warnings:
                print(f"  warn: {w}")

    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
