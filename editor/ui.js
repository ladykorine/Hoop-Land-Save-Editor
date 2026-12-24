'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 folder:'M3 6a2 2 0 012-2h5l2 3h7a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z M3 10h18',
 backup:'M3 5v6h6 M3.5 11a9 9 0 119 10 9 9 0 01-7-3 M12 7v6l3 2',
 refresh:'M20 4v6h-6 M20 10a8 8 0 10-1 7',
 arrow:'M9 5l7 7-7 7',back:'M20 12H4m7-7l-7 7 7 7',check:'M5 12l5 5L20 6',
 close:'M6 6l12 12M6 18L18 6',save:'M5 3h12l4 4v14H3V3h2M8 3v6h8V3M8 21v-7h8v7',
 shield:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5z M8 12l3 3 5-6',
 search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0M15 15l6 6',
 undo:'M9 5l-6 6 6 6 M4 11h10a7 7 0 017 7',redo:'M15 5l6 6-6 6m5-6H10a7 7 0 00-7 7',
 star:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z',
 roster:'M15 7a4 4 0 11-8 0 4 4 0 018 0M3 21v-2c0-7 16-7 16 0v2M18 4q6 4 0 7M20 15q3 1 3 5',
 team:'M8 3q4 5 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z',
 league:'M6 3h12v4q0 8-6 8T6 7zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10',
 sliders:'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2M11 4v4M6 10v4m8 2v4',
 clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v6l3 2',plus:'M5 12h14M12 5v14'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>'}
