import os
import json
import datetime
import urllib.request

API_KEY = os.environ.get("GEMINI_API_KEY")
if not API_KEY:
    raise SystemExit("GEMINI_API_KEY secret missing!")

TOPICS = [
    "Ludo King UI/UX retention hooks and how Warrior Battle Ludo can do them better",
    "Best sound effects, haptics, and dice physics juice for mobile Ludo games",
    "Smart AI bot heuristics for Ludo (capture priority, safe tiles, home run)",
    "Fast 60 FPS board rendering and animation tips for Capacitor Android WebView",
    "Fair rewarded ads and coin economy design for casual board games",
    "Online multiplayer room sync and reconnect handling with Firebase Realtime DB",
    "Power-up tile balancing (Dash, Swap, Shield, Double Roll) in battle Ludo",
    "Viral short-form video hooks (Reels/YouTube Shorts) for showcasing Warrior Battle Ludo",
]

now_utc = datetime.datetime.now(datetime.UTC)
hour_index = now_utc.hour % len(TOPICS)
topic = TOPICS[hour_index]

prompt = (
    f"Give concise, practical, actionable notes for our HTML5/Capacitor Android game "
    f"'Warrior Battle Ludo' on this topic: {topic}. "
    f"Include 4-5 bullet points with concrete implementation ideas. Keep it short and clear."
)

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={API_KEY}"
payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")

with urllib.request.urlopen(req, timeout=60) as resp:
    data = json.loads(resp.read().decode("utf-8"))

text = data["candidates"][0]["content"]["parts"][0]["text"]
timestamp = now_utc.strftime("%Y-%m-%d %H:%M UTC")

entry = f"\n\n---\n### [{timestamp}] {topic}\n\n{text}\n"

out_file = "research_notes.md"
if not os.path.exists(out_file):
    with open(out_file, "w", encoding="utf-8") as f:
        f.write("# Warrior Battle Ludo — Automated Research Notes\n")

with open(out_file, "a", encoding="utf-8") as f:
    f.write(entry)

print("Saved research note for:", topic)
