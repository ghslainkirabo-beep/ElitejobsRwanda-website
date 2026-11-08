# Renders the app icons and the social-share image from the logo. Run once: python3 tools/make-assets.py
import pathlib, json
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
logo = (R/'public/img/logo.svg').read_text()
mark = (R/'public/img/logo-mark.svg').read_text()
import base64
font = 'data:font/woff2;base64,'+base64.b64encode((R/'public/fonts/Geist-Variable.woff2').read_bytes()).decode()
jobs = json.loads((R/'data/jobs.json').read_text())
def shot(pg, w, h, html, out, transparent=False):
    pg.set_viewport_size({'width': w, 'height': h})
    pg.set_content(f'<html><head><style>@font-face{{font-family:G;src:url({font})}}html,body{{margin:0;width:{w}px;height:{h}px;overflow:hidden;font-family:G,sans-serif}}</style></head><body>{html}</body></html>')
    pg.wait_for_timeout(300); pg.screenshot(path=str(out), omit_background=transparent)
def sz(svg, s): return svg.replace('<svg ', f'<svg width="{s}" height="{s}" ', 1)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for s in (192, 512):
        shot(pg, s, s, f'<div style="display:grid;place-items:center;width:{s}px;height:{s}px">{sz(logo, int(s*.96))}</div>', R/f'public/icons/icon-{s}.png', True)
    orb = 'background:radial-gradient(circle at 34% 28%,#8F7ED6 0%,#5B489D 50%,#3A2C6E 100%)'
    shot(pg, 512, 512, f'<div style="display:grid;place-items:center;width:512px;height:512px;background:#fff">{sz(logo, 360)}</div>', R/'public/icons/maskable-512.png')
    shot(pg, 180, 180, f'<div style="display:grid;place-items:center;width:180px;height:180px;background:#fff">{sz(logo, 150)}</div>', R/'public/icons/apple-touch-icon.png')
    chips = ''.join(f'<span style="display:inline-block;margin:0 10px 12px 0;padding:10px 20px;border-radius:999px;background:rgba(255,255,255,.14);font-size:24px;font-weight:600">{j["title"]}</span>' for j in jobs[:8])
    og = f'''<div style="width:1200px;height:630px;box-sizing:border-box;padding:72px;background:#1A1530;color:#fff;position:relative;overflow:hidden">
      <div style="position:absolute;right:-120px;top:50%;transform:translateY(-50%);width:620px;height:620px;border-radius:50%;{orb};box-shadow:0 0 120px rgba(110,91,179,.6);display:grid;place-items:center">{sz(logo, 620)}</div>
      <div style="display:flex;align-items:center;gap:16px;font-size:30px;font-weight:700">{sz(logo, 56)} Elite Jobs Rwanda</div>
      <div style="margin-top:64px;font-size:80px;font-weight:760;letter-spacing:-4px;line-height:.98;max-width:560px">Find your next job in Kigali.</div>
      <div style="position:absolute;left:72px;bottom:44px;max-width:640px">{chips}</div></div>'''
    shot(pg, 1200, 630, og, R/'public/img/og.png')
    b.close()
print('assets made')
