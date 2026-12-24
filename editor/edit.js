'use strict';
const positions=['PG','G','SG','GF','SF','F','PF','FC','C'];
const types=['None','All-around','Athletic finisher','Interior defender','Perimeter defender','Playmaker','Post scorer','Rebounder','Sharpshooter','Shot creator','Slasher','Custom'];
const labels={ctry:'Nationality',fn:'First name',ln:'Last name',num:'Jersey number',pri:'Primary archetype',sec:'Secondary archetype',pos:'Position',pot:'Potential',ht:'Height',wt:'Weight',yrs:'Years played',ap:'AP',xp:'XP',sal:'Salary',nil:'NIL',skinC:'Skin tone',eyeC:'Eyes',browC:'Brows',hairC:'Hair color',fHair:'Facial hair',fHairC:'Facial hair color',headAcc:'Headwear',headAcc2:'Second layer',headAccC:'Headwear color',headAcc2C:'Second color',sockC:'Sock color',shoeC:'Shoe color',soleC:'Sole color',laceC:'Lace color',LAY:'Layup',DNK:'Dunk',INS:'Inside shot',MID:'Mid-range',TPT:'Three-point',FTS:'Free throw',DRB:'Dribbling',PAS:'Passing',ORE:'Off. rebound',DRE:'Def. rebound',STL:'Steal',BLK:'Block',STR:'Strength',SPD:'Speed',STM:'Stamina',offReb:'Offensive rebound',defReb:'Defensive rebound',step:'Step back',cross:'Crossover',twoPoint:'Two-point shot',threePoint:'Three-point shot',playerVSCPUAccuracy:'Player vs CPU accuracy',cpuTrading:'CPU trading',cpuRosterChanges:'CPU roster changes',cpuProgression:'CPU progression',cpuTradeBlock:'CPU trade block',overrideCPU:'Override CPU'};
const skills={BAL:'Ball hawk',BUL:'Bully',CLA:'Clamps',FOO:'Foot surgeon',HIG:'Highlight reel',MAG:'Magnet',SNA:'Snatcher',TWO:'Two way',SPA:'Spark plug',SOF:'Soft touch',TEA:'Tear dropper',CRA:'Crafty',DUN:'Dunk artist',SPO:'Spot up',VOL:'Volume shooter',CLU:'Clutch gene',LIM:'Limitless',UNF:'Unfazed',DIM:'Dimer',CLE:'Cleanup crew',CHE:'Chef',STE:'Step dancer',HOT:'Hot potato',LOC:'Locked in'};
const groups=[['Finishing','LAY','DNK','INS'],['Shooting','MID','TPT','FTS'],['Creating','DRB','PAS','ORE'],['Defense','DRE','STL','BLK'],['Physical','STR','SPD','STM']];
const kits=['Home','Away','Alt 1','Alt 2'];
const teamOf=i=>D.players[i]?.path[0]==='teams'?D.players[i].path[1]:null;
const playerTeam=i=>{
 const [source,index]=D.players[i].path;
 return source==='starTeams'?D.starTeams[index]:D.teams[teamOf(i)]
};
const rosterKey=r=>r.path[0]==='starTeams'?'showcase-'+r.path[1]:r.path[0]==='teams'?String(r.path[1]):r.path[0];
const proCities='Atlanta Boston Brooklyn Charlotte Chicago Cleveland Dallas Denver Detroit Houston Indiana Los_Angeles Memphis Miami Milwaukee Minnesota New_Orleans New_York Oklahoma_City Orlando Philadelphia Phoenix Portland Sacramento San_Antonio San_Diego San_Francisco Toronto Utah Washington'.split(' ');
const cityByCode=Object.fromEntries('ATL BOS BKN CHA CHI CLE DAL DEN DET HOU IND LA MEM MIA MIL MIN NO NY OKC ORL PHI PHX POR SAC SA SD SF TOR UTA WAS'.split(' ').map((k,i)=>[k,proCities[i]]));
const clubCity=t=>league?.startsWith('PRO')&&info?.short==='HL'?cityByCode[t?.shortName]?.replaceAll('_',' '):'';
const teamName=t=>[t?.city||clubCity(t),t?.name].filter(Boolean).join(' ');
const playerName=r=>[r.fn,r.ln].join(' ').trim()||'Unnamed player';
const rKey=()=> 'players.'+pid+'.';
const get=(key,data=D)=>key.split('.').reduce((a,k)=>a?.[k],data);
const put=(key,value)=>{const path=key.split('.'),last=path.pop();path.reduce((a,k)=>a[k],D)[last]=value};
const poolName={freeAgents:'Free agents',draftClass:'Draft class',retirees:'Retirees',hallOfFame:'Hall of Fame'};
const pretty=k=>labels[k]||k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const options=(pairs,current)=>pairs.map(([v,label])=>`<option value="${html(v)}" ${String(v)===String(current)?'selected':''}>${html(label)}</option>`).join('');
const choices=arr=>arr.map((v,i)=>[i,v]);
function updateActions(){
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;
 $('#review').disabled=!changes.size;
 $('#review').innerHTML=icon('save')+'Review & save'+(changes.size?' ('+changes.size+')':'');
 bridge.dirty(!!changes.size)
}
function apply(delta,forward=true){
 for(const [key,from,to] of delta){
   const value=forward?to:from;
   if(isAgentKey(key)){
    applyAgent(key,value);
    continue
   }
   put(key,value);
   if(get(key,original)===value)changes.delete(key);else changes.set(key,value)
 }
 updateActions()
}
function change(items,redraw=true,merge=false){
 const delta=items.map(([key,v])=>[key,get(key),v]).filter(([key,a,b])=>a!==b&&(a!==undefined||key.includes('.newSkills.')||isAgentKey(key)));
 if(delta.length){
  const last=undo.at(-1);
  if(merge&&last?.length===delta.length&&last.every(([key],i)=>key===delta[i][0])){
   last.forEach((item,i)=>item[2]=delta[i][2]);
   if(last.every(([,a,b])=>a===b))undo.pop()
  }else undo.push(delta);
  redo.length=0;apply(delta)
 }
 if(redraw)repaint()
}
function workspace(){
 header();
 $('main').innerHTML=`<div class="work ${section.toLowerCase()}">${section==='League'?'':'<aside></aside>'}<div class="scroll"><div id="content"></div></div></div>`;
 if(section!=='League')sidebar();
 paint();
}
function sidebar(){
 const players=section==='Players';
 const showcase=D.starTeams.flatMap((t,i)=>{
  const key='showcase-'+i;
  return D.players.some(r=>rosterKey(r)===key)?[[key,'Showcase · '+teamName(t)]]:[]
 });
 const canAdd=players&&league==='PRO_LEAGUE_SAVE_FILE'&&D.agentTemplate;
 const pools=Object.keys(poolName).filter(k=>(canAdd&&k==='freeAgents')||D.players.some(r=>r.path[0]===k)).map(k=>[k,poolName[k]]);
 $('aside').innerHTML=`<div class="filters"><div class="sideTitle"><h2>${players?'Roster':'Teams'}</h2><small id="count"></small><span class="grow"></span>
 ${players&&info.careerId&&D.players.some(r=>r.id===info.careerId)?btn('mine','My player','star','mine'):''}</div>
 <div class="search">${icon('search')}<input type="search" placeholder="${players?'Find a player or team':'Find a team'}" aria-label="Search" id="search" value="${html(query)}" title="Search (Ctrl+F)"></div>
 ${players?`<div class="filterrow"><select id="team" aria-label="Team">${options([['all','All teams'],...showcase,...pools,...D.teams.map((t,i)=>[i,t.shortName+' · '+teamName(t)])],filter)}</select><select id="pos" aria-label="Position">${options([['all','All pos.'],...choices(positions)],pos)}</select></div>`:''}
 ${canAdd?btn('newAgent','Add free agent','plus','agentButton'):''}</div><div id="rows"></div>`;
 $('#search').oninput=e=>{query=e.target.value;rows(false)};
 if(players){
  $('#team').onchange=e=>{filter=e.target.value;rows(false)};
  $('#pos').onchange=e=>{pos=e.target.value;rows(false)}
 }
 rows(true)
}
function teamBox(t){
 const logo=clubCity(t)?.replaceAll(' ','_').toLowerCase();
 if(logo&&art[logo])return pic(logo,'clubLogo');
 return `<div class="teamBox" style="--club:#${hex(t.teamColors[0])};--trim:#${hex(t.teamColors[1])}">${html(t.shortName)}</div>`}
