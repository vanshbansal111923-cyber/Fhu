import json
import os
import re
import subprocess
import sys

VO_PATH = "public/audio/vo.mp3"
OUT_JSON = "src/data/sync.json"

def get_duration(path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", path
    ], text=True).strip()
    return float(out)

def clean_caption_text(txt: str) -> str:
    # Fix small ElevenLabs mispronunciations so on-screen captions stay crisp & lore-accurate
    t = txt.lower().strip()
    t = re.sub(r"\bmenute\b", "minute", t)
    t = re.sub(r"\bmy\s+stute\b", "minute", t)
    t = re.sub(r"\bstute\b", "minute", t)
    t = re.sub(r"\bminute\s+2\b", "minute two", t)
    t = re.sub(r"\bminute\s+3\b", "minute three", t)
    t = re.sub(r"\bminute\s+4\b", "minute four", t)
    t = re.sub(r"\bearth\s*616\b", "earth-616", t)
    t = re.sub(r"\bearth\s*828\b", "earth-828", t)
    t = re.sub(r"\bdoctor\s+doom\b", "doctor doom", t)
    t = re.sub(r"\btva\b", "TVA", t)
    return t

def main():
    if not os.path.exists(VO_PATH):
        print(f"Missing {VO_PATH}", file=sys.stderr)
        sys.exit(1)

    vo_dur = get_duration(VO_PATH)
    total_dur = round(vo_dur + 0.95, 2)

    os.makedirs("/tmp/whisper_out", exist_ok=True)
    subprocess.run([
        "whisper", VO_PATH,
        "--model", "base.en",
        "--output_format", "json",
        "--word_timestamps", "True",
        "--output_dir", "/tmp/whisper_out"
    ], check=True)

    with open("/tmp/whisper_out/vo.json", "r", encoding="utf-8") as f:
        raw = json.load(f)

    words = []
    for seg in raw.get("segments", []):
        for w in seg.get("words", []):
            txt = w["word"].strip()
            if txt:
                words.append({
                    "word": txt.lower(),
                    "clean": re.sub(r"[^a-z0-9']+", "", txt.lower()),
                    "start": round(float(w["start"]), 3),
                    "end": round(float(w["end"]), 3),
                })

    if not words:
        print("No words detected; keeping existing data/sync.json")
        return

    # Crisp 2-3 word chunks for punchy Shorts captions
    chunks = []
    buf = []
    for w in words:
        buf.append(w)
        ends_punct = bool(re.search(r"[?.!,;:]$", w["word"]))
        char_len = sum(len(x["word"]) + 1 for x in buf)
        if len(buf) >= 3 or (ends_punct and len(buf) >= 2) or char_len >= 21:
            chunks.append({
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "text": clean_caption_text(" ".join(x["word"] for x in buf))
            })
            buf = []
    if buf:
        chunks.append({
            "start": buf[0]["start"],
            "end": buf[-1]["end"],
            "text": clean_caption_text(" ".join(x["word"] for x in buf))
        })

    cursor = 0
    def find_next(phrase_options, fallback_t, min_t=0.0):
        nonlocal cursor
        for i in range(cursor, len(words)):
            w0 = words[i]["clean"]
            w1 = words[i + 1]["clean"] if i + 1 < len(words) else ""
            pair = f"{w0} {w1}".strip()
            for opt in phrase_options:
                if " " in opt:
                    if pair == opt and words[i]["start"] >= min_t:
                        cursor = i + 1
                        return round(max(min_t, words[i]["start"] - 0.08), 3)
                else:
                    if w0 == opt and words[i]["start"] >= min_t:
                        cursor = i + 1
                        return round(max(min_t, words[i]["start"] - 0.08), 3)
        return round(max(min_t, fallback_t), 3)

    shots = {}
    shots["s01_hook_standoff"]             = 0.0
    shots["s02_vault_frozen_heroes"]       = find_next(["when sue", "sue found", "reed"], 4.1, 2.5)
    shots["s03_invisible_airway_shield"]   = find_next(["she forced", "forced an", "invisible"], 9.1, shots["s02_vault_frozen_heroes"] + 2.5)
    shots["s04_doom_clawing_mask"]         = find_next(["doom clawed", "clawed", "mask"], 12.1, shots["s03_invisible_airway_shield"] + 1.8)
    shots["s05_sue_refuses_no_witches"]    = find_next(["sue refused", "refused", "without the"], 15.4, shots["s04_doom_clawing_mask"] + 2.0)
    shots["s06_doom_dead"]                 = find_next(["doctor doom", "was dead", "dead"], 20.1, shots["s05_sue_refuses_no_witches"] + 2.5)
    shots["s07_min2_sue_no_celebrate"]     = find_next(["minute two", "menute", "minute 2", "sue didn't"], 21.2, shots["s06_doom_dead"] + 0.8)
    shots["s08_shatter_reed_franklin"]     = find_next(["she rushed", "shattered", "stasis"], 22.8, shots["s07_min2_sue_no_celebrate"] + 1.1)
    shots["s09_free_strange_wanda_spidey"] = find_next(["strange", "wanda", "spider"], 26.8, shots["s08_shatter_reed_franklin"] + 2.2)
    shots["s10_heroes_escape_portal"]      = find_next(["one by", "everyone escaped", "escaped"], 30.1, shots["s09_free_strange_wanda_spidey"] + 1.8)
    shots["s11_incursion_sky_overlook"]    = find_next(["but killing", "didn't stop", "incursion"], 31.6, shots["s10_heroes_escape_portal"] + 1.0)
    shots["s12_earths_hurtling_space"]     = find_next(["earth 616", "616", "hurtling"], 33.7, shots["s11_incursion_sky_overlook"] + 1.4)
    shots["s13_min3_nobody_left"]          = find_next(["minute three", "stute", "minute 3", "without doom"], 37.3, shots["s12_earths_hurtling_space"] + 2.0)
    shots["s14_sentry_charles_link"]       = find_next(["so sentry", "sentry stepped", "sentry"], 40.5, shots["s13_min3_nobody_left"] + 1.8)
    shots["s15_charles_undisturbed"]       = find_next(["with doom", "no latverian", "charles"], 45.3, shots["s14_sentry_charles_link"] + 2.5)
    shots["s16_sentry_holds_earths"]       = find_next(["sentry stayed", "held both", "stayed"], 49.0, shots["s15_charles_undisturbed"] + 2.2)
    shots["s17_both_universes_survive"]    = find_next(["both universes", "universes survived", "survived"], 54.7, shots["s16_sentry_holds_earths"] + 3.0)
    shots["s18_min4_steve_knows"]          = find_next(["minute four", "minute 4", "still steve"], 55.9, shots["s17_both_universes_survive"] + 0.9)
    shots["s19_world_heart_ruined_tva"]    = find_next(["the heroes", "world heart", "ruined"], 58.1, shots["s18_min4_steve_knows"] + 1.4)
    shots["s20_loki_lifeless_throne"]      = find_next(["there sat", "loki", "throne"], 63.2, shots["s19_world_heart_ruined_tva"] + 3.0)
    shots["s21_place_world_heart"]         = find_next(["they placed", "placed the", "chest"], 65.2, shots["s20_loki_lifeless_throne"] + 1.4)
    shots["s22_loki_awakens_yggdrasil"]    = find_next(["green light", "surged", "snapped"], 67.7, shots["s21_place_world_heart"] + 1.6)

    manifest = {
        "fps": 30,
        "voDurationSeconds": round(vo_dur, 3),
        "durationSeconds": total_dur,
        "shots": shots,
        "subtitles": chunks,
    }

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("Whisper synced successfully. Shots:", json.dumps(shots, indent=2))

if __name__ == "__main__":
    main()
