"""Adds new Roll For Sandwich episodes to rfrfs/episodes.json.

Reads the channel's public feed (the 15 newest uploads), keeps numbered episodes,
checks that each one can be embedded, notes whether it is a wide or vertical video,
and puts new ones at the top of the list. Python standard library only.
"""
import datetime, json, pathlib, re, struct, sys, time, unicodedata
import urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

CHANNEL = "UCwk6sUuJr99hCywO_Zph8Mw"  # Adventures in Aardia
FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL
OUT = pathlib.Path(__file__).resolve().parents[2] / "rfrfs" / "episodes.json"
KEEPALIVE_DAYS = 30  # GitHub pauses schedules in quiet repositories, so refresh the date monthly

NUMBER = re.compile(r"(?:\bEP\.?\s*#?|\bRoll for Sandwich\s+(?:EP\.?\s*)?#?)(\d{1,3})\b", re.I)
DATE = re.compile(r"\b(\d{1,2})/(\d{1,2})/(\d{2})\b")


def get(url, tries=4):
    """Returns (status, body). Retries when YouTube is busy; 4xx answers come straight back."""
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (wiscons.me/rfrfs)"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403) or i == tries - 1:
                return e.code, b""
        except OSError:
            if i == tries - 1:
                raise
        time.sleep(3 * (i + 1))


def parse(title):
    """'Aw, Nuts! - Roll For Sandwich 545 - 12/11/26' -> number, name, ISO date, part."""
    t = "".join(c for c in unicodedata.normalize("NFD", title) if not unicodedata.combining(c))
    t = re.sub(r"\s+", " ", unicodedata.normalize("NFC", t)).strip()
    m, d = NUMBER.search(t), None
    dm = DATE.search(t)
    if dm:
        d = datetime.date(2000 + int(dm[3]), int(dm[1]), int(dm[2])).isoformat()
    name = re.split(r"\s*-\s*(?=Roll for Sandwich)", t, maxsplit=1, flags=re.I)
    name = name[0].strip() if len(name) > 1 else ""
    part = re.search(r"\bpt\.?\s*(\d)", t[m.end():]) if m else None
    return (int(m[1]) if m else None), name, d, (int(part[1]) if part else None)


def is_vertical(video_id):
    """Reads width and height from the header of the video's first-frame picture."""
    status, b = get(f"https://i.ytimg.com/vi/{video_id}/frame0.jpg")
    if status != 200:
        return False
    i = 2
    while i < len(b) - 9:
        if b[i] != 0xFF:
            i += 1
            continue
        if b[i + 1] in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", b[i + 5:i + 9])
            return h > w
        i += 2 + struct.unpack(">H", b[i + 2:i + 4])[0]
    return False


def embed_title(video_id):
    """The video's own title, or None if YouTube won't let other sites play it."""
    watch = urllib.parse.quote(f"https://www.youtube.com/watch?v={video_id}", safe="")
    status, body = get(f"https://www.youtube.com/oembed?format=json&url={watch}")
    return json.loads(body)["title"] if status == 200 else None


def entry(video_id, title):
    n, name, date, part = parse(title)
    e = {"id": video_id, "n": n}
    if part:
        e["p"] = part
    if name:
        e["t"] = name
    if date:
        e["d"] = date
    if is_vertical(video_id):
        e["v"] = 1
    return e


def save(episodes, today):
    rows = ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in episodes)
    OUT.write_text(f'{{"checked":"{today}","episodes":[\n{rows}\n]}}\n', encoding="utf-8")


def main():
    data = json.loads(OUT.read_text(encoding="utf-8"))
    known = {e["id"] for e in data["episodes"]}
    status, body = get(FEED)
    if status != 200:
        sys.exit(f"YouTube feed answered {status}")
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    new = []
    for item in ET.fromstring(body).findall("a:entry", ns):  # newest first
        vid, title = item.findtext("yt:videoId", "", ns), item.findtext("a:title", "", ns)
        if vid in known or not NUMBER.search(title) or not re.search("roll for sandwich", title, re.I):
            continue
        if embed_title(vid):
            new.append(entry(vid, title))
            print("New:", title)
    today = datetime.date.today()
    stale = (today - datetime.date.fromisoformat(data["checked"])).days >= KEEPALIVE_DAYS
    if new or stale:
        save(new + data["episodes"], today.isoformat())
    else:
        print("Nothing new.")


if __name__ == "__main__":
    main()
