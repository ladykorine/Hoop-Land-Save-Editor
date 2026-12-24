"""Local Steam library discovery and optional in-memory geography for source installs."""
import json
import os
from pathlib import Path
import re


def steamapps(roots=None):
    home=Path.home()
    if roots is None and os.name == 'nt':
        from win_support import steam_roots
        roots=list(dict.fromkeys(steam_roots()))
    if roots is None:
        roots=[home/'.local/share/Steam', home/'.steam/steam',
           home/'.var/app/com.valvesoftware.Steam/.local/share/Steam']
    for root in roots:
        try:
            libraries=(root/'steamapps/libraryfolders.vdf').read_text(encoding='utf-8')
        except (OSError,UnicodeError):
            libraries=''
        paths=re.findall(r'"path"\s+"([^"]+)"',libraries)
        for location in [root,*(Path(x.replace('\\\\','\\')) for x in paths)]:
            apps=location/'steamapps'
            if (apps/'common/Hoop Land/Hoop Land_Data/data.unity3d').is_file():
                return apps
    return roots[0]/'steamapps'


def game_places(game):
    """Read only the local name database's cities and country identifiers."""
    from artwork import INDEX, bundle_slice
    manifest=json.loads(INDEX.read_text())
    start,size=manifest['locations']
    countries=json.loads(bundle_slice(game,manifest,start,start+size))['countries']
    names={}
    cities={}
    for country in countries:
        code=country['id']
        names[code]=country['name']
        rows=[(v,'') for v in country['cities']]
        rows.extend((v,s['shortName']) for s in country['states'] for v in s['cities'])
        rows.sort(key=lambda pair:-pair[0]['population'])
        cities[code]=[[v['name']+(', '+state if state else ''),v['location']['x'],v['location']['y']]
                      for v,state in rows]
    other={}
    aliases={'England':'UK','GB':'UK','Ivory Coast':'CI','Cape Verde':'CV','DR Congo':'CD'}
    try:
        iso=json.loads(Path('/usr/share/iso-codes/json/iso_3166-1.json').read_bytes())['3166-1']
    except (OSError,ValueError,KeyError):
        iso=[]
    for row in iso:
        code=row['alpha_2']
        if code=='GB':code='UK'
        aliases[row['alpha_3']]=code
        if code not in names:other[code]=row.get('common_name',row['name'])
    if iso:
        other.update(CD='DR Congo',MD='Moldova',FM='Micronesia',TZ='Tanzania',KP='North Korea',BO='Bolivia')
    return dict(game=names,other=other,aliases=aliases),cities
