import json
import os
import wave
import numpy as np
from scipy.signal import butter, filtfilt

SYNC_JSON = "src/data/sync.json"
OUT_WAV = "public/audio/sfx_bed.wav"
SR = 44100

def lowpass(sig, cutoff, order=3):
    b, a = butter(order, min(0.99, cutoff / (SR * 0.5)), btype="low")
    return filtfilt(b, a, sig)

def bandpass(sig, lo, hi, order=2):
    b, a = butter(order, [max(0.001, lo / (SR * 0.5)), min(0.99, hi / (SR * 0.5))], btype="band")
    return filtfilt(b, a, sig)

def add_at(buf_l, buf_r, start_sec, sig_l, sig_r=None):
    if sig_r is None:
        sig_r = sig_l
    idx = int(max(0, start_sec) * SR)
    end = min(len(buf_l), idx + len(sig_l))
    if end > idx:
        buf_l[idx:end] += sig_l[:end - idx]
        buf_r[idx:end] += sig_r[:end - idx]

def make_boom(dur=1.5, f_hi=102.0, f_lo=26.0, amp=0.38):
    n = int(dur * SR)
    it = np.arange(n) / SR
    freq = f_lo + (f_hi - f_lo) * np.exp(-it * 8.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-it * 2.3) * amp

def make_whoosh(rng, dur=0.5, lo=240, hi=2600, amp=0.14):
    n = int(dur * SR)
    st = np.arange(n) / SR
    noise = bandpass(rng.standard_normal(n), lo, hi)
    return noise * (np.sin(np.pi * st / dur) ** 1.5) * amp

def make_ui_chime():
    n = int(0.32 * SR)
    ut = np.arange(n) / SR
    return (
        np.sin(2 * np.pi * 880 * ut) * 0.55
        + np.sin(2 * np.pi * 1320 * ut) * 0.35
        + np.sin(2 * np.pi * 1760 * ut) * 0.15
    ) * np.exp(-ut * 11.5) * 0.085

def make_glass_shatter(rng, dur=0.85, amp=0.20):
    n = int(dur * SR)
    gt = np.arange(n) / SR
    burst = bandpass(rng.standard_normal(n), 2800, 9500) * np.exp(-gt * 9.5) * amp
    tinkles = np.zeros(n)
    for k in range(12):
        f = rng.uniform(2600, 6400)
        off = int(rng.uniform(0.0, 0.35) * SR)
        ln = min(n - off, int(0.18 * SR))
        if ln > 0:
            lt = np.arange(ln) / SR
            tinkles[off:off+ln] += np.sin(2 * np.pi * f * lt) * np.exp(-lt * 22.0) * 0.04
    return burst + tinkles

