"""Rebuild blog/feed.xml from the cards on blog/index.html.
Run daily by .github/workflows/feed.yml so each dated weekly build joins the feed on its day."""
import re, html, datetime, os
SITE = 'https://grainandkerf.com'
idx = open('blog/index.html', encoding='utf-8').read()
cards = re.findall(r'<a class="scard"([^>]*)href="(/blog/[^"]+/)"><img src="([^"]+)"[^>]*><div><span class="when">([^<]*)</span><b>([^<]*)</b><span>([^<]*)</span>', idx)
now = datetime.datetime.now(datetime.timezone.utc)
items = []
for attrs, href, img, when, title, desc in cards:
    m = re.search(r'data-at="([^"]+)"', attrs)
    if m:
        dt = datetime.datetime.fromisoformat(m.group(1).replace('Z', '+00:00'))
    elif when == 'Shop article':
        page = open(href.strip('/') + '/index.html', encoding='utf-8').read()
        a = re.search(r'"datePublished": "([^"]+)"', page)
        dt = datetime.datetime.fromisoformat(a.group(1)) if a else datetime.datetime(2026, 12, 24, 14, tzinfo=datetime.timezone.utc)
    else:
        dt = datetime.datetime.strptime(when, '%b %d, %Y').replace(hour=14, tzinfo=datetime.timezone.utc)
    if dt <= now:
        items.append((dt, href, img, html.unescape(title), html.unescape(desc)))
items.sort(reverse=True)
x = html.escape
f = lambda d: d.strftime('%a, %d %b %Y %H:%M:%S +0000')
out = ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Grain &amp; Kerf blog</title>'
       f'<link>{SITE}/blog/</link><atom:link href="{SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>'
       '<description>Woodworking how-tos and a new build every Friday, with free plans, cut lists and shopping lists.</description><language>en-us</language>'
       f'<lastBuildDate>{f(items[0][0]) if items else f(now)}</lastBuildDate>\n')
for dt, href, img, t, d in items:
    out += f'<item><title>{x(t)}</title><link>{SITE}{href}</link><guid>{SITE}{href}</guid><pubDate>{f(dt)}</pubDate><description>{x(d)}</description><enclosure url="{SITE}{img}" type="image/jpeg" length="0"/></item>\n'
out += '</channel></rss>\n'
old = open('blog/feed.xml', encoding='utf-8').read() if os.path.exists('blog/feed.xml') else ''
if old != out:
    open('blog/feed.xml', 'w', encoding='utf-8').write(out); print('feed updated:', len(items), 'items')
else:
    print('feed unchanged')
