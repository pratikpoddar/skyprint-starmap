(function(){
const R=Math.PI/180;
const THEMES={
 midnight:{name:'Midnight',bg:'#0b1226',bg2:'#101b3a',map:'#070d1c',map2:'#0d1733',star:'color',line:'rgba(160,180,230,0.38)',text:'#f2ead7',sub:'#b9b6aa',accent:'#d9b86c',mw:'200,215,255',mwA:0.05,planet:'color',ring:'#d9b86c'},
 ink:{name:'Black ink',bg:'#050505',bg2:'#0c0c0c',map:'#000',map2:'#0a0a0a',star:'#ffffff',line:'rgba(255,255,255,0.35)',text:'#ffffff',sub:'#bdbdbd',accent:'#ffffff',mw:'255,255,255',mwA:0.045,planet:'color',ring:'#ffffff'},
 paper:{name:'Paper (ink-saving)',bg:'#f6f1e5',bg2:'#f6f1e5',map:'#f6f1e5',map2:'#f6f1e5',star:'#1a2340',line:'rgba(26,35,64,0.38)',text:'#1a2340',sub:'#5a6178',accent:'#1a2340',mw:'26,35,64',mwA:0.0,planet:'ink',ring:'#1a2340'},
 rose:{name:'Rose gold',bg:'#22101f',bg2:'#331a2e',map:'#160a15',map2:'#241325',star:'#ffe9dc',line:'rgba(240,190,170,0.38)',text:'#f6dccf',sub:'#c9a99d',accent:'#e8b4a0',mw:'255,200,190',mwA:0.05,planet:'color',ring:'#e8b4a0'},
 forest:{name:'Forest',bg:'#0b1d17',bg2:'#12302a',map:'#07130f',map2:'#0d2019',star:'#f2f7dc',line:'rgba(200,220,160,0.36)',text:'#e9f0d2',sub:'#a9b890',accent:'#c8d9a0',mw:'210,235,190',mwA:0.05,planet:'color',ring:'#c8d9a0'},
 blueprint:{name:'Blueprint',bg:'#0f3a6e',bg2:'#14478a',map:'#0b2f5c',map2:'#0f3a6e',star:'#ffffff',line:'rgba(255,255,255,0.5)',text:'#ffffff',sub:'#bcd3ee',accent:'#ffffff',mw:'255,255,255',mwA:0.05,planet:'ink',ring:'#ffffff'},
 dusk:{name:'Dusk',bg:'#1d1245',bg2:'#5a2a6b',map:'#150c33',map2:'#2b1650',star:'color',line:'rgba(255,200,230,0.4)',text:'#ffeef5',sub:'#e0b8d0',accent:'#ffb3c8',mw:'255,210,240',mwA:0.06,planet:'color',ring:'#ffb3c8'}
};
const FONTS={
 classic:{name:'Classic serif',title:'"Cormorant Garamond", "Playfair Display", Georgia, serif',body:'"Cormorant Garamond", Georgia, serif',tw:600,caps:true,track:0.14},
 modern:{name:'Modern sans',title:'Montserrat, "Helvetica Neue", Arial, sans-serif',body:'Montserrat, "Helvetica Neue", Arial, sans-serif',tw:500,caps:true,track:0.18},
 script:{name:'Script title',title:'"Great Vibes", "Snell Roundhand", cursive',body:'"Cormorant Garamond", Georgia, serif',tw:400,caps:false,track:0.02}
};
const PLANETC={Mercury:'#c9c3b8',Venus:'#fff3c4',Mars:'#ff8a63',Jupiter:'#f4dcae',Saturn:'#ecd58c',Sun:'#ffd070'};
function bvColor(bv){
  const stops=[[-0.3,[155,176,255]],[0.0,[190,205,255]],[0.35,[235,238,255]],[0.6,[255,244,232]],[0.9,[255,222,170]],[1.4,[255,190,120]],[2,[255,160,90]]];
  if(bv<=stops[0][0])return stops[0][1]; for(let i=1;i<stops.length;i++){ if(bv<=stops[i][0]){const a=stops[i-1],b=stops[i],t=(bv-a[0])/(b[0]-a[0]);return a[1].map((v,k)=>Math.round(v+(b[1][k]-v)*t));}} return stops[stops.length-1][1];
}
function track(ctx,text,x,y,tr,align){
  // manual letter-spacing; tr in px
  const chars=[...text]; const ws=chars.map(c=>ctx.measureText(c).width);
  const total=ws.reduce((a,b)=>a+b,0)+tr*(chars.length-1);
  let cx=align==='center'?x-total/2:align==='right'?x-total:x;
  const old=ctx.textAlign; ctx.textAlign='left';
  chars.forEach((c,i)=>{ctx.fillText(c,cx,y);cx+=ws[i]+tr;});
  ctx.textAlign=old; return total;
}
function trackW(ctx,text,tr){const chars=[...text];return chars.reduce((a,c)=>a+ctx.measureText(c).width,0)+tr*(chars.length-1);}
function wrap(ctx,text,maxW){
  const out=[]; text.split('\n').forEach(par=>{
    const words=par.split(/\s+/).filter(Boolean); let line='';
    if(!words.length){out.push('');return;}
    words.forEach(w=>{const t=line?line+' '+w:w; if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w;}else line=t;});
    out.push(line);
  }); return out;
}
// layout helper, shared by renderer
function layout(tw,th,bleed){
  const u=tw/1000;
  const textH=Math.max(300*u, 0);
  let d=Math.min(0.78*tw, th-(85+60)*u-textH-2*(52*u));
  d=Math.max(d,300*u);
  const R_=d/2, Rr=R_+52*u;
  const cx=bleed+tw/2, cy=bleed+85*u+Rr;
  return {u,d,R:R_,Rr,cx,cy};
}
function drawPoster(ctx,W,H,s,bleed,assets){
  bleed=bleed||0; const tw=W-2*bleed, th=H-2*bleed;
  const T=THEMES[s.theme]||THEMES.midnight, F=FONTS[s.font]||FONTS.classic;
  const L=layout(tw,th,bleed), u=L.u, {cx,cy,R:Rad,Rr}=L;
  // background
  ctx.save();
  let g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,T.bg2); g.addColorStop(1,T.bg);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // frame
  ctx.strokeStyle=T.accent; ctx.lineWidth=2*u; ctx.globalAlpha=0.9;
  const fi=bleed+28*u; ctx.strokeRect(fi,fi,tw-56*u,th-56*u);
  ctx.lineWidth=0.8*u; ctx.globalAlpha=0.6; const fi2=bleed+38*u; ctx.strokeRect(fi2,fi2,tw-76*u,th-76*u);
  ctx.globalAlpha=1; ctx.restore();

  // ---- sky
  const frame=Astro.Frame(s._utc,s.lat,s.lon);
  const proj=(alt,az)=>{ let rr=Rad*Math.tan((90-alt)*R/2); if(!isFinite(rr)||rr>40*Rad)rr=40*Rad; return [cx-rr*Math.sin(az*R), cy-rr*Math.cos(az*R)]; };
  ctx.save(); ctx.beginPath(); ctx.arc(cx,cy,Rad,0,2*Math.PI); ctx.clip();
  g=ctx.createRadialGradient(cx,cy,0,cx,cy,Rad); g.addColorStop(0,T.map2); g.addColorStop(1,T.map);
  ctx.fillStyle=g; ctx.fillRect(cx-Rad,cy-Rad,2*Rad,2*Rad);
  // milky way
  if(s.showMW && T.mwA>0 && window.MW){
    ['ol1','ol2','ol3','ol4','ol5'].forEach((k,idx)=>{
      const polys=MW[k]; if(!polys)return;
      ctx.fillStyle='rgba('+T.mw+','+(T.mwA*(idx===0?1:0.9))+')';
      polys.forEach(poly=>{
        ctx.beginPath(); poly.forEach((p,i)=>{const aa=frame.altazJ2000(p[0],p[1]); const q=proj(aa[0],aa[1]); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}); ctx.closePath(); ctx.fill();
      });
    });
  }
  // rings
  if(s.showRings){
    ctx.strokeStyle=T.line; ctx.lineWidth=0.8*u; ctx.setLineDash([4*u,6*u]);
    [30,60].forEach(a=>{const rr=Rad*Math.tan((90-a)*R/2); ctx.beginPath(); ctx.arc(cx,cy,rr,0,2*Math.PI); ctx.stroke();});
    ctx.setLineDash([]);
    for(let az=0;az<360;az+=30){const p=proj(0,az); ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(p[0],p[1]); ctx.globalAlpha=0.5; ctx.stroke(); ctx.globalAlpha=1;}
  }
  // constellation lines
  if(s.showLines){
    ctx.strokeStyle=T.line; ctx.lineWidth=Math.max(1,1.3*u); ctx.lineCap='round';
    for(const k in SKY.lines){ SKY.lines[k].forEach(seg=>{
      let prev=null,pa=null; ctx.beginPath(); let any=false;
      seg.forEach(pt=>{const aa=frame.altazJ2000(pt[0],pt[1]); const q=proj(aa[0],aa[1]);
        if(pa && (aa[0]>-3||pa[0]>-3)){ctx.moveTo(prev[0],prev[1]);ctx.lineTo(q[0],q[1]);any=true;}
        prev=q;pa=aa;});
      if(any)ctx.stroke();
    });}
  }
  // stars
  const lim=s.magLimit; const stars=SKY.stars; const vis=[];
  for(let i=0;i<stars.length;i++){const st=stars[i]; if(st[2]>lim)continue; const aa=frame.altazJ2000(st[0],st[1]); if(aa[0]<-1)continue; vis.push([aa,st]);}
  vis.sort((a,b)=>b[1][2]-a[1][2]);
  const sc=u*(s.starScale||1);
  vis.forEach(([aa,st])=>{
    const q=proj(aa[0],aa[1]); const m=st[2];
    let r=sc*(0.5+0.3*(6.4-m)**1.3); if(r<0.55*u)r=0.55*u;
    let col; if(T.star==='color'){const c=bvColor(st[3]); col='rgb('+c[0]+','+c[1]+','+c[2]+')';} else col=T.star;
    if(m<2.4 && T.star==='color'||m<2.4){
      const gr=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],r*3.2); gr.addColorStop(0,col); gr.addColorStop(0.25,col); gr.addColorStop(1,'rgba(0,0,0,0)');
      ctx.globalAlpha=T.star==='color'?0.28:0.12; ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(q[0],q[1],r*3.2,0,2*Math.PI); ctx.fill(); ctx.globalAlpha=1;
    }
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(q[0],q[1],r,0,2*Math.PI); ctx.fill();
  });
  // planets & moon
  if(s.showPlanets){
    Astro.bodies(s._utc).forEach(b=>{
      const p=Astro.Frame(s._utc,s.lat,s.lon); // reuse for date coords
      let aa=p.altazDate(b.ra*R,b.dec*R);
      if(b.kind==='moon'){ const par=Math.asin(Math.min(1,Math.cos(aa[0]*R)/b.dist))/R; aa=[aa[0]-par,aa[1]]; }
      if(aa[0]<0.5)return;
      if(b.kind==='sun')return;
      const q=proj(aa[0],aa[1]);
      if(b.kind==='moon'){
        const r=15*u; ctx.save(); ctx.translate(q[0],q[1]);
        ctx.fillStyle=T.planet==='ink'?'rgba(26,35,64,0.18)':'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(0,0,r,0,2*Math.PI); ctx.fill();
        ctx.strokeStyle=T.planet==='ink'?T.star:'rgba(255,255,255,0.35)'; ctx.lineWidth=0.8*u; ctx.stroke();
        if(!b.waxing)ctx.scale(-1,1);
        const k=b.illum, rx=r*Math.abs(1-2*k);
        ctx.beginPath(); ctx.arc(0,0,r,-Math.PI/2,Math.PI/2,false);
        if(k<0.5)ctx.ellipse(0,0,rx,r,0,Math.PI/2,-Math.PI/2,true); else ctx.ellipse(0,0,rx,r,0,Math.PI/2,Math.PI*1.5,false);
        ctx.closePath(); ctx.fillStyle=T.planet==='ink'?T.star:'#f3efe0'; ctx.fill(); ctx.restore();
        if(s.showNames){ctx.fillStyle=T.sub;ctx.font=(15*u)+'px '+F.body;ctx.textAlign='center';ctx.fillText('Moon',q[0],q[1]+r+18*u);}
      } else {
        const r=6.2*u; ctx.beginPath(); ctx.arc(q[0],q[1],r,0,2*Math.PI);
        if(T.planet==='ink'){ctx.fillStyle=T.bg;ctx.fill();ctx.strokeStyle=T.star;ctx.lineWidth=1.6*u;ctx.stroke();ctx.beginPath();ctx.arc(q[0],q[1],r*0.4,0,2*Math.PI);ctx.fillStyle=T.star;ctx.fill();}
        else{ctx.fillStyle=PLANETC[b.name];ctx.fill();ctx.strokeStyle=PLANETC[b.name];ctx.lineWidth=1*u;ctx.globalAlpha=0.5;ctx.beginPath();ctx.arc(q[0],q[1],r*1.9,0,2*Math.PI);ctx.stroke();ctx.globalAlpha=1;}
        if(s.showNames){ctx.fillStyle=T.sub;ctx.font=(15*u)+'px '+F.body;ctx.textAlign='center';ctx.fillText(b.name,q[0],q[1]+r+20*u);}
      }
    });
  }
  // labels
  if(s.showNames){
    ctx.fillStyle=T.sub; ctx.font=(15*u)+'px '+F.body; ctx.textAlign='left';
    SKY.names.forEach(n=>{ if(n[3]>lim)return; const aa=frame.altazJ2000(n[0],n[1]); if(aa[0]<4)return; const q=proj(aa[0],aa[1]); if(Math.hypot(q[0]-cx,q[1]-cy)>Rad*0.94)return; ctx.fillText(n[2],q[0]+8*u,q[1]-6*u);});
  }
  if(s.showLabels){
    ctx.fillStyle=T.accent; ctx.globalAlpha=0.75; ctx.font=(13*u)+'px '+F.body; ctx.textAlign='center';
    SKY.labels.forEach(l=>{const aa=frame.altazJ2000(l[1],l[2]); if(aa[0]<12)return; const q=proj(aa[0],aa[1]); if(Math.hypot(q[0]-cx,q[1]-cy)>Rad*0.9)return; track(ctx,l[0].toUpperCase(),q[0],q[1],1.5*u,'center');});
    ctx.globalAlpha=1;
  }
  ctx.restore();
  // ring + ticks + compass
  ctx.strokeStyle=T.ring; ctx.lineWidth=3*u; ctx.beginPath(); ctx.arc(cx,cy,Rad,0,2*Math.PI); ctx.stroke();
  ctx.lineWidth=0.9*u; ctx.beginPath(); ctx.arc(cx,cy,Rad+14*u,0,2*Math.PI); ctx.stroke();
  for(let a=0;a<360;a+=5){const major=a%90===0, mid=a%10===0; const r1=Rad+14*u, r2=r1+(major?0:mid?7*u:4*u); if(major)continue;
    ctx.lineWidth=(mid?1.2:0.8)*u; ctx.beginPath(); ctx.moveTo(cx-r1*Math.sin(a*R),cy-r1*Math.cos(a*R)); ctx.lineTo(cx-r2*Math.sin(a*R),cy-r2*Math.cos(a*R)); ctx.stroke();}
  ctx.fillStyle=T.accent; ctx.font='600 '+(22*u)+'px '+F.title; ctx.textAlign='center'; ctx.textBaseline='middle';
  [['N',0],['E',90],['S',180],['W',270]].forEach(([c,a])=>{const r=Rad+34*u; ctx.fillText(c,cx-r*Math.sin(a*R),cy-r*Math.cos(a*R)+1*u);});
  ctx.textBaseline='alphabetic';
  // ---- text
  const midX=bleed+tw/2, maxW=tw*0.78; let y=cy+Rr+60*u;
  // info block anchored at bottom
  const info=[]; if(s.showDate&&s.dateLine)info.push([s.dateLine,30,1]); if(s.showPlace&&s.placeLine)info.push([s.placeLine,24,0.8]); if(s.showCoords&&s.coordLine)info.push([s.coordLine,19,0.6]);
  const infoH=info.length?info.reduce((a,i)=>a+i[1]*u*1.45,0)+30*u:0;
  const bottom=bleed+th-62*u;
  // title
  ctx.fillStyle=T.text; ctx.textAlign='center';
  let title=(s.title||'').trim(); if(F.caps)title=title.toUpperCase();
  if(title){
    let fs=(F.caps?64:110)*u; const tr=F.track;
    for(;fs>20*u;fs-=2*u){ctx.font=F.tw+' '+fs+'px '+F.title; if(trackW(ctx,title,fs*tr)<=tw*0.82)break;}
    ctx.font=F.tw+' '+fs+'px '+F.title; y+=fs*0.75; track(ctx,title,midX,y,fs*tr,'center'); y+=fs*0.25;
  }
  // divider
  y+=26*u; ctx.strokeStyle=T.accent; ctx.lineWidth=1.2*u; ctx.globalAlpha=0.8;
  ctx.beginPath(); ctx.moveTo(midX-60*u,y); ctx.lineTo(midX-8*u,y); ctx.moveTo(midX+8*u,y); ctx.lineTo(midX+60*u,y); ctx.stroke();
  ctx.fillStyle=T.accent; ctx.beginPath(); ctx.moveTo(midX,y-5*u); ctx.lineTo(midX+4*u,y); ctx.lineTo(midX,y+5*u); ctx.lineTo(midX-4*u,y); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1;
  // message
  const msg=(s.message||'').trim();
  if(msg){
    let mfs=30*u; ctx.font='italic 400 '+mfs+'px '+FONTS.classic.body; ctx.fillStyle=T.text;
    let lines=wrap(ctx,msg,maxW); const room=bottom-infoH-(y+30*u);
    while(lines.length*mfs*1.3>room&&mfs>14*u){mfs-=2*u;ctx.font='italic 400 '+mfs+'px '+FONTS.classic.body;lines=wrap(ctx,msg,maxW);}
    let my=y+22*u+mfs; lines.forEach(l=>{ctx.fillText(l,midX,my);my+=mfs*1.3;});
  }
  // info
  let iy=bottom-(info.reduce((a,i)=>a+i[1]*u*1.45,0))+ (info.length?info[0][1]*u:0);
  info.forEach((it,i)=>{ctx.fillStyle=i===0?T.text:T.sub; ctx.font=(i===0?500:400)+' '+(it[1]*u)+'px '+F.body; const t=F.caps?it[0].toUpperCase():it[0]; track(ctx,t,midX,iy,it[1]*u*(F.caps?0.14:0.04),'center'); iy+=it[1]*u*1.45;});
}
window.StarRender={THEMES,FONTS,drawPoster,layout};
})();
