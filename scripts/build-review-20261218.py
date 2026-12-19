"""Build the December review on the audited production snapshot. No network writes."""
import hashlib, os, json, re, shutil, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

root = Path(__file__).resolve().parents[1]
base = Path(os.environ.get('REVIEW_BASE', root / 'artifacts/MarvelRivals-unified-arcade-final-2026-12-06'))
content = root / 'content/review-2026-12-18'
out = Path(sys.argv[1]).resolve()
site = out / 'site'
origin = 'https://marvelrivals.net'
sha = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()
manifest = base / 'upload-report.json'
# Freeze the input file list as well as checking each file before packaging.
reference = root / 'artifacts/MarvelRivals-unified-arcade-final-2026-12-06/upload-report.json'
assert sha(reference) == 'c6ea1e2a7ef797c50961028ee5c919e65e4e0074b94ef3b56f0a1dba9c1d72ce'
def input_files(path):
    return sorted(json.loads(path.read_text())['files'], key=lambda item: item['file'])
assert input_files(manifest) == input_files(reference)
notes = json.loads((content/'hero-notes.json').read_text())
report = json.loads(manifest.read_text())
out.mkdir(parents=True, exist_ok=False)
for item in report['files']:
    src = base / 'site' / item['file']
    assert sha(src) == item['sha256'], src
    dest = site / item['file']
    dest.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(src, dest)
xml = (site / 'sitemap.xml').read_text()
routes = [u.removeprefix(origin) for u in re.findall(r'<loc>([^<]+)</loc>', xml)]
assert len(set(routes)) == 78 and '/heroes/' in routes and '/heroes' not in routes
def file(route):
    return site / (route[1:] + ('index.html' if route.endswith('/') else '.html'))

def meta(h, title, desc):
    h = re.sub(r'<title>.*?</title>', '<title>'+title+'</title>', h)
    for name, value in [('title',title),('description',desc)]:
        h = re.sub(r'(<meta (?:name|property)="(?:twitter:|og:)?'+name+r'" content=")[^"]*"', lambda m:m[1]+value+'"', h)
    return h

def brief(h):
    return h.replace('<link rel="stylesheet" href="/static/site-shell.css', '<link rel="stylesheet" href="/static/brief-1218.css">\n<link rel="stylesheet" href="/static/site-shell.css')

def hero_note(h, slug):
    note = notes[slug]
    patch = note["source"] == "balance"
    source = "balancepost/20261208/41667_1322307" if patch else note["source"]
    label = "Season 11.5 balance notes" if patch else "Official ability profile"
    title = note["title"]
    desc = note['heading'] + " Check the ability details, positioning decisions and match review tips for " + slug.replace('-', ' ').title() + "."
    h = meta(brief(h), title, desc)
    if slug == 'black-cat':
        for name in ["CHERNOBOG'S CRYSTAL", "MENTO-FISH"]:
            start = h.index('<h3>'+name+'</h3>')
            end = h.index('</article>', start)
            card = h[start:end]
            assert 'Fortune Consumption</dt><dd>300' in card
            card = card.replace('Fortune Consumption</dt><dd>300','Fortune Consumption</dt><dd>200')
            card = card.replace('Slow Ratio</dt><dd>35%', 'Area Damage</dt><dd>20/s')
            h = h[:start]+card+h[end:]
        h = h.replace('Create a hypnosis field. Inflicts Slow, disables movement abilities, and Groundsall enemies caught within',
                      'Create a field that deals 20 damage per second to enemies inside. The area slow was removed in Season 11.5.')
        h = h.replace('Conjure an orb of mystical Faltine Flame to Revealand mark all nearby enemies',
                      'Locked targets take 15 damage per second. Their reveal persists for three seconds after lock ends.')
    elif slug == 'winter-soldier':
        h = h.replace('Roterstern reloads automatically while the bionic arm is in action, granting Bonus Health to the Winter Soldier',
                      'Arm abilities reload Roterstern and grant Bonus Health, capped at 100 in Season 11.5.')
    note_html = f"""<section class="mr-brief">
<p class="mr-date">MATCH REVIEW · DECEMBER 19, 2026</p>
<h2>{note['heading']}</h2>
<p>{note['body']}</p><p>{note['review']}</p>
<p><a href="/guides/marvel-rivals-match-history#review" data-analytics-event="tracker_guide_click">Review a match</a> ·
<a href="https://www.marvelrivals.com/{source}.html" data-analytics-event="patch_source_click" data-provider="{slug}_reference">{label} ↗</a></p>
<p>The detailed tables below use the June 2026 archive, except where this guide cites a later change. Check the current client before relying on individual values.</p>
</section>"""
    assert '<section class="content-band">' in h
    return h.replace('<section class="content-band">', note_html+'<section class="content-band">', 1)