function btn(action,label,ico='',cl='',extra=''){return `<button data-act="${action}" class="${cl}" ${extra}>${ico?icon(ico):''}${label}</button>`}
function pic(key,cl=''){return art[key]?`<img class="${cl}" src="${art[key]}" alt="">`:''}
function leagueMark(f,fallback,cl=''){
 if(!f.logo)return pic(fallback,cl);
 return `<img class="leagueMark ${cl}" src="${html(f.logo)}" alt="${html(f.short)} logo">`
}
const date=t=>new Date(t*1000).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
let bridge,library,slot,league,info,D,original,section='Players',tab='Attributes',pid=0,tid=0,kit=1,query='',filter='all',pos='all',busy=false,notice='';
const dialog=$('dialog'),changes=new Map(),undo=[],redo=[];
function call(action,params={}){
 return new Promise((resolve,reject)=>bridge.call(action,JSON.stringify(params),raw=>{
   const result=JSON.parse(raw);if(result.error)reject(new Error(result.error));else resolve(result.value)
 }))
}
let timer;
function toast(message){clearTimeout(timer);$('#toast').textContent=message;$('#toast').classList.add('visible');timer=setTimeout(()=>$('#toast').classList.remove('visible'),4200)}
function modal(title,body,actions=''){
 dialog.innerHTML=`<div class="modalTop"><h2>${html(title)}</h2>${btn('close','','close','square','aria-label="Close"')}</div><div class="modalBody">${body}</div>${actions?'<footer>'+actions+'</footer>':''}`;
 if(!dialog.open)dialog.showModal()
}
async function run(fn,message='Working…'){
 if(busy)return;busy=true;
 const el=$('#busy');el.textContent=message;el.hidden=false;
 try{await fn()}catch(e){console.error(e);modal('Couldn’t complete this action','<p>'+html(e.message)+'</p>',btn('close','Close'))}
 finally{el.hidden=true;busy=false}
}
function reset(){changes.clear();undo.length=redo.length=0;bridge.dirty(false)}
function header(){
 const logo=`<div class="brand">${pic('hoop_land')}<div><b>HOOP LAND</b><small>Season Save Editor</small></div></div>`;
 $('header').innerHTML=D?`<div class="bar">${btn('home','','back','square','title="Season saves"')}${leagueMark(info,'hoop_land','badge')}<div class="crumb"><strong>${html(slot)}</strong><small>${html(info.short)} · ${info.year} · Day ${info.day}</small></div><nav>${['Players','Teams','League'].map((x,i)=>btn('section:'+x,x,['roster','team','league'][i],section===x?'current':'')).join('')}</nav><span class="grow"></span>${btn('undo','','undo','square','id="undo" title="Undo (Ctrl+Z)"')}${btn('redo','','redo','square','id="redo" title="Redo (Ctrl+Y)"')}${btn('history','','backup','square','title="Backup history"')}${btn('review','Review & save','save','primary','id="review"')}</div>`:
 `<div class="bar">${logo}<span class="grow"></span>${btn('folder','Save folder','folder','quiet','title="'+html(library.root)+'"')}${btn('history','Backups','backup')}</div>`;
 if(D)updateActions()
}
function home(data){
 D=null;original=null;reset();library=data;
 const filled=data.slots.filter(s=>s.files.length);
 if(!filled.some(s=>s.name===slot))slot=filled.length===1?filled[0].name:'';
 header();
 const chosen=data.slots.find(s=>s.name===slot);
 $('main').innerHTML=`<div class="home"><section class="banner">
 <div class="feature" style="background-image:url('${art.feature_graphic||''}')"></div>
 <div class="intro"><div class="eyebrow">SEASON EDITOR</div><h1>Season saves</h1><p>Select a save slot and league to open your roster.</p></div></section>
 <div class="chooser"><section><div class="heading"><em>01</em><h2>Save slot</h2><span class="grow"></span>${btn('reload','','refresh','square','title="Refresh slots"')}</div>
 <div class="slots">${data.slots.map(s=>{
 let active=s.name===slot,used=s.files.length>0;
 return `<button class="slot ${active?'selected':''}" data-act="slot:${s.name}" ${used?'':'disabled'}><strong>${s.name.slice(10)}</strong>${active?icon('check'):''}<small>${used?(s.files.length+' league'+(s.files.length===1?'':'s')):'Empty'}</small></button>`
 }).join('')}</div>${!filled.length?'<p>No leagues found. Choose the Season Saves folder.</p>'+btn('folder','Browse','folder'):''}
 </section><section><div class="heading"><em>02</em><h2>League</h2></div>
 ${chosen?chosen.files.map(f=>`<button class="league" data-act="load:${f.file}" ${f.error?'disabled':''}>
 <div class="crest ${f.file.startsWith('PRO')?'pro':''}">${leagueMark(f,f.file.startsWith('PRO')?'championship':'draft_class')}</div>
 <div class="leagueInfo"><div class="kicker">${html(f.file.split('_')[0])} &nbsp; / &nbsp; ${html(f.year)}${f.career?'<span class="career">MY CAREER</span>':''}</div><strong>${html(f.name||f.file)}</strong>
 <small>${f.error?html(f.error):f.teams+' teams &nbsp; · &nbsp; '+f.count+' players &nbsp; · &nbsp; Day '+f.day}</small>${f.career?'<div class="my">'+icon('star')+html(f.career)+'</div>':''}</div>${icon('arrow')}</button>`).join('')+`<div class="date">${icon('clock')} Last saved ${date(Math.max(...chosen.files.map(f=>f.modified)))}</div>`:'<div class="empty">Select an occupied slot to see its leagues.</div>'}
 </section></div><div class="assurance">${icon('shield')} A verified backup is created before every save.<span class="grow"></span>Close Hoop Land before saving.</div>${notice?'<p>'+html(notice)+'</p>':''}</div>`
}
async function openLeague(file){
 const result=await call('load',{slot,league:file});D=result.data;original=structuredClone(D);info=result.info;league=file;
 pid=Math.max(0,D.players.findIndex(p=>info.careerId&&p.id===info.careerId));tid=teamOf(pid)??0;
 kit=1;query='';filter=pos='all';section=D.players.length?'Players':'League';tab='Attributes';reset();workspace();
 if(info.playing)modal('Game in progress','<p>Finish the current game in Hoop Land first. The editor changes season rosters only. A resumed match may overwrite them.</p>')
}
async function showHistory(){
 const rows=await call('history');
 modal('Backup history',`<p>Backups are kept outside your Steam saves. Restoring replaces only the selected league file and backs up its current contents first.</p>
 ${rows.length?rows.map((b,i)=>`<div class="hist"><div><strong>${b.slot} · ${b.league.split('_')[0]}</strong><small>${date(b.time)} · ${(b.size/1048576).toFixed(1)} MB</small></div>${btn('restore:'+i,'Restore','','',''+(changes.size?'disabled':''))}</div>`).join(''):'<div class="empty">Your first backup will appear here after you save.</div>'}
 ${changes.size?'<p>Save or discard your pending edits before restoring.</p>':''}<small class="path">${html(library.storage)}</small>`,btn('openBackups','Open backup folder','folder')+btn('close','Done'));
 showHistory.rows=rows
}
function confirmRestore(i){
 const b=showHistory.rows[i];
 modal('Restore '+b.slot+'?',`<p>Replace the entire ${b.league.split('_')[0].toLowerCase()} league with the backup from ${date(b.time)}? Progress since then will be rolled back for this league only.</p>`,btn('history','Cancel')+btn('restoreNow:'+i,'Restore backup','backup','primary'))
}
async function handle(action){
 let [op,arg]=action.split(':');
 switch(op){
 case 'close':return dialog.close();
 case 'home':if(changes.size)return modal('Discard unsaved edits?','<p>Return to season saves and discard all pending changes in this league?</p>',btn('close','Keep editing')+btn('reload','Discard edits','','danger'));
 case 'reload':return run(async()=>{const result=await call('scan');dialog.close();home(result)},'Reading slots…');
 case 'slot':slot=arg;return home(library);
 case 'folder':return run(async()=>{const data=await call('folder');if(data)home(data)},'Selecting save folder…');
 case 'load':return run(()=>openLeague(arg),'Loading roster…');
 case 'history':return run(showHistory);
 case 'openBackups':return run(async()=>{if(!await call('openBackups'))throw Error('Could not open the backup folder.')});
 case 'restore':return confirmRestore(arg);
 case 'restoreNow':return run(async()=>{let {slot,league,name,stamp}=showHistory.rows[arg];await call('restore',{slot,league,name,stamp});dialog.close();home(await call('scan'));toast('League restored.')},'Verifying and restoring…');
 default:if(D)return editAction(op,arg)
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(!busy&&b&&!b.disabled)handle(b.dataset.act)});
window.addEventListener('keydown',e=>{
 if(!D||dialog.open||busy)return;
 if((e.ctrlKey||e.metaKey)&&!e.altKey){
  let k=e.key.toLowerCase();
  if(k==='s'){e.preventDefault();document.activeElement.blur();if(changes.size)handle('review')}
  if(k==='f'&&$('#search')){e.preventDefault();$('#search').select()}
  if(!e.target.matches('input[type=text],input[type=search],input[type=number]')&&['z','y'].includes(k)){e.preventDefault();handle(k==='y'||e.shiftKey?'redo':'undo')}
 }
});
new QWebChannel(qt.webChannelTransport,channel=>{
 bridge=channel.objects.editor;
 run(async()=>{const {art:assets,notice:msg,...data}=await call('boot');notice=msg;await loadArt(assets);home(data)},'Opening season saves…')
})
