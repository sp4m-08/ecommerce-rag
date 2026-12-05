"""Automated open-license product photo pipeline (Wikimedia + Openverse + Open Hardware).

Follows brief section 9.2 & 9.4 in priority order:
1. Owner-supplied local files (`data/catalog/owner-images/<product-id>.*`), if present.
2. Wikimedia Commons API (`CC0`, `PD`, `CC BY`, `CC BY-SA`).
3. Openverse API (`cc0`, `by`, `by-sa`, `pdm`).
4. Explicit open-hardware documentation / PCB repos (`CC BY` / `CC BY-SA` license verified).

Never scrapes retailers or hotlinks; downloads local copies into
`apps/web/public/images/parts/` and writes attribution metadata to
`apps/web/src/data/productImages.generated.json`.
"""

from __future__ import annotations

import html
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OWNER_DIR = ROOT / "data" / "catalog" / "owner-images"
IMAGES_DIR = ROOT / "apps" / "web" / "public" / "images" / "parts"
MANIFEST_PATH = ROOT / "apps" / "web" / "src" / "data" / "productImages.generated.json"
USER_AGENT = "SolderlyCatalogBot/1.0 (https://example.com; educational-demo-catalog)"

ALLOWED_MIMES = {"image/jpeg", "image/png", "image/webp"}
EXT_FOR_MIME = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}

