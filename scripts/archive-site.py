"""Validate and ZIP an already built complete site, with index.html at ZIP root.

Usage: python3 scripts/archive-site.py BUILD_ROOT [ARCHIVE_NAME.zip]
The build root must contain site/ and the build's upload-report.json.
"""
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote
from html.parser import HTMLParser
import hashlib
import json
import re
import sys
import zipfile

if len(sys.argv) not in (2, 3):
    raise SystemExit(__doc__)
root = Path(sys.argv[1]).resolve()
site = root / 'site'
report = json.loads((root / 'upload-report.json').read_text())
archive_name = sys.argv[2] if len(sys.argv) == 3 else root.name + '.zip'
assert Path(archive_name).name == archive_name and archive_name.endswith('.zip')
archive = root / archive_name
assert not archive.exists(), 'Choose a new archive name; existing ZIPs are preserved.'
files = sorted(file for file in site.rglob('*') if file.is_file())
names = {file.relative_to(site).as_posix() for file in files}
assert names == {entry['file'] for entry in report['files']}, 'Manifest differs from files.'
sha = lambda data: hashlib.sha256(data).hexdigest()
for entry in report['files']:
    data = (site / entry['file']).read_bytes()
    assert len(data) == entry['bytes'] and sha(data) == entry['sha256'], entry['file']
for name in names:
    parts = Path(name).parts
    assert not any(part.startswith('.') or part == '__MACOSX' for part in parts), name
    assert parts[0] not in {'node_modules', 'artifacts', 'docs', 'tests', 'scripts'}, name
    assert not name.endswith('.zip'), name
    assert (site / name).stat().st_size < 25 * 1024**2, name
assert len(names) < 1000

def exists(url):
    name = unquote(urlparse(url).path).lstrip('/')
    return any(candidate in names for candidate in [name, name + '.html', name.rstrip('/') + '/index.html' if name else 'index.html'])

gallery = '/heroes' if 'https://marvelrivals.net/heroes</loc>' in (site / 'sitemap.xml').read_text() else '/heroes/'
website_menu = [(gallery, 'Heroes'), ('/guides/heroes-guides', 'Guides'),
                ('/team-composer', 'Teams'), ('/guides/rivals-tracker', 'Tracker'),
                ('/play/', 'Games'), ('/download', 'Download')]
game_menu = [('/play/', 'All Games'), ('/play/last-slot/', 'Last Slot'),
             ('/play/hero-signal/', 'Hero Signal'), ('/play/rescue-relay/', 'Rescue Relay'),
             ('/play/last-pick/', 'Last Pick')]

class Shell(HTMLParser):
    def __init__(self):
        super().__init__()
        self.headers = self.footers = 0
        self.in_header = False
        self.links = []
        self.css = []
        self.label = None
        self.active = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'header':
            self.headers += 1
            self.in_header = True
            assert attrs.get('data-site-shell') == 'v1'
        if tag == 'footer':
            self.footers += 1
            assert attrs.get('data-site-shell') == 'v1'
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.css.append(attrs.get('href'))
        if self.in_header and tag == 'a' and attrs.get('class') != 'site-brand':
            self.links.append([attrs.get('href'), ''])
            self.label = self.links[-1]
            self.active += int(attrs.get('aria-current') == 'page')

    def handle_endtag(self, tag):
        if tag == 'header':
            self.in_header = False
        if tag == 'a':
            self.label = None

    def handle_data(self, text):
        if self.label is not None:
            self.label[1] += text

xml = (site / 'sitemap.xml').read_text()
routes = re.findall(r'<loc>([^<]+)</loc>', xml)
assert len(routes) == len(set(routes)) == report['sitemapRoutes']
for route in routes:
    assert exists(route), route
pages = 0
for file in files:
    name = file.relative_to(site).as_posix()
    if file.suffix == '.html':
        text = file.read_text()
        for href in re.findall(r'''\b(?:href|src)=["']([^"']+)["']''', text):
            if not href or '${' in href:
                continue
            url = urljoin('https://marvelrivals.net/' + name, href)
            if urlparse(url).netloc == 'marvelrivals.net':
                assert exists(url), f'{name}: {href}'
        if name.startswith(('static/', 'cdn-cgi/', 'yandex_')):
            continue
        shell = Shell()
        shell.feed(text)
        assert shell.headers == shell.footers == 1, name
        assert shell.css[-1] == '/static/site-shell.css?v=1', name
        assert shell.css.count('/static/site-shell.css?v=1') == 1, name
        expected = game_menu if name.startswith('play/') else website_menu
        assert [tuple(link) for link in shell.links] == expected, name
        assert shell.active <= 1, name
        pages += 1
    if name.startswith(('static/arcade/', 'static/last-slot/')) and file.suffix == '.mjs':
        for dependency in re.findall(r'''from\s+['"]([^'"]+)['"]''', file.read_text()):
            assert (file.parent / dependency).resolve().is_file(), f'{name}: {dependency}'

baseline = Path(report['baseline']) / 'site'
before_names = {file.relative_to(baseline).as_posix() for file in baseline.rglob('*') if file.is_file()}
assert before_names <= names, 'An original file is missing.'
for name in report.get('adsterraPages', []):
    text = (site / name).read_text()
    assert text.count('data-ad-provider="adsterra"') == 1, name
    assert text.count('src="/static/tracker-ad.html"') == 1, name
    assert 'href="/static/site-ad.css?v=1"' in text, name
for name in ['static/last-slot/schedule.json', 'static/last-slot/puzzles-v1.json',
             'static/last-slot/rules-v1.mjs', '_redirects']:
    assert (site / name).read_bytes() == (baseline / name).read_bytes(), name
schedule = json.loads((site / 'static/last-slot/schedule.json').read_text())
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zipped:
    for file in files:
        zipped.write(file, file.relative_to(site).as_posix())
assert archive.stat().st_size < 25 * 1024**2, 'Archive exceeds the upload limit.'
with zipfile.ZipFile(archive) as zipped:
    assert zipped.testzip() is None
    assert set(zipped.namelist()) == names and 'index.html' in zipped.namelist()
result = dict(archive=str(archive), MiB=round(archive.stat().st_size / 1024**2, 2),
              bytes=archive.stat().st_size, sha256=sha(archive.read_bytes()),
              files=len(files), preserved_baseline_files=len(before_names),
              unified_pages=pages, sitemap_routes=len(routes),
              last_slot_calendar=[min(schedule['dates']), max(schedule['dates'])],
              added_adsterra_pages=len(report.get('adsterraPages', [])))
(root / 'archive-report.json').write_text(json.dumps(result, indent=2) + '\n')
(root / 'README.txt').write_text(
    'Upload the ZIP, or the contents of site/, to your existing static hosting.\n'
    'The ZIP has index.html at its root. Do not upload this entire output folder.\n'
    'All baseline files, hero pages, planning pages and Last Slot calendar are retained.\n'
    'See upload-report.json for the file list and archive-report.json for checks.\n'
    'No production deployment was performed. Keep the previous ZIP for rollback.\n')
print(json.dumps(result, indent=2))
