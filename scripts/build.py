#!/usr/bin/env python3
"""Build the names dataset from Wikidata.

1. Downloads Afghan people from Wikidata (citizens of Afghanistan and its
   former states, or born in Afghanistan) with their English, Dari/Persian
   (fa) and Pashto (ps) labels and gender. Wikidata is CC0.
2. Splits each person's labels into name parts and aligns the parts when
   the English, Dari and Pashto labels have the same number of parts.
3. Groups the parts by their Dari spelling and keeps the parts seen with a
   Pashto spelling of the same letters.

Usage:
  python3 scripts/build.py            # download, then build
  python3 scripts/build.py raw.json   # build from a saved SPARQL result
"""
import collections
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENDPOINT = "https://qlever.dev/api/wikidata"
QUERY = """
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT DISTINCT ?p ?g ?en ?fa ?ps WHERE {
  VALUES ?c { wd:Q889 wd:Q30747910 wd:Q1138904 wd:Q1415585 wd:Q476757 wd:Q1415128 wd:Q1335260 wd:Q427941 wd:Q4689103 }
  { ?p wdt:P27 ?c } UNION { ?p wdt:P19 ?place . ?place wdt:P17 wd:Q889 }
  ?p wdt:P31 wd:Q5 .
  ?p rdfs:label ?en . FILTER(LANG(?en) = "en")
  OPTIONAL { ?p rdfs:label ?fa . FILTER(LANG(?fa) = "fa") }
  OPTIONAL { ?p rdfs:label ?ps . FILTER(LANG(?ps) = "ps") }
  OPTIONAL { ?p wdt:P21 ?g }
}
"""
MALE, FEMALE = "Q6581097", "Q6581072"
ZWNJ = "\u200c"

# Titles and honorifics that are not part of a name.
TITLES_EN = {"mr", "mrs", "dr", "prof", "professor", "sir", "general", "gen", "mullah", "mulla", "maulvi",
             "mawlawi", "mawlavi", "maulawi", "haji", "hajji", "hajj", "sayed", "prince", "princess", "king", "queen",
             "emir", "amir-ul-momineen", "sheikh", "shaikh", "ustad", "ustaad", "qari", "hafiz", "sardar",
             "colonel", "captain", "major", "lieutenant", "marshal", "field", "engineer", "eng", "sultan",
             "shah-zada", "shahzada", "pir", "akhund", "mir"}
TITLES_FA = {"مولوی", "ملا", "ملّا", "حاجی", "دکتر", "داکتر", "استاد", "سردار", "شهزاده", "شاهزاده",
             "جنرال", "ژنرال", "شیخ", "قاری", "حافظ", "پیر", "انجینیر", "مهندس", "پروفیسور", "پروفسور",
             "سلطان", "میر", "سید", "آخوند", "ښاغلی", "مولوي", "حاجي", "ډاکټر", "شهزاده", "قاضی", "قاضي",
             "امیر", "امير", "مولانا", "الحاج", "شاغلی", "مارشال"}
# Leading parts that join the next part ("Abdul Rahman" is one name).
JOIN_NEXT_EN = {"abdul", "abd", "abdel", "abdal", "abdol", "abdur", "abdus", "abdurrahman", "abd-al", "abd-ul"}
ARABIC_LETTERS = re.compile(r"^[\u0600-\u06FF\u200c]+$")
LATIN_NAME = re.compile(r"^[A-Za-z][A-Za-z'\-]*$")


