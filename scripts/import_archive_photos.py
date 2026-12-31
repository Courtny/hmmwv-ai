#!/usr/bin/env python3
"""Import the National Archives photo set "Cold Winter '87" (public domain DoD photos).

Usage: python3 scripts/import_archive_photos.py <folder with the DM-ST-87-*.jpeg downloads>
Originals: https://catalog.archives.gov/medialz/stillpix/330-cfd/<id>.jpeg  (kept outside the repo)
Writes public/images/<id>.webp (1600 px), public/thumbs/<id>.webp (480 px) and data/archive-photos.json.
Needs Pillow. Do not hand-edit the JSON: edit PHOTOS here and re-run.

archive_title and photographer are as recorded in the catalog. caption is ours, from looking at the photo.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
EX = "during Operation COLD WINTER'87, a NATO-sponsored military exercise"
TOW = "A Marine mans a tube-launched, optically-tracked, wire-guided (TOW) anti-tank weapons system"
JD, DJ = "Cpl. J.D. Gonzales", "Cpl. D.J. Gonzales"
# id, National Archives Identifier, photographer, archive title, caption. In display order; the first is the lead photo.
PHOTOS = [
    ("DM-ST-87-10881", 6416084, JD, f"Marines refuel an M998 series multipurpose wheeled vehicle at a civilian gas station {EX}",
     "Marines refuel a snow-camouflaged HMMWV at a civilian gas station."),
    ("DM-ST-87-10880", 6416083, JD, f"{TOW} mounted on top of an M998 series multipurpose wheeled vehicle {EX}",
     "Side view of a HMMWV with a TOW anti-tank missile launcher on the roof."),
    ("DM-ST-87-10882", 6416085, JD, f"{TOW} atop of an M998 series multipurpose wheeled vehicle {EX}",
     "A HMMWV on a packed snow road with a Marine at the roof-mounted TOW launcher."),
    ("DM-ST-87-10885", 6416088, DJ, "A convoy of M-998 series multipurpose-wheeled vehicles proceeds through the Norwegian countryside during Operation Cold Winter '87, a NATO-sponsored military exercise. The first two vehicles are equipped with Tube-launched, Optically tracked, Wire-guided (TOW) anti-tank weapons systems and the third has an M-2.50-caliber machine gun",
     "A HMMWV convoy between snowbanks. The first two carry TOW launchers and the third an M2 .50 caliber machine gun."),
    ("DM-ST-87-10911", 6416114, JD, f"A British Scimitar reconnaissance vehicle is parked beside an M998 series multipurpose wheeled vehicle {EX}",
     "A British Scimitar reconnaissance vehicle parked beside a HMMWV."),
    ("DM-ST-87-10886", 6416089, JD, f"A Marine mans an M2.50-caliber machine gun mounted atop an M998 series multipurpose wheeled vehicle {EX}",
     "A Marine in snow whites aims an M2 .50 caliber machine gun from the roof of a HMMWV."),
    ("DM-ST-87-10887", 6416090, JD, f"A Marine mans an M2.50-caliber machine gun mounted atop an M998 series multipurpose wheeled vehicle {EX}",
     "A Marine in goggles behind a roof-mounted M2 .50 caliber machine gun."),
    ("DM-ST-87-10884", 6416087, JD, f"A Marine mans an M2 .50-caliber machine gun mounted on top of an M998 series multipurpose wheeled vehicle {EX}",
     "A Marine in a fur-trimmed hood at an M2 .50 caliber machine gun, with a village behind him."),
    ("DM-ST-87-10879", 6416082, JD, f"{TOW} mounted on top of an M998 series multipurpose wheeled vehicle {EX}",
     "Close view of a HMMWV's TOW launcher, with a Marine at the sight."),
    ("DM-ST-87-10883", 6416086, JD, f"{TOW} atop an M998 series multipurpose wheeled vehicle {EX}",
     "A Marine at the TOW launcher, seen from behind across the HMMWV's roof."),
    ("DM-ST-87-10878", 6416081, JD, f"{TOW} mounted on top of an M998 series multipurpose wheeled vehicle {EX}",
     "Over the shoulder of a Marine in snow whites at a HMMWV's TOW launcher."),
]


def main(src):
    out = []
    for pid, naid, who, title, caption in PHOTOS:
        im = Image.open(os.path.join(src, f"{pid}.jpeg")).convert("RGB")
        full = im.copy(); full.thumbnail((1600, 1600), Image.LANCZOS)
        full.save(f"{ROOT}/public/images/{pid}.webp", "WEBP", quality=82, method=6)
        small = im.copy(); small.thumbnail((480, 480), Image.LANCZOS)
        small.save(f"{ROOT}/public/thumbs/{pid}.webp", "WEBP", quality=80, method=6)
        out.append(dict(id=pid, naid=naid, set="cold-winter-87", date="1987-02-01", photographer=who,
                        credit=f"{who}, USMC / National Archives", archive_title=title, caption=caption,
                        image=f"images/{pid}.webp", thumb=f"thumbs/{pid}.webp", width=full.width, height=full.height))
    with open(f"{ROOT}/data/archive-photos.json", "w") as f:
        json.dump(out, f, indent=1); f.write("\n")
    print(len(out), "photos")


if __name__ == "__main__":
    main(sys.argv[1])
