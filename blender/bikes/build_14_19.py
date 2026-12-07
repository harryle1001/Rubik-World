"""Batch build & verify bikes 14-19 in Blender 5.3 GPU."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_14 import build_bike_14
from build_15 import build_bike_15
from build_16 import build_bike_16
from build_17 import build_bike_17
from build_18 import build_bike_18
from build_19 import build_bike_19

RENDER_DIR = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-xe-dap-14-19-that-chi-tie\renders"

results = []
for fn in (build_bike_14, build_bike_15, build_bike_16, build_bike_17, build_bike_18, build_bike_19):
    results.append(fn(bake_atlas=True, render_dir=RENDER_DIR))

print("SUMMARY:", json.dumps(results, indent=2))
with open(os.path.join(RENDER_DIR, "summary.json"), "w", encoding="utf8") as f:
    json.dump(results, f, indent=2)
