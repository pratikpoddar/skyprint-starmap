// Astronomy helpers: time, precession, alt/az, low-precision Sun/Moon/planets (Schlyter).
(function(){
const R=Math.PI/180, D=180/Math.PI;
const norm=a=>((a%360)+360)%360;
function jd(ms){return ms/86400000+2440587.5;}
function gmst(j){return norm(280.46061837+360.98564736629*(j-2451545));}
function tzOffsetMin(utcMs,tz){
  const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
  const p={};f.formatToParts(new Date(utcMs)).forEach(x=>p[x.type]=+x.value);
  const asUtc=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
  return (asUtc-Math.floor(utcMs/1000)*1000)/60000;
}
function localToUtc(y,mo,d,h,mi,tz){
  const dt=new Date(Date.UTC(2000,mo-1,d,h,mi));dt.setUTCFullYear(y);
  const guess=dt.getTime();
  let utc=guess-tzOffsetMin(guess,tz)*60000;
  utc=guess-tzOffsetMin(utc,tz)*60000;
  return utc;
}
// precess J2000 equatorial (deg) to date, returns [ra,dec] radians
function precessFn(j){
  const T=(j-2451545)/36525;
  const ze=(2306.2181*T+0.30188*T*T)/3600*R, z=(2306.2181*T+1.09468*T*T)/3600*R, th=(2004.3109*T-0.42665*T*T)/3600*R;
  const ct=Math.cos(th), st=Math.sin(th);
  return function(raD,decD){
    const ra=raD*R,dec=decD*R;
    const A=Math.cos(dec)*Math.sin(ra+ze);
    const B=ct*Math.cos(dec)*Math.cos(ra+ze)-st*Math.sin(dec);
    const C=st*Math.cos(dec)*Math.cos(ra+ze)+ct*Math.sin(dec);
    return [Math.atan2(A,B)+z, Math.asin(Math.max(-1,Math.min(1,C)))];
  };
}
function Frame(utcMs,latD,lonD){
  const J=jd(utcMs); const lst=norm(gmst(J)+lonD)*R; const lat=latD*R;
  const sl=Math.sin(lat), cl=Math.cos(lat); const prec=precessFn(J);
  function altaz(ra,dec){ // radians (of date)
    const H=lst-ra; const sd=Math.sin(dec), cd=Math.cos(dec);
    const sa=sd*sl+cd*cl*Math.cos(H);
    const alt=Math.asin(Math.max(-1,Math.min(1,sa)));
    const az=Math.atan2(-cd*Math.sin(H), sd*cl-cd*sl*Math.cos(H));
    return [alt*D, norm(az*D)];
  }
  return {J, altazJ2000(raD,decD){const p=prec(raD,decD);return altaz(p[0],p[1]);}, altazDate:altaz, lst};
}
// Planets
const EL={
 Mercury:d=>[48.3313+3.24587e-5*d,7.0047+5e-8*d,29.1241+1.01444e-5*d,0.387098,0.205635+5.59e-10*d,168.6562+4.0923344368*d],
 Venus:d=>[76.6799+2.4659e-5*d,3.3946+2.75e-8*d,54.891+1.38374e-5*d,0.72333,0.006773-1.302e-9*d,48.0052+1.6021302244*d],
 Mars:d=>[49.5574+2.11081e-5*d,1.8497-1.78e-8*d,286.5016+2.92961e-5*d,1.523688,0.093405+2.516e-9*d,18.6021+0.5240207766*d],
 Jupiter:d=>[100.4542+2.76854e-5*d,1.303-1.557e-7*d,273.8777+1.64505e-5*d,5.20256,0.048498+4.469e-9*d,19.895+0.0830853001*d],
 Saturn:d=>[113.6634+2.3898e-5*d,2.4886-1.081e-7*d,339.3939+2.97661e-5*d,9.55475,0.055546-9.499e-9*d,316.967+0.0334442282*d]
};
function kepler(M,e){M=norm(M)*R;let E=M+e*Math.sin(M)*(1+e*Math.cos(M));for(let i=0;i<8;i++){E=E-(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));}return E;}
function orbit(el){
  const [N,i,w,a,e,M]=el; const E=kepler(M,e);
  const xv=a*(Math.cos(E)-e), yv=a*Math.sqrt(1-e*e)*Math.sin(E);
  const v=Math.atan2(yv,xv)*D, r=Math.hypot(xv,yv);
  return {N,i,w,a,e,M,v,r};
}
function sunPos(d){
  const w=282.9404+4.70935e-5*d,e=0.016709-1.151e-9*d,M=356.047+0.9856002585*d;
  const E=kepler(M,e); const xv=Math.cos(E)-e, yv=Math.sqrt(1-e*e)*Math.sin(E);
  const v=Math.atan2(yv,xv)*D, r=Math.hypot(xv,yv); const lon=norm(v+w)*R;
  return {x:r*Math.cos(lon), y:r*Math.sin(lon), lon:norm(v+w), Ls:norm(w+M), Ms:norm(M)};
}
function eclToEq(x,y,z,ecl){
  const xe=x, ye=y*Math.cos(ecl)-z*Math.sin(ecl), ze=y*Math.sin(ecl)+z*Math.cos(ecl);
  return [norm(Math.atan2(ye,xe)*D), Math.atan2(ze,Math.hypot(xe,ye))*D];
}
function bodies(utcMs){
  const J=jd(utcMs), d=J-2451543.5, ecl=(23.4393-3.563e-7*d)*R;
  const sun=sunPos(d); const out=[];
  const sEq=eclToEq(sun.x,sun.y,0,ecl); out.push({name:'Sun',ra:sEq[0],dec:sEq[1],kind:'sun'});
  for(const name in EL){
    const o=orbit(EL[name](d)); const {N,i,w,v,r}=o;
    const nr=N*R, ir=i*R, vw=(v+w)*R;
    const xh=r*(Math.cos(nr)*Math.cos(vw)-Math.sin(nr)*Math.sin(vw)*Math.cos(ir));
    const yh=r*(Math.sin(nr)*Math.cos(vw)+Math.cos(nr)*Math.sin(vw)*Math.cos(ir));
    const zh=r*Math.sin(vw)*Math.sin(ir);
    const eq=eclToEq(xh+sun.x,yh+sun.y,zh,ecl);
    out.push({name,ra:eq[0],dec:eq[1],kind:'planet'});
  }
  // Moon
  const Nm=125.1228-0.0529538083*d, im=5.1454, wm=318.0634+0.1643573223*d, am=60.2666, em=0.0549, Mm=115.3654+13.0649929509*d;
  const om=orbit([Nm,im,wm,am,em,Mm]);
  const Lm=norm(Mm+wm+Nm), Ls=sun.Ls, Ms=sun.Ms, Dm=Lm-Ls, F=Lm-Nm;
  const s=x=>Math.sin(x*R);
  let dlon=-1.274*s(Mm-2*Dm)+0.658*s(2*Dm)-0.186*s(Ms)-0.059*s(2*Mm-2*Dm)-0.057*s(Mm-2*Dm+Ms)+0.053*s(Mm+2*Dm)+0.046*s(2*Dm-Ms)+0.041*s(Mm-Ms)-0.035*s(Dm)-0.031*s(Mm+Ms)-0.015*s(2*F-2*Dm)+0.011*s(Mm-4*Dm);
  let dlat=-0.173*s(F-2*Dm)-0.055*s(Mm-F-2*Dm)-0.046*s(Mm+F-2*Dm)+0.033*s(F+2*Dm)+0.017*s(2*Mm+F);
  const nr=om.N*R, ir=om.i*R, vw=(om.v+om.w)*R, r=om.r;
  const xh=r*(Math.cos(nr)*Math.cos(vw)-Math.sin(nr)*Math.sin(vw)*Math.cos(ir));
  const yh=r*(Math.sin(nr)*Math.cos(vw)+Math.cos(nr)*Math.sin(vw)*Math.cos(ir));
  const zh=r*Math.sin(vw)*Math.sin(ir);
  let lon=Math.atan2(yh,xh)*D+dlon, lat=Math.atan2(zh,Math.hypot(xh,yh))*D+dlat;
  const xm=r*Math.cos(lat*R)*Math.cos(lon*R), ym=r*Math.cos(lat*R)*Math.sin(lon*R), zm=r*Math.sin(lat*R);
  const meq=eclToEq(xm,ym,zm,ecl);
  const elong=norm(lon-sun.lon); // 0 new, 180 full
  out.push({name:'Moon',ra:meq[0],dec:meq[1],kind:'moon',dist:r,illum:(1-Math.cos(elong*R))/2,waxing:elong<180,elong});
  return out;
}
window.Astro={jd,gmst,Frame,bodies,localToUtc,tzOffsetMin,norm};
})();
