"""Restore the flat Wallride source archive without overwriting local changes."""
import sys
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parent
with ZipFile(sys.argv[1]) as archive:
    entries = [e for e in archive.infolist() if not e.is_dir()]
    names = {e.filename for e in entries}
    required = {'game.js','build.cjs','prepare.cjs','package.json','package-lock.json',
                'index.html','details.js','combat-test.cjs','roster-test.cjs',
                'test.cjs','kiri.glb','city.webp','poster.webp','ROSTER.md'}
    required.update(n+'-face.webp' for n in ('kiri','bo','juno','vale'))
    if required - names:
        sys.exit('Missing files: '+', '.join(sorted(required - names)))
    if len(names)!=len(entries) or sum(e.file_size for e in entries)>150_000_000:
        sys.exit('Unexpected archive size or duplicate entries')
    for name in names:
        if Path(name).name!=name or name.startswith('.') or chr(92) in name or (root/name).exists() or (root/name).is_symlink():
            sys.exit('Unsafe or existing path: '+name)
    game = archive.read('game.js')
    if not all(marker in game for marker in (b'BOOMERANG', b'gearTick', b'useGear')):
        sys.exit('Expected the weapon pickup build')
    if archive.testzip() is not None:
        sys.exit('Corrupt ZIP')
    for name in sorted(names):
        with (root/name).open('xb') as out:
            out.write(archive.read(name))
    print('Restored',len(names),'files')
