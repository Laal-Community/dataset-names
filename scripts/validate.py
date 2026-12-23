#!/usr/bin/env python3
"""Validate the personal names dataset.

Checks the public API file, the manifest and the paged chunks: format,
required fields, allowed values, ID scheme, scripts, source references and
duplicates. Exits non-zero on any error.

Usage: python3 scripts/validate.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = ROOT / "api" / "names"
MANIFEST = ROOT / "api" / "manifest.json"

TYPES = {"given": "نام", "family": "تخلص یا نام خانوادگی"}
GENDERS = {"": "", "male": "پسرانه", "female": "دخترانه", "unisex": "پسرانه و دخترانه"}
STATUSES = {"sourced", "needs-review"}
ID_RE = re.compile(r"^nm-\d{4,}$")
QID_RE = re.compile(r"^Q\d+$")
ARABIC_SCRIPT = re.compile(r"^[\u0600-\u06FF\u200c]+$")
LATIN = re.compile(r"^[A-Za-z][A-Za-z' \-]*$")
REQUIRED = ["id", "dari", "pashto", "latin", "latinVariants", "type", "typeFa", "gender", "genderFa",
            "attestations", "status", "sources", "wikidata"]
PASHTO_ONLY = set("ټډړږښځڅڼګېۍ")

errors = []


def err(msg):
    errors.append(msg)


def main():
    data = json.loads(API.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    names = data.get("names", [])
    source_ids = {s["id"] for s in data.get("sources", [])}

    if data.get("count") != len(names):
        err(f"count {data.get('count')} != {len(names)} names")
    ids, dari_seen = set(), set()
    for n in names:
        nid = n.get("id", "?")
        for k in REQUIRED:
            if k not in n:
                err(f"{nid}: missing {k}")
        if not ID_RE.match(nid):
            err(f"{nid}: bad id")
        if nid in ids:
            err(f"{nid}: duplicate id")
        ids.add(nid)
        dari, pashto = n.get("dari", ""), n.get("pashto", "")
        if not ARABIC_SCRIPT.match(dari):
            err(f"{nid}: dari is not in Arabic script")
        if set(dari) & PASHTO_ONLY or "ي" in dari or "ك" in dari:
            err(f"{nid}: dari uses Pashto or Arabic letters: {dari}")
        if not ARABIC_SCRIPT.match(pashto):
            err(f"{nid}: pashto is not in Arabic script")
        if dari in dari_seen:
            err(f"{nid}: duplicate dari {dari}")
        dari_seen.add(dari)
        for lat in [n.get("latin", "")] + list(n.get("latinVariants") or []):
            if not LATIN.match(lat):
                err(f"{nid}: bad Latin spelling {lat!r}")
        if n.get("latin") in (n.get("latinVariants") or []):
            err(f"{nid}: latin repeated in latinVariants")
        if n.get("type") not in TYPES or n.get("typeFa") != TYPES.get(n.get("type")):
            err(f"{nid}: bad type {n.get('type')}/{n.get('typeFa')}")
        if n.get("gender") not in GENDERS or n.get("genderFa") != GENDERS.get(n.get("gender")):
            err(f"{nid}: bad gender {n.get('gender')}/{n.get('genderFa')}")
        if n.get("type") == "family" and n.get("gender"):
            err(f"{nid}: family names carry no gender")
        if n.get("status") not in STATUSES:
            err(f"{nid}: unknown status {n.get('status')}")
        if not isinstance(n.get("attestations"), int) or n["attestations"] < 1:
            err(f"{nid}: attestations must be a positive integer")
        srcs = n.get("sources") or []
        if not srcs:
            err(f"{nid}: no sources")
        for s in srcs:
            if s not in source_ids:
                err(f"{nid}: unknown source {s}")
        for q in n.get("wikidata") or []:
            if not QID_RE.match(q):
                err(f"{nid}: bad Wikidata id {q}")

    chunked = []
    for page in manifest.get("pages", []):
        chunk = json.loads((ROOT / page["url"]).read_text(encoding="utf-8"))
        if len(chunk) != page["count"]:
            err(f"{page['url']}: count mismatch")
        chunked.extend(chunk)
    if manifest.get("count") != len(names):
        err("manifest count does not match the API file")
    if manifest.get("recordsKey") != "names":
        err("manifest recordsKey must be names")
    if chunked != names:
        err("paged chunks do not match the API file")

    if errors:
        print("\n".join(errors))
        print(f"\n{len(errors)} error(s)")
        sys.exit(1)
    print(f"OK: {len(names)} names, {len(manifest.get('pages', []))} pages")


if __name__ == "__main__":
    main()
