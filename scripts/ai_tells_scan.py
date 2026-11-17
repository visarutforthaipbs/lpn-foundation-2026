#!/usr/bin/env python3
"""Scan every piece of public website text for AI-writing tells (the /humanizer patterns), Thai + English.

Sources
  code : user-facing strings in src/app/(frontend), src/components, src/lib/content.ts (tx(locale,'th','en') pairs and
         other quoted strings with Thai or 4+ English words), messages/th.json + en.json
  cms  : every text/varchar/jsonb column of the CMS tables in the given DB (Lexical JSON is flattened to text)

Writes nothing to any DB. Prints per-source totals and writes a JSON inventory (--out) with every flagged string.
Usage: /usr/bin/python3 scripts/ai_tells_scan.py --db postgresql://localhost:5432/lpn_website_dev --out out.json
"""
import argparse, json, os, re, subprocess, glob, collections

EN_TELLS = [
    r"\bdelve", r"\btestament\b", r"\bpivotal\b", r"\bcrucial\b", r"\bvibrant\b", r"\btapestry\b", r"\bunderscor", r"\bshowcas",
    r"\bfoster", r"\bseamless", r"\blandscape\b", r"\bserves as\b", r"\bstands as\b", r"\bboasts?\b", r"\bnestled\b",
    r"\bgroundbreaking\b", r"\bempower", r"\bholistic\b", r"\brobust\b", r"\bleverag", r"\bat its core\b", r"\bnot just\b",
    r"\bnot only\b", r"\bmore than just\b", r"\bjourney\b", r"\bcommitment to\b", r"\bkey role\b", r"\bvital\b",
    r"\bin today's\b", r"\bensur(e|ing) that\b", r"\bunlock", r"\bdeeply\b", r"\benhanc", r"\bnavigat", r"\btransformative\b",
]
TH_TELLS = [
    "ไม่ใช่แค่", "ไม่ใช่เพียง", "ไม่เพียงแต่", "อย่างยั่งยืน", "ที่ยั่งยืน", "ขับเคลื่อน", "เสริมพลัง", "มุ่งมั่น", "ยกระดับ",
    "อย่างแท้จริง", "ไร้รอยต่อ", "ภูมิทัศน์", "ตอกย้ำ", "สะท้อนให้เห็น", "บทบาทสำคัญ", "ก้าวสำคัญ", "ทุกมิติ", "อย่างมีนัยสำคัญ",
    "หัวใจสำคัญ", "เป็นมากกว่า", "ร่วมกันสร้าง", "เส้นทาง", "พลังของ", "อย่างครอบคลุม", "แบบองค์รวม", "อย่างเป็นรูปธรรม",
]
DASH = re.compile(r"\s[—–]\s|—")
TH = re.compile(r"[\u0E00-\u0E7F]")


def tells(t):
    hits = [p for p in TH_TELLS if p in t] + [p.strip("\\b") for p in EN_TELLS if re.search(p, t, re.I)]
    if DASH.search(t):
        hits.append("em-dash")
    return hits


def code_strings(root):
    files = [f for f in glob.glob(root + "/src/app/(frontend)/**/*.tsx", recursive=True)]
    files += glob.glob(root + "/src/components/**/*.tsx", recursive=True) + [root + "/src/lib/content.ts"]
    out = []
    lit = re.compile(r"'((?:[^'\\\n]|\\.){6,})'|\"((?:[^\"\\\n]|\\.){6,})\"|`([^`$]{6,})`|>([^<>{}\n]{6,})<")
    for f in files:
        src = open(f).read()
        for m in lit.finditer(src):
            s = next(g for g in m.groups() if g)
            s = s.strip()
            if TH.search(s) or (len(re.findall(r"[A-Za-z]+", s)) >= 4 and " " in s and not re.search(r"[{}=;]|className|https?:|\.(tsx?|jpg|png|svg)\b", s)):
                out.append({"src": "code", "where": os.path.relpath(f, root), "text": s})
    for lang in ("th", "en"):
        def walk(o, path):
            if isinstance(o, dict):
                for k, v in o.items():
                    walk(v, path + "." + k)
            elif isinstance(o, str) and len(o) >= 6:
                out.append({"src": "code", "where": f"messages/{lang}.json{path}", "text": o})
        walk(json.load(open(f"{root}/messages/{lang}.json")), "")
    return out


