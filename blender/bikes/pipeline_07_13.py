"""End-to-end texture bake + concept3d match + Draco GLB export pipeline for bikes 07-13.

Usage (once Flow 3-angle ortho concepts are ready in <concepts_root>/NN/{front,right,top,back}.png):
  $env:C3D_GPU="1080"
  blender.exe -b --factory-startup --python blender/bikes/pipeline_07_13.py -- --concepts "E:/.../concepts" [--only 07,08] [--texsize 1024]
"""
import os
import sys
import json
import importlib
import bpy

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import c3d


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    kv = {}
    i = 0
    while i < len(argv):
        if argv[i].startswith("--") and i + 1 < len(argv):
            kv[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            i += 1
    return kv


def run_bike(bid: str, concepts_root: str, eval_root: str, texsize: int = 1024):
    cdir = os.path.join(concepts_root, bid)
    # Note: concept right.png shows the bike's drive/right side (front on viewer right) -> c3d 'left' camera (-X)
    concepts = {}
    for k, c3d_k in (("front", "front"), ("right", "left"), ("top", "top"), ("back", "back")):
        p = os.path.join(cdir, f"{k}.png")
        if os.path.exists(p):
            concepts[c3d_k] = p
    if not {"front", "left", "top"}.issubset(concepts):
        raise FileNotFoundError(f"Missing required ortho concepts in {cdir}: found {list(concepts.keys())}")

    bc.clear_scene()
    mod = importlib.import_module(f"build_{bid}")
    _, objs = mod.build()
    part_list = list(objs.values())

    errs = bc.verify_anchors(bid, objs)
    tris = bc.count_tris(part_list)
    if errs or tris > 5000:
        raise RuntimeError(f"Bike {bid} validation failed: tris={tris}, errs={errs}")

    out_eval = os.path.join(eval_root, bid)
    os.makedirs(out_eval, exist_ok=True)
    tex_path = os.path.join(out_eval, f"{bid}-atlas.png")
    gpu_name = bc.project_and_bake_multi(part_list, concepts, tex_path, size=texsize, samples=16)

    score = c3d.match(part_list, concepts, out_eval)
    glb_path = os.path.join(bc.OUT_GLB_DIR, f"{bid}.glb")
    kb = bc.export_bike_glb(part_list, glb_path)
    return {"id": bid, "gpu": gpu_name, "tris": tris, "kb": kb, "match": score, "glb": glb_path}


def main():
    kv = parse_args()
    concepts_root = kv.get("concepts")
    if not concepts_root:
        raise SystemExit("Need --concepts <dir>")
    eval_root = kv.get("eval", os.path.join(bc.REPO_ROOT, "docs", "shots", "bike-c3d"))
    texsize = int(kv.get("texsize", "1024"))
    ids = [s.strip() for s in kv.get("only", "07,08,09,10,11,12,13").split(",") if s.strip()]

    results = []
    for bid in ids:
        res = run_bike(bid, concepts_root, eval_root, texsize=texsize)
        print(f"[DONE {bid}] tris={res['tris']} kb={res['kb']} match={res['match']}")
        results.append(res)
    os.makedirs(eval_root, exist_ok=True)
    with open(os.path.join(eval_root, "summary.json"), "w", encoding="utf8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