function athlete(i){
 const r=D.players[i],t=playerTeam(i),mine=info.careerId&&info.careerId===r.id;
 return `<div class="avatar" style="--club:#${hex(t?.teamColors?.[0])}"><img src="${portrait(r,t,1,true)}" alt=""></div><div class="who"><b>${html(playerName(r))}</b><small>${html(t?.shortName||poolName[r.path[0]]||'Showcase')} &nbsp; · &nbsp; #${r.num===100?'00':r.num} &nbsp; ${positions[r.pos]||''}</small></div>${mine?icon('star'):''}`
}
function rows(center){
 const list=$('#rows'),players=section==='Players';
 let indexes=[];const dirty=new Set([...changes.keys()].map(k=>k.split('.').slice(0,2).join('.')));
 const filtered=(players?D.players:D.teams);
 filtered.forEach((r,i)=>{
  const t=players?playerTeam(i):r;
  if(players&&((filter!=='all'&&filter!==rosterKey(r))||(pos!=='all'&&pos!=r.pos)))return;
  if(((players&&r.path[0]==='starTeams'?'Showcase ':'')+teamName(t)+' '+(t?.shortName||'')+' '+(players?playerName(r)+' '+r.tag+' #'+r.num:'')).toLowerCase().includes(query.trim().toLowerCase()))indexes.push(i)
 });
 $('#count').textContent=indexes.length;
 list.innerHTML=indexes.map(i=>{
  const t=D.teams[i],key=(players?'players.':'teams.')+i;
  return btn('pick:'+i,players?athlete(i):teamBox(t)+'<div class="who"><b>'+html(teamName(t))+'</b><small>'+D.players.filter((_,j)=>teamOf(j)===i).length+' players</small></div>','',
    'row '+(i===(players?pid:tid)?'selected ':'')+(dirty.has(key)?'edited':''),'id="row'+i+'"')
 }).join('')||'<div class="empty">No matches. Try a different search or filter.</div>';
 if(center)list.querySelector('.selected')?.scrollIntoView({block:'center'});else list.scrollTop=0;
}
function paint(){
 $('#content').innerHTML=section==='Players'?playerPage():section==='Teams'?teamPage():leaguePage();
 $$('.scroll [data-field]').forEach(e=>e.classList.toggle('changed',changes.has(e.dataset.field)))
}
function repaint(){
 const y=$('.scroll').scrollTop;
 if($('#rows')){const top=$('#rows').scrollTop;sidebar();$('#rows').scrollTop=top}
 paint();$('.scroll').scrollTop=y
}
// Imported leagues also use names, ISO alpha-3 codes and GB instead of UK.
// Resolve them for display without rewriting existing saved values.
function countryInfo(raw){
 const {game,other,aliases}=D.countries;
 const value=String(raw??'').trim(),upper=value.toUpperCase();
 const id=Object.hasOwn(aliases,upper)?aliases[upper]:
  Object.hasOwn(aliases,value)?aliases[value]:upper;
 const names={...game,...other};
 const code=Object.hasOwn(names,id)?id:Object.keys(names).find(k=>names[k].toUpperCase()===upper);
 return {code,name:code?names[code]:value||'Unspecified'}
}
function countryFlag(value){
 const {code,name}=countryInfo(value);
 if(!code)return '';
 if(art['flag_'+code])return `<img class="countryFlag" src="${art['flag_'+code]}" title="${html(name)}" alt="${html(name)}">`;
 return `<span class="countryCode" title="${html(name)}">${code}</span>`
}
function countrySelect(current,path=''){
 const {game,other}=D.countries;
 if(!Object.keys(game).length)return '<span>'+html(current)+'</span>';
 const rich=CSS.supports('appearance','base-select');
 function option(value,name,code){
  const flag=rich&&art['flag_'+code]?pic('flag_'+code,'countryFlag'):'';
  const text=rich?flag+'<span>'+html(name)+'</span>':html(name);
  return `<option value="${html(value)}" ${value===current?'selected':''}>${text}</option>`
 }
 function group(label,countries){
  const items=Object.entries(countries).sort((a,b)=>a[1].localeCompare(b[1],'en'));
  return '<optgroup label="'+label+'">'+items.map(([code,name])=>option(code,name,code)).join('')+'</optgroup>'
 }
 const saved=path?get(path,original):current;
 let legacy='';
 if(!Object.hasOwn(game,saved)&&!Object.hasOwn(other,saved)){
  const {code,name}=countryInfo(saved);
  legacy=option(saved,name+' (as saved)',code)
 }
 const button=rich?'<button type="button"><selectedcontent></selectedcontent></button>':'';
 const extra=path&&!D.players[pid].pendingAgent?group('Other codes · no in-game flag',other):'';
 const binding=path?'data-field="'+path+'"':'name="ctry" required';
 return `<select class="nationality" aria-label="Nationality" ${binding}>${button}${legacy}${group('Hoop Land',game)}${extra}</select>`
}
function hero(r,t){
 const attrs=r.attributes,primary=hex(t?.teamColors?.[0],'23507C');
 const av=Object.values(attrs).reduce((n,p)=>n+p[0],0)/Object.keys(attrs).length;
 const heights=groups.map(([name,...keys])=>[name,keys.reduce((a,k)=>a+(attrs[k]?.[0]||0),0)/keys.length]);
 return `<div class="hero" style="--club:#${primary}"><div class="sprite">
 <div class="shadow"></div><img class="player" alt="Player preview" src="${portrait(r,t,kit)}">
 </div><div class="bio"><div class="kicker">${html(t?teamName(t):poolName[r.path[0]])}${r.pendingAgent?'<span class="newBadge">NEW · UNSAVED</span>':''}</div>
 <h1>${countryFlag(r.ctry)}${html(playerName(r))}</h1><div class="facts"><b>#${r.num===100?'00':r.num}</b><b>${positions[r.pos]}</b><span>${Math.floor(r.ht/12)}′${r.ht%12}″</span><span>${r.wt} lb</span><span>Age ${r.age}</span></div>
 <div class="kits">${kits.slice(0,Math.max(1,r.accessories?.length||0)).map((k,i)=>btn('kit:'+i,`<i style="background:#${jersey(t,i).jersey}"></i>${k}`,'',i===kit?'chosen':'')).join('')}</div></div>
 <div class="summary"><div class="avg">Attribute average <b>${av.toFixed(1)} <small>/ 20</small></b></div>${heights.map(([name,v])=>`<div class="mini">${name}<div><i style="width:${v*5}%"></i></div><b>${v.toFixed(1)}</b></div>`).join('')}</div></div>`
}
function playerPage(){
 if(!D.players.length)return '<p>No players in this file.</p>';
 const r=D.players[pid],t=playerTeam(pid),k=rKey();
 const sections=['Attributes','Profile','Appearance','Development','Skills','Tendencies','Contract'];
 const pages=[attributes,profile,appearance,development,skillPage,tendencies,contract];
 return `<div id="hero">${hero(r,t)}</div><div class="tabs">${sections.map(x=>btn('tab:'+x,x,'',x===tab?'current':'')).join('')}</div>`+pages[sections.indexOf(tab)](r,k)
}
function num(k,min,max,label){
 const v=get(k);
 return `<input type="number" aria-label="${html(label)}" title="${html(label)} · ${min} to ${max}" min="${min}" max="${max}" step="1" value="${html(v)}" data-field="${k}">`
}
function field(k,label,type,...args){
 const v=get(k);if(v===undefined)return '';
 let input;
 const data=' data-field="'+k+'"';
 if(type==='country')input=countrySelect(v,k);
 else if(type==='select')input='<select'+data+'>'+options(args[0],v)+'</select>';
 else if(type==='text')input=`<input type="text" maxlength="${args[0]}" value="${html(v)}"${data}>`;
 else if(type==='color')input=`<div class="color"><input type="color" value="#${hex(v,'FFFFFF')}"${data}><code>${html(v||'Default')}</code></div>`;
 else if(type==='bool')input=`<input type="checkbox" role="switch" ${v?'checked':''}${data}>`;
 else input=num(k,type,args[0],label);
 return '<label class="field">'+html(label)+input+'</label>'
}
const panel=(title,body,cl='')=>`<section class="panel ${cl}"><h3>${html(title)}</h3>${body}</section>`;
const fields=(k,defs)=>defs.map(([key,...opts])=>field(k+key,...opts)).join('');
const grid=(...parts)=>'<div class="grid">'+parts.join('')+'</div>';
function attributes(r,k){
 return `<div class="toolbar"><span class="legend"><i></i>Current <i></i>Potential</span><span class="grow"></span>${btn('fill','Reach potential','','tiny')}${btn('max','Max all','','tiny')}${btn('reset','Reset attributes','undo','tiny')}</div>`+
 grid(...groups.map(([name,...keys])=>`<section class="panel ratings"><h3>${name}<span class="grow"></span><small>Now</small><small>Pot.</small></h3>`+
 keys.filter(id=>r.attributes[id]).map(id=>{
 const path=k+'attributes.'+id+'.',[v,m]=r.attributes[id];
 return `<div class="rating"><span>${labels[id]}</span><div class="meter" style="--now:${v*5}%;--max:${m*5}%"><input type="range" aria-label="${labels[id]} slider" min="0" max="20" value="${v}" data-field="${path}0"></div>${num(path+0,0,20,labels[id]+' current')}${num(path+1,0,20,labels[id]+' potential')}</div>`
 }).join('')+'</section>'),
 '<div class="tip">'+icon('sliders')+'<p>Drag the bars or type values from 0 to 20. Current and potential are independent. Reach potential raises only ratings below their potential.</p></div>')
}
function mapNote(r,k){
 if(!Object.keys(D.countries.game).length)return '<small>Country data unavailable.</small>';
 const {code,name}=countryInfo(r.ctry),loc=r.location;
 if(!Object.hasOwn(D.countries.game,code))return '<small>This country has no matching flag or city in Hoop Land. The map location will stay unchanged.</small>';
 if(r.pendingAgent||changes.has(k+'ctry')){
  return '<small>Game location · '+html(name)+'. A matching hometown takes priority, followed by a valid local city or the largest listed city.</small>'
 }
 if(loc.repair){
  const current=loc.country?loc.city+', '+countryInfo(loc.country).name:'Missing';
  const target=changes.has(k+'home')?name:loc.repair+', '+name;
  const message=r.repairFlag?'Repair pending · '+target:'Map location · '+current;
  return '<div class="mapAlert"><div>'+html(message)+(r.repairFlag?'':'<small>Use '+html(target)+' for the flag.</small>')+'</div>'+
   btn('repairFlag',r.repairFlag?'Cancel repair':'Repair flag',r.repairFlag?'undo':'refresh','tiny')+'</div>'
 }
 if(changes.has(k+'home'))return '<small>The game location will follow the hometown if it matches a city in '+html(name)+'.</small>';
 return loc.city?'<small>Game location · '+html(loc.city+', '+name)+'</small>':''
}
function profile(r,k){
 return grid(panel('Identity',fields(k,[['fn','First name','text',48],['ln','Last name','text',48],['tag','Player tag','text',48],['ctry','Nationality','country'],['home','Hometown','text',90],['num','Jersey number (100 = 00)',0,100]])+'<div id="mapNote">'+mapNote(r,k)+'</div>'),
 panel('Player build',fields(k,[['pos','Position','select',choices(positions)],['age','Age',15,80],['ht','Height (inches)',60,96],['wt','Weight (lb)',100,500],['yrs','Years played',0,60]])),
 panel('Archetypes',fields(k,[['pri','Primary','select',choices(types).slice(1)],['sec','Secondary','select',choices(types)]] )+'<p>Changing an archetype keeps existing attributes and skills.</p>'),
 panel('Potential',fields(k,[['pot','Potential (half-stars)',1,10],['regressionAge','Regression age',18,80]])))
}
function stylePicker(path,label,kind,n){
 const v=get(path);if(v===undefined)return '';
 const arr=Array.from({length:n+1},(_,i)=>[String(i).padStart(4,'0'),i?'Style '+i:'None']);
 if(kind==='a')arr[0][0]='none';
 if(!arr.some(pair=>pair[0]===v))arr.unshift([v,v==='0000'?'None':v]);
 return '<div class="stylePick">'+field(path,label,'select',arr)+btn('styles:'+path,'Browse','','tiny',`data-kind="${kind}"`)+'</div>'
}
function appearance(r,k){
 const a=k+'appearance.',s=k+'accessories.'+kit+'.';
 return grid(panel('Face & hair',stylePicker(a+'hair','Hair','h',170)+stylePicker(a+'fHair','Facial hair','f',31)+fields(a,[['skinC','Skin','color'],['hairC','Hair color','color'],['fHairC','Facial hair color','color'],['eyeC','Eyes','color'],['browC','Eyebrows','color'],['unibrow','Unibrow','bool']])),
 panel(kits[kit]+' accessories',stylePicker(s+'headAcc','Headwear','a',25)+field(s+'headAccC','Headwear color','color')+stylePicker(s+'headAcc2','Second layer','a',25)+fields(s,[['headAcc2C','Second color','color'],['sockC','Socks','color'],['shoeC','Shoes','color'],['laceC','Laces','color'],['soleC','Soles','color']])),
 ...['L','R'].map(side=>panel((side==='L'?'Left':'Right')+' side · '+kits[kit],['Shoulder','Elbow','Wrist','Knee','Shin'].map(x=>field(s+side+'_'+x,x,'color')).join(''))),
 '<div class="tip">'+icon('team')+'<p>Accessory colors are saved per uniform. Skin changes also update matching bare limbs on all uniforms.</p></div>'+btn('copykit','Copy accessories to all uniforms','team','copy'))
}
function styleGallery(path){
 const r=D.players[pid],t=playerTeam(pid),isHair=path.endsWith('.hair'),isBeard=path.endsWith('.fHair'),n=isHair?170:isBeard?31:25;
 styleGallery.path=path;
 modal(isHair?'Hairstyles':isBeard?'Facial hair':'Headwear','<div class="gallery">'+Array.from({length:n+1},(_,i)=>{
  const v=i||isHair||isBeard?String(i).padStart(4,'0'):'none';
  const sample=structuredClone(r),key=path.split('.').at(-1);
  if(isHair||isBeard)sample.appearance[key]=v;else sample.accessories[kit][key]=v;
  return btn('style:'+v,`<img src="${portrait(sample,t,kit,true)}" alt="">${i||'None'}`,'',get(path)===v?'selected':'')
 }).join('')+'</div>')
}
// Progression has a leading player value and four categories. The five
// attribute groups above are a different layout (Physical has no XP/AP row).
const progressionLabels=['','Finishing','Shooting','Creating','Defense'];
function progressionLabel(kind,index){
 if(Number(index)===0)return kind==='xp'?'Player XP':'AP index 0';
 return progressionLabels[index]||('Index '+index)
}
function progressionPanel(season,prefix){
 const xp=season.xp||[],ap=season.ap||[];
 const categories=progressionLabels.slice(1).map((name,offset)=>{
  const index=offset+1;
  if(xp[index]===undefined&&ap[index]===undefined)return '';
  const cell=kind=>get(prefix+kind+'.'+index)===undefined?'—':num(prefix+kind+'.'+index,0,9999,name+' '+kind.toUpperCase());
  return `<tr><th scope="row">${name}</th><td>${cell('xp')}</td><td>${cell('ap')}</td></tr>`
 }).join('');
 const table=`<table class="progression"><thead><tr><th>Category</th><th title="Experience">XP</th><th title="Attribute points">AP</th></tr></thead><tbody>${categories}</tbody></table>`;
 const extra=['xp','ap'].map(kind=>(season[kind]||[]).map((_,i)=>{
  if((kind==='xp'&&i===0)||progressionLabels[i])return '';
  return field(prefix+kind+'.'+i,kind.toUpperCase()+' index '+i,0,9999)
 }).join('')).join('');
 const advanced=extra?`<details class="rawProgress"><summary>Other save values</summary><p>These values have no confirmed category. Leave them unchanged when editing the four categories above.</p>${extra}</details>`:'';
 return panel('Progression',field(prefix+'xp.0','Player XP',0,9999)+table+advanced)
}
function development(r,k){
 const s=k+'season.';
 return grid(panel('Status',fields(s,[['condition','Condition',0,100],['morale','Morale',0,100],['relationship','Relationship',-100,100],['legacyPoints','Legacy points',0,1000000],['restDay','Rest day','bool'],['retiring','Retiring','bool'],['watch','Watch list','bool'],['protect','Protected','bool'],['following','Following','bool']])),
 progressionPanel(r.season,s))
}
function skillTitle(id){return Object.hasOwn(skills,id)?skills[id]:id}
function availableSkills(r){
 const known=new Map(r.skills.map(s=>[s.id,s]));
 return Object.keys(skills).filter(id=>!r.newSkills[id]&&(!known.has(id)||known.get(id).level===0))
  .sort((a,b)=>skills[a].localeCompare(skills[b]))
}
function skillCount(r){
 const all=[...r.skills,...Object.values(r.newSkills).filter(Boolean)];
 return all.filter(s=>s.equipped).length+' equipped · '+all.length+' recorded'
}
function skillPage(r,k){
 if(!Array.isArray(r.skills))return '<p>This player has no editable skill list.</p>';
 const pending=Object.entries(r.newSkills).filter(([,entry])=>entry);
 const available=availableSkills(r);
 const toolbar=`<div class="toolbar skillBar"><h3>Player skills</h3><small id="skillCount">${skillCount(r)}</small><span class="grow"></span>${btn('addSkills','Add skills','plus','primary',available.length?'':'disabled')}</div>`;
 const note='<p class="skillNote">Hoop Land may enforce skill point, attribute and category requirements in-game.</p>';
 if(!r.skills.length&&!pending.length)return toolbar+`<div class="skillEmpty"><div>${['DUN','DIM','SOF','CLA','SPO'].map(id=>pic(id)).join('')}</div><h2>Choose the first skills for ${html(r.fn||'this player')}</h2><p>Pick from ${available.length} skills, then adjust their level, XP and equipment.</p>${btn('addSkills','Browse skills','plus')}</div>`+note;
 function card(id,path,fresh){
  return `<section class="panel skill ${fresh?'fresh':''}"><h3>${/^[A-Z]{3}$/.test(id)?pic(id):''}${html(skillTitle(id))} <small>${html(id)}</small>
  ${fresh?'<span class="newBadge">NEW</span><span class="grow"></span>'+btn('dropSkill:'+id,'','close','tiny','title="Cancel addition" aria-label="Cancel adding '+html(skillTitle(id))+'"'):''}</h3>
  <div>${fields(path,[['xp','XP',0,100000],['level','Level',fresh?1:0,D.skillLevelMax],['equipped','Equipped','bool']])}</div></section>`
 }
 return toolbar+grid(...pending.map(([id])=>card(id,k+'newSkills.'+id+'.',true)),...r.skills.map((s,i)=>card(s.id,k+'skills.'+i+'.',false)))+note
}
function skillPicker(r){
 const list=availableSkills(r);
 const body=`<p>New skills start at level 1. Unlocking a level 0 skill keeps its XP.</p>
 <div class="search">${icon('search')}<input type="search" placeholder="Search by skill or code" aria-label="Search skills" id="skillSearch"></div>
 <div class="skillOptions">${list.map(id=>{
  const tracked=r.skills.find(s=>s.id===id);
  return btn('selectSkill:'+id,pic(id)+'<span>'+html(skills[id])+'<small>'+id+(tracked?' · Unlock · '+tracked.xp+' XP':'')+'</small></span>'+icon('check'),'','skillOption','aria-pressed="false"')
 }).join('')}</div><p id="skillEmptySearch" hidden>No matching skills.</p>`;
 modal('Add skills · '+playerName(r),body,
  '<label class="field equipNow">Equip now <input type="checkbox" role="switch" id="equipNow" checked></label><span class="grow"></span>'+btn('close','Cancel')+btn('confirmSkills','Add selected','','primary','disabled id="confirmSkills"'));
 $('#skillSearch').oninput=e=>{
  const term=e.target.value.trim().toLowerCase();
  $$('.skillOption').forEach(b=>{const id=b.dataset.act.split(':')[1];b.hidden=!(skills[id]+' '+id).toLowerCase().includes(term)});
  $('#skillEmptySearch').hidden=!!$('.skillOption:not([hidden])')
 };
 $('#skillSearch').focus()
}
function selectedSkills(){
 return $$('.skillOption[aria-pressed="true"]').map(b=>b.dataset.act.split(':')[1])
}
function addSelected(r){
 const equipped=$('#equipNow').checked,items=[];
 for(const id of selectedSkills()){
  const index=r.skills.findIndex(s=>s.id===id);
  if(index===-1){
   items.push([rKey()+'newSkills.'+id,{xp:0,level:1,equipped}])
  }else if(r.skills[index].level===0){
   const base=rKey()+'skills.'+index+'.';
   items.push([base+'level',1],[base+'equipped',equipped])
  }
 }
 dialog.close();change(items);$('.scroll').scrollTop=0
}
function commitSkills(edits){
 for(const {path,value} of edits){
  if(path[0]==='players'&&path[2]==='newSkills'){
   const player=D.players[path[1]];
   player.skills.push({id:path[3],...value});
   delete player.newSkills[path[3]]
  }
 }
}
function tendencies(r,k){
 const keys=Object.keys(r.tendencies||{}), make=arr=>arr.map(id=>field(k+'tendencies.'+id,pretty(id),-5,5)).join('');
 return grid(panel('Scoring',make(keys.slice(0,8))),panel('Playmaking',make(keys.slice(8,15))),panel('Defense',make(keys.slice(15))))
}
function contract(r,k){
 if(r.pendingAgent)return panel('Unsigned','<p>New free agents enter the league without a contract. Teams can sign them in Hoop Land.</p>');
 return grid(panel('Contract',fields(k+'contract.',[['yrs','Years',0,10],['sal','Salary',0,10000],['nil','NIL',0,10000],['canExt','Extension eligible','bool']])),
 '<div class="tip">'+icon('team')+'<p>Amounts use the units in the save. Editing a contract does not move a player between teams or create a signing.</p></div>')
}
function teamPage(){
 const t=D.teams[tid],k='teams.'+tid+'.',ids=D.players.map((r,i)=>i).filter(i=>teamOf(i)===tid);
 return `<div class="heading teamHead">${teamBox(t)}<div><small>TEAM EDITOR</small><h1>${html(teamName(t))}</h1></div><span class="grow"></span>${btn('roster','View roster','roster')}</div>`+
 grid(panel('Team details',fields(k,[['city','City','text',60],['name','Name','text',60],['shortName','Abbreviation','text',8],['arenaName','Arena','text',90],['prestigePoints','Prestige points',0,10000]])),
 panel('Front office',fields(k+'frontOffice.',[['coins','Coins',0,10000000],['condition','Condition',0,100],['morale','Morale',0,100],['fans','Fans',0,100]])),
 panel('Team colors',['Primary','Secondary','Tertiary'].map((v,i)=>field(k+'teamColors.'+i,v,'color')).join('')),
 panel('Uniform preview','<div class="samples">'+(ids.length?kits.map((name,i)=>`<div><img src="${portrait(D.players[ids[0]],t,i)}" alt="">${name}</div>`).join(''):'')+'</div>'))
}
function leaguePage(){
 return `<div class="heading teamHead">${leagueMark(info,'championship')}<div><small>LEAGUE SETTINGS &nbsp; / &nbsp; ${info.year}</small><h1>${html(info.name)}</h1></div></div>`+grid(
 panel('Career',fields('career.',[['coins','Coins',0,10000000],['fans','Fans',0,1000000000],['minutes','Minutes',0,10000]])+'<p>'+html(info.career?'Career player · '+info.career:'No active career player in this league. Career values may be unused.')+'</p>'),
 panel('Season',Object.keys(D.season).map(key=>field('season.'+key,pretty(key),key==='salaryCap'?0:'bool',10000)).join('')),
 ...['sliders','simulationSliders'].map(group=>panel(group==='sliders'?'Gameplay sliders':'Simulation sliders',Object.keys(D[group]).map(key=>field(group+'.'+key,pretty(key),0,100)).join(''))))
}
function review(){
 const reviewGroups=new Map();
 for(const [key,v] of changes){
  let path=key.split('.'),scope=pretty(path.shift()),owner;
  if(scope==='Players'){let r=owner=D.players[path.shift()];scope=playerName(r)+' · #'+r.num}
  else if(scope==='Teams')scope=teamName(D.teams[path.shift()]);
  if(!reviewGroups.has(scope))reviewGroups.set(scope,[]);
  if(isAgentKey(key)){
   reviewGroups.get(scope).push(`<div class="diff addDiff"><span>${icon('plus')} Add free agent · ${html(countryInfo(owner.ctry).name)}</span><b>${positions[owner.pos]} · ${Math.floor(owner.ht/12)}′${owner.ht%12}″ · ${owner.wt} lb · Age ${owner.age}</b></div>`);
   continue
  }
  if(path[0]==='repairFlag'){
   const target=changes.has(key.replace(/repairFlag$/,'home'))||changes.has(key.replace(/repairFlag$/,'ctry'))?'':owner.location.repair+', ';
   reviewGroups.get(scope).push(`<div class="diff addDiff"><span>Repair flag location</span><b>${countryFlag(owner.ctry)} ${html(target+countryInfo(owner.ctry).name)}</b></div>`);
   continue
  }
  if(path[0]==='ctry'){
   const show=value=>countryFlag(value)+html(countryInfo(value).name)+' ('+html(value||'—')+')';
   reviewGroups.get(scope).push(`<div class="diff nationDiff"><span>Nationality</span><s>${show(get(key,original))}</s>${icon('arrow')}<b>${show(v)}</b></div>`);
   continue
  }
  if(path[0]==='newSkills'){
   const title=skillTitle(path[1]);
   reviewGroups.get(scope).push(`<div class="diff addDiff"><span>${pic(path[1])} Add ${html(title)}</span><b>Level ${v.level} · ${v.xp} XP · ${v.equipped?'Equipped':'Unequipped'}</b></div>`);
   continue
  }
  if(path[0]==='attributes')path[2]=Number(path[2])?'Potential':'Current';
  if(path[0]==='accessories')path[1]=kits[path[1]];
  if(path[0]==='skills'){const id=owner.skills[path[1]].id;path[1]=skills[id]||id}
  if(path[0]==='season'&&['ap','xp'].includes(path[1]))path[2]=progressionLabel(path[1],path[2]);
  if(path[0]==='teamColors')path[1]=['Primary','Secondary','Tertiary'][path[1]];
  const display=x=>{const k=path.at(-1);if(k==='pos')return positions[x];if(['pri','sec'].includes(k))return types[x];if(typeof x==='boolean')return x?'On':'Off';return x===''?'(empty)':x};
  reviewGroups.get(scope).push(`<div class="diff"><span>${html(path.map(pretty).join(' / '))}</span><s>${html(display(get(key,original)))}</s>${icon('arrow')}<b>${html(display(v))}</b></div>`)
 }
 modal('Review '+changes.size+' change'+(changes.size===1?'':'s'),`<p>${html(slot)} · ${html(info.name)}<br>Close Hoop Land first. A verified backup will be made before saving. Matching slot and all-star summaries will also be updated.</p>`+[...reviewGroups].map(([name,lines])=>'<h3>'+html(name)+'</h3>'+lines.join('')).join(''),btn('close','Keep editing')+btn('save','Back up & save','save','primary'))
}
function editAction(op,arg){
 const i=Number(arg),r=D.players[pid];
 switch(op){
  case 'repairFlag':change([[rKey()+'repairFlag',!r.repairFlag]]);break;
  case 'newAgent':return agentDialog();
  case 'createAgent':return createAgent();
  case 'addSkills':skillPicker(r);break;
  case 'selectSkill':{
    const b=$('.skillOption[data-act="selectSkill:'+arg+'"]');
    b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
    const n=selectedSkills().length;
    $('#confirmSkills').disabled=!n;
    $('#confirmSkills').textContent=n?'Add '+n+' skill'+(n===1?'':'s'):'Add selected';
    break
  }
  case 'confirmSkills':addSelected(r);break;
  case 'dropSkill':change([[rKey()+'newSkills.'+arg,undefined]]);break;
  case 'review':if(changes.size)review();break;
  case 'save':return run(async()=>{
    const agents=[],edits=[],count=changes.size;
    for(const [key,value] of changes){
     if(isAgentKey(key))agents.push(value);
     else edits.push({path:key.split('.').map(x=>/^\d+$/.test(x)?Number(x):x),value})
    }
    const {locations}=await call('save',{changes:edits,agents});
    dialog.close();
    if(agents.length){
     // New players precede retirees and draft prospects in the saved roster.
     // Resolve the current selection by its save path after reindexing.
     const path=r?.path.join('.'),previousTab=tab,previousKit=kit;
     reset();
     await openLeague(league);
     const found=D.players.findIndex(p=>p.path.join('.')===path);
     if(found>=0)pid=found;
     if(D.players[pid]?.path[0]==='freeAgents')filter='freeAgents';
     tab=previousTab;kit=previousKit;workspace()
    }else{
     for(const [index,location] of Object.entries(locations)){
      D.players[index].location=location;D.players[index].repairFlag=false
     }
     commitSkills(edits);original=structuredClone(D);reset();updateActions();repaint()
    }
    toast('Saved '+count+' change'+(count===1?'':'s')+' · Backup verified')
  },'Backing up and verifying…');
  case 'undo':if(undo.length){const d=undo.pop();redo.push(d);apply(d,false);isAgentKey(d[0][0])?workspace():repaint()}break;
  case 'redo':if(redo.length){const d=redo.pop();undo.push(d);apply(d);isAgentKey(d[0][0])?workspace():repaint()}break;
  case 'section':if(section!==arg){
    if(section==='Players')tid=teamOf(pid)??tid;
    section=arg;query='';pos=filter='all';workspace()
  }break;
  case 'roster':section='Players';filter=String(tid);pos='all';query='';pid=Math.max(0,D.players.findIndex((r,i)=>teamOf(i)===tid));workspace();break;
  case 'mine':{
   const mine=D.players.findIndex(r=>info.careerId&&r.id===info.careerId);
   if(mine<0)return toast('Career player unavailable in this league.');
   pid=mine;filter=pos='all';query='';workspace();break
  }
  case 'pick':if(section==='Players')pid=i;else tid=i;
   $('#rows .selected')?.classList.remove('selected');$('#row'+i).classList.add('selected');paint();$('.scroll').scrollTop=0;break;
  case 'tab':tab=arg;paint();$('.scroll').scrollTop=0;break;
  case 'kit':kit=i;paint();break;
  case 'max':case 'fill':case 'reset':{
    const items=[];
    for(let [key,[v,m]] of Object.entries(r.attributes)){
      if(!labels[key])continue;
      const path=rKey()+'attributes.'+key+'.';
      if(op==='fill')items.push([path+0,Math.max(v,m)]);
      else for(let j of [0,1])items.push([path+j,op==='max'?20:get(path+j,original)])
    }
    change(items);break
  }
  case 'copykit':{
    const items=[];
    r.accessories.forEach((s,j)=>{if(j!==kit)for(const [key,v] of Object.entries(r.accessories[kit])){
      if(/^[a-f0-9]{6}$/i.test(v)||(['headAcc','headAcc2'].includes(key)&&/^(none|\d{4})$/.test(v)))items.push([rKey()+'accessories.'+j+'.'+key,v])
    }});change(items);break
  }
  case 'styles':styleGallery(arg);break;
  case 'style':dialog.close();change([[styleGallery.path,arg]]);break
 }
}
function updateField(el,final){
 const key=el.dataset.field,old=get(key);
 let v=el.value;
 if(el.type==='checkbox')v=el.checked;
 else if(el.type==='color')v=v.slice(1).toUpperCase();
 else if(typeof old==='number'){
  if(v===''||!el.validity.valid||!Number.isInteger(Number(v))){
   if(final){
     const prev=Number(el.dataset.start??old);
     el.value=prev;
     if(prev!==old)updateField(el,false);
     toast('Enter a whole number from '+el.min+' to '+el.max)
   }
   return
  }
  v=Number(v)
 }
 const items=[[key,v]];
 if(key.endsWith('.ctry')&&D.players[pid].repairFlag&&v!==old)items.push([rKey()+'repairFlag',false]);
 const skillKey=key.slice(0,key.lastIndexOf('.'));
 const pending=key.includes('.newSkills.');
 if(key.includes('.skills.')){
  if(key.endsWith('.level')&&v===0&&get(skillKey+'.equipped'))items.push([skillKey+'.equipped',false]);
  if(key.endsWith('.equipped')&&v&&get(skillKey+'.level')===0)items.push([skillKey+'.level',1])
 }
 if(key.endsWith('.skinC')){
  D.players[pid].accessories.forEach((s,j)=>Object.entries(s).forEach(([part,val])=>{
    if(/^[LR]_/.test(part)&&val===old)items.push([rKey()+'accessories.'+j+'.'+part,v])
  }))
 }
 if(v!==old){
  if(pending){
   const fieldName=key.split('.').at(-1);
   const next={...get(skillKey),[fieldName]:v};
   change([[skillKey,next]],false,el.dataset.editing==='yes')
  }else change(items,false,el.dataset.editing==='yes');
  el.dataset.editing='yes'
 }
 for(const [path,newVal] of items){
  $$('[data-field="'+path+'"]').forEach(other=>{
   if(other!==el&&other.type==='checkbox')other.checked=newVal;
   if(other!==el&&other.type!=='checkbox')other.value=(other.type==='color'?'#':'')+newVal;
   other.classList.toggle('changed',changes.has(path));
   if(other.type==='color')other.nextElementSibling.textContent=newVal;
   if(other.type==='range'){
    const pair=get(path.slice(0,-2));other.parentNode.style.cssText='--now:'+pair[0]*5+'%;--max:'+pair[1]*5+'%';
   }
  })
 }
 if(key.includes('.attributes.')&&key.endsWith('.1'))el.closest('.rating').querySelector('.meter').style.setProperty('--max',v*5+'%');
 if(section==='Players'){
  if($('#skillCount')){
   const player=D.players[pid];
   $('#skillCount').textContent=skillCount(player);
   $('.skillBar button').disabled=!availableSkills(player).length
  }
  const r=D.players[pid],row=$('#row'+pid);$('#hero').innerHTML=hero(r,playerTeam(pid));
  if($('#mapNote')&&(key.endsWith('.ctry')||key.endsWith('.home')))$('#mapNote').innerHTML=mapNote(r,rKey());
  if(row){row.innerHTML=athlete(pid);row.classList.toggle('edited',[...changes.keys()].some(k=>k.startsWith(rKey())))}
 }else if(section==='Teams'){
  const t=D.teams[tid],row=$('#row'+tid);
  $('.teamHead h1').textContent=teamName(t);$('.teamHead .teamBox,.teamHead .clubLogo').outerHTML=teamBox(t);
  if(row){row.querySelector('b').textContent=teamName(t);row.querySelector('.teamBox,.clubLogo').outerHTML=teamBox(t);row.classList.toggle('edited',[...changes.keys()].some(k=>k.startsWith('teams.'+tid+'.')))}
  const r=D.players.find((_,i)=>teamOf(i)===tid);
  if(r)$$('.samples img').forEach((img,i)=>img.src=portrait(r,t,i))
 }
}
document.addEventListener('focusin',e=>{
 const el=e.target;
 if(el.hasAttribute('data-field')){
  el.dataset.editing='no';el.dataset.start=el.value;
  if(el.type==='number')el.select()
 }
});
document.addEventListener('focusout',e=>{
 const el=e.target;
 if(el.type==='number'&&el.hasAttribute('data-field')&&(!el.value||!el.validity.valid))updateField(el,true)
});
document.addEventListener('input',e=>{if(e.target.hasAttribute('data-field'))updateField(e.target,false)});
document.addEventListener('change',e=>{if(e.target.hasAttribute('data-field')){updateField(e.target,true);e.target.dataset.editing='no';e.target.dataset.start=e.target.value}});