CATALOG_IMAGE_TARGETS: list[dict[str, object]] = [
    {
        "id": "prod-esp32-devkit",
        "queries": [
            '"ESP32" devkit OR "ESP32-WROOM-32" filetype:bitmap',
            "ESP32 development board",
        ],
        "openverse": ["ESP32 devkit"],
        "must_match": ["esp32"],
        "reject_terms": ["pinout", "schematic", "diagram", "logo", "screenshot", "chart", "code"],
    },
    {
        "id": "prod-arduino-uno-r3",
        "queries": ['"Arduino Uno" R3 OR Rev3 filetype:bitmap', "Arduino Uno board"],
        "openverse": ["Arduino Uno"],
        "must_match": ["arduino", "uno"],
        "reject_terms": ["pinout", "schematic", "diagram", "logo", "screenshot", "clone"],
    },
    {
        "id": "prod-rpi-pico",
        "queries": [
            '"Raspberry Pi Pico" intitle:Pico -bottom filetype:bitmap',
            '"Raspberry Pi Pico" intitle:Pico filetype:bitmap',
        ],
        "openverse": ["Raspberry Pi Pico"],
        "must_match": ["pico"],
        "reject_terms": [
            "pinout", "schematic", "diagram", "logo", "screenshot",
            "pico 2", "pi 5", "pi 400", "zero", "keyboard",
        ],
    },
    {
        "id": "prod-bme280",
        "queries": ['"BME280" sensor OR breakout', "GY-BME280"],
        "openverse": ["BME280 breakout"],
        "must_match": ["bme280"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-sht31",
        "queries": ['"SHT31" sensor OR breakout', '"SHT3" Sensirion'],
        "openverse": ["SHT31 breakout"],
        "must_match": ["sht3"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-soil-capacitive",
        "queries": ['"Capacitive Soil Moisture Sensor"'],
        "openverse": ["capacitive soil moisture"],
        "must_match": ["capacitive", "soil"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot", "grass", "272", "field"],
    },
    {
        "id": "prod-dht22",
        "queries": ['"DHT22" OR "AM2302" sensor'],
        "openverse": ["DHT22 sensor"],
        "must_match": ["dht22", "am2302"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-hcsr04",
        "queries": ['"HC-SR04" ultrasonic', "HC-SR04"],
        "openverse": ["HC-SR04"],
        "must_match": ["hc-sr04", "hcsr04", "ultrasonic"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-mpu6050",
        "queries": ['"GY-521"'],
        "openverse": ["GY-521 MPU6050"],
        "must_match": ["gy-521", "mpu6050", "mpu-6050"],
        "reject_terms": [
            "pinout", "schematic", "diagram", "screenshot", "-hd",
            "cross", "mediciones", "angulos", "laptop", "logic",
        ],
    },
    {
        "id": "prod-oled-ssd1306",
        "queries": ['"SSD1306"'],
        "openverse": ["SSD1306 OLED"],
        "must_match": ["ssd1306"],
        "reject_terms": [
            "pinout", "schematic", "diagram", "screenshot",
            "watch", "tv", "phone", "lg", "c1",
        ],
    },
    {
        "id": "prod-lora-ra02",
        "queries": ['"SX1278" OR "Ra-02" LoRa module', "LoRa 433MHz module"],
        "openverse": ["SX1278 LoRa"],
        "must_match": ["lora", "sx1278", "ra-02"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-l298n-driver",
        "queries": ['"L298N" OR "L298" motor driver'],
        "openverse": ["L298N motor"],
        "must_match": ["l298"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot", "18650", "lidar"],
    },
    {
        "id": "prod-tp4056-bms",
        "queries": ['"TP4056" charger module', "TP4056"],
        "openverse": ["TP4056"],
        "must_match": ["tp4056"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot"],
    },
    {
        "id": "prod-bss138-shifter",
        "queries": ['"logic level" converter OR shifter'],
        "openverse": ["bi-directional level converter", "SparkFun Logic Level"],
        "must_match": ["shifter", "converter", "bss138", "level"],
        "reject_terms": ["pinout", "schematic", "diagram", "screenshot", "txs01018e", "testing"],
    },
    {
        "id": "prod-breadboard-kit",
        "queries": [
            '"solderless breadboard" filetype:bitmap',
            'intitle:Breadboard "400" OR "mini" filetype:bitmap',
        ],
        "openverse": ["solderless breadboard"],
        "must_match": ["breadboard"],
        "reject_terms": [
            "pinout", "schematic", "diagram", "screenshot",
            "raspberry", "arduino", "clock", "computer",
        ],
    },
]

# Explicit open-hardware documentation repositories with CC BY / CC BY-SA license.
OPEN_HARDWARE_SOURCES: dict[str, dict[str, object]] = {
    "prod-sht31": {
        "fileTitle": "Adafruit Sensirion SHT31-D Breakout PCB (2857.jpg)",
        "downloadUrl": (
            "https://raw.githubusercontent.com/adafruit/"
            "Adafruit-SHT31-Sensor-Breakout-PCB/master/assets/image.jpg"
        ),
        "sourceUrl": "https://github.com/adafruit/Adafruit-SHT31-Sensor-Breakout-PCB",
        "mime": "image/jpeg",
        "width": 500,
        "height": 375,
        "author": "Adafruit Industries (Ladyada)",
        "license": "CC BY-SA 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
        "attributionText": "Adafruit Industries (CC BY-SA 3.0, Open-Hardware PCB repo)",
    },
}


def strip_html(raw: str) -> str:
    no_tags = re.sub(r"<[^>]+>", " ", raw)
    return re.sub(r"\s+", " ", html.unescape(no_tags)).strip()


def is_open_license(short_name: str) -> bool:
    norm = short_name.lower().strip()
    if not norm:
        return False
    if any(bad in norm for bad in ("nc", "nd", "non-commercial", "copyright", "fair use")):
        return False
    return (
        norm.startswith("cc0")
        or norm.startswith("cc-zero")
        or norm.startswith("cc by")
        or norm.startswith("cc-by")
        or norm in {"by", "by-sa", "pdm"}
        or "public domain" in norm
        or norm == "pd"
        or norm.startswith("pd-")
    )


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_binary(url: str, dest: Path) -> int:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = resp.read()
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return len(data)


def check_owner_override(pid: str) -> dict | None:
    if not OWNER_DIR.exists():
        return None
    for ext, mime in ((".webp", "image/webp"), (".jpg", "image/jpeg"), (".png", "image/png")):
        candidate = OWNER_DIR / f"{pid}{ext}"
        if candidate.is_file():
            return {
                "fileTitle": candidate.name,
                "localFile": candidate,
                "sourceUrl": "",
                "mime": mime,
                "width": 900,
                "height": 675,
                "author": "Store Owner",
                "license": "Owner Supplied",
                "licenseUrl": "",
                "attributionText": "Supplied by Store Owner",
            }
    return None


def search_commons(query: str) -> list[dict]:
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "generator": "search",
            "gsrnamespace": "6",
            "gsrlimit": "12",
            "gsrsearch": query,
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "iiurlwidth": "900",
            "format": "json",
        }
    )
    data = fetch_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    pages = (data.get("query") or {}).get("pages") or {}
    return list(pages.values())


def pick_commons_candidate(
    pages: list[dict], must_match: list[str], reject_terms: list[str]
) -> dict | None:
    scored: list[tuple[int, dict]] = []
    for page in pages:
        title = str(page.get("title") or "")
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = str(info.get("mime") or "")
        if mime not in ALLOWED_MIMES:
            continue

        width = int(info.get("thumbwidth") or info.get("width") or 0)
        height = int(info.get("thumbheight") or info.get("height") or 0)
        if width < 400 or height < 360:
            continue

        meta = info.get("extmetadata") or {}
        license_short = strip_html((meta.get("LicenseShortName") or {}).get("value", ""))
        if not is_open_license(license_short):
            continue

        license_url = strip_html((meta.get("LicenseUrl") or {}).get("value", ""))
        artist = (
            strip_html((meta.get("Artist") or {}).get("value", ""))
            or "Wikimedia Commons contributor"
        )
        desc = strip_html((meta.get("ImageDescription") or {}).get("value", ""))
        haystack = f"{title} {desc}".lower()

        if any(bad in haystack for bad in reject_terms):
            continue
        if must_match and not any(term in haystack for term in must_match):
            continue

        score = 0
        title_l = title.lower()
        for term in must_match:
            if term in title_l:
                score += 5
        if mime == "image/jpeg":
            score += 2
        if "cc0" in license_short.lower() or "public domain" in license_short.lower():
            score += 2

        download_url = str(info.get("thumburl") or info.get("url") or "")
        source_url = str(info.get("descriptionurl") or "")
        if not download_url or not source_url:
            continue

        scored.append(
            (
                score,
                {
                    "fileTitle": title.removeprefix("File:"),
                    "downloadUrl": download_url,
                    "sourceUrl": source_url,
                    "mime": mime,
                    "width": width,
                    "height": height,
                    "author": artist[:120],
                    "license": license_short,
                    "licenseUrl": license_url,
                    "attributionText": f"{artist[:80]} ({license_short}, via Wikimedia Commons)",
                },
            )
        )

    if not scored:
        return None
    scored.sort(key=lambda item: item[0], reverse=True)
    return scored[0][1]


def search_openverse(query: str, must_match: list[str], reject_terms: list[str]) -> dict | None:
    params = urllib.parse.urlencode(
        {
            "q": query,
            "license": "cc0,by,by-sa,pdm",
            "page_size": "10",
        }
    )
    data = fetch_json(f"https://api.openverse.org/v1/images/?{params}")
    results = data.get("results") or []
    scored: list[tuple[int, dict]] = []

    for item in results:
        lic = str(item.get("license") or "").lower()
        lic_ver = str(item.get("license_version") or "").strip()
        if not is_open_license(lic):
            continue

        width = int(item.get("width") or 0)
        height = int(item.get("height") or 0)
        if width < 400 or height < 350:
            continue

        raw_url = str(item.get("url") or "")
        thumb_url = str(item.get("thumbnail") or "")
        download_url = thumb_url or raw_url
        if not download_url:
            continue
        ext = Path(urllib.parse.urlparse(raw_url).path).suffix.lower()
        if thumb_url:
            mime = "image/jpeg"
        elif ext == ".png":
            mime = "image/png"
        elif ext == ".webp":
            mime = "image/webp"
        else:
            mime = "image/jpeg"

        title = str(item.get("title") or "").strip()
        haystack = title.lower()
        if any(bad in haystack for bad in reject_terms):
            continue
        if must_match and not any(term in haystack for term in must_match):
            continue

        score = 0
        for term in must_match:
            if term in haystack:
                score += 4
        if lic == "cc0":
            score += 3

        lic_label = (
            "CC0"
            if lic == "cc0"
            else f"CC {lic.upper()} {lic_ver}".strip()
            if lic in {"by", "by-sa"}
            else lic.upper()
        )
        creator = str(item.get("creator") or "Openverse contributor").strip()
        source_url = str(item.get("foreign_landing_url") or raw_url)
        license_url = str(item.get("license_url") or "")

        scored.append(
            (
                score,
                {
                    "fileTitle": title or Path(raw_url).name,
                    "downloadUrl": download_url,
                    "sourceUrl": source_url,
                    "mime": mime,
                    "width": width,
                    "height": height,
                    "author": creator[:120],
                    "license": lic_label,
                    "licenseUrl": license_url,
                    "attributionText": f"{creator[:80]} ({lic_label}, via Openverse)",
                },
            )
        )

    if not scored:
        return None
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return scored[0][1]


def main() -> int:
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    for old_file in IMAGES_DIR.iterdir():
        if old_file.is_file():
            old_file.unlink()

    manifest: dict[str, dict[str, object]] = {}

    for target in CATALOG_IMAGE_TARGETS:
        pid = str(target["id"])
        queries = [str(q) for q in target["queries"]]  # type: ignore[attr-defined]
        ov_queries = [str(q) for q in target["openverse"]]  # type: ignore[attr-defined]
        must_match = [str(t) for t in target["must_match"]]  # type: ignore[attr-defined]
        reject_terms = [str(t) for t in target["reject_terms"]]  # type: ignore[attr-defined]

        winner = check_owner_override(pid)

        if not winner:
            for query in queries:
                try:
                    pages = search_commons(query)
                    winner = pick_commons_candidate(pages, must_match, reject_terms)
                    if winner:
                        break
                except Exception as exc:
                    print(f"[warn] {pid} commons query failed ({query}): {exc}")
                time.sleep(0.2)

        if not winner:
            for ov_query in ov_queries:
                try:
                    winner = search_openverse(ov_query, must_match, reject_terms)
                    if winner:
                        break
                except Exception as exc:
                    print(f"[warn] {pid} openverse query failed ({ov_query}): {exc}")
                time.sleep(0.2)

        if not winner and pid in OPEN_HARDWARE_SOURCES:
            winner = dict(OPEN_HARDWARE_SOURCES[pid])

        if not winner:
            print(f"[fallback-svg] {pid}: no open photo found; keeping Scrawl SVG.")
            continue

        ext = EXT_FOR_MIME[str(winner["mime"])]
        dest = IMAGES_DIR / f"{pid}{ext}"
        try:
            if "localFile" in winner:
                data = Path(winner["localFile"]).read_bytes()
                dest.write_bytes(data)
                nbytes = len(data)
            else:
                nbytes = download_binary(str(winner["downloadUrl"]), dest)
        except Exception as exc:
            print(f"[warn] {pid} download failed: {exc}")
            continue

        manifest[pid] = {
            "localSrc": f"/images/parts/{pid}{ext}",
            "width": winner["width"],
            "height": winner["height"],
            "sourceUrl": winner["sourceUrl"],
            "author": winner["author"],
            "license": winner["license"],
            "licenseUrl": winner["licenseUrl"],
            "attributionText": winner["attributionText"],
            "fileTitle": winner["fileTitle"],
            "bytes": nbytes,
        }
        print(
            f"[ok] {pid} -> {dest.name} ({winner['width']}x{winner['height']}, "
            f"{nbytes // 1024} KB, {winner['license']}) | {winner['fileTitle']}"
        )
        time.sleep(0.25)

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"\nSaved {len(manifest)}/{len(CATALOG_IMAGE_TARGETS)} product photos to {MANIFEST_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
