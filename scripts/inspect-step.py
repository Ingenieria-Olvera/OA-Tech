"""FreeCAD macro: summarize a STEP file's object tree for callout planning.
Identifies the likely board substrate (largest flat footprint) and lists the
next-largest standalone components by bounding volume, with their centroid
position relative to the board, so a human can identify what they are.
Run with: freecadcmd.exe scripts/inspect-step.py <input.step>
"""
import sys
import FreeCAD as App
import Part

def main():
    args = sys.argv
    step_path = None
    for a in args:
        if a.lower().endswith('.step') or a.lower().endswith('.stp'):
            step_path = a
            break
    if not step_path:
        print("USAGE: freecadcmd inspect-step.py <input.step>")
        return

    doc = App.newDocument("inspect")
    Part.insert(step_path, doc.Name)

    items = []
    for obj in doc.Objects:
        if not (hasattr(obj, "Shape") and obj.Shape and obj.Shape.Volume >= 0):
            continue
        bb = obj.Shape.BoundBox
        items.append({
            "name": obj.Name,
            "xlen": bb.XLength, "ylen": bb.YLength, "zlen": bb.ZLength,
            "cx": bb.Center.x, "cy": bb.Center.y, "cz": bb.Center.z,
            "vol": obj.Shape.Volume,
            "footprint": bb.XLength * bb.YLength,
        })

    print(f"=== {step_path} ===  total objects: {len(items)}")

    # Likely board substrate = largest XY footprint with small Z extent.
    by_footprint = sorted(items, key=lambda i: -i["footprint"])
    board_candidates = by_footprint[:3]
    print("\n-- likely board substrate (largest flat footprint) --")
    for i in board_candidates:
        print(f"  {i['name']}: {i['xlen']:.1f} x {i['ylen']:.1f} x {i['zlen']:.2f} mm"
              f"  center=({i['cx']:.1f},{i['cy']:.1f},{i['cz']:.2f})")

    board_names = {i["name"] for i in board_candidates}
    overall_bb_x = max(i["cx"] + i["xlen"]/2 for i in items) - min(i["cx"] - i["xlen"]/2 for i in items)
    overall_bb_y = max(i["cy"] + i["ylen"]/2 for i in items) - min(i["cy"] - i["ylen"]/2 for i in items)
    print(f"\n  overall assembly footprint: {overall_bb_x:.1f} x {overall_bb_y:.1f} mm")

    # Next-largest standalone components by volume, excluding the board itself.
    components = [i for i in items if i["name"] not in board_names]
    by_vol = sorted(components, key=lambda i: -i["vol"])
    print("\n-- top 15 largest components by volume (candidate callout targets) --")
    for i in by_vol[:15]:
        print(f"  {i['name']}: {i['xlen']:.1f} x {i['ylen']:.1f} x {i['zlen']:.2f} mm"
              f"  center=({i['cx']:.1f},{i['cy']:.1f},{i['cz']:.2f})  vol={i['vol']:.1f}")

    print(f"\n-- component count summary --")
    print(f"  total: {len(items)}  board-substrate-like: {len(board_names)}  remaining components: {len(components)}")

try:
    main()
except Exception:
    import traceback
    traceback.print_exc()
