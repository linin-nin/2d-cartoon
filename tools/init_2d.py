#!/usr/bin/env python3
"""Level 2 bootstrap: copy the simple 2D template into a Remotion project and register the composition.
Usage: init_2d.py <project> <name> [--story story.json]
Creates <project>/src/videos/<name>/{Short2D,Background,Character,Props,Bubble,theme,types}.ts(x) + story.json + words.json, and (only if missing)
src/index.ts, src/Root.tsx, tsconfig.json. If src/Root.tsx exists it is left alone and the line to add is printed.
Re-running refreshes story.json and words.json (from <project>/voice/words.json, for lip sync) only;
it never overwrites template files you edited."""
import json, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(HERE, "..", "templates", "scene2d")
P, name = sys.argv[1], sys.argv[2]
story = sys.argv[sys.argv.index("--story") + 1] if "--story" in sys.argv else os.path.join(P, "story.json")
S = json.load(open(story, encoding="utf-8")); cid = "".join(w.capitalize() for w in name.replace("-", "_").split("_")) + "Short"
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
    open(root, "w").write(open(os.path.join(T, "Root.tsx.tpl")).read().replace("__NAME__", name).replace("__ID__", cid))
    print("created src/Root.tsx")
else:
    print(f'src/Root.tsx exists. Add:\n  import {{ Short2D as {cid}C, TOTAL as {cid}T, FPS as {cid}F }} from "./videos/{name}/Short2D";\n'
          f'  <Composition id="{cid}" component={{{cid}C}} durationInFrames={{{cid}T}} fps={{{cid}F}} width={{1080}} height={{1920}} />')
print(f"composition id: {cid}  (preview: npx remotion studio src/index.ts; still: npx remotion still src/index.ts {cid} out/{name}/f.png --frame 60)")