def edit(p,h):
    if p=='/':
        h=meta(brief(h),'Marvel Rivals Guides: Heroes, Teams &amp; Player Stats',
               'Find a player by UID, check missing matches, compare hero roles and plan a six-player team. Independent Marvel Rivals guides with links to official updates.')
        h=h.replace('Marvel Rivals Heroes, Team Guides &amp; Tracker Resources','Marvel Rivals hero and team guides')
        h=h.replace('Your next match starts with a good question.', 'Find player stats and match history')
        h=h.replace("solve today's three-turn rescue", "try a three-turn rescue puzzle")
        h=h.replace('>Heroes</span>', '>Profiles</span>').replace('>Updated</span>', '>Edition</span>')
        h=h.replace('Play Last Slot →</a>', 'Play Last Slot →</a><a href="/news#december" data-analytics-event="event_guide_click">December event dates →</a>')
        h=re.sub(r'<h2>Latest News</h2>.*?</section>', '''<h2>December 2026 events</h2>
                    <div class="news-grid"><article class="news-card">
                    <img loading="lazy" src="static/heroes/official/cyclops.png" alt="Cyclops">
                    <div class="news-content"><span class="date">December 17 patch</span>
                    <h3>Which Doomsday deadline matters?</h3>
                    <p>Path to Doomsday ends January 14. Missions for the free Nightcrawler costume run until January 28, 2027. Both close at 09:00 UTC.</p>
                    <a class="read-more" href="/news#december" data-analytics-event="event_guide_click">Check the reward calendar →</a>
                    </div></article></div></div></section>''',h,flags=re.S)
    elif p=='/news':
        h=meta(brief(h),'Marvel Rivals News: Doomsday Rewards, Twitch Drops &amp; Season 11.5',
               'Check the December 2026 Marvel Rivals event dates, free Nightcrawler costume missions, Thor Twitch Drops and revised Season 11 championship schedule.')
        h=re.sub(r'<section class="hero">.*?</section>',lambda m:(content/'news.html').read_text(),h,flags=re.S)
        h=h.replace('<div class="news-grid" id="officialNewsGrid">','<h2>Hero profile archive · through June 2026</h2><div class="news-grid" id="officialNewsGrid">')
    elif p=='/guides/heroes-guides':
        h=meta(brief(h),'Marvel Rivals Guides: Beginner Heroes, Teams &amp; Match History',
               'Choose your first hero, check team roles, look up player stats and troubleshoot missing matches with independent Marvel Rivals guides.')
        h=h[:h.index('<!-- Meta Tier List -->')]+(content/'guides.html').read_text()+h[h.index('<!-- Best Heroes for New Players -->'):]
        h=h.replace('Select the best server for minimal lag in Marvel Rivals','Earlier server list. Check current availability and latency in your game client.')
        h=h.replace('<section class="guides-section">','<main class="guides-section">').replace('</section>','</main>')
    elif p=='/heroes/':
        h=meta(brief(h),'Marvel Rivals Characters: 51 Hero Guides by Role',
               'Filter 51 archived Marvel Rivals character guides by role. View abilities, see which profiles are covered and follow the official roster for additions.')
        h=h.replace('>Heroes Gallery</h1>','>Marvel Rivals characters by role</h1>').replace('>Total Heroes<','>Profiles<')
        h=h.replace('Browse the expanded Marvel Rivals roster, compare roles, and open each official hero profile for deeper ability details.',
          'This June 2026 collection covers 51 heroes. Multi-role heroes count in each role. Looking for Dracula or The Hood (Vanguard), Jubilee or Nightcrawler (Strategist), or Gorr the God Butcher (Duelist)? These five are outside this archive. See the <a href="/news#season-115">Season 11.5 notes</a> or the <a href="https://www.marvelrivals.com/heroes/">official roster</a>.')
        data=(site/'static/heroes-official-data.js').read_text()
        heroes=json.JSONDecoder().raw_decode(data[data.index('['):])[0]
        for role in ['total','VANGUARD','DUELIST','STRATEGIST']:
            n=sum(role=='total' or role in (hero.get('roleTags') or [hero['careerIconName']]) for hero in heroes)
            h=h.replace('data-stat="'+role+'">0<',f'data-stat="{role}">{n}<')
    elif p=='/season/':
        h=h.replace('this hub does not identify the latest live season or balance patch.', 'See the <a href="/news#season-115">December 11 Season 11.5 changes</a> before comparing games across patches.')
    elif p=='/guides/rivals-tracker':
        h=h.replace('>Check hero stats →','>Find hero data →').replace('Read hero stats in the right context</h2>', '''Where to find Marvel Rivals hero data</h2>
<p>For pick rates and win rates across players, open the <a href="https://www.marvelrivals.com/heroes_data/" data-analytics-event="hero_data_open" data-provider="official_hot_list">official Hero Hot List</a>. For your own results, <a href="/guides/marvel-rivals-player-stats#find-uid" data-analytics-event="tracker_guide_click">find your UID</a> and check the hero tab on your profile. Your last ten matches can look very different from the overall player pool.</p>''')
    elif p=='/guides/marvel-rivals-match-history':
        h=re.sub('<p class="answer">.*?</p>', '''<p class="answer">Open your Career record in the game first. On Tracker.gg, search by UID, confirm the profile and open Matches. If you see a privacy notice, check <a href="#missing">what the message means</a> before trying another tool.</p>''',h)
        h=h.replace('<dl class="troubleshooting">','''<dl class="troubleshooting">
<div><dt>A recent match is missing after a patch</dt><dd>Write down its date, mode and hero from the game client. Check those filters on the provider. For example, the <a href="/news#season-115">December 11 Season 11.5 update</a> falls inside Season 11. If the tool only offers the full season, compare individual dates. A limited event and a ranked game may appear in different queues.</dd></div>''')
    elif p=='/heroes/captain-america/':
        h=brief(h).replace('Flying Shield Damage: 45','Flying Shield Damage: 50').replace('Maximum Shield Value</dt><dd>350','Maximum Shield Value</dt><dd>300').replace('Delayed Recovery After Release</dt><dd>4s','Delayed Recovery After Release</dt><dd>2s')
        h=h.replace('Slam down from the sky onto the targeted area, Launching Up enemies','Slam down onto the targeted area. Super-Soldier Slam no longer launches enemies upward.')
        h=h.replace('<section class="content-band">','''<section class="mr-brief"><p class="mr-date">DEC 11, 2026 · SEASON 11.5</p>
<h2>When should you lower the shield?</h2>
<p>Living Legend now holds 300 shield value, down from 350. Recovery begins after 2 seconds instead of 4. Break line of sight behind cover before lowering the shield. In your <a href="/guides/marvel-rivals-match-history" data-analytics-event="tracker_guide_click">next match review</a>, check whether the shield had time to begin refilling before you re-entered.</p>
<p>Sentinel Strike throws now deal 50 damage, up from 45. Super-Soldier Slam lost its launch effect. With Thor, Lightning Shield throws also deal 50 and gain homing. <a href="https://www.marvelrivals.com/balancepost/20261208/41667_1322307.html" data-analytics-event="patch_source_click" data-provider="balance_115">Read the balance post ↗</a></p>
<p>Only those changes have been checked against this patch. Other abilities and team-ups below come from the June 2026 archive.</p></section>
<section class="content-band">''',1)
        assert 'Flying Shield Damage: 45' not in h and 'dd>300</dd>' in h and 'dd>2s</dd>' in h
    elif p=='/play/last-slot/':
        h=h.replace('A Daily Marvel','A Marvel').replace('Daily Marvel','Marvel').replace('a free daily Marvel','a free Marvel').replace('A new rescue puzzle every day.','Choose a lesson or an archived rescue.').replace('THE DAILY RESCUE CHALLENGE','THE RESCUE CHALLENGE')
        h=h.replace('New daily challenges reset at 00:00 UTC.', 'The December schedule ends December 19, 2026 UTC. Lessons and past challenges remain playable.').replace('<section id="game"','<p class="deck"><a style="color:inherit" href="#challenge=learn-01&amp;v=1">Start lesson one</a> or choose an archived challenge below.</p><section id="game"')
    elif p=='/guides/marvel-rivals-player-stats':
        h=re.sub('<p class="answer">.*?</p>', '<p class="answer">Copy your UID from the game and use it on Tracker.gg. Confirm the profile, then choose the season and mode. If the results look wrong, <a href="#missing">check the platform and privacy message</a>.</p>', h)
        h=re.sub('<p>Copy the UID again,.*?</p>',lambda m:(content/'lookup.html').read_text(),h)
        assert 'Two players share' in h
    elif p.startswith('/heroes/') and p.strip('/').split('/')[-1] in notes:
        h=hero_note(h,p.split('/')[2])
    if p in ('/','/news'):
        h=h.replace('</head>','<script defer src="/static/event-calendar.js"></script></head>')
    if p=='/':
        h=h.replace('<section id="news" class="news">','<section id="news" class="news" data-ends="2027-01-28T09:00:00Z">')
        h=h.replace('<a href="/news#december" data-analytics-event="event_guide_click">December event dates', '<a href="/news#december" data-ends="2027-01-28T09:00:00Z" data-analytics-event="event_guide_click">December event dates')
        h=h.replace('Path to Doomsday ends January 14.', '<span data-ends="2027-01-14T09:00:00Z" data-past="Path to Doomsday ended January 14.">Path to Doomsday ends January 14.</span>')
        h=h.replace('Both close at 09:00 UTC.', 'The cutoff is 09:00 UTC.')
    if p=='/news':
        h=h.replace('For example, <a href="/heroes/captain-america/">', 'Compare <a href="/heroes/black-cat/">Black Cat’s treasure choices</a> before and after the patch. For example, <a href="/heroes/captain-america/">')
    if p=='/guides/heroes-guides':
        h=h.replace('For earlier examples,', 'Practice <a href="/heroes/wolverine/">Wolverine’s landing angle</a> or <a href="/heroes/thor/">Thor’s defensive knockback</a>. For earlier examples,')
    if p in ('/','/download'):
        h=re.sub(r'<a href="https://(store.steampowered.com|store.playstation.com|www.microsoft.com|store.epicgames.com)/',r'<a data-analytics-event="official_store_click" data-provider="\1" href="https://\1/',h)
        assert h.count('official_store_click')==4
    return h

