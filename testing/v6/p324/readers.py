"""P324, 13804: reads the brochure files with three readers and says which words each finds, and how often. python3 -I readers.py <folder>"""
import subprocess, sys, unicodedata
import pypdfium2; from pdfminer.high_level import extract_text
WANT = {'hindi': ['मीरा', 'इंदिरानगर', 'चित्रकला', 'शनिवार', 'प्रति माह'], 'tamil': ['கவிதா', 'ஓவியம்'], 'accents': ['Łucja'], 'plain': ['Beginners']}
n = lambda t: unicodedata.normalize('NFC', t)
for k, want in WANT.items():
    f = f'{sys.argv[1]}/{k}.pdf'
    try: d = pypdfium2.PdfDocument(f)
    except Exception as e: print(k, 'NO FILE', e); continue
    texts = {'PDFium': '\n'.join(p.get_textpage().get_text_range() for p in d), 'Poppler': subprocess.run(['pdftotext', '-enc', 'UTF-8', f, '-'], capture_output=True, text=True).stdout, 'pdfminer': extract_text(f)}
    for r, t in texts.items(): print(k, r, {w: n(t).count(n(w)) for w in want}, 'unknown letters:', t.count('\ufffd'))
    tp = d[0].get_textpage(); s = tp.search(want[0]); hit = s.get_next(); print(k, 'search in PDFium finds', want[0], 'at', [round(x) for x in tp.get_charbox(hit[0])] if hit else None)
    for i, p in enumerate(d): p.render(scale=1.3).to_pil().save(f'{sys.argv[1]}/shots/13804--{k}-file{i+1}.png')
