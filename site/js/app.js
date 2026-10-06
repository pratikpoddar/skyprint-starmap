(function(){
const $=id=>document.getElementById(id);
const SIZES=[['5x7 in',5,7],['8x10 in',8,10],['8.5x11 in (US Letter / KDP)',8.5,11],['11x14 in',11,14],['12x16 in',12,16],['16x20 in',16,20],['18x24 in',18,24],['24x36 in',24,36],['A4',8.27,11.69],['A3',11.69,16.54],['A2',16.54,23.39]];
const S={title:'Under the same sky',message:'The night sky over Bengaluru on the evening everything began.',date:'',time:'21:00',tz:'Asia/Kolkata',lat:12.9719,lon:77.5946,placeLabel:'Bengaluru, Karnataka, India',
 dateLine:'',placeLine:'',coordLine:'',showDate:true,showPlace:true,showCoords:true,theme:'midnight',font:'classic',showLines:true,showLabels:false,showNames:false,showPlanets:true,showMW:true,showRings:false,magLimit:6,size:'1',orient:'portrait',bleed:false};
const dirty={dateLine:false,placeLine:false,coordLine:false};
const mobile=/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent);
const T=StarRender.THEMES,F=StarRender.FONTS;
function pad(n){return String(n).padStart(2,'0');}
let timer=null;
(function init(){
  const now=new Date(); S.date=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
  try{S.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||S.tz;}catch(e){}
  // load state from hash
  if(location.hash.length>2){try{const o=JSON.parse(decodeURIComponent(atob(location.hash.slice(1))));Object.assign(S,o.s);Object.assign(dirty,o.d||{});}catch(e){}}
  // tz list
  let zones=[];try{zones=Intl.supportedValuesOf('timeZone');}catch(e){zones=['UTC','Asia/Kolkata','America/New_York','America/Los_Angeles','Europe/London','Europe/Paris','Asia/Dubai','Asia/Singapore','Asia/Tokyo','Australia/Sydney'];}
  if(zones.indexOf(S.tz)<0)zones.unshift(S.tz); if(zones.indexOf('UTC')<0)zones.push('UTC');
  $('tz').innerHTML=zones.map(z=>'<option>'+z+'</option>').join('');
  $('size').innerHTML=SIZES.map((s,i)=>'<option value="'+i+'">'+s[0]+'</option>').join('');
  $('font').innerHTML=Object.keys(F).map(k=>'<option value="'+k+'">'+F[k].name+'</option>').join('');
  $('themes').innerHTML=Object.keys(T).map(k=>{const t=T[k];return '<button type="button" class="sw" data-t="'+k+'" title="'+t.name+'" aria-label="'+t.name+'" style="background:linear-gradient(135deg,'+t.bg2+','+t.bg+');"><span style="position:absolute;inset:14px;border-radius:50%;background:'+t.accent+'"></span></button>';}).join('');
  $('themes').addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;S.theme=b.dataset.t;sync();schedule();});
  ['title','message','date','time','tz','lat','lon','dateLine','placeLine','coordLine','font','size','orient'].forEach(id=>$(id).addEventListener('input',e=>{
    const v=$(id).value;
    if(id==='lat'||id==='lon'){S[id]=parseFloat(v);if(isNaN(S[id]))return;S.placeLabel=S.placeLabel||'';}
    else S[id]=v;
    if(['dateLine','placeLine','coordLine'].indexOf(id)>=0)dirty[id]=true;
    if(id==='lat'||id==='lon'||id==='date'||id==='time'||id==='tz')autoLines(); schedule();}));
  ['showDate','showPlace','showCoords','showLines','showLabels','showNames','showPlanets','showMW','showRings','bleed'].forEach(id=>$(id).addEventListener('change',()=>{S[id]=$(id).checked;schedule();}));
  $('magLimit').addEventListener('input',()=>{S.magLimit=parseFloat($('magLimit').value);$('magOut').textContent=S.magLimit.toFixed(1);schedule();});
  $('dlPdf').onclick=()=>exportFile('pdf'); $('dlPng').onclick=()=>exportFile('png');
  $('copyLink').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(location.href).then(()=>{$('copyLink').textContent='Link copied';setTimeout(()=>$('copyLink').textContent='Copy link to this map',1800);});track('share',{method:'copy'});};
  $('wa').addEventListener('click',()=>track('share',{method:'whatsapp'}));
  $('geo').onclick=()=>{ if(!navigator.geolocation){$('placeNote').textContent='Location not available here.';return;} $('placeNote').textContent='Locating...';
    navigator.geolocation.getCurrentPosition(p=>{S.lat=+p.coords.latitude.toFixed(4);S.lon=+p.coords.longitude.toFixed(4);S.placeLabel='My location';S.tz=Intl.DateTimeFormat().resolvedOptions().timeZone||S.tz;$('placeNote').textContent='Using your current location.';dirty.placeLine=false;autoLines();sync();schedule();},()=>{$('placeNote').textContent='Could not get location. Search a city instead.';});};
  // geocode
  let gt=null;const res=$('results');
  $('place').addEventListener('input',()=>{clearTimeout(gt);const q=$('place').value.trim();if(q.length<2){res.hidden=true;return;}gt=setTimeout(()=>geocode(q),350);});
  $('place').addEventListener('focus',()=>$('place').select());
  document.addEventListener('click',e=>{if(!e.target.closest('.pl'))res.hidden=true;});
  res.addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;const r=JSON.parse(li.dataset.r);
    S.lat=+r.latitude.toFixed(4);S.lon=+r.longitude.toFixed(4);if(r.timezone)S.tz=r.timezone;
    S.placeLabel=[r.name,r.admin1,r.country].filter((x,i,a)=>x&&a.indexOf(x)===i).join(', ');
    $('place').value=S.placeLabel;res.hidden=true;dirty.placeLine=false;dirty.coordLine=false;autoLines();sync();schedule();track('place_selected');});
  autoLines(true); sync(); schedule();
  $('dlNote').textContent='';
})();
function geocode(q){
  fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&format=json&name='+encodeURIComponent(q)).then(r=>r.json()).then(j=>{
    const res=$('results'); const list=j.results||[];
    if(!list.length){res.innerHTML='<li>No match. Try a bigger nearby city, or type latitude and longitude below.</li>';res.hidden=false;return;}
    res.innerHTML=list.map(r=>'<li data-r=\''+JSON.stringify(r).replace(/'/g,'&#39;')+'\'>'+esc(r.name)+' <small>'+esc([r.admin1,r.country].filter(Boolean).join(', '))+'</small></li>').join(''); res.hidden=false;
  }).catch(()=>{$('placeNote').textContent='Place search is offline. Type latitude and longitude below.';});
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function fmtCoord(lat,lon){return Math.abs(lat).toFixed(4)+'\u00b0 '+(lat>=0?'N':'S')+'   '+Math.abs(lon).toFixed(4)+'\u00b0 '+(lon>=0?'E':'W');}
function fmtDate(){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(S.date); if(!m)return '';
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],12)); const ds=d.toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'});
  const tm=/^(\d{2}):(\d{2})/.exec(S.time||''); let ts=''; if(tm){const h=+tm[1];ts=' \u00b7 '+((h%12)||12)+':'+tm[2]+' '+(h<12?'AM':'PM');}
  return ds+ts;
}
function autoLines(){
  if(!dirty.dateLine)S.dateLine=fmtDate(); if(!dirty.placeLine)S.placeLine=S.placeLabel||''; if(!dirty.coordLine&&isFinite(S.lat)&&isFinite(S.lon))S.coordLine=fmtCoord(S.lat,S.lon);
  $('dateLine').value=S.dateLine;$('placeLine').value=S.placeLine;$('coordLine').value=S.coordLine;
}
function sync(){
  ['title','message','date','time','tz','dateLine','placeLine','coordLine','font','size','orient'].forEach(id=>{if($(id).value!==String(S[id]))$(id).value=S[id];});
  $('lat').value=S.lat;$('lon').value=S.lon;$('magLimit').value=S.magLimit;$('magOut').textContent=(+S.magLimit).toFixed(1);
  ['showDate','showPlace','showCoords','showLines','showLabels','showNames','showPlanets','showMW','showRings','bleed'].forEach(id=>$(id).checked=!!S[id]);
  document.querySelectorAll('.sw').forEach(b=>b.classList.toggle('on',b.dataset.t===S.theme));
  if(S.placeLabel&&!$('place').value)$('place').value=S.placeLabel;
}

