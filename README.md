# Wallride Riot

Three.js inline skating and melee arena combat prototype. The last playtest covered four skater selections, wallrides, rail grinds, bat sweeps and a returning boomerang.

## Source recovery

The handoff is incomplete until the game source and assets are restored. From a clean checkout, run the following with the trusted combat build archive.

```sh
python3 import-source.py /path/to/Wallride-Source.zip
npm ci
node build.cjs
```

Open Wallride-Riot-Demo.html in a desktop browser. See CLAUDE.md for tests and development priorities. The importer checks for the weapon update and refuses to overwrite existing files.
