#!/usr/bin/env python3
"""Build new bodywork / accident-management guide pages.

The site already answers 84 families' worth of questions, so a new page only earns its place
by answering something genuinely not on there. The shell - head, nav, footer, business
schema - is lifted from an existing guide so the new pages are structurally identical to the
rest of the site; everything between <main> and </main>, plus the title, description,
breadcrumb, Article and FAQ schema, is written per page.

No town variants. These are questions, not services: nineteen copies of "will rust fail my
MOT" differing only in a place name is exactly the thin, templated content that gets a site
discounted, and it is the opposite of what Logan asked for when he said make each page unique.
The SERVICE pages carry the towns; the guides stay national and link to the service pages.
"""
import json
import os
import re
import sys

ROOT = '/home/claude/repo/kithcars-v2/'
SHELL_FROM = 'who-pays-my-excess.html'
SITE = 'https://www.kithcars.com'
TODAY = '2026-11-26'


def load_shell():
    h = open(ROOT + SHELL_FROM, encoding='utf-8').read()
    i, j = h.find('<main>'), h.find('</main>') + len('</main>')
    return h[:i], h[j:]


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def build(p, head, tail):
    url = f'{SITE}/{p["slug"]}'

    # --- head: swap every page-identifying string ------------------------------------------
    h = head
    h = re.sub(r'<title>.*?</title>', '<title>' + esc(p['title']) + '</title>', h, count=1, flags=re.S)
    h = re.sub(r'(<meta name="description" content=")[^"]*(")',
               lambda m: m.group(1) + esc(p['desc']) + m.group(2), h, count=1)
    h = re.sub(r'(<link rel="canonical" href=")[^"]*(")',
               lambda m: m.group(1) + url + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:title" content=")[^"]*(")',
               lambda m: m.group(1) + esc(p['h1']) + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
               lambda m: m.group(1) + esc(p['desc']) + m.group(2), h, count=1)
    h = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
               lambda m: m.group(1) + url + m.group(2), h, count=1)

    # --- schema: keep the business node, replace the page nodes ----------------------------
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)
    graph = json.loads(m.group(1))['@graph']
    keep = [n for n in graph if n.get('@type') in ('AutoRepair', 'Service')]

    keep.append({
        '@type': 'Article', '@id': url + '#article',
        'headline': p['h1'], 'description': p['desc'],
        'mainEntityOfPage': {'@type': 'WebPage', '@id': url},
        'datePublished': TODAY, 'dateModified': TODAY,
        'author': {'@id': SITE + '/#business'},
        'publisher': {'@id': SITE + '/#business'},
    })
    if p.get('faq'):
        keep.append({
            '@type': 'FAQPage', '@id': url + '#faq',
            'mainEntity': [{'@type': 'Question', 'name': q,
                            'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                           for q, a in p['faq']],
        })
    keep.append({
        '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': p['parent_name'],
             'item': f'{SITE}/{p["parent"]}'},
            {'@type': 'ListItem', 'position': 3, 'name': p['h1'], 'item': url},
        ],
    })
    h = (h[:m.start()] + '<script type="application/ld+json">'
         + json.dumps({'@context': 'https://schema.org', '@graph': keep}, ensure_ascii=False)
         + '</script>' + h[m.end():])

    # --- main --------------------------------------------------------------------------------
    body = ['<main>']
    body.append(
        '<section class="page-hero" id="quote-top"><div class="container page-hero-grid"><div>'
        '<nav class="kx-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>&rsaquo;</span>'
        f'<a href="/{p["parent"]}">{p["parent_name"]}</a><span>&rsaquo;</span>'
        f'<span aria-current="page">{p["h1"]}</span></nav>'
        f'<span class="section-label">{p["label"]}</span>'
        f'<h1>{p["h1"]}</h1>'
        f'<p class="lead">{p["lead"]}</p>'
        '<div class="page-hero-actions" style="margin-top:2rem">'
        '<a class="btn btn-primary" href="#get-a-quote">Get my price</a>'
        '<a class="btn btn-outline" href="tel:02046299469">Call 020 4629 9469</a></div>'
        '<ul class="kx-trust"><li>Hackbridge SM6 7HN</li><li>Mon&ndash;Fri 8am&ndash;8pm &middot; Sat 8am&ndash;5pm</li>'
        '<li>12-month workmanship warranty on bodywork</li></ul>'
        '</div></div></section>'
    )
    for n, sec in enumerate(p['sections']):
        cls = 'section section-alt' if n % 2 == 0 else 'section'
        body.append(f'<section class="{cls}"><div class="container kx-prose">'
                    f'<h2>{sec["h2"]}</h2>{sec["html"]}</div></section>')

    if p.get('faq'):
        rows = ''.join(
            f'<details class="kx-faq"><summary><h3>{q}</h3></summary><p>{a}</p></details>'
            for q, a in p['faq'])
        body.append('<section class="section"><div class="container kx-prose">'
                    '<h2>Questions we actually get asked</h2>'
                    f'<div class="kx-faqs">{rows}</div></div></section>')

    body.append(
        '<section class="section section-alt"><div class="container kx-prose">'
        '<h2>Get it looked at</h2>'
        '<p>We are an independent bodyshop in Hackbridge, five minutes from Wallington and Carshalton '
        'and twenty from Croydon. Send a photo and we will give you a figure for your panel, in writing, '
        'before anything is touched. No deposit, and you pay on collection.</p>'
        '<p><a class="btn btn-primary" href="/#quote">Get my price</a> '
        '<a class="btn btn-outline" href="https://wa.me/447923688259" rel="noopener">Send a photo on WhatsApp</a></p>'
        f'{p.get("related","")}'
        '</div></section>')
    body.append('</main>')

    return h + ''.join(body) + tail


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from content import PAGES
    head, tail = load_shell()
    for p in PAGES:
        out = ROOT + p['slug'] + '.html'
        if os.path.exists(out):
            print('SKIP (exists)', p['slug']); continue
        html = build(p, head, tail)
        open(out, 'w', encoding='utf-8').write(html)
        words = len(re.sub(r'<[^>]+>', ' ', html[html.find('<main>'):html.find('</main>')]).split())
        print('%-46s %6d bytes  ~%d words of body' % (p['slug'] + '.html', len(html), words))


if __name__ == '__main__':
    main()