function schedule(){clearTimeout(timer);timer=setTimeout(()=>{draw();saveHash();},80);}
function saveHash(){try{history.replaceState(null,'','#'+btoa(encodeURIComponent(JSON.stringify({s:S,d:dirty}))));$('wa').href='https://wa.me/?text='+encodeURIComponent('Look at this star map I made: '+location.href);}catch(e){}}
function utcOf(){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(S.date), t=/^(\d{2}):(\d{2})/.exec(S.time||'12:00'); if(!m||!t)return null;
  try{return Astro.localToUtc(+m[1],+m[2],+m[3],+t[1],+t[2],S.tz);}catch(e){return null;}
}
function dims(){const z=SIZES[+S.size]||SIZES[1];let w=z[1],h=z[2];if(S.orient==='landscape'){const t=w;w=h;h=t;}const b=S.bleed?0.125:0;return {w:w,h:h,b:b,name:z[0]};}
async function fonts(){try{await Promise.all(['600 40px "Cormorant Garamond"','italic 400 30px "Cormorant Garamond"','500 40px Montserrat','400 40px "Great Vibes"','400 20px Montserrat'].map(f=>document.fonts.load(f)));}catch(e){}}
async function draw(){
  const utc=utcOf(); if(utc===null||!isFinite(S.lat)||!isFinite(S.lon))return; S._utc=utc;
  await fonts();
  const d=dims(), cv=$('cv'); const pw=Math.min(980,Math.round((d.w+2*d.b)*Math.min(110,980/(d.w+2*d.b))));
  const scale=pw/(d.w+2*d.b); cv.width=Math.round((d.w+2*d.b)*scale); cv.height=Math.round((d.h+2*d.b)*scale);
  StarRender.drawPoster(cv.getContext('2d'),cv.width,cv.height,S,Math.round(d.b*scale));
  const sk=Astro.bodies(utc).find(b=>b.name==='Moon'); const fr=Astro.Frame(utc,S.lat,S.lon); const mAA=fr.altazDate(sk.ra*Math.PI/180,sk.dec*Math.PI/180);
  $('skyNote').textContent='Moon '+Math.round(sk.illum*100)+'% lit, '+(mAA[0]>0?'above':'below')+' the horizon at that moment. Local time converted to UTC: '+new Date(utc).toISOString().replace('T',' ').slice(0,16)+' UTC.';
  const dp=exportDims(); $('dlNote').textContent=d.name+(S.bleed?' + bleed':'')+', '+(S.orient)+': exports at '+dp.dpi+' DPI ('+dp.W+' x '+dp.H+' px).';
}
function exportDims(){
  const d=dims(); const tw=d.w+2*d.b, th=d.h+2*d.b; let dpi=300; const maxPx=mobile?16e6:60e6;
  while(dpi>100 && tw*dpi*th*dpi>maxPx)dpi-=10; return {dpi,W:Math.round(tw*dpi),H:Math.round(th*dpi),d};
}
function track(n,p){try{window.gtag&&gtag('event',n,p||{});}catch(e){}}
function slug(){return ((S.title||'star-map').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'star-map')+'-'+S.date;}
async function exportFile(kind){
  const btn=$(kind==='pdf'?'dlPdf':'dlPng'); const old=btn.textContent; btn.textContent='Rendering...'; btn.disabled=true; $('busy').hidden=false;
  await new Promise(r=>setTimeout(r,30));
  try{
    const utc=utcOf(); S._utc=utc; await fonts(); const e=exportDims(); const c=document.createElement('canvas'); c.width=e.W; c.height=e.H;
    StarRender.drawPoster(c.getContext('2d'),e.W,e.H,S,Math.round(e.d.b*e.dpi));
    if(kind==='png'){
      let blob=await new Promise(r=>c.toBlob(r,'image/png')); blob=await addDpi(blob,e.dpi); dl(blob,slug()+'.png');
    } else {
      const jsPDF=window.jspdf.jsPDF; const w=e.W/e.dpi,h=e.H/e.dpi;
      const pdf=new jsPDF({orientation:w>h?'landscape':'portrait',unit:'in',format:[w,h],compress:true});
      pdf.addImage(c.toDataURL('image/jpeg',0.95),'JPEG',0,0,w,h,undefined,'FAST');
      pdf.setProperties({title:S.title||'Star map',subject:'Night sky '+S.dateLine+' '+S.placeLine,creator:'Skyprint'});
      dl(pdf.output('blob'),slug()+'.pdf');
    }
    track('download_'+kind,{size:e.d.name,theme:S.theme,dpi:e.dpi});
  }catch(err){alert('Could not export at this size on this device. Try a smaller size.');console.error(err);}
  btn.textContent=old; btn.disabled=false; $('busy').hidden=true;
}
function crcT(){const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;}
async function addDpi(blob,dpi){
  try{const buf=new Uint8Array(await blob.arrayBuffer()); const ppm=Math.round(dpi/0.0254); const t=crcT();
  const chunk=new Uint8Array(21); const dv=new DataView(chunk.buffer); dv.setUint32(0,9); chunk.set([112,72,89,115],4); dv.setUint32(8,ppm); dv.setUint32(12,ppm); chunk[16]=1;
  let c=0xFFFFFFFF; for(let i=4;i<17;i++)c=t[(c^chunk[i])&255]^(c>>>8); dv.setUint32(17,(c^0xFFFFFFFF)>>>0);
  const at=33; const out=new Uint8Array(buf.length+21); out.set(buf.subarray(0,at),0); out.set(chunk,at); out.set(buf.subarray(at),at+21); return new Blob([out],{type:'image/png'});}catch(e){return blob;}
}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}
window.__skyprint={S,draw,exportDims};
})();
