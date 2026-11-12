# Generates the CSS timeline for the Elite Jobs film (Home page + /film/ recorder).
# One animation per element over the whole film, so any moment can be frozen for recording.
T0 = 14.0                 # the timeline below is written for 14 s…
S = 8.5 / T0              # …and played faster: the whole film lasts 8.5 s
T = T0 * S
E = 'cubic-bezier(.16,1,.3,1)'
def pct(t): return f'{max(0,min(100,t/T*100)):.3f}%'
rules, n = [], [0]
def anim(sel, frames, extra=''):
    n[0] += 1; name = f'ejf{n[0]}'
    frames = [(t * S, p) for t, p in frames]
    if frames[-1][0] < T: frames = frames + [(T, frames[-1][1])]
    ks = ''.join(f'{pct(t)}{{{p};animation-timing-function:{E}}}' for t, p in frames)
    rules.append(f'@keyframes {name}{{{ks}}}')
    rules.append(f'.ejf.play {sel}{{animation:{name} {T}s linear both{extra}}}')
H = 'opacity:0'; V = 'opacity:1;filter:none;transform:none'
anim('.ejf-white', [(0,'opacity:1'),(2.1,'opacity:1'),(2.8,'opacity:0')])
anim('.ejf-a1', [(0,'color:var(--ink)'),(2.1,'color:var(--ink)'),(2.7,'color:var(--ejf-fg,#fff)')])
anim('.ejf-plus', [(0,'opacity:0;transform:rotate(-90deg) scale(.4)'),(.1,'opacity:0;transform:rotate(-90deg) scale(.4)'),(.6,V),(3.2,V),(3.6,'opacity:0;filter:blur(12px);transform:none')])
for i, t in enumerate([.25,.6,.85,1.1,1.35,1.6]):
    anim(f'.ejf-a1 .w{i+1}', [(0,'opacity:0;filter:blur(10px);transform:translateY(.35em)'),(t,'opacity:0;filter:blur(10px);transform:translateY(.35em)'),(t+.55,V),(3.2,V),(3.6,'opacity:0;filter:blur(14px);transform:none')])
anim('.ejf-bar', [(0,'opacity:0;filter:blur(8px);transform:scale(.85)'),(3.5,'opacity:0;filter:blur(8px);transform:scale(.85)'),(4.1,V),(4.7,V),(5.3,'opacity:0;filter:blur(4px);transform:translateY(-14cqmin) scale(.9)')])
anim('.ejf-panel', [(0,'opacity:0;transform:translateY(4cqmin) scale(.9)'),(4.95,'opacity:0;transform:translateY(4cqmin) scale(.9)'),(5.5,V),(8.3,V),(8.8,'opacity:0;filter:blur(14px);transform:scale(1.06)')])
for i in range(4):
    t = 5.3 + i*.15
    anim(f'.ejf-row:nth-child({i+2})', [(0,'opacity:0;transform:translateX(-2cqmin)'),(t,'opacity:0;transform:translateX(-2cqmin)'),(t+.45,V)])
anim('.ejf-ring', [(0,'opacity:0;transform:rotate(-70deg);filter:blur(4px)'),(5.3,'opacity:0;transform:rotate(-70deg);filter:blur(4px)'),(5.6,'opacity:1;transform:rotate(-40deg);filter:blur(3px)'),(6.3,'opacity:1;transform:rotate(10deg);filter:none'),(8.35,'opacity:1;transform:rotate(110deg);filter:none'),(8.9,'opacity:0;transform:rotate(140deg);filter:blur(10px)')])
for k in range(19):
    t = 5.35 + k*.045
    anim(f'.ejf-ring li:nth-child({k+1}) i', [(0,'transform:scale(0)'),(t,'transform:scale(0)'),(t+.5,'transform:scale(1)')])
anim('.ejf-a4 h2', [(0,'opacity:0;filter:blur(12px);transform:translateY(2cqmin)'),(8.8,'opacity:0;filter:blur(12px);transform:translateY(2cqmin)'),(9.35,V),(11.2,V),(11.7,'opacity:0;filter:blur(14px);transform:none')])
anim('.ejf-pill', [(0,'opacity:0;transform:scale(.9)'),(9.1,'opacity:0;transform:scale(.9)'),(9.6,V),(11.2,V),(11.7,'opacity:0;filter:blur(12px);transform:scale(.96)')])
for i in range(6):
    t = 9.8 + i*.12
    anim(f'.ejf-ty b:nth-child({i+1})', [(0,H),(t,H),(t+.01,'opacity:1'),(10.6,'opacity:1'),(10.75,H)])
anim('.ejf-caret', [(0,H),(9.6,H),(9.65,'opacity:1'),(10.6,'opacity:1'),(10.7,H)])
anim('.ejf-res', [(0,'opacity:0;transform:translateY(1cqmin)'),(10.7,'opacity:0;transform:translateY(1cqmin)'),(11.0,V)])
anim('.ejf-clouds', [(0,'opacity:0;transform:translateY(22cqmin)'),(11.4,'opacity:0;transform:translateY(22cqmin)'),(12.7,V)])
anim('.ejf-end h2', [(0,'opacity:0;filter:blur(12px);transform:scale(1.04)'),(11.8,'opacity:0;filter:blur(12px);transform:scale(1.04)'),(12.4,V)])
anim('.ejf-cta', [(0,'opacity:0;transform:translateY(2cqmin)'),(12.3,'opacity:0;transform:translateY(2cqmin)'),(12.85,V)])
css = '\n'.join(rules)
import re, sys
p = 'public/site.css'; s = open(p).read()
a, b = '/* film:start */', '/* film:end */'
block = a + '\n' + css + '\n' + b
s = re.sub(re.escape(a) + r'[\s\S]*?' + re.escape(b), lambda m: block, s) if a in s else s + '\n' + block + '\n'
open(p, 'w').write(s)
print('film keyframes:', n[0])