// New records are staged like any other edit. Later field edits have their
// own undo entries, so the corresponding player is always last on removal.
const isAgentKey=key=>/^players\.\d+$/.test(key);
function applyAgent(key,details){
 if(details){
  const player={...structuredClone(D.agentTemplate),...details,pendingAgent:true};
  player.path[1]+=D.players.length-info.count;
  pid=D.players.length;
  D.players.push(player);original.players.push(structuredClone(player));
  changes.set(key,details);
  section='Players';tab='Attributes';kit=1;filter='freeAgents';query='';pos='all'
 }else{
  D.players.pop();original.players.pop();changes.delete(key);
  if(pid>=D.players.length){
   pid=D.players.findLastIndex(p=>p.path[0]==='freeAgents');
   if(pid<0){pid=0;filter='all'}
   query='';pos='all'
  }
 }
}
function agentDialog(){
 if(info.playing)return modal('Game in progress','<p>Finish the current game and reopen this league before adding a free agent.</p>');
 const a=D.agentTemplate;
 const number=(k,label,min,max)=>`<label>${label}<input type="number" name="${k}" min="${min}" max="${max}" required value="${a[k]}"></label>`;
 const textInput=(k,label,placeholder,extra='')=>`<label>${label}<input type="text" name="${k}" maxlength="48" placeholder="${placeholder}" ${extra}></label>`;
 modal('Add free agent',`<div class="agentPreview">
   <img alt="Free agent preview"><div><div class="kicker">${html(info.short)} &nbsp; / &nbsp; FREE AGENT</div>
   <h2></h2><small></small></div></div>
   <form id="agentForm" autocomplete="off">
    <div class="agentFields">
     ${textInput('fn','First name','First name','required')}
     ${textInput('ln','Last name','Last name','required')}
     ${textInput('tag','Player tag','Optional')}
     <label>Nationality${countrySelect(a.ctry)}</label>
    </div>
    <div class="agentFields build">
     <label>Position<select name="pos">${options(choices(positions),a.pos)}</select></label>
     ${number('num','Jersey #',0,100)}
     ${number('age','Age',15,80)}
     ${number('ht','Height (in)',60,96)}
     ${number('wt','Weight (lb)',100,500)}
    </div>
    <p id="agentNote" role="status"></p>
   </form>`,
   btn('close','Cancel')+btn('createAgent','Add & edit','plus','primary'));
 const form=$('#agentForm');
 form.onsubmit=e=>{e.preventDefault();createAgent()};
 form.oninput=updateAgentPreview;
 form.onkeydown=e=>{
  if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();createAgent()}
 };
 updateAgentPreview();form.elements.fn.focus()
}
function agentDetails(){
 const form=$('#agentForm'),fields={};
 for(const [k,v] of new FormData(form)){
  fields[k]=typeof D.agentTemplate[k]==='number'?Number(v):v.trim()
 }
 return fields
}
function updateAgentPreview(){
 const f=$('#agentForm'),a=agentDetails(),preview=$('.agentPreview');
 preview.querySelector('img').src=portrait({...D.agentTemplate,num:f.elements.num.validity.valid?a.num:0},null,1);
 preview.querySelector('h2').innerHTML=countryFlag(a.ctry)+html(playerName(a));
 preview.querySelector('small').textContent=[positions[a.pos],
  f.elements.ht.validity.valid?Math.floor(a.ht/12)+'′'+a.ht%12+'″':'',
  f.elements.wt.validity.valid?a.wt+' lb':'',f.elements.age.validity.valid?'Age '+a.age:''].filter(Boolean).join('   ·   ');
 const duplicate=a.fn&&a.ln&&D.players.some(r=>['teams','freeAgents'].includes(r.path[0])&&playerName(r).toLowerCase()===playerName(a).toLowerCase());
 $('#agentNote').textContent=duplicate?'This name already appears in the league. Check the roster before adding another player.':'Starts unsigned with no career history. Edit ratings, appearance and skills before saving.';
 $('#agentNote').classList.toggle('warning',!!duplicate);
 const valid=[...f.elements].every(e=>e.validity.valid&&(!e.required||e.value.trim()));
 $('button[data-act="createAgent"]').disabled=!valid
}
function createAgent(){
 if(!$('#agentForm')||$('button[data-act="createAgent"]').disabled)return;
 const details=agentDetails();
 dialog.close();
 change([['players.'+D.players.length,details]],false);
 workspace()
}
