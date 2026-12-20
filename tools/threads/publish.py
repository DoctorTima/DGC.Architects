#!/usr/bin/env python3
"""Публикатор Threads для DGC: очередь постов из папки threads-queue/.

Каждый пост — отдельный файл threads-queue/<имя>.json:
{
  "publish_at": "2026-12-28T13:10:00+03:00",   # когда публиковать (с часовым поясом)
  "status": "scheduled",                          # draft | scheduled | published | error
  "text": "Текст поста, до 500 знаков",
  "images": ["https://.../1.jpg", "https://.../2.jpg"],  # 0 — текст, 1 — фото, 2–20 — карусель
  "video": "https://.../clip.mp4",               # необязательно: одно видео вместо фото
  "alt": ["описание 1", "описание 2"],           # необязательно: подписи к фото
  "reply": "Текст первого ответа (ссылка)"       # необязательно
}
Токен берётся из переменной окружения THREADS_TOKEN (секрет репозитория).
Без токена скрипт только проверяет очередь и ничего не публикует.
"""
import json, os, sys, time, glob, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone

API = "https://graph.threads.net/v1.0"
QUEUE = os.path.join(os.path.dirname(__file__), "..", "..", "threads-queue")
TOKEN = os.environ.get("THREADS_TOKEN", "").strip()
DRY = os.environ.get("DRY_RUN", "") in ("1", "true", "yes") or not TOKEN


class ApiError(Exception):
    pass


def call(method, path, params=None):
    params = dict(params or {})
    params["access_token"] = TOKEN
    data = urllib.parse.urlencode(params).encode()
    url = API + path
    if method == "GET":
        req = urllib.request.Request(url + "?" + data.decode())
    else:
        req = urllib.request.Request(url, data=data, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        raise ApiError(f"{e.code} {path}: {body[:400]}")


def wait_ready(cid, timeout=300):
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = call("GET", f"/{cid}", {"fields": "status,error_message"})
        s = st.get("status")
        if s == "FINISHED":
            return
        if s in ("ERROR", "EXPIRED"):
            raise ApiError(f"контейнер {cid}: {s} {st.get('error_message','')}")
        time.sleep(5)
    raise ApiError(f"контейнер {cid} не готов за {timeout} с")


def media_container(uid, url, is_video=False, carousel=False, alt=None, text=None):
    p = {"media_type": "VIDEO" if is_video else "IMAGE"}
    p["video_url" if is_video else "image_url"] = url
    if carousel:
        p["is_carousel_item"] = "true"
    if alt:
        p["alt_text"] = alt
    if text:
        p["text"] = text
    cid = call("POST", f"/{uid}/threads", p)["id"]
    wait_ready(cid, 600 if is_video else 180)
    return cid


def publish_post(uid, post):
    text = post.get("text", "")
    images = post.get("images") or []
    alts = post.get("alt") or []
    video = post.get("video")
    if video:
        cid = media_container(uid, video, is_video=True, text=text)
    elif len(images) == 0:
        cid = call("POST", f"/{uid}/threads", {"media_type": "TEXT", "text": text})["id"]
        wait_ready(cid, 60)
    elif len(images) == 1:
        cid = media_container(uid, images[0], alt=(alts[0] if alts else None), text=text)
    else:
        if len(images) > 20:
            raise ApiError("в карусели больше 20 фото")
        kids = [media_container(uid, u, carousel=True, alt=(alts[i] if i < len(alts) else None))
                for i, u in enumerate(images)]
        cid = call("POST", f"/{uid}/threads",
                   {"media_type": "CAROUSEL", "children": ",".join(kids), "text": text})["id"]
        wait_ready(cid, 180)
    mid = call("POST", f"/{uid}/threads_publish", {"creation_id": cid})["id"]
    link = call("GET", f"/{mid}", {"fields": "permalink"}).get("permalink", "")
    res = {"media_id": mid, "permalink": link}
    if post.get("reply"):
        time.sleep(10)
        rc = call("POST", f"/{uid}/threads",
                  {"media_type": "TEXT", "text": post["reply"], "reply_to_id": mid})["id"]
        wait_ready(rc, 60)
        res["reply_id"] = call("POST", f"/{uid}/threads_publish", {"creation_id": rc})["id"]
    return res


def check(post, name):
    errs = []
    if len(post.get("text", "")) > 500:
        errs.append(f"текст {len(post['text'])} знаков, больше 500")
    if len(post.get("images") or []) > 20:
        errs.append("больше 20 фото")
    if post.get("reply") and len(post["reply"]) > 500:
        errs.append("ответ больше 500 знаков")
    try:
        datetime.fromisoformat(post["publish_at"])
    except Exception:
        errs.append("нет publish_at или неверный формат")
    return errs


def main():
    now = datetime.now(timezone.utc)
    files = sorted(glob.glob(os.path.join(QUEUE, "*.json")))
    uid = None
    changed = False
    for f in files:
        name = os.path.basename(f)
        post = json.load(open(f, encoding="utf-8"))
        if post.get("status") != "scheduled":
            continue
        errs = check(post, name)
        if errs:
            print(f"✗ {name}: " + "; ".join(errs))
            continue
        due = datetime.fromisoformat(post["publish_at"]) <= now
        print(f"{'→' if due else '·'} {name}  {post['publish_at']}  фото: {len(post.get('images') or [])}")
        if not due:
            continue
        if DRY:
            print("  (проверка без публикации: нет THREADS_TOKEN или DRY_RUN)")
            continue
        if uid is None:
            uid = call("GET", "/me", {"fields": "id,username"})["id"]
        try:
            res = publish_post(uid, post)
            post["status"] = "published"
            post["result"] = res
            post["published_at"] = datetime.now(timezone.utc).isoformat()
            print(f"  ✓ вышел: {res.get('permalink')}")
        except Exception as e:
            post["attempts"] = post.get("attempts", 0) + 1
            post["last_error"] = str(e)[:500]
            if post["attempts"] >= 3:
                post["status"] = "error"
            print(f"  ✗ ошибка: {e}")
        json.dump(post, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        changed = True
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as o:
            o.write(f"changed={'true' if changed else 'false'}\n")


if __name__ == "__main__":
    main()
