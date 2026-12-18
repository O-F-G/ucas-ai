"""Exports a weighted pool of Chinese cards for the Scriptable lock screen widget.

Runs after every sync, after each review session, and on demand from Tools menu.
Output: user_files/hanzi.json + progress.md, optionally mirrored to a secret GitHub Gist.
"""

import html
import json
import os
import re
import time
import urllib.request
from datetime import datetime, timezone

from anki.utils import ids2str
from aqt import gui_hooks, mw
from aqt.qt import QAction, QTimer
from aqt.utils import showInfo, showWarning, tooltip

ADDON = __name__
GIST_API = "https://api.github.com/gists"

CJK = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")
SOUND = re.compile(r"\[sound:[^\]]*\]")
BREAK = re.compile(r"<br\s*/?>|</div>|</p>", re.I)
TAG = re.compile(r"<[^>]+>")

LEARNING_TYPES = (1, 3)
REVIEW_QUEUE = 2


def cfg() -> dict:
    return mw.addonManager.getConfig(ADDON) or {}


def clean(value: str) -> str:
    value = SOUND.sub("", value)
    value = BREAK.sub(" ", value)
    value = html.unescape(TAG.sub("", value))
    return re.sub(r"\s+", " ", value).strip()


def field_by_name(fields: dict, names: list) -> str:
    lower = {k.lower(): v for k, v in fields.items()}
    for name in names:
        value = lower.get(name.lower())
        if value:
            return value
    return ""


