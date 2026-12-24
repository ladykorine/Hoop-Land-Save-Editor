// Static portrait compositor. The game stores palette indices in the red channel.
const textures={}, pictures={}, art={};
async function loadArt(dict){
 Object.assign(art,dict);
 // Bound concurrent decoding on GPU-backed QtWebEngine instances.
 const entries=Object.entries(dict);
 async function load([key,src]){
  try{
   if(key==='pixel'){const face=new FontFace('Arcade','url('+src+')');document.fonts.add(await face.load());return}
   const img=new Image();
   await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=src});
   if(img.width>128)return;
   const c=document.createElement('canvas');c.width=32;c.height=32;
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
   textures[key]=ctx.getImageData(0,0,32,32).data;
  }catch(e){console.warn('Unable to load local artwork: '+key)}
 }
 for(let i=0;i<entries.length;i+=12)await Promise.all(entries.slice(i,i+12).map(load));
}
function hex(v,fallback='8793A8'){return /^[0-9a-f]{6}$/i.test(v)?v:fallback}
function jersey(t,kit){
 const cols=t?.teamColors||['245199','F3A144','182341'];
 const refs={PRI:cols[0],SEC:cols[1],TER:cols[2]};
 const u=t?.uniforms?.[kit]||{jersey:'PRI',jerseyStripe:'SEC',jerseyCollar:'SEC',jerseyNumber:'FFFFFF',shorts:'PRI',shortsStripe:'SEC'};
 return Object.fromEntries(Object.entries(u).map(([k,v])=>[k,hex(refs[v]||v)]))
}
function rgb(h,f=1){let n=parseInt(hex(h),16);return [(n>>16)*f,((n>>8)&255)*f,(n&255)*f,255]}
function portrait(r,t,kit=1,small=false){
 const a=r.appearance||{},s=r.accessories?.[kit]||r.accessories?.[0]||{},u=jersey(t,kit);
 const cache=JSON.stringify([a,s,u,small,r.num]);
 if(pictures[cache])return pictures[cache];
 const canvas=document.createElement('canvas');canvas.width=32;canvas.height=small?24:40;
 const ctx=canvas.getContext('2d'), frame=ctx.createImageData(32,canvas.height),pixels=frame.data;
 const skin=hex(a.skinC,'C57A54');
 if(!textures.idle){
   ctx.fillStyle='#'+skin;ctx.fillRect(10,9,12,13);ctx.fillStyle='#'+hex(a.hairC);ctx.fillRect(10,7,12,5);
   ctx.fillStyle='#151321';ctx.fillRect(12,15,2,2);ctx.fillRect(18,15,2,2);
   ctx.fillStyle='#'+u.jersey;ctx.fillRect(10,22,12,9);ctx.fillStyle='#'+u.shorts;ctx.fillRect(10,31,5,6);ctx.fillRect(17,31,5,6);
   return canvas.toDataURL()
 }
 function layer(key,palette,from=0,offset=0){
   const src=textures[key];if(!src)return;
   for(let i=from*128;i<src.length;i+=4){
    if(!src[i+3]||i+offset*128>=pixels.length)continue;
    let x=(i>>2)%32,y=i>>7;
    const color=typeof palette==='function'?palette(src[i],x,y):palette[src[i]];
    if(color)pixels.set(color,i+offset*128)
   }
 }
 const dark=rgb('090912'),swatch=(color,white=false)=>({0:dark,163:rgb(color,.73),219:rgb(color),255:rgb(white?'FFFFFF':color,white?1:1.18)});
 if(!small){
   layer('idle',(id,x,y)=>{
    const side=x<16?'R_':'L_';
    const arm=hex(s[side+(y<=15?'Shoulder':y<=17?'Elbow':'Wrist')],skin);
    const leg=hex(s[side+(y<=25?'Knee':'Shin')],skin);
    const shirt=y<=20?u.jersey:u.shorts;
    if(!id)return dark;
    if(y>=28)return rgb(id===205?s.soleC||'151521':id===200?s.laceC||'FFFFFF':s.shoeC||'FFFFFF');
    if(y>=24&&(x<=13||x>=18))return rgb(y===27?s.sockC||'FFFFFF':leg,id===35?.72:1);
    if((x<=11||x>=20)&&y<20)return rgb(x<=7||x>=24?skin:arm,id===215||id===30?.7:1);
    if(y<17&&(id===5||id===10))return rgb(u.jerseyCollar);
    if(y<20&&(x===12||x===19))return rgb(u.jerseyStripe);
    if(y>=21&&(x===11||x===20))return rgb(u.shortsStripe);
    return rgb(shirt,id===30||id===35?.72:1);
   },14,8)
 }else{
   for(let [key,col] of [['left_shoulder',s.L_Shoulder||skin],['right_shoulder',s.R_Shoulder||skin],['jersey',u.jersey],['collar',u.jerseyCollar],['stripe',u.jerseyStripe]])layer(key,{...swatch(col),255:rgb(col)});
 }
 layer('head',swatch(skin));
 layer('eye_white',{255:rgb('FFFFFF')});layer('eye_color',{255:rgb(a.eyeC||'272430')});
 layer(a.unibrow?'unibrow_color':'brow_color',{255:rgb(a.browC||'36293D')});
 layer('f'+a.fHair,swatch(a.fHairC));
 layer('h'+a.hair?.slice(-4),swatch(a.hairC));
 for(const key of ['headAcc','headAcc2'])layer('a'+s[key],swatch(s[key+'C']||'FFFFFF',true));
 ctx.putImageData(frame,0,0);
 if(!small){
   const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
   const number=r.num===100?'00':String(r.num);
   ctx.fillStyle='#'+u.jerseyNumber;
   [...number].forEach((n,i)=>[...(digits[n]||'')].forEach((b,j)=>{if(b==='1')ctx.fillRect((number.length===1?15:12)+i*4+j%3,24+Math.floor(j/3),1,1)}));
 }
 if(Object.keys(pictures).length>1800)for(const k in pictures)delete pictures[k];
 return pictures[cache]=canvas.toDataURL();
}