def generate(sync_path=SYNC_JSON, out_path=OUT_WAV):
    with open(sync_path, "r", encoding="utf-8") as f:
        sync = json.load(f)

    dur = float(sync["durationSeconds"])
    s = sync["shots"]
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(2028)

    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    fade_in = np.minimum(1.0, t / 0.5)
    fade_out = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.8))

    # 4-Act Adaptive Movie Score Bed:
    # Act 1 (Vault Kill): Dark tense D-minor sub-drone
    # Act 2 (Escape + Incursion): Urgent driving pulse + ominous brass-synth
    # Act 3 (Sentry + Charles): Heroic soaring golden fifths + psychic shimmer
    # Act 4 (End of Time + Loki Revival): Quiet hollow TVA void -> massive radiant emerald Loki D-major swell!
    a1 = np.clip((s["s07_min2_sue_no_celebrate"] - t) / 0.6, 0, 1)
    a2 = np.clip((t - s["s07_min2_sue_no_celebrate"]) / 0.5, 0, 1) * np.clip((s["s13_min3_nobody_left"] - t) / 0.5, 0, 1)
    a3 = np.clip((t - s["s13_min3_nobody_left"]) / 0.5, 0, 1) * np.clip((s["s18_min4_steve_knows"] - t) / 0.5, 0, 1)
    a4_void = np.clip((t - s["s18_min4_steve_knows"]) / 0.5, 0, 1) * np.clip((s["s22_loki_awakens_yggdrasil"] - t) / 0.4, 0, 1)
    a4_loki = np.clip((t - s["s22_loki_awakens_yggdrasil"]) / 0.6, 0, 1)

    pulse = 0.55 + 0.45 * np.sin(2 * np.pi * 2.1 * t)
    p1 = (0.55 * np.sin(2 * np.pi * 36.71 * t) + 0.30 * np.sin(2 * np.pi * 73.42 * t) + 0.15 * np.sin(2 * np.pi * 87.31 * t)) * a1 * 0.125
    p2 = (0.48 * np.sin(2 * np.pi * 73.42 * t) + 0.30 * np.sin(2 * np.pi * 110.0 * t) + 0.22 * np.sin(2 * np.pi * 146.83 * t)) * (0.68 + 0.32 * pulse) * a2 * 0.12
    p3 = (0.46 * np.sin(2 * np.pi * 55.0 * t) + 0.34 * np.sin(2 * np.pi * 110.0 * t) + 0.26 * np.sin(2 * np.pi * 164.81 * t) + 0.16 * np.sin(2 * np.pi * 220.0 * t)) * (0.72 + 0.28 * pulse) * a3 * 0.125
    p4v = (0.55 * np.sin(2 * np.pi * 49.0 * t) + 0.28 * np.sin(2 * np.pi * 98.0 * t)) * a4_void * 0.085
    p4l = (
        0.42 * np.sin(2 * np.pi * 73.42 * t)
        + 0.32 * np.sin(2 * np.pi * 146.83 * t)
        + 0.24 * np.sin(2 * np.pi * 185.00 * t)  # Radiant F#3 major third!
        + 0.22 * np.sin(2 * np.pi * 220.00 * t)
        + 0.14 * np.sin(2 * np.pi * 293.66 * t)
    ) * a4_loki * 0.145

    bed = lowpass((p1 + p2 + p3 + p4v + p4l) * fade_in * fade_out, 640)
    left += bed
    right += np.roll(bed, 210)

    # MINUTE 2, 3, 4 UI chimes
    chime = make_ui_chime()
    for k in ["s07_min2_sue_no_celebrate", "s13_min3_nobody_left", "s18_min4_steve_knows"]:
        add_at(left, right, s[k] + 0.05, chime)

    # Act 1 SFX: Invisible force-field hum -> Doom collapse thud
    ff_n = int(3.2 * SR)
    fft = np.arange(ff_n) / SR
    ff_hum = (np.sin(2 * np.pi * (240 + 40 * np.sin(2 * np.pi * 6 * fft)) * fft) * 0.5 + np.sin(2 * np.pi * 480 * fft) * 0.25) * np.sin(np.pi * fft / 3.2) ** 0.8 * 0.09
    add_at(left, right, s["s03_invisible_airway_shield"], ff_hum, np.roll(ff_hum, 75))
    add_at(left, right, s["s06_doom_dead"] + 0.15, make_boom(1.4, 90.0, 26.0, 0.38))

    # Act 2 SFX: Stasis chambers shattering + Sling-ring portal + Red Incursion horn!
    add_at(left, right, s["s08_shatter_reed_franklin"] + 0.4, make_glass_shatter(rng, 0.9, 0.22))
    add_at(left, right, s["s09_free_strange_wanda_spidey"] + 0.3, make_glass_shatter(rng, 0.85, 0.18))
    add_at(left, right, s["s10_heroes_escape_portal"], make_whoosh(rng, 0.7, 380, 3800, 0.16))
    add_at(left, right, s["s11_incursion_sky_overlook"] + 0.1, make_boom(1.8, 84.0, 24.0, 0.40))
    add_at(left, right, s["s12_earths_hurtling_space"] + 0.2, make_boom(2.0, 74.0, 24.0, 0.34))

    # Act 3 SFX: Professor X psychic hum + Sentry golden cosmic surge + Rift seal shimmer
    ps_n = int(3.8 * SR)
    pst = np.arange(ps_n) / SR
    psychic = (np.sin(2 * np.pi * 528 * pst) * 0.45 + np.sin(2 * np.pi * 792 * pst) * 0.30) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.5 * pst)) * np.sin(np.pi * pst / 3.8) * 0.06
    add_at(left, right, s["s14_sentry_charles_link"] + 0.5, psychic, np.roll(psychic, 95))
    add_at(left, right, s["s16_sentry_holds_earths"] + 0.2, make_boom(2.2, 118.0, 28.0, 0.42))
    add_at(left, right, s["s17_both_universes_survive"], make_whoosh(rng, 0.8, 500, 4200, 0.14))

    # Act 4 SFX: Cosmic wind -> World Heart heartbeat -> MASSIVE EMERALD LOKI REVIVAL SWELL!
    add_at(left, right, s["s19_world_heart_ruined_tva"], make_whoosh(rng, 1.2, 180, 1200, 0.11))
    add_at(left, right, s["s21_place_world_heart"] + 0.6, make_boom(0.55, 76.0, 30.0, 0.28))
    add_at(left, right, s["s21_place_world_heart"] + 0.95, make_boom(0.65, 68.0, 28.0, 0.24))

    # Radiant green surge on Loki's eyes snapping open!
    add_at(left, right, s["s22_loki_awakens_yggdrasil"], make_boom(2.1, 110.0, 28.0, 0.42))
    em_n = int(3.2 * SR)
    emt = np.arange(em_n) / SR
    emerald = (
        0.40 * np.sin(2 * np.pi * 587.33 * emt)
        + 0.32 * np.sin(2 * np.pi * 880.00 * emt)
        + 0.24 * np.sin(2 * np.pi * 1174.66 * emt)
        + 0.18 * np.sin(2 * np.pi * 1479.98 * emt)
    ) * np.sin(np.pi * emt / 3.2) ** 1.1 * 0.085
    add_at(left, right, s["s22_loki_awakens_yggdrasil"] + 0.12, emerald, np.roll(emerald, 110))

    stereo = np.stack([left, right], axis=1)
    peak = np.max(np.abs(stereo))
    if peak > 0.74:
        stereo = stereo * (0.74 / peak)
    pcm = (np.tanh(stereo * 1.1) * 32767 * 0.80).astype(np.int16)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Generated {out_path}: {dur:.2f}s stereo 44.1kHz ({os.path.getsize(out_path):,} bytes)")

if __name__ == "__main__":
    generate()