def shorten(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;/ ")
    return cut + "…"


def extract(note, c: dict):
    fields = {name: clean(note[name]) for name in note.keys()}

    hanzi = field_by_name(fields, c["hanzi_fields"])
    if not CJK.search(hanzi):
        hanzi = next((v for v in fields.values() if CJK.search(v)), "")
    if not hanzi or len(hanzi) > c["max_hanzi_length"]:
        return None

    pinyin = field_by_name(fields, c["pinyin_fields"])
    meaning = field_by_name(fields, c["meaning_fields"])
    if not meaning:
        meaning = next(
            (v for v in fields.values() if v and v not in (hanzi, pinyin) and not CJK.search(v)),
            "",
        )
    meaning = re.split(r"\s*[;|]\s*", meaning)[0] if len(meaning) > 60 else meaning
    return hanzi, shorten(pinyin, 30), shorten(meaning, 60)


def score(row, today: int, recently_failed: set, c: dict):
    cid, _nid, ctype, queue, due, ivl, factor, lapses = row
    if queue < 0:
        return 0.0, "suspended"
    if ctype == 0:
        return (c["new_weight"] if c["include_new"] else 0.0), "new"

    w = 1.0
    status = "mature" if ivl >= 21 else "young"
    if ctype in LEARNING_TYPES:
        w += 4
        status = "learning"
    if queue == REVIEW_QUEUE and due <= today:
        w += 3
        if status != "learning":
            status = "due"
    elif queue == REVIEW_QUEUE and due - today <= 3:
        w += 1.5
    w += min(lapses, 8)
    if factor and factor < 2100:
        w += 2
    if cid in recently_failed:
        w += 3
    if lapses >= 3 or cid in recently_failed:
        status = "struggling"
    if ivl >= 90:
        w *= 0.25
    elif ivl >= 21:
        w *= 0.6
    return w, status


STATUS_RANK = {"struggling": 5, "learning": 4, "due": 3, "young": 2, "mature": 1, "new": 0}


def build(c: dict):
    col = mw.col
    base = c.get("search", "").strip()
    query = f"({base}) -is:suspended" if base else "-is:suspended"
    cids = col.find_cards(query)
    if not cids:
        raise RuntimeError(f"No cards match search: {query}")

    rows = col.db.all(
        "select id, nid, type, queue, due, ivl, factor, lapses from cards where id in "
        + ids2str(cids)
    )
    week_ago_ms = int((time.time() - 7 * 86400) * 1000)
    recently_failed = set(
        col.db.list("select distinct cid from revlog where ease = 1 and id > ?", week_ago_ms)
    )
    today = col.sched.today

    by_note: dict = {}
    for row in rows:
        w, status = score(row, today, recently_failed, c)
        nid = row[1]
        prev = by_note.get(nid)
        if prev is None:
            by_note[nid] = [w, status]
        else:
            prev[0] = max(prev[0], w)
            if STATUS_RANK.get(status, 0) > STATUS_RANK.get(prev[1], 0):
                prev[1] = status

    items = []
    counts: dict = {}
    for nid, (w, status) in by_note.items():
        parsed = extract(col.get_note(nid), c)
        if not parsed:
            continue
        counts[status] = counts.get(status, 0) + 1
        if w <= 0:
            continue
        h, p, m = parsed
        items.append({"h": h, "p": p, "m": m, "w": round(w, 2), "s": status})

    if not items:
        raise RuntimeError("Found cards, but none had a Chinese field. Check hanzi_fields/search.")

    items.sort(key=lambda it: it["w"], reverse=True)
    items = items[: c["pool_size"]]
    updated = datetime.now(timezone.utc).isoformat(timespec="seconds")
    payload = {"v": 1, "updated": updated, "search": base, "counts": counts, "items": items}
    return payload, progress_markdown(payload)


def progress_markdown(payload: dict) -> str:
    def rows(status, limit):
        picked = [it for it in payload["items"] if it["s"] == status][:limit]
        return "\n".join(
            f"- {it['h']}" + (f" ({it['p']})" if it["p"] else "") + (f": {it['m']}" if it["m"] else "")
            for it in picked
        ) or "- (none)"

    counts = payload["counts"]
    total = sum(counts.values())
    summary = ", ".join(f"{k}: {v}" for k, v in sorted(counts.items(), key=lambda kv: -kv[1]))
    return f"""# Oliver's Chinese progress (from Anki)

Auto-exported {payload['updated']}. {total} Chinese notes. {summary}.

As my tutor: quiz me mostly on the struggling and learning words below, use them in
example sentences, and don't spend time on mature words unless I ask.

## Struggling (failed recently or 3+ lapses)
{rows('struggling', 40)}

## Currently learning
{rows('learning', 40)}

## Due for review
{rows('due', 30)}
"""


def gist_request(method: str, url: str, token: str, body: dict, timeout: float) -> dict:
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "hanzi-lockscreen-anki",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.load(resp)


def upload(token: str, gist_id: str, files: dict, timeout: float = 20) -> dict:
    body: dict = {"files": {name: {"content": text} for name, text in files.items()}}
    if gist_id:
        res = gist_request("PATCH", f"{GIST_API}/{gist_id}", token, body, timeout)
    else:
        body["description"] = "Hanzi lock screen widget data (auto-updated by Anki)"
        body["public"] = False
        res = gist_request("POST", GIST_API, token, body, timeout)
    raw = f"https://gist.githubusercontent.com/{res['owner']['login']}/{res['id']}/raw"
    return {"gist_id": res["id"], "widget_url": f"{raw}/hanzi.json", "progress_url": f"{raw}/progress.md"}


def write_local(files: dict, c: dict) -> None:
    dirs = [os.path.join(mw.addonManager.addonsFolder(ADDON), "user_files")]
    if c.get("output_dir"):
        dirs.append(os.path.expanduser(c["output_dir"]))
    for d in dirs:
        os.makedirs(d, exist_ok=True)
        for name, text in files.items():
            with open(os.path.join(d, name), "w", encoding="utf-8") as f:
                f.write(text)


def export(manual: bool = False, blocking: bool = False) -> None:
    if not mw.col:
        return
    c = cfg()
    try:
        payload, md = build(c)
    except Exception as e:  # noqa: BLE001 - surface any collection/config problem to the user
        if manual:
            showWarning(f"Hanzi widget export failed:\n{e}")
        return

    files = {"hanzi.json": json.dumps(payload, ensure_ascii=False, separators=(",", ":")), "progress.md": md}
    write_local(files, c)

    token = c.get("github_token", "").strip()
    if not token:
        if manual:
            showInfo(
                f"Exported {len(payload['items'])} cards locally.\n\n"
                "Add a GitHub token in Tools → Add-ons → Hanzi Lock Screen → Config "
                "so your iPhone can fetch them."
            )
        return

    gist_id = c.get("gist_id", "").strip()
    if blocking:
        if not gist_id:
            return
        try:
            upload(token, gist_id, files, timeout=8)
        except Exception:  # noqa: BLE001 - never block Anki from closing
            pass
        return

    def on_done(fut) -> None:
        try:
            info = fut.result()
        except Exception as e:  # noqa: BLE001
            if manual:
                showWarning(f"Upload to GitHub Gist failed:\n{e}")
            return
        fresh = cfg()
        is_new = fresh.get("gist_id") != info["gist_id"] or fresh.get("widget_url") != info["widget_url"]
        if is_new:
            fresh.update(info)
            mw.addonManager.writeConfig(ADDON, fresh)
        if manual or is_new:
            showInfo(
                f"Synced {len(payload['items'])} cards to your widget.\n\n"
                f"Widget URL (paste into Scriptable):\n{info['widget_url']}\n\n"
                f"Progress page for your Grok tutor:\n{info['progress_url']}"
            )
        else:
            tooltip("Hanzi widget updated")

    mw.taskman.run_in_background(lambda: upload(token, gist_id, files), on_done)


def on_state_change(new_state: str, old_state: str) -> None:
    if old_state == "review" and new_state != "review":
        export()


def on_sync_finished() -> None:
    QTimer.singleShot(500, export)


def on_profile_open() -> None:
    QTimer.singleShot(4000, export)


def on_profile_close() -> None:
    export(blocking=True)


action = QAction("Hanzi widget: sync now", mw)
action.triggered.connect(lambda: export(manual=True))
mw.form.menuTools.addAction(action)

gui_hooks.profile_did_open.append(on_profile_open)
gui_hooks.sync_did_finish.append(on_sync_finished)
gui_hooks.state_did_change.append(on_state_change)
gui_hooks.profile_will_close.append(on_profile_close)
