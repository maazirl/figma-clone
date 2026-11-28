#!/usr/bin/env python3
"""Bundle src/ into a single self-contained index.html (no external requests)."""
import re, pathlib

root = pathlib.Path(__file__).parent
src = root / "src"
html = (src / "index.html").read_text()

def inline_css(m):
    return "<style>\n" + (src / m.group(1)).read_text() + "\n</style>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>', inline_css, html)

def inline_js(m):
    path = src / m.group(1)
    code = path.read_text()
    assert "</script>" not in code
    return "<script>\n/* ==== " + m.group(1) + " ==== */\n" + code + "\n</script>"

html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)
out = root / "index.html"
out.write_text(html)
print("built", out, len(html), "bytes")
