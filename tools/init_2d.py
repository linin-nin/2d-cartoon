#!/usr/bin/env python3
"""Level 2 bootstrap: copy the simple 2D template into a Remotion project and register the composition.
Usage: init_2d.py <project> <name> [--story story.json]
Creates <project>/src/videos/<name>/{Short2D,Background,Character,Props,Bubble,theme,types}.ts(x) + story.json + words.json, and (only if missing)
src/index.ts, src/Root.tsx, tsconfig.json. Two compositions are registered from the same story:
<Name>Short (9:16 portrait, 1080x1920: Shorts/TikTok/Reels) and <Name>Landscape (16:9, 1920x1080: long-form YouTube).
story.json meta.format ("portrait" | "landscape" | "both") says which is the main cut. If src/Root.tsx exists it is left alone and the line to add is printed.
Re-running refreshes story.json and words.json (from <project>/voice/words.json, for lip sync) only;
it never overwrites template files you edited."""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(HERE, "..", "templates", "scene2d")
P, name = sys.argv[1], sys.argv[2]
story = sys.argv[sys.argv.index("--story") + 1] if "--story" in sys.argv else os.path.join(P, "story.json")
S = json.load(open(story, encoding="utf-8")); base = "".join(w.capitalize() for w in name.replace("-", "_").split("_"))
cid, lid = base + "Short", base + "Landscape"
fmt = str(S.get("meta", {}).get("format", "") or "").lower()
landscape = any(k in fmt for k in ("land", "16:9", "horiz", "wide", "long")) or (not fmt and S.get("meta", {}).get("width", 0) > S.get("meta", {}).get("height", 0))
main = [cid, lid] if "both" in fmt else [lid] if landscape else [cid]
dst = os.path.join(P, "src", "videos", name); os.makedirs(dst, exist_ok=True)
for f in ("Short2D.tsx", "Background.tsx", "Character.tsx", "Props.tsx", "Bubble.tsx", "theme.ts", "types.ts"):
    d = os.path.join(dst, f)
    if not os.path.exists(d): shutil.copy2(os.path.join(T, f), d)
shutil.copy2(story, os.path.join(dst, "story.json"))
wsrc, wdst = os.path.join(P, "voice", "words.json"), os.path.join(dst, "words.json")
if os.path.exists(wsrc):
    W = json.load(open(wsrc, encoding="utf-8")); W = W.get("words", W) if isinstance(W, dict) else W
    json.dump(W, open(wdst, "w", encoding="utf-8")); print(f"words.json: {len(W)} words copied for lip sync")
elif not os.path.exists(wdst):
    open(wdst, "w").write("[]\n")
root, idx, ts = (os.path.join(P, "src", x) for x in ("Root.tsx", "index.ts", "../tsconfig.json"))
if not os.path.exists(idx): open(idx, "w").write('import {registerRoot} from "remotion";\nimport {Root} from "./Root";\n\nregisterRoot(Root);\n')
if not os.path.exists(ts): shutil.copy2(os.path.join(T, "tsconfig.json"), ts)
if not os.path.exists(root):
    open(root, "w").write(open(os.path.join(T, "Root.tsx.tpl")).read().replace("__NAME__", name).replace("__LID__", lid).replace("__ID__", cid))
    print("created src/Root.tsx")
else:
    print(f'src/Root.tsx exists. Add:\n  import {{ Short2D as {base}C, TOTAL as {base}T, FPS as {base}F, LAYOUTS as {base}L }} from "./videos/{name}/Short2D";\n'
          f'  <Composition id="{cid}" component={{{base}C}} defaultProps={{{{ format: "portrait" as const }}}} durationInFrames={{{base}T}} fps={{{base}F}} width={{{base}L.portrait.outW}} height={{{base}L.portrait.outH}} />\n'
          f'  <Composition id="{lid}" component={{{base}C}} defaultProps={{{{ format: "landscape" as const }}}} durationInFrames={{{base}T}} fps={{{base}F}} width={{{base}L.landscape.outW}} height={{{base}L.landscape.outH}} />')
print(f"compositions: {cid} (9:16 portrait 1080x1920)  {lid} (16:9 landscape 1920x1080)  main cut: {', '.join(main)}")
print(f"preview: npx remotion studio src/index.ts; still: npx remotion still src/index.ts {main[0]} out/{name}/f.png --frame 60")
