"""Pack ordered native PNG frames into a lossless animated WebP."""
import sys
from pathlib import Path

from PIL import Image, ImageChops

directory, target, fps = Path(sys.argv[1]), Path(sys.argv[2]), float(sys.argv[3])
sources = sorted(directory.glob("*.png"), key=lambda p: int(p.stem))
frames = []
for filename in sources:
    with Image.open(filename) as source:
        frames.append(source.convert("RGBA"))
# Rounding frame boundaries keeps the whole loop on time even at e.g. 12 fps.
durations = [round((i + 1) * 1000 / fps) - round(i * 1000 / fps) for i in range(len(frames))]
frames[0].save(target, save_all=True, append_images=frames[1:], duration=durations,
               loop=0, lossless=True, exact=True, method=4)
# A WebP encoder may combine identical poses. Verify at each source time.
with Image.open(target) as animation:
    end = 0
    frame = -1
    for i, source in enumerate(frames):
        time = round(i * 1000 / fps)
        while time >= end:
            frame += 1
            animation.seek(frame)
            animation.load()
            end += sum(durations) if animation.n_frames == 1 else animation.info["duration"]
        if ImageChops.difference(source, animation.convert("RGBA")).getbbox(alpha_only=False):
            raise ValueError(f"Encoded pixels differ at source frame {i}")
