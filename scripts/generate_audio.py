import math
import os
import struct
import wave

SAMPLE_RATE = 44100


def clamp(x, lo=-1.0, hi=1.0):
    return max(lo, min(hi, x))


def adsr_env(t, dur, a=0.02, d=0.1, s=0.65, r=0.12):
    if t < 0 or t >= dur:
        return 0.0
    if t < a:
        return t / a
    if t < a + d:
        return 1.0 - (1.0 - s) * ((t - a) / d)
    if t < dur - r:
        return s
    return s * max(0.0, (dur - t) / r)


def soft_osc(freq, t, harm2=0.28, harm3=0.1):
    w = 2.0 * math.pi * freq * t
    return (
        math.sin(w)
        + harm2 * math.sin(2.0 * w)
        + harm3 * math.sin(3.0 * w)
    ) / (1.0 + harm2 + harm3)


def generate_track(filename, bpm, chords, melody_pattern, duration_bars=8, style="warm"):
    beat_dur = 60.0 / bpm
    bar_dur = beat_dur * 4.0
    total_dur = bar_dur * duration_bars
    num_samples = int(total_dur * SAMPLE_RATE)

    samples = [0.0] * num_samples

    # 1. Warm chord pad + bass per bar
    for bar in range(duration_bars):
        chord = chords[bar % len(chords)]
        bar_start = bar * bar_dur
        start_idx = int(bar_start * SAMPLE_RATE)
        end_idx = min(num_samples, int((bar_start + bar_dur) * SAMPLE_RATE))

        bass_freq = chord[0] / 2.0
        for i in range(start_idx, end_idx):
            t = (i - start_idx) / SAMPLE_RATE
            env = adsr_env(t, bar_dur, a=0.18, d=0.25, s=0.7, r=0.25)

            pad = 0.0
            for note_freq in chord:
                if style == "synth":
                    pad += soft_osc(note_freq, t, harm2=0.35, harm3=0.18)
                elif style == "ambient":
                    pad += math.sin(2.0 * math.pi * note_freq * t) + 0.2 * math.sin(
                        2.0 * math.pi * note_freq * 2.0 * t
                    )
                else:
                    pad += soft_osc(note_freq, t, harm2=0.22, harm3=0.06)
            pad /= len(chord)

            # Gentle pulsing bass on beats 1 and 3
            beat_pos = (t % (beat_dur * 2.0))
            bass_env = adsr_env(beat_pos, beat_dur * 1.8, a=0.02, d=0.15, s=0.5, r=0.2)
            bass = math.sin(2.0 * math.pi * bass_freq * t) * bass_env

            samples[i] += 0.30 * pad * env + 0.22 * bass

    # 2. Pluck / melody pattern (8th notes)
    step_dur = beat_dur / 2.0
    total_steps = int(total_dur / step_dur)
    for step in range(total_steps):
        chord = chords[(step // 8) % len(chords)]
        mel_offset = melody_pattern[step % len(melody_pattern)]
        if mel_offset is None:
            continue

        # Map mel_offset (0..3) into chord tones + octave
        freq = chord[mel_offset % len(chord)] * (2.0 if mel_offset >= len(chord) else 1.0)
        step_start = step * step_dur
        note_dur = step_dur * 1.4
        start_idx = int(step_start * SAMPLE_RATE)
        end_idx = min(num_samples, int((step_start + note_dur) * SAMPLE_RATE))

        for i in range(start_idx, end_idx):
            t = (i - start_idx) / SAMPLE_RATE
            env = adsr_env(t, note_dur, a=0.012, d=0.12, s=0.35, r=0.15)
            tone = soft_osc(freq, t, harm2=0.3, harm3=0.12)
            samples[i] += 0.22 * tone * env

    # 3. Soft lo-fi kick on beats 1 & 3 (skip for ambient)
    if style != "ambient":
        total_beats = int(total_dur / beat_dur)
        for beat in range(total_beats):
            if beat % 2 == 0:
                b_start = beat * beat_dur
                k_dur = 0.16
                start_idx = int(b_start * SAMPLE_RATE)
                end_idx = min(num_samples, int((b_start + k_dur) * SAMPLE_RATE))
                for i in range(start_idx, end_idx):
                    t = (i - start_idx) / SAMPLE_RATE
                    f_sweep = 110.0 * math.exp(-t * 22.0) + 42.0
                    k_env = math.exp(-t * 18.0)
                    samples[i] += 0.26 * math.sin(2.0 * math.pi * f_sweep * t) * k_env

    # Smooth fade-in and fade-out
    fade_samples = int(0.8 * SAMPLE_RATE)
    for i in range(min(fade_samples, num_samples)):
        samples[i] *= i / fade_samples
        samples[num_samples - 1 - i] *= i / fade_samples

    os.makedirs(os.path.dirname(filename), exist_ok=True)
    with wave.open(filename, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        raw = bytearray()
        for s in samples:
            val = int(clamp(s * 0.85) * 32767)
            raw.extend(struct.pack("<h", val))
        wf.writeframes(raw)


def main():
    out_dir = os.path.join("assets", "audio")
    tracks = [
        {
            "file": os.path.join(out_dir, "midnight-echoes.wav"),
            "bpm": 92,
            "chords": [
                [220.00, 261.63, 329.63, 392.00],  # Am7
                [174.61, 220.00, 261.63, 329.63],  # Fmaj7
                [261.63, 329.63, 392.00, 493.88],  # Cmaj7
                [196.00, 246.94, 293.66, 392.00],  # G6
            ],
            "melody": [0, 2, 3, None, 4, 3, 2, None],
            "bars": 8,
            "style": "warm",
        },
        {
            "file": os.path.join(out_dir, "neon-horizon.wav"),
            "bpm": 108,
            "chords": [
                [293.66, 349.23, 440.00],  # Dm
                [233.08, 293.66, 349.23],  # Bb
                [261.63, 329.63, 392.00],  # C
                [220.00, 261.63, 329.63],  # Am
            ],
            "melody": [0, 1, 2, 3, 2, 1, 3, 4],
            "bars": 8,
            "style": "synth",
        },
        {
            "file": os.path.join(out_dir, "velvet-rain.wav"),
            "bpm": 80,
            "chords": [
                [196.00, 246.94, 293.66, 349.23],  # G7
                [164.81, 196.00, 246.94, 293.66],  # Em7
                [220.00, 261.63, 329.63, 392.00],  # Am7
                [146.83, 220.00, 261.63, 329.63],  # D9sus
            ],
            "melody": [2, None, 3, 1, None, 2, 4, None],
            "bars": 6,
            "style": "ambient",
        },
        {
            "file": os.path.join(out_dir, "golden-hour.wav"),
            "bpm": 100,
            "chords": [
                [261.63, 329.63, 392.00],  # C
                [196.00, 246.94, 293.66],  # G
                [220.00, 261.63, 329.63],  # Am
                [174.61, 220.00, 261.63],  # F
            ],
            "melody": [0, None, 2, 3, 2, None, 1, 2],
            "bars": 8,
            "style": "warm",
        },
        {
            "file": os.path.join(out_dir, "starlight-drift.wav"),
            "bpm": 116,
            "chords": [
                [246.94, 293.66, 369.99],  # Bm
                [196.00, 246.94, 293.66],  # G
                [293.66, 369.99, 440.00],  # D
                [220.00, 277.18, 329.63],  # A
            ],
            "melody": [0, 2, 1, 3, 2, 4, 3, 1],
            "bars": 8,
            "style": "synth",
        },
    ]

    for t in tracks:
        generate_track(
            t["file"],
            t["bpm"],
            t["chords"],
            t["melody"],
            duration_bars=t["bars"],
            style=t["style"],
        )
        print(f"Generated {t['file']}")


if __name__ == "__main__":
    main()