shutil.copyfile(content/'brief.css',site/'static/brief-1218.css')
shared=site/'static/site-analytics.js'
shutil.copyfile(root/'static/site-analytics.js',shared)
shutil.copyfile(root/'static/event-calendar.js',site/'static/event-calendar.js')
missing=site/'404.html'
missing.write_text(missing.read_text().replace('</head>','<meta name="robots" content="noindex"><script src="/static/site-analytics.js"></script></head>').replace('href="/heroes/"','href="/heroes"'))
updated=[]
for p in routes:
    f=file(p)
    original=f.read_text()
    h=edit(p,original)
    if h!=original and p!='/download':
        updated.append(p)
        xml=re.sub('('+re.escape(f'<loc>{origin}{p}</loc>')+r'\s*<lastmod>)2026-12-06',r'\g<1>2026-12-19',xml)
        h=re.sub(r'("dateModified":\s*")2026-\d\d-\d\d"',r'\g<1>2026-12-19"',h)
    h=h.replace('href="/heroes/"','href="/heroes"').replace(origin+'/heroes/"',origin+'/heroes"').replace(origin+'/heroes/?search=',origin+'/heroes?search=')
    h=re.sub(r'<script async src="https://www.googletagmanager.com/gtag/js\?id=G-\w+"></script>\s*<script>[^<]*gtag\(\x27config\x27[^<]*</script>', '',h)
    if '/static/site-analytics.js' not in h:
        h=h.replace('</head>','<script src="/static/site-analytics.js"></script>\n</head>')
    assert h.count('/static/site-analytics.js')==1 and 'googletagmanager.com/gtag' not in h and "gtag('config'" not in h,p
    assert len(re.findall(r'<h1\b',h))==1,p
    assert h.count('highperformanceformat.com')==original.count('highperformanceformat.com') and h.count('tracker-ad.html')==original.count('tracker-ad.html')
    for data in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>',h,re.S):
        json.loads(data)
    f.write_text(h)
assert len(updated)==14,updated
assert xml.count('<lastmod>2026-12-19')==len(updated)
assert file('/heroes').read_bytes()==(base/'site/heroes/index.html').read_bytes()
shutil.copyfile(file('/heroes/'),file('/heroes'))
(site/'sitemap.xml').write_text(xml.replace(origin+'/heroes/</loc>',origin+'/heroes</loc>'))
report.update(baseline=str(base),site=str(site),builtAt=datetime.now(timezone.utc).isoformat(),
              contentChanges=updated,files=[dict(file=f.relative_to(site).as_posix(),bytes=f.stat().st_size,sha256=sha(f)) for f in sorted(site.rglob('*')) if f.is_file()])
(out/'upload-report.json').write_text(json.dumps(report,indent=2))
subprocess.run([sys.executable,str(root/'scripts/archive-site.py'),str(out),'marvelrivals-20261219.zip'],check=True)
