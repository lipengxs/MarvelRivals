"""Combine a verified full-site snapshot with a checked release overlay.

Usage: python3 scripts/package-upload.py BASELINE_ROOT RELEASE_STAGE OUTPUT
BASELINE_ROOT contains site/ and upload-report.json. RELEASE_STAGE contains
overlay/ and manifest.json. OUTPUT must be new; existing packages are preserved.
"""
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote
import hashlib
import json
import re
import shutil
import sys
import zipfile

if len(sys.argv) != 4:
    raise SystemExit('Usage: python3 scripts/package-upload.py BASELINE_ROOT RELEASE_STAGE OUTPUT')
baseline, release, output = map(lambda value: Path(value).resolve(), sys.argv[1:])
assert not output.exists(), 'Choose a new output directory.'
report = json.loads((baseline / 'upload-report.json').read_text())
manifest = json.loads((release / 'manifest.json').read_text())
assert manifest.get('includePlanning'), 'Use a checked --planning release.'
sha = lambda data: hashlib.sha256(data).hexdigest()
for item in report['files']:
    assert sha((baseline / 'site' / item['file']).read_bytes()) == item['sha256'], item['file']
for item in manifest['files']:
    assert sha((release / 'overlay' / item['file']).read_bytes()) == item['sha256'], item['file']

site = output / 'site'
shutil.copytree(baseline / 'site', site)
for item in manifest['files']:
    destination = site / item['file']
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(release / 'overlay' / item['file'], destination)

# Keep the already assigned, unpublished daily calendar and stable share IDs.
calendar = baseline / 'site/static/last-slot/schedule.json'
shutil.copy2(calendar, site / 'static/last-slot/schedule.json')
schedule = json.loads(calendar.read_text())
puzzles = json.loads((site / 'static/last-slot/puzzles-v1.json').read_text())
ids = {puzzle['id'] for puzzle in puzzles}
assert set(schedule['dates'].values()) <= ids

# The snapshot already uses pixel-identical WebP images. Fix any PNG references
# reintroduced by the public HTML in the overlay; old image redirects stay intact.
for file in site.rglob('*'):
    if file.suffix in {'.html', '.js', '.mjs', '.json', '.css', '.xml'}:
        text = file.read_text()
        for change in report['lossless_images']:
            text = text.replace(change['from'], change['to'])
        file.write_text(text)

files = sorted(file for file in site.rglob('*') if file.is_file())
names = {file.relative_to(site).as_posix() for file in files}
assert len(files) < 1000, 'Too many files for the direct-upload ZIP workflow.'
assert {item['file'] for item in report['files']} <= names, 'A baseline file was lost.'
for name in names:
    parts = Path(name).parts
    assert not any(part.startswith('.') or part == '__MACOSX' for part in parts), name
    assert parts[0] not in {'node_modules', 'artifacts', 'docs', 'tests', 'scripts'}, name
    assert not name.endswith('.zip'), name
    assert (site / name).stat().st_size < 25 * 1024**2, name

def routes(xml):
    return re.findall(r'<loc>([^<]+)</loc>', xml)

def exists(route):
    name = unquote(urlparse(route).path).lstrip('/')
    return any(candidate in names for candidate in [name, name + '.html', name.rstrip('/') + '/index.html' if name else 'index.html'])

before = routes((baseline / 'site/sitemap.xml').read_text())
after = routes((site / 'sitemap.xml').read_text())
assert set(before) <= set(after)
assert len(after) == len(set(after))
for route in after:
    assert exists(route), route
for file in files:
    if file.suffix != '.html':
        continue
    for href in re.findall(r'''\b(?:href|src)=["']([^"']+)["']''', file.read_text()):
        if not href or '${' in href:
            continue
        url = urljoin('https://marvelrivals.net/' + file.relative_to(site).as_posix(), href)
        if urlparse(url).netloc == 'marvelrivals.net':
            assert exists(url), f'{file.relative_to(site)}: {href}'

archive = output / (output.name + '.zip')
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zipped:
    for file in files:
        zipped.write(file, file.relative_to(site).as_posix())
assert archive.stat().st_size < 25 * 1024**2, 'ZIP exceeds the upload limit.'
with zipfile.ZipFile(archive) as zipped:
    assert zipped.testzip() is None
    assert 'index.html' in zipped.namelist()
    assert len(zipped.namelist()) == len(files)

result = {
    'archive': str(archive), 'bytes': archive.stat().st_size,
    'MiB': archive.stat().st_size / 1024**2, 'file_count': len(files),
    'preserved_baseline_files': len(report['files']), 'baseline_sitemap_routes': len(before),
    'sitemap_routes': len(after), 'schedule_start': min(schedule['dates']),
    'schedule_end': max(schedule['dates']), 'lossless_images': report['lossless_images'],
    'files': [{'file': file.relative_to(site).as_posix(), 'bytes': file.stat().st_size,
               'sha256': sha(file.read_bytes())} for file in files]
}
(output / 'upload-report.json').write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
(output / 'README.txt').write_text(
    'Complete direct-upload site: site/ or the ZIP in this folder.\n'
    'Do not upload reports, Git data, source checkout, or this entire output directory.\n'
    'All prior baseline files and sitemap URLs are retained. Planning pages were added.\n'
    'The existing daily calendar was preserved. No production deployment was performed.\n')
print(json.dumps({key: value for key, value in result.items() if key not in {'files', 'lossless_images'}}, indent=2))
