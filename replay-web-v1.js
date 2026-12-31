// Privacy-safe route geometry and true recorded-time replay. No map tiles or data sent to third parties.
export const finite=x=>typeof x==='number'&&Number.isFinite(x);
const validCoord=p=>p&&finite(p.lat)&&p.lat>=-90&&p.lat<=90&&finite(p.lon)&&p.lon>=-180&&p.lon<=180;
export function normalizeRoute(input,{privateBackup=false}={}){
 if(!Array.isArray(input))return [];
 const base=privateBackup?input.find(p=>validCoord(p)&&finite(p.t))?.t:0;
 let prev=null,broken=true,clock=-Infinity;const out=[];
 for(const raw of input){
  if(!validCoord(raw)){broken=true;continue}
  let time=finite(raw.t)&&finite(base)?raw.t-base:null;
  if(time!==null&&(time<0||time<clock||time>7*86400)){time=null;broken=true}
  if(time!==null)clock=time;
  const gap=broken||raw.gap===true||raw.cut===true||raw.breakBefore===true||Boolean(prev&&finite(prev.t)&&time!==null&&time-prev.t>180);
  const p={lat:raw.lat,lon:raw.lon,t:time,gap,alt:finite(raw.alt)?raw.alt:null,spd:finite(raw.spd)?raw.spd:finite(raw.speed)?raw.speed:null,hr:finite(raw.hr)?raw.hr:finite(raw.heartRate)?raw.heartRate:null};
  out.push(p);prev=p;broken=false;
 }
 // A missing clock disables real-time interpolation for that route, but retains its visible geometry.
 return out;
}
export function timedTrack(points,offset){return Number.isFinite(offset)&&points.length>1&&points.every(p=>finite(p.t))&&points.at(-1).t>points[0].t;}
function longitudeDelta(lon,reference){return ((lon-reference+540)%360)-180;}
const rad=Math.PI/180;
function distance(a,b){const dlat=(b.lat-a.lat)*rad,dlon=longitudeDelta(b.lon,a.lon)*rad,q=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;return 6371000*2*Math.atan2(Math.sqrt(Math.min(1,q)),Math.sqrt(Math.max(0,1-q)))}
export function sampleAt(points,t){
 if(!points.length||!finite(t)||t<points[0].t||t>points.at(-1).t)return null;
 let lo=0,hi=points.length-1;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(points[mid].t<=t)lo=mid;else hi=mid-1}
 const a=points[lo],b=points[lo+1];if(t===a.t||!b)return {...a,grade:null};
 const dt=b.t-a.t;if(b.gap||dt<=0||dt>180)return null;
 const f=(t-a.t)/dt,lerp=(k)=>finite(a[k])&&finite(b[k])?a[k]+f*(b[k]-a[k]):null;
 const metres=distance(a,b);
 return {lat:lerp('lat'),lon:((a.lon+longitudeDelta(b.lon,a.lon)*f+540)%360)-180,t,alt:lerp('alt'),spd:lerp('spd'),hr:lerp('hr'),grade:metres>=20&&finite(a.alt)&&finite(b.alt)?100*(b.alt-a.alt)/metres:null};
}
export function replayRange(tracks){const timed=tracks.filter(t=>timedTrack(t.points,t.offset));if(!timed.length)return null;return {start:Math.min(...timed.map(t=>t.points[0].t+t.offset)),end:Math.max(...timed.map(t=>t.points.at(-1).t+t.offset))};}
export function projector(tracks,width,height,mode){
 const all=tracks.flatMap(t=>t.points);if(!all.length)return null;
 const ref=all[0],cos=Math.max(.02,Math.cos(ref.lat*rad));let altMin=Infinity;
 for(const p of all)if(finite(p.alt))altMin=Math.min(altMin,p.alt);
 if(!finite(altMin))altMin=0;
 function raw(p){const x=longitudeDelta(p.lon,ref.lon)*111195*cos,y=(ref.lat-p.lat)*111195;return mode==='3d'?[x*.85-y*.36,x*.25+y*.62-(finite(p.alt)?(p.alt-altMin)*1.25:0)]:[x,y]}
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of all){const [x,y]=raw(p);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 const pad=Math.min(58,width*.12,height*.15),scale=Math.min((width-pad*2)/Math.max(1,maxX-minX),(height-pad*2)/Math.max(1,maxY-minY));
 return p=>{const [x,y]=raw(p);return [width/2+(x-(minX+maxX)/2)*scale,height/2+(y-(minY+maxY)/2)*scale]};
}
export function thin(points,max=7000){if(points.length<=max)return points;const stride=Math.ceil(points.length/max);return points.filter((p,i)=>i===0||i===points.length-1||p.gap||points[i+1]?.gap||i%stride===0);}
