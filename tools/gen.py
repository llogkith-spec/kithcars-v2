import sys, re, os, importlib
sys.path.insert(0,'.')
import build as B
mod = importlib.import_module(sys.argv[1])
head, tail = B.load_shell()
for p in mod.PAGES:
    out = B.ROOT + p['slug'] + '.html'
    html = B.build(p, head, tail)
    open(out,'w',encoding='utf-8').write(html)
    body = re.sub(r'\s+',' ', re.sub(r'<[^>]+>',' ', html[html.find('<main>'):html.find('</main>')]))
    print('%-46s %5d words' % (p['slug']+'.html', len(body.split())))
