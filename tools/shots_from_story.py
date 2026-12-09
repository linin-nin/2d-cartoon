#!/usr/bin/env python3
"""Writes the shots.json that templates/scripts/short_qa.py expects, from timing.json (no scene code is read).
Usage: shots_from_story.py timing.json out/<name>/shots.json"""
import json, sys
T = json.load(open(sys.argv[1])); XF = 6
shots = [{"id": s["id"], "a": s["a"], "b": s["b"]} for s in T["scenes"] if s.get("a") is not None]
json.dump({"shots": shots, "xfade": [[s["a"], s["a"] + XF] for s in shots[1:]]}, open(sys.argv[2], "w"), indent=1)
print(len(shots), "shots ->", sys.argv[2])
