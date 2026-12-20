"""Render the paper page to PDF with WeasyPrint (print stylesheet).
Usage: python3 _build/pdf.py  (run from the site root after build.mjs)"""
import os, sys
import re, tempfile
from weasyprint import HTML, CSS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SITE = 'https://theomgdev.github.io/UTI/'
src = open(os.path.join(ROOT, 'paper', 'index.html'), encoding='utf8').read()
src = re.sub(r'(<a\b[^>]*?href=")/UTI/', lambda m: m.group(1) + SITE, src)
src = re.sub(r'(<a\b[^>]*?href=")#', lambda m: m.group(1) + '#', src)
src = re.sub(r'="/UTI/([^"?]*)(\?[^"]*)?"', lambda m: '="file://' + ROOT + '/' + m.group(1) + '"', src)
src = re.sub(r'<script[\s\S]*?</script>', '', src)
tmp = os.path.join(ROOT, 'paper', '_print.html')
open(tmp, 'w', encoding='utf8').write(src)

extra = CSS(string='''
@page { size: A4; margin: 20mm 18mm 22mm; @bottom-center { content: counter(page); font-family: "Plex Mono"; font-size: 8pt; color: #6b665a; } }
body { font-size: 10pt !important; line-height: 1.45 !important; background: #fff !important; }
.banner, .run-it, a.anchor, .skip, details.data { display: none !important; }
article.paper h1 { font-size: 20pt !important; }
article.paper > h3:first-of-type { font-size: 12pt !important; }
article.paper h2 { font-size: 13pt !important; margin: 18pt 0 6pt !important; break-after: avoid !important; }
article.paper h3 { font-size: 11pt !important; margin: 14pt 0 5pt !important; break-after: avoid !important; }
article.paper figure { margin: 10pt 0 !important; break-inside: avoid !important; }
article.paper figure img { border: 0 !important; }
article.paper figcaption { font-size: 8.5pt !important; }
article.paper table { display: table !important; font-size: 8pt !important; }
article.paper .table-scroll { overflow: visible !important; }
article.paper ol.refs { font-size: 8.5pt !important; }
a { color: inherit !important; text-decoration: none !important; }
a.cite { color: #1f6fd1 !important; }
.katex-display { overflow: visible !important; }
.paper-meta::after { content: "  ·  theomgdev.github.io/UTI/paper" !important; }
''')
html = HTML(filename=tmp, media_type='print')
out = os.path.join(ROOT, 'paper', 'uti-second-edition.pdf')
html.write_pdf(out, stylesheets=[extra])
os.remove(tmp)
print('wrote', out, os.path.getsize(out))
