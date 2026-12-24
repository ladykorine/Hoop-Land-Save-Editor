"""Read and patch only selected fields in Hoop Land season files."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import unicodedata
from agents import free_agent, next_player_id

from installation import steamapps, game_places

STEAM = steamapps()
GAME = STEAM / 'common/Hoop Land'
if os.name == 'nt':
    SAVES = Path.home()/'AppData/LocalLow/Koality Game/Hoop Land/Season Saves'
    DATA = Path(os.environ.get('LOCALAPPDATA') or Path.home()/'AppData/Local')/'HoopLandEditor'
else:
    SAVES = STEAM / 'compatdata/2453660/pfx/drive_c/users/steamuser/AppData/LocalLow/Koality Game/Hoop Land/Season Saves'
    DATA = Path(os.environ.get('XDG_DATA_HOME') or Path.home()/'.local/share') / 'HoopLandEditor'
POOLS = ['freeAgents', 'draftClass', 'retirees', 'hallOfFame']
COUNTRIES={'game':{},'other':{},'aliases':{}}
COUNTRY_CODES=set()
CITIES={}
CITY_LOOKUP={}
COUNTRY_LOOKUP={}

def load_places(game):
    # Existing desktop installs can use their own tables offline. Source
    # distributions obtain the data from the local installation at runtime.
    if CITIES:return
    here=Path(__file__).parent
    if (here/'cities.json').is_file() and (here/'countries.json').is_file():
        countries=json.loads((here/'countries.json').read_bytes())
        cities=json.loads((here/'cities.json').read_bytes())
    else:
        countries,cities=game_places(game)
    COUNTRIES.update(countries)
    COUNTRY_CODES.update(COUNTRIES['game'].keys() | COUNTRIES['other'].keys())
    CITIES.update(cities)
    CITY_LOOKUP.update({(x,y):(code,name) for code,rows in CITIES.items() for name,x,y in rows})
    COUNTRY_LOOKUP.update({name.upper():code for code,name in COUNTRIES['game'].items()})
    COUNTRY_LOOKUP.update({key.upper():code for key,code in COUNTRIES['aliases'].items()})

if Path(__file__).with_name('cities.json').is_file():load_places(GAME)

PROFILE = dict(fn=48, ln=48, tag=48, home=90, ctry='country', age=(15,80), ht=(60,96), wt=(100,500),
               num=(0,100), pos=(0,8), pot=(1,10), regressionAge=(18,80), yrs=(0,60),
               pri=(1,11), sec=(0,11))
PROGRESS = dict(condition=(0,100), morale=(0,100), relationship=(-100,100), restDay=bool,
                legacyPoints=(0,1000000), retiring=bool, watch=bool, protect=bool, following=bool)
CONTRACT = dict(sal=(0,10000),yrs=(0,10),nil=(0,10000),canExt=bool)
TEAM = dict(name=60,city=60,shortName=8,arenaName=90,prestigePoints=(0,10000))
OFFICE = dict(coins=(0,10000000),morale=(0,100),fans=(0,100),condition=(0,100))
CAREER = dict(coins=(0,10000000),fans=(0,1000000000),minutes=(0,10000))
OPTIONS = {k:bool for k in 'injuries regression ageAppearance hidePotential cpuTrading cpuRosterChanges cpuProgression generatedFreeAgents cpuTradeBlock autoTradeApproval overrideCPU dynamicPrestige'.split()}
OPTIONS['salaryCap']=(0,10000)
ATTRS = 'LAY DNK INS MID TPT FTS DRB PAS ORE DRE STL BLK STR SPD STM'.split()
SKILL_IDS = frozenset('BAL BUL CHE CLA CLE CLU CRA DIM DUN FOO HIG HOT LIM LOC MAG SNA SOF SPA SPO STE TEA TWO UNF VOL'.split())
SKILL_FIELDS = dict(xp=(0,100000),level=(0,3),equipped=bool)
KIT = 'headAcc headAcc2 headAccC headAcc2C L_Shoulder R_Shoulder L_Elbow R_Elbow L_Wrist R_Wrist L_Knee R_Knee L_Shin R_Shin sockC shoeC laceC soleC'.split()
SLOT = re.compile(r'Save Slot [0-9]+')
LEAGUE = re.compile(r'[A-Z0-9_]+_LEAGUE_SAVE_FILE')
BACKUP = re.compile(r'(\d{8}T\d{6}\.\d{6}Z)-([a-f0-9]{64})\.bak')
def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def game_running():
    if os.name == 'nt':
        import win_support
        return win_support.game_running()
    for p in Path('/proc').glob('[0-9]*/comm'):
        try:
            if p.read_text().strip().lower() == 'hoop land.exe':
                return True
        except (OSError, UnicodeError):
            pass
    return False

def take(obj, keys):
    return {k:obj[k] for k in keys if k in obj}

def lookup(d, path):
    for part in path:
        d = d[part]
    return d

def players(d):
    seen=set()
    for i,t in enumerate(d['teams']):
        for j,r in enumerate(t['roster']):
            seen.add(r.get('id'))
            yield ('teams',i,'roster',j),r
    for pool in POOLS:
        for j,r in enumerate(d.get(pool,[])):
            if isinstance(r,dict) and r.get('attributes'):
                seen.add(r.get('id'))
                yield (pool,j),r
    # Before college, the showcase roster can be the only playable record.
    # Regular all-star selections already have a primary row above.
    for i,t in enumerate(d.get('starTeams',[])):
        for j,r in enumerate(t.get('roster',[])):
            if not isinstance(r,dict) or not r.get('attributes'):continue
            player_id=r.get('id')
            if not player_id or player_id in seen:continue
            seen.add(player_id)
            yield ('starTeams',i,'roster',j),r

def parse(raw):
    d=json.loads(raw)
    if not isinstance(d,dict) or not isinstance(d.get('teams'),list) or not isinstance(d.get('season'),dict):
        raise ValueError('This file is not a supported Hoop Land season.')
    return d

def summary(d,folder=None):
    logo=""
    if folder is not None:
        from artwork import league_logo
        logo=league_logo(folder,d)
    s=d['season']
    rows=list(players(d))
    user=next((r for _,r in rows if r['id'] and r['id']==s.get('playerId')),None)
    return dict(logo=logo,name=d['leagueName'],short=d['shortName'],teams=len(d['teams']),count=len(rows),
                year=s.get('currentYear'), day=s.get('currentDay'), version=d['meta'].get('buildVersion'),
                career=(user['fn']+' '+user['ln']) if user else '', careerId=s.get('playerId'),
                playing=d.get('currentGame',{}).get('inProgress',False))

def map_place(r):
    loc=r.get('loc',{})
    return CITY_LOOKUP.get((loc.get('x'),loc.get('y')),('',''))

def country_id(value):
    key=value.strip().upper()
    return COUNTRY_LOOKUP.get(key,key)

def town_key(name):
    return ''.join(c for c in unicodedata.normalize('NFKD',name.casefold()) if c.isalnum())

def city_for(code,home,loc):
    """Prefer the typed town, then a valid local pin, then the largest city."""
    cities=CITIES[code]
    town=home.partition(',')[0]
    point=[loc['x'],loc['y']]
    if town.strip():
        key=town_key(town)
        matches=[row for row in cities if town_key(row[0].partition(',')[0])==key]
        if matches:
            for row in matches:
                if row[0].casefold()==home.strip().casefold():return row
            return next((row for row in matches if row[1:]==point),matches[0])
    return next((row for row in cities if row[1:]==point),cities[0])

def location_info(r):
    code=country_id(r.get('ctry',''))
    current,city=map_place(r)
    repair=''
    if code in CITIES and code!=current and 'loc' in r:
        repair=city_for(code,r.get('home',''),r['loc'])[0]
    return dict(country=current,city=city,repair=repair)

def player_view(path,r):
    player=take(r,[*PROFILE,'id','appearance','accessories','skills','attributes','tendencies'])
    player['season']=take(r.get('season',{}),[*PROGRESS,'xp','ap','injury'])
    player['contract']=take(r.get('contract',{}),CONTRACT)
    player['path']=path
    player['newSkills']={}
    player['location']=location_info(r)
    player['repairFlag']=False
    return player

def view(d):
    out=dict(season=take(d['season'],OPTIONS),career=take(d.get('career',{}),CAREER),countries=COUNTRIES)
    out['skillLevelMax']=2 if d.get('leagueType')==1 else 3
    for key in ['sliders','simulationSliders']:
        out[key]={k:v for k,v in d.get(key,{}).items() if type(v) is int}
    out['teams']=[]
    # Keep showcase team indices separate from editable league team indices.
    out['starTeams']=[take(t,['id','city','name','shortName','teamColors','uniforms'])
                      for t in d.get('starTeams',[])]
    for t in d['teams']:
        team=take(t,[*TEAM,'id','teamColors','uniforms'])
        team['frontOffice']=take(t.get('frontOffice',{}),OFFICE)
        out['teams'].append(team)
    out['players']=[player_view(path,r) for path,r in players(d)]
    if (CITIES and d.get('leagueType')==0 and isinstance(d.get('freeAgents'),list)
            and type(d['meta'].get('uPID')) is int and type(d['season'].get('currentYear')) is int):
        blank=free_agent(d['season']['currentYear'],0,ATTRS)
        out['agentTemplate']=player_view(('freeAgents',len(d['freeAgents'])),blank)
    return out

def rule(path):
    match path:
        case ['players',int(),k]: return PROFILE.get(k)
        case ['players',int(),'attributes',k,0|1] if k in ATTRS: return (0,20)
        case ['players',int(),'season',k]: return PROGRESS.get(k)
        case ['players',int(),'season','xp'|'ap',int()]: return (0,9999)
        case ['players',int(),'skills',int(),k]: return SKILL_FIELDS.get(k)
        case ['players',int(),'contract',k]: return CONTRACT.get(k)
        case ['players',int(),'tendencies',str()]: return (-5,5)
        case ['players',int(),'appearance',k]:
            if k=='unibrow': return bool
            if k in ('hair','fHair'): return k
            if k in ('hairC','fHairC','skinC','eyeC','browC'): return 'color'
        case ['players',int(),'accessories',int(),k] if k in KIT:
            return 'acc' if k in ('headAcc','headAcc2') else 'color'
        case ['teams',int(),'teamColors',0|1|2]: return 'color'
        case ['teams',int(),'frontOffice',k]: return OFFICE.get(k)
        case ['teams',int(),k]: return TEAM.get(k)
        case ['career',k]: return CAREER.get(k)
        case ['season',k]: return OPTIONS.get(k)
        case ['sliders'|'simulationSliders',str()]: return (0,100)

def valid(r,v):
    if r is bool: return type(v) is bool
    if isinstance(r,tuple): return type(v) is int and r[0]<=v<=r[1]
    if not isinstance(v,str): return False
    if r=='country': return v in COUNTRY_CODES
    if isinstance(r,int): return len(v)<=r and all(ch.isprintable() for ch in v)
    if r=='color': return re.fullmatch('[0-9A-Fa-f]{6}',v)
    if r=='acc' and v=='none': return True
    return r in ('acc','hair','fHair') and re.fullmatch('[0-9]{4}',v) and int(v)<={'acc':25,'hair':170,'fHair':31}[r]

def append_skills(d,data,result,additions):
    # Accept only new, known IDs. Construct the complete list from disk, keeping
    # existing order and fields, including edits made in the same transaction.
    for i,new in additions.items():
        player=data['players'][i]
        path=player['path']+('skills',)
        old=player.get('skills')
        if not isinstance(old,list):
            raise ValueError('This player has no editable skill list.')
        seen={skill['id'] for skill in old}
        extra=[]
        for code,values in new:
            if code not in SKILL_IDS or code in seen:
                raise ValueError('Unknown or duplicate skill: '+str(code))
            if (not isinstance(values,dict) or values.keys()!=SKILL_FIELDS.keys()
                    or not all(valid(r,values[k]) for k,r in SKILL_FIELDS.items())
                    or not 1<=values['level']<=data['skillLevelMax']):
                raise ValueError('Invalid skill settings for '+code)
            seen.add(code)
            extra.append(dict(id=code,**values))
        paths=[path]
        summary_player=d.get('meta',{}).get('slot',{}).get('player',{})
        if (player['id'] and player['id']==summary_player.get('id')
                and summary_player.get('skills')==old):
            paths.append(('meta','slot','player','skills'))
        for target in paths:
            entries=[dict(skill) for skill in old]
            for j,entry in enumerate(entries):
                for key in SKILL_FIELDS:
                    field=target+(j,key)
                    if field in result:entry[key]=result.pop(field)
            result[target]=entries+extra

AGENT_FIELDS={'fn','ln','tag','ctry','age','ht','wt','num','pos'}

def prepare_agents(d,data,agents):
    if not agents:return []
    if 'agentTemplate' not in data:
        raise ValueError('Open a pro league to create free agents.')
    if d.get('currentGame',{}).get('inProgress'):
        raise ValueError('Finish the current game before adding free agents.')
    first=next_player_id(d)
    if first+len(agents)>2**31:
        raise ValueError('No player IDs available.')
    fresh=[]
    for fields in agents:
        if (not isinstance(fields,dict) or fields.keys()!=AGENT_FIELDS
                or not all(valid(PROFILE[k],fields[k]) for k in AGENT_FIELDS)):
            raise ValueError('Invalid free agent details.')
        r=free_agent(d['season']['currentYear'],first+len(fresh),ATTRS)
        r.update(fields)
        # Append to the editor list, so pending edits on retirees and other
        # pools retain their original indices until the league is reloaded.
        path=('freeAgents',len(d['freeAgents'])+len(fresh))
        data['players'].append(player_view(path,r))
        fresh.append(r)
    return fresh

def finish_agents(d,fresh,result):
    if not fresh:return
    start=len(d['freeAgents'])
    for path in list(result):
        if path[0]=='freeAgents' and path[1]>=start:
            r=fresh[path[1]-start]
            lookup(r,path[2:-1])[path[-1]]=result.pop(path)
    for i,r in enumerate(fresh):
        if not r['fn'].strip() or not r['ln'].strip():
            raise ValueError('Enter a first and last name for each new free agent.')
        r['stats'][0]['season'][0]['num']=r['num']
        set_agent_location(r)
        result['freeAgents',start+i]=r
    result['meta','uPID']=fresh[-1]['id']

def set_agent_location(r):
    if r['ctry'] not in CITIES:
        raise ValueError('Choose a nationality with a Hoop Land flag for the new free agent.')
    _,x,y=city_for(r['ctry'],r['home'],r['loc'])
    r['loc']=dict(x=x,y=y)

def update_locations(d,result,repairs):
    # Wait for both hometown and country edits, independent of their order.
    targets=repairs | {path[:-1] for path in result if path[-1] in ('ctry','home')}
    for path in targets:
        r=lookup(d,path)
        home=result.get(path+('home',),r.get('home',''))
        code=country_id(result.get(path+('ctry',),r.get('ctry','')))
        if code not in CITIES or 'loc' not in r:
            if path in repairs:raise ValueError('Select a country with a game location first.')
            continue
        loc=r['loc']
        city,x,y=city_for(code,home,loc)
        # A custom hometown on its own must not move the pin to an unrelated city.
        if (path not in repairs and path+('ctry',) not in result
                and town_key(home.partition(',')[0])!=town_key(city.partition(',')[0])):
            continue
        for axis,value in [('x',x),('y',y)]:
            if loc[axis]!=value:result[path+('loc',axis)]=value

def patches(d,changes,agents=()):
    data=view(d)
    first_new=len(data['players'])
    fresh=prepare_agents(d,data,agents)
    result={}
    repairs=set()
    additions={}
    slot=d.get('meta',{}).get('slot',{})
    for change in changes:
        path=tuple(change['path'])
        if any(type(k) not in (str,int) or (type(k) is int and k<0) for k in path):
            raise ValueError('Invalid field path.')
        v=change['value']
        if (len(path)>=3 and path[0]=='players' and type(path[1]) is int
                and path[1]>=first_new and path[2]=='contract'):
            raise ValueError('New free agents must start unsigned.')
        if len(path)==3 and path[0]=='players' and path[2]=='repairFlag':
            if (type(path[1]) is not int or path[1]>=first_new or v is not True
                    or not data['players'][path[1]]['location']['repair']):
                raise ValueError('No flag repair available for that player.')
            # Use the same mirror checks as a nationality change.
            path=path[:2]+('ctry',)
            v=lookup(data,path)
            repair=True
        else:repair=False
        if len(path)==4 and path[0]=='players' and path[2]=='newSkills' and type(path[1]) is int:
            if path[1]>=len(data['players']):raise ValueError('Invalid player.')
            additions.setdefault(path[1],[]).append((path[3],v))
            continue
        old=lookup(data,path)
        if not repair and (type(old)!=type(v) or not valid(rule(path),v)):
            raise ValueError('Invalid value for '+'.'.join(map(str,path)))
        if v==old and not repair: continue
        if len(path)==5 and path[2]=='skills' and path[4]=='level' and v>data['skillLevelMax']:
            raise ValueError('This level exceeds the editor limit for this league.')
        target=path
        mirrors=[]
        if path[0]=='players':
            p=data['players'][path[1]]
            target=p['path']+path[2:]
            if p['id'] and p['id']==slot.get('player',{}).get('id'):
                mirrors.append(('meta','slot','player')+path[2:])
            if p['id'] and p['path'][0] in ('teams','freeAgents') and path[2] in (*PROFILE,'attributes','appearance','tendencies'):
                for i,team in enumerate(d.get('starTeams',[])):
                    for j,r in enumerate(team.get('roster',[])):
                        if r.get('id')==p['id']:
                            mirrors.append(('starTeams',i,'roster',j)+path[2:])
                for i,r in enumerate(d.get('threePointContestants',[])):
                    if isinstance(r,dict) and r.get('id')==p['id']:
                        mirrors.append(('threePointContestants',i)+path[2:])
        elif path[0]=='teams' and path[2] in ('name','city','shortName','teamColors','arenaName'):
            for key in ('team','playerTeam'):
                if slot.get(key,{}).get('id')==data['teams'][path[1]]['id']:
                    mirrors.append(('meta','slot',key)+path[2:])
        if repair:repairs.add(target[:-1])
        else:result[target]=v
        for m in mirrors:
            try:
                if path[2]=='skills' and lookup(d,m[:-1])['id']!=lookup(d,target[:-1])['id']:continue
                if lookup(d,m)==old:
                    if repair:repairs.add(m[:-1])
                    else:result[m]=v
            except (IndexError,KeyError,TypeError):
                pass
    append_skills(d,data,result,additions)
    finish_agents(d,fresh,result)
    update_locations(d,result,repairs)
    if not result: raise ValueError('No changes to save.')
    return result

def patch_bytes(raw,updates):
    """Walk only edited branches, splicing literals to preserve Unity float spellings."""
    text=raw.decode('utf-8-sig')
    decoder=json.JSONDecoder()
    ws=re.compile(r'\s*')
    def skip(i):return ws.match(text,i).end()
    tree={}
    for path,v in updates.items():
        node=tree
        for k in path[:-1]: node=node.setdefault(k,{})
        node[path[-1]]=v
    edits=[]
    def walk(i,node):
        if not isinstance(node,dict):
            _,end=decoder.raw_decode(text,i)
            edits.append((i,end,json.dumps(node,ensure_ascii=False,separators=(',',':'))))
            return end
        obj=text[i]=='{'
        i=skip(i+1)
        j=0
        while text[i] not in ']}':
            if obj:
                key,i=decoder.raw_decode(text,i)
                i=skip(skip(i)+1)
            else: key=j
            if key in node: i=walk(i,node[key])
            else: _,i=decoder.raw_decode(text,i)
            i=skip(i)
            if text[i]==',':i=skip(i+1)
            j+=1
        # Insert new records at the closing bracket, retaining every original
        # byte in the array, including edits to existing free agents.
        while not obj and j in node:
            token=json.dumps(node[j],ensure_ascii=False,separators=(',',':'))
            edits.append((i,i,(',' if j else '')+token))
            j+=1
        return i+1
    walk(skip(0),tree)
    if len(edits)!=len(updates): raise ValueError('Save structure changed. Reopen the league.')
    chunks=[];off=0
    for start,end,token in edits:
        chunks.extend([text[off:start],token]);off=end
    chunks.append(text[off:])
    return ''.join(chunks).encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8')

def syncdir(path):
    if os.name == 'nt':return  # Windows cannot open directories with os.open.
    fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY)
    try:os.fsync(fd)
    finally:os.close(fd)

class Store:
    def __init__(self,root=SAVES,storage=DATA):
        root=Path(root).expanduser().resolve()
        self.root=root.parent if SLOT.fullmatch(root.name) else root
        self.storage=Path(storage)/'backups'/digest(os.fsencode(self.root))[:16]
        self.active=None

    def file(self,slot,league):
        if not SLOT.fullmatch(slot) or not LEAGUE.fullmatch(league):raise ValueError('Invalid selection.')
        p=self.root/slot/league
        if p.parent.is_symlink() or p.parent.is_junction() or p.is_symlink():raise ValueError('Linked saves cannot be edited.')
        return p

    def scan(self):
        slots=[]
        for folder in sorted(self.root.glob('Save Slot *')):
            if not SLOT.fullmatch(folder.name) or not folder.is_dir() or folder.is_symlink() or folder.is_junction():continue
            files=[]
            for p in sorted(folder.glob('*_LEAGUE_SAVE_FILE')):
                if not LEAGUE.fullmatch(p.name) or p.is_symlink() or not p.is_file():continue
                try: info=summary(parse(p.read_bytes()),folder)
                except Exception as e: info=dict(error=str(e))
                files.append(dict(file=p.name,modified=int(p.stat().st_mtime),**info))
            slots.append(dict(name=folder.name,files=files))
        return dict(root=str(self.root),slots=slots,storage=str(self.storage))

    def load(self,slot,league):
        p=self.file(slot,league)
        raw=p.read_bytes()
        d=parse(raw)
        data=dict(info=summary(d,p.parent),data=view(d))
        self.active=(p,digest(raw))
        return data

    def history(self):
        rows=[]
        for b in self.storage.glob('*/*/*.bak'):
            m=BACKUP.fullmatch(b.name)
            if not m or b.is_symlink():continue
            league,slot=b.parent.name,b.parent.parent.name
            if SLOT.fullmatch(slot) and LEAGUE.fullmatch(league):
                p=self.file(slot,league)
                stamp=datetime.datetime.strptime(m[1],'%Y%m%dT%H%M%S.%fZ').replace(tzinfo=datetime.timezone.utc)
                rows.append(dict(slot=slot,league=league,name=b.name,time=stamp.timestamp(),size=b.stat().st_size,
                                 stamp=str(p.stat().st_mtime_ns) if p.exists() else ''))
        return sorted(rows,key=lambda row:-row['time'])

    def replace(self,p,before,after):
        if game_running(): raise ValueError('Close Hoop Land before writing to a save.')
        directory=self.storage/p.parent.name/p.name
        directory.mkdir(mode=0o700,parents=True,exist_ok=True)
        with (directory/'.lock').open('a+b') as lock:
            if os.name == 'nt':
                import msvcrt
                lock.seek(0)
                msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
            else:
                import fcntl
                fcntl.flock(lock,fcntl.LOCK_EX)
            def unchanged():
                if self.file(p.parent.name,p.name)!=p or (p.read_bytes() if p.exists() else None)!=before:
                    raise ValueError('Save changed on disk. Reopen the league before editing.')
            unchanged()
            backup=None
            if before is not None:
                now=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
                backup=directory/(now+'-'+digest(before)+'.bak')
                with backup.open('xb') as handle:
                    handle.write(before);handle.flush();os.fsync(handle.fileno())
                syncdir(directory)
                if backup.read_bytes()!=before:raise ValueError('Backup verification failed. No changes written.')
            temp=None
            try:
                with tempfile.NamedTemporaryFile(dir=p.parent,prefix='.hoop-',delete=False) as tmp:
                    temp=Path(tmp.name)
                    tmp.write(after);tmp.flush()
                    if before is not None and os.name!='nt':
                        os.fchmod(tmp.fileno(),p.stat().st_mode&0o777)
                    os.fsync(tmp.fileno())
                # Windows needs the temporary file closed before replacement.
                if temp.read_bytes()!=after: raise ValueError('Write verification failed.')
                unchanged()
                os.replace(temp,p)
                syncdir(p.parent)
            finally:
                if temp is not None:temp.unlink(missing_ok=True)
        return str(backup or '')

    def save(self,changes,agents=()):
        if not self.active:raise ValueError('Select a league first.')
        p,version=self.active
        raw=p.read_bytes()
        if digest(raw)!=version:raise ValueError('Save changed on disk. Reopen the league before editing.')
        d=parse(raw)
        if agents and p.name!='PRO_LEAGUE_SAVE_FILE':
            raise ValueError('Free agents can only be added to the pro league.')
        updates=patches(d,changes,agents)
        new=patch_bytes(raw,updates)
        for path,value in updates.items():
            if path==('freeAgents',len(d.get('freeAgents',[]))):
                d['freeAgents'].append(value)
            else:lookup(d,path[:-1])[path[-1]]=value
        if parse(new)!=d:raise ValueError('Verification failed. No changes written.')
        # Refresh the read-only map summary after edits that affect a player's flag.
        indices={ch['path'][1] for ch in changes if len(ch['path'])==3
                 and ch['path'][0]=='players' and ch['path'][2] in ('ctry','home','repairFlag')}
        locations={}
        if indices and not agents:
            for i,(_,r) in enumerate(players(d)):
                if i in indices:locations[i]=location_info(r)
        backup=self.replace(p,raw,new)
        self.active=(p,digest(new))
        return dict(backup=backup,fields=len(updates),locations=locations)

    def restore(self,slot,league,name,stamp):
        p=self.file(slot,league)
        m=BACKUP.fullmatch(name)
        if not m:raise ValueError('Invalid backup.')
        b=self.storage/slot/league/name
        if b.is_symlink():raise ValueError('Invalid backup path.')
        old=b.read_bytes()
        if digest(old)!=m[2]:raise ValueError('Backup has changed. Restore cancelled.')
        summary(parse(old))
        before=p.read_bytes() if p.exists() else None
        if (str(p.stat().st_mtime_ns) if p.exists() else '')!=stamp:raise ValueError('Save changed. Refresh backups.')
        backup=self.replace(p,before,old)
        self.active=None
        return dict(backup=backup)