def fetch():
    url = ENDPOINT + "?" + urllib.parse.urlencode({"query": QUERY})
    req = urllib.request.Request(url, headers={"Accept": "application/sparql-results+json",
                                               "User-Agent": "LaalCommunity-dataset-names/0.1"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def strip_marks(s):
    """Remove Arabic diacritics (harakat), tatweel and directional marks."""
    s = re.sub(r"[\u064B-\u065F\u0670\u0640\u200e\u200f\u202a-\u202e]", "", s)
    return unicodedata.normalize("NFC", s)


def to_dari(s):
    """Dari spelling conventions: Persian yeh and keheh."""
    s = strip_marks(s)
    return s.replace("ي", "ی").replace("ك", "ک").replace("ى", "ی")


def skeleton(s):
    """Letters only, with Pashto-only letters folded to their Dari counterparts."""
    s = strip_marks(s).replace(ZWNJ, "").replace(" ", "")
    table = str.maketrans({"ي": "ی", "ى": "ی", "ې": "ی", "ۍ": "ی", "ئ": "ی", "ك": "ک", "ګ": "گ", "ټ": "ت",
                           "ډ": "د", "ړ": "ر", "ږ": "ژ", "ښ": "ش", "ځ": "ز", "څ": "چ", "ڼ": "ن", "ۀ": "ه",
                           "ة": "ه", "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا"})
    return s.translate(table)


def clean_label(s):
    s = re.sub(r"\s*[\(（][^\)）]*[\)）]", "", s)  # "(politician)"
    s = s.split(",")[0]
    return s.strip()


def parts_ar(label):
    label = strip_marks(clean_label(label)).replace("-", " ")
    toks = [t for t in label.split() if t]
    toks = [t for t in toks if t not in TITLES_FA]
    out = []
    for t in toks:
        # "حبيب الله" -> one part, like "Habibullah"; "عبد الرحمن" -> one part
        if out and (t.startswith("ال") and len(t) > 2 and (t in {"الله", "اللہ"} or out[-1] in {"عبد", "عبدال"}
                                                          or t.startswith("الد") or t.startswith("الر"))):
            out[-1] = out[-1] + ZWNJ + t if t in {"الله", "اللہ"} else out[-1] + t
        elif out and out[-1] == "عبد":
            out[-1] = "عبد" + t
        else:
            out.append(t)
    return out


def parts_en(label):
    label = clean_label(label)
    label = re.sub(r"[ʻʼ’`]", "'", label)
    label = unicodedata.normalize("NFKD", label)
    label = "".join(c for c in label if not unicodedata.combining(c))
    toks = [t.strip(".") for t in label.split() if t.strip(".")]
    toks = [t for t in toks if t.lower() not in TITLES_EN]
    out = []
    for t in toks:
        if out and out[-1].lower() in JOIN_NEXT_EN:
            out[-1] = out[-1] + " " + t
        else:
            out.append(t)
    return out


# First letter of a name part in Arabic script -> Latin spellings it may start with.
INITIAL = {
    "ا": "aeiouy", "آ": "a", "ع": "aeiou", "أ": "aeiou", "إ": "ie", "ء": "aeiou",
    "ب": "b", "پ": "p", "ت": "t", "ط": "t", "ټ": "t", "ث": "st", "س": "s", "ص": "s",
    "ج": "jgd", "چ": "c", "ح": "h", "ه": "h", "خ": "kx", "د": "d", "ذ": "zd", "ډ": "d",
    "ر": "r", "ړ": "r", "ز": "z", "ض": "zd", "ظ": "z", "ځ": "zdj", "ژ": "zj", "ش": "sc",
    "ښ": "sxk", "غ": "g", "ف": "fp", "ق": "qkg", "ک": "kcq", "گ": "g", "ګ": "g", "ل": "l",
    "م": "m", "ن": "n", "و": "wvuo", "ی": "yie", "ي": "yie", "څ": "tsc", "ږ": "gzj",
}
SKIP_PARTS = {"بن", "ابن", "بنت", "ال", "و"}
SKIP_LATIN = {"bin", "ibn", "bint", "of", "al", "el", "and", "ul", "ud"}


AR_CLASS = {"ب": "b", "پ": "p", "ت": "t", "ط": "t", "ټ": "t", "ث": "s", "س": "s", "ص": "s", "څ": "s",
            "ج": "j", "چ": "C", "ح": "h", "ه": "h", "خ": "X", "د": "d", "ډ": "d", "ذ": "z", "ز": "z",
            "ض": "z", "ظ": "z", "ځ": "z", "ر": "r", "ړ": "r", "ژ": "j", "ږ": "j", "ش": "S", "ښ": "S",
            "غ": "G", "ف": "f", "ق": "k", "ک": "k", "گ": "g", "ګ": "g", "ل": "l", "م": "m", "ن": "n", "ڼ": "n"}
LAT_DIGRAPHS = [("kh", "X"), ("gh", "G"), ("sh", "S"), ("ch", "C"), ("zh", "j"), ("dj", "j"), ("th", "s"),
                ("dh", "z"), ("ph", "f"), ("ts", "s")]
LAT_CLASS = {"b": "b", "p": "p", "t": "t", "s": "s", "j": "j", "h": "h", "d": "d", "z": "z", "r": "r",
             "f": "f", "q": "k", "k": "k", "c": "k", "g": "g", "l": "l", "m": "m", "n": "n", "x": "X"}


def collapse(seq):
    out = []
    for ch in seq:
        if not out or out[-1] != ch:
            out.append(ch)
    return "".join(out)


def ar_skeleton(a):
    a = strip_marks(a).replace(ZWNJ, "")
    a = re.sub(r"(?<=..)ال(?=..)", "", a)  # article inside compounds (-uddin, -ullah)
    if a.endswith("ه"):
        a = a[:-1]  # final -a / -e (Fatima, Hamza)
    return collapse("".join(AR_CLASS.get(ch, "") for ch in a))


def lat_skeleton(lat, digraphs=True):
    lat = lat.lower().replace("'", "").replace("-", "").replace(" ", "")
    for a, b in LAT_DIGRAPHS if digraphs else LAT_DIGRAPHS[-1:]:
        lat = lat.replace(a, b)
    return collapse("".join(LAT_CLASS.get(ch, ch if ch in "XGSC" else "") for ch in lat))


def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def plausible(latin, arabic):
    """Cheap check that a Latin part and an Arabic-script part are the same name."""
    a = strip_marks(arabic).replace(ZWNJ, "")
    lat = latin.lower().replace("'", "").replace("-", "").replace(" ", "")
    if lat.startswith("al") and a.startswith("ال"):
        lat, a = lat[2:], a[2:]
    elif lat.startswith("al") and "-" in latin[:4]:
        lat = lat[2:]  # al-Harawi / هروی
    if not a or not lat or a[0] not in INITIAL or lat[0] not in INITIAL[a[0]]:
        return False
    sa = ar_skeleton(a)
    allowed = 0 if len(sa) <= 3 else 1 if len(sa) <= 5 else 2
    best = 99
    variants = {lat_skeleton(lat), lat_skeleton(lat, digraphs=False),  # "Ishaq" is s-h, not sh
                lat_skeleton(lat.replace("ch", "sh")),  # French spellings: Hachemi
                lat_skeleton(lat[:-1]) if lat.endswith("h") else lat_skeleton(lat)}
    for sl in variants:
        for cand in {sl, sl.replace("l", "") if "l" not in sa else sl}:  # Abdul Haq / عبدالحق
            if abs(len(cand) - len(sa)) <= 1:
                best = min(best, edit_distance(sa, cand))
    return best <= allowed


def vowel_gap(latin, arabic):
    """How far a Latin spelling's vowels are from the long vowels written in Arabic script."""
    a = strip_marks(arabic).replace(ZWNJ, "")
    long_vowels = sum(ch in "اآویيېۍ" for ch in a[1:]) + (a[:1] in "اآعای")
    lat_vowels = len(re.findall(r"[aeiou]+", latin.lower()))
    return abs(lat_vowels - long_vowels - 1)


def dari_zwnj(s):
    """Write -ullah names the Dari way: حبیب‌الله (but عبدالله stays one word)."""
    s = s.replace(ZWNJ, "")
    if s.endswith("الله") and len(s) > 4 and not s.startswith("عبد"):
        s = s[:-4] + ZWNJ + "الله"
    m = re.match(r"^(.{2,})(الدین|الدين)$", s)
    if m:
        s = m.group(1) + ZWNJ + m.group(2)
    return s


def latin_oddness(w):
    """Prefer common Afghan English spellings when counts tie."""
    lw = w.lower()
    return sum(x in lw for x in ("c", "ee", "oo", "ou", "y", "dj", "e")) + (" " not in w and lw.startswith("abdul") and len(w) > 6)


def latin_form(s):
    """'Abdul Rahman' -> 'Abdul Rahman'; keeps the source's own capitalisation per word."""
    return " ".join(w[:1].upper() + w[1:] for w in s.split())


def build(raw):
    people = {}
    for r in raw["results"]["bindings"]:
        qid = r["p"]["value"].rsplit("/", 1)[-1]
        p = people.setdefault(qid, {"en": None, "fa": None, "ps": None, "g": set()})
        for k in ("en", "fa", "ps"):
            if k in r:
                p[k] = r[k]["value"]
        if "g" in r:
            p["g"].add(r["g"]["value"].rsplit("/", 1)[-1])

    # key: Dari spelling -> stats
    names = {}

    def rec(dari):
        return names.setdefault(dari, {"latin": collections.Counter(), "pashto": collections.Counter(),
                                       "first": 0, "last": 0, "male": 0, "female": 0, "people": []})

    for qid, p in sorted(people.items()):
        if not p["en"] or not p["fa"]:
            continue
        en, fa = parts_en(p["en"]), parts_ar(p["fa"])
        ps = parts_ar(p["ps"]) if p["ps"] else None
        if len(en) != len(fa) or not en:
            continue
        if any(not LATIN_NAME.match(x.replace(" ", "")) for x in en):
            continue
        if any(not ARABIC_LETTERS.match(x) for x in fa):
            continue
        ps_ok = ps is not None and len(ps) == len(fa)
        n = len(fa)
        for i, (e, f) in enumerate(zip(en, fa)):
            d = dari_zwnj(to_dari(f))
            if len(skeleton(d)) < 2 or d in SKIP_PARTS or e.lower() in SKIP_LATIN:
                continue
            if not plausible(e, d):
                continue
            if e.lower().endswith("ul") and not d.endswith("ل"):
                continue  # half of a compound like "Roohul Amin"
            s = rec(d)
            s["latin"][latin_form(e)] += 1
            if ps_ok and ARABIC_LETTERS.match(ps[i]) and skeleton(ps[i]) == skeleton(f):
                s["pashto"][dari_zwnj(strip_marks(ps[i]))] += 1
            if i == 0:
                s["first"] += 1
                if MALE in p["g"]:
                    s["male"] += 1
                if FEMALE in p["g"]:
                    s["female"] += 1
            if n > 1 and i == n - 1:
                s["last"] += 1
            if len(s["people"]) < 3 and qid not in s["people"]:
                s["people"].append(qid)
    return names, len(people)


def main():
    raw = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")) if len(sys.argv) > 1 else fetch()
    names, total = build(raw)
    rows = []
    for dari, s in names.items():
        if not s["pashto"]:
            continue  # no Pashto spelling attested
        pashto, pcount = s["pashto"].most_common(1)[0]
        latin = sorted(s["latin"], key=lambda w: (-s["latin"][w], vowel_gap(w, dari), latin_oddness(w), len(w), w))
        kind = "given" if s["first"] >= s["last"] else "family"
        if kind == "given":
            gender = "male" if s["male"] and not s["female"] else "female" if s["female"] and not s["male"] else (
                "unisex" if s["male"] and s["female"] else "")
        else:
            gender = ""
        seen = sum(s["latin"].values())
        rows.append({
            "dari": dari,
            "pashto": pashto,
            "latin": latin[0],
            "latinVariants": latin[1:6],
            "type": kind,
            "gender": gender,
            "attestations": seen,
            "status": "sourced" if pcount >= 2 or seen >= 3 else "needs-review",
            "sources": ["wikidata"],
            "examples": s["people"],
        })
    rows.sort(key=lambda r: (-r["attestations"], r["dari"]))
    print(f"{total} people, {len(names)} name parts, {len(rows)} with Pashto", file=sys.stderr)
    return rows


DARI_ORDER = "آاأإبپتټثجچځحخدډذرړزژږسشښصضطظعغفقکگګلمنڼوهیيېۍئ"
TYPE_FA = {"given": "نام", "family": "تخلص یا نام خانوادگی"}
GENDER_FA = {"male": "پسرانه", "female": "دخترانه", "unisex": "پسرانه و دخترانه", "": ""}
PAGE_SIZE = 25
VERSION = "0.1.0"
TITLE = "نام‌های اشخاص"
DESCRIPTION = ("یک API عمومی و رایگان از نام‌های اشخاص با نوشتن دری، پشتو و لاتین، همراه با نوع نام، "
               "جنس، شکل‌های دیگر لاتین و منبع هر مورد")
SOURCE_NOTE = ("Personal names (v0.1) aligned from the English, Persian (fa) and Pashto (ps) labels of Afghan "
               "people on Wikidata (citizens of Afghanistan and its former states, or born in Afghanistan). "
               "A name part is kept only when its Pashto spelling is attested in at least one Pashto label and "
               "its Latin spelling passes a consonant check. Wikidata is CC0. Dari spellings follow Wikidata's "
               "Persian labels with Persian yeh and keheh. Needs native-speaker review.")
SOURCES = [{
    "id": "wikidata",
    "title": "Wikidata, labels of Afghan people",
    "author": "Wikidata contributors",
    "url": "https://www.wikidata.org/",
    "license": "CC0 1.0",
    "use": "data",
}]


def sort_key(word):
    return [DARI_ORDER.index(ch) if ch in DARI_ORDER else 100 + ord(ch) for ch in word.replace(ZWNJ, "")]


def write(rows):
    rows = sorted(rows, key=lambda r: sort_key(r["dari"]))
    entries = []
    for i, r in enumerate(rows, 1):
        entries.append({
            "id": f"nm-{i:04d}",
            "dari": r["dari"],
            "pashto": r["pashto"],
            "latin": r["latin"],
            "latinVariants": r["latinVariants"],
            "type": r["type"],
            "typeFa": TYPE_FA[r["type"]],
            "gender": r["gender"],
            "genderFa": GENDER_FA[r["gender"]],
            "attestations": r["attestations"],
            "status": r["status"],
            "sources": r["sources"],
            "wikidata": r["examples"],
        })
    today = date.today().isoformat()
    api = {"version": VERSION, "updatedAt": today, "sourceNote": SOURCE_NOTE, "count": len(entries),
           "sources": SOURCES, "names": entries}
    (ROOT / "api" / "names").write_text(json.dumps(api, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    data_dir = ROOT / "api" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    for old in data_dir.glob("page-*.json"):
        old.unlink()
    pages = []
    for n, start in enumerate(range(0, len(entries), PAGE_SIZE), 1):
        chunk = entries[start:start + PAGE_SIZE]
        name = f"page-{n:03d}.json"
        (data_dir / name).write_text(json.dumps(chunk, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        pages.append({"url": f"./api/data/{name}", "count": len(chunk)})
    manifest = {"id": "names", "title": TITLE, "description": DESCRIPTION, "updatedAt": today,
                "sourceNote": SOURCE_NOTE, "count": len(entries), "recordsKey": "names", "pageSize": PAGE_SIZE,
                "pages": pages}
    (ROOT / "api" / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                                                encoding="utf-8")
    print(f"wrote {len(entries)} names in {len(pages)} pages", file=sys.stderr)


if __name__ == "__main__":
    write(main())