def flatten(v):
    try:
        o = json.loads(v)
    except Exception:
        return v
    acc = []
    def w(n):
        if isinstance(n, dict):
            if n.get("type") == "text" and isinstance(n.get("text"), str):
                acc.append(n["text"])
            for x in n.values():
                w(x)
        elif isinstance(n, list):
            for x in n:
                w(x)
        elif isinstance(n, str) and len(n) > 30 and " " in n and not n.startswith("http"):
            pass
    w(o)
    return " ".join(acc) if acc else ""


def cms_strings(db):
    env = {k: v for k, v in os.environ.items() if not k.startswith("PG")}
    q = lambda sql: subprocess.run(["psql", db, "-X", "-A", "-t", "-c", sql], capture_output=True, text=True, env=env, check=True).stdout
    cols = q("""select c.table_name||'|'||c.column_name||'|'||c.data_type from information_schema.columns c join information_schema.tables t
             on t.table_name=c.table_name and t.table_schema=c.table_schema where c.table_schema='public' and t.table_type='BASE TABLE'
             and c.data_type in ('character varying','text','jsonb') and c.table_name !~ '^(_|payload_|users)' and c.table_name !~ '_v(_|$)'
             and c.column_name !~ '(slug|url|filename|mime|email|_id$|^id$|href|icon|key|hash|salt|token|focal|sizes_|^prefix$|^_path$|^_uuid$|link_type|^type$|^status$|_status$|^locale$|^_locale$|^language$|^style$|^variant$|^tone$)'""")
    out = []
    for line in cols.split():
        pass
    for line in cols.strip().splitlines():
        t, c, dt = line.split("|")
        rows = q(f'select json_build_object(\'id\', id, \'v\', "{c}"::text) from "{t}" where "{c}" is not null')
        for r in rows.strip().splitlines():
            if not r:
                continue
            d = json.loads(r)
            v = flatten(d["v"]) if dt == "jsonb" else d["v"]
            if v and len(v) >= 6 and (TH.search(v) or " " in v):
                out.append({"src": "cms", "where": f"{t}.{c}#{d['id']}", "text": v})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    items = code_strings(root) + cms_strings(a.db)
    seen, inv = set(), []
    for it in items:
        k = (it["where"], it["text"])
        if k in seen:
            continue
        seen.add(k)
        it["tells"] = tells(it["text"])
        it["chars"] = len(it["text"])
        inv.append(it)
    json.dump(inv, open(a.out, "w"), ensure_ascii=False, indent=1)
    by = collections.defaultdict(lambda: [0, 0, 0, collections.Counter()])
    for it in inv:
        grp = it["src"] + ":" + (it["where"].split("#")[0].split(".")[0] if it["src"] == "cms" else it["where"].split("/")[-2] if "/" in it["where"] else it["where"])
        b = by[grp]; b[0] += 1; b[1] += it["chars"]; b[2] += bool(it["tells"]); b[3].update(it["tells"])
    for g, (n, ch, fl, cnt) in sorted(by.items(), key=lambda x: -x[1][2]):
        print(f"{g:42s} strings {n:5d} chars {ch:7d} flagged {fl:4d}  top: {', '.join(f'{k}×{v}' for k, v in cnt.most_common(5))}")
    print("TOTAL strings", len(inv), "chars", sum(i["chars"] for i in inv), "flagged", sum(1 for i in inv if i["tells"]))


if __name__ == "__main__":
    main()
