/* Syber Trails marketing illustrations. No live member data, map SDK, or background network requests. */
(() => {
'use strict';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const palette=['#c4f76d','#93c9ff','#fdc08d','#ceafff'];
const names=['You','Maya','Alex','Sam'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
/* Continuous cubic Béziers, shared by map rendering, terrain and rider positions.
   Control handles follow the tangent through each joint. Arc-length sampling
   makes travel speed independent of the different lengths of the curves. */
const start=[.12,.85], curves=[
 [[.16,.79],[.27,.83],[.29,.75]],
 [[.31,.67],[.19,.65],[.23,.57]],
 [[.27,.49],[.43,.58],[.46,.49]],
 [[.49,.40],[.36,.40],[.40,.33]],
 [[.44,.26],[.61,.36],[.65,.27]],
 [[.69,.18],[.64,.12],[.73,.13]],
 [[.82,.14],[.81,.24],[.91,.16]]
];
const raw=[start];let prev=start;
for(const [a,b,c] of curves){for(let i=1;i<=60;i++){const t=i/60,u=1-t;raw.push([u*u*u*prev[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*c[0],u*u*u*prev[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*c[1]])}prev=c}
const arc=[0];for(let i=1;i<raw.length;i++)arc.push(arc[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
function point(t){const target=clamp(t)*arc.at(-1);let lo=0,hi=arc.length-1;while(hi-lo>1){let m=(hi+lo)>>1;if(arc[m]<target)lo=m;else hi=m}const f=(target-arc[lo])/(arc[hi]-arc[lo]||1);return [lerp(raw[lo][0],raw[hi][0],f),lerp(raw[lo][1],raw[hi][1],f)]}
const route=Array.from({length:241},(_,i)=>point(i/240));
function line(g,pts,t=1){const f=clamp(t)*(pts.length-1),n=Math.floor(f);g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<=n;i++)g.lineTo(...pts[i]);if(n<pts.length-1&&f>n)g.lineTo(lerp(pts[n][0],pts[n+1][0],f-n),lerp(pts[n][1],pts[n+1][1],f-n));}
function stroke(g,pts,col,w,t=1){line(g,pts,t);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()}
function label(g,x,y,name,col,w,h){g.font='600 11px system-ui';const sz=g.measureText(name).width+18,l=clamp(x-sz/2,6,w-sz-6),top=clamp(y-28,5,h-24);g.beginPath();g.roundRect(l,top,sz,19,9);g.fillStyle='#0c1a14e8';g.fill();g.fillStyle=col;g.fillText(name,l+9,top+13.5);}
function disc(g,x,y,col,r=4.5){g.beginPath();g.arc(x,y,r+6,0,Math.PI*2);g.fillStyle=col+'28';g.fill();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle='#102418';g.lineWidth=1.5;g.stroke()}
function mapBase(g,w,h){const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#354b36');grad.addColorStop(1,'#152c21');g.fillStyle=grad;g.fillRect(0,0,w,h);
  /* Nested flowing contour lines and subdued secondary trails, not angular zigzags. */
  for(let j=0;j<5;j++){const cx=w*(.13+j*.21),cy=h*(.20+(j%3)*.27);for(let k=1;k<10;k++){const radius=(.026+k*.024)*Math.min(w,h);g.beginPath();for(let i=0;i<=96;i++){const a=i*Math.PI*2/96,r=radius*(1+.16*Math.sin(a*3+j)+.07*Math.cos(a*5+k*.15));const x=cx+Math.cos(a)*r*1.8,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.strokeStyle=k%3===0?'#c5d5af35':'#c5d5af19';g.lineWidth=k%3===0?1:.65;g.stroke()}}
  g.lineCap='round';g.lineJoin='round';for(let j=0;j<4;j++){g.beginPath();g.moveTo(-10,(.2+j*.19)*h);g.bezierCurveTo(w*.27,(.05+j*.22)*h,w*.63,(.87-j*.20)*h,w+10,(.44+j*.12)*h);g.strokeStyle='#c8d4bb42';g.lineWidth=1.4;g.stroke()}
}
function ht(x,y){return .13*Math.sin(x*5.5+1)*Math.cos(y*4)+.34*Math.exp(-((x-.63)**2+(y-.25)**2)*9)+.045*Math.sin(x*12+y*5)}
function terrainBase(g,w,h){
 const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#acbdb0');bg.addColorStop(.38,'#6a8c72');bg.addColorStop(1,'#142e22');g.fillStyle=bg;g.fillRect(0,0,w,h);
 function proj(x,y,z=0){const d=.61+y*.64;return [w*.50+(x-.5)*w*.98*d,h*.18+y*h*.73-(ht(x,y)+z)*h*.46]}
 const N=52, rows=Array.from({length:N+1},(_,j)=>Array.from({length:N+1},(_,i)=>proj(i/N,j/N)));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i/N,y=j/N,z=ht(x,y),shade=(ht(x+.008,y-.006)-z)*430,l=clamp(43+z*52+shade+2*Math.sin(i*.9+j*.8),25,69);g.beginPath();g.moveTo(...rows[j][i]);g.lineTo(...rows[j][i+1]);g.lineTo(...rows[j+1][i+1]);g.lineTo(...rows[j+1][i]);g.closePath();g.fillStyle='hsl('+(104-z*31)+' 20% '+l+'%)';g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=.65;g.stroke()}
 // One narrow trail bed plus four tightly spaced, curved rider tracks.
 const projected=route.map(([x,y])=>proj(x,y,.016));stroke(g,projected,'#263525',Math.max(4,w*.011));
 for(let i=0;i<4;i++){const off=(i-1.5)*.004;stroke(g,route.map(([x,y])=>proj(x+off,y,.019)),palette[i]+'b8',Math.max(1,w*.0025))}
 return proj;
}
function createScene(canvas,type){
 let w=0,h=0,d=1,g=canvas.getContext('2d',{alpha:false}),cache=document.createElement('canvas'),pts,project,valid=false;
 function rebuild(){const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return false;const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1300000/(r.width*r.height)));const nw=Math.round(r.width*ratio),nh=Math.round(r.height*ratio);
 if(valid&&canvas.width===nw&&canvas.height===nh&&Math.abs(w-r.width)<.5&&Math.abs(h-r.height)<.5)return true;
 w=r.width;h=r.height;d=ratio;canvas.width=cache.width=nw;canvas.height=cache.height=nh;
 const bg=cache.getContext('2d',{alpha:false});bg.setTransform(d,0,0,d,0,0);pts=route.map(p=>[p[0]*w,p[1]*h]);
 if(type==='replay')project=terrainBase(bg,w,h);else{mapBase(bg,w,h);stroke(bg,pts,'#102016bc',7);stroke(bg,pts,type==='group'?'#c4f76d':'#8fa88b75',type==='group'?3.2:2.7);}
 valid=true;return true;}
 function render(t){if(!valid&&!rebuild())return;g.setTransform(1,0,0,1,0,0);g.drawImage(cache,0,0);g.setTransform(d,0,0,d,0,0);
 if(type==='explore'){stroke(g,pts,'#c4f76d',3.3,t);const [x,y]=point(t);disc(g,x*w,y*h,palette[0],4.5);label(g,start[0]*w,start[1]*h,'Trailhead','#e8f3de',w,h);if(t>.86){const [x,y]=point(1);label(g,x*w,y*h,'Summit',palette[0],w,h)}}
 if(type==='group'){for(let i=0;i<4;i++){const [x,y]=point(clamp(.40+t*.49-i*.114,.02,.99));disc(g,x*w,y*h,palette[i]);label(g,x*w,y*h,names[i],palette[i],w,h)}}
 if(type==='replay'){const riders=[];for(let i=0;i<4;i++){const f=clamp(.27+t*.67-i*.068,.025,.98),p=point(f),n=point(Math.min(1,f+.006)),off=(i-1.5)*.004;const [x,y]=project(p[0]+off,p[1],.023),[nx,ny]=project(n[0]+off,n[1],.023);riders.push({x,y,i,angle:Math.atan2(ny-y,nx-x)})}
 riders.sort((a,b)=>a.y-b.y);for(const {x,y,i,angle} of riders){const s=clamp(w*.014,6,12),col=palette[i],dir=Math.cos(angle)>=0?1:-1;g.save();g.translate(x,y);g.scale(dir,1);g.strokeStyle='#102016';g.lineWidth=1.8;for(const dx of [-s*.59,s*.59]){g.beginPath();g.ellipse(dx,0,s*.36,s*.48,0,0,Math.PI*2);g.stroke()}g.beginPath();g.moveTo(-s*.59,0);g.lineTo(0,-s*.66);g.lineTo(s*.59,0);g.closePath();g.strokeStyle=col;g.lineWidth=2.1;g.stroke();g.beginPath();g.moveTo(0,-s*.66);g.lineTo(-s*.13,-s*1.35);g.lineTo(s*.50,-s*.68);g.strokeStyle='#13251a';g.lineWidth=4;g.stroke();g.beginPath();g.moveTo(0,-s*.66);g.lineTo(-s*.13,-s*1.35);g.strokeStyle=col;g.lineWidth=3;g.stroke();g.beginPath();g.arc(-s*.10,-s*1.57,s*.28,0,Math.PI*2);g.fillStyle=col;g.fill();g.restore();label(g,x,y-s*1.65,names[i],col,w,h)}}
 }
 return {render,resize(){valid=false}};
}
const states=[];
for(const element of document.querySelectorAll('[data-type]')){
 const type=element.dataset.type,canvas=element.querySelector('canvas'),scene=canvas?createScene(canvas,type):null,chart=element.querySelector('.metric-chart'),waves=element.querySelector('.voice-orbit-inner');
 if(chart)for(const v of [24,38,31,50,35,47,61,39,57,56,72,45,65,83,68,95]){const e=document.createElement('i');e.style.height=v+'%';chart.append(e)}
 if(waves)for(let i=0;i<19;i++){const e=document.createElement('i');waves.append(e)}
 states.push({element,type,scene,chart,waves,message:element.querySelector('.message'),time:element.querySelector('[data-replay-time]'),distance:element.querySelector('[data-distance]'),story:element.querySelector('.story-scene'),storyIndex:-1,t:null,target:0,visible:false,last:-1});
}
let raf=0,dirty=true,prior=0,layoutDirty=true,scrollYValue=0;
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function invalidate(){dirty=true;schedule()}
function measure(){const H=window.innerHeight;scrollYValue=window.scrollY;for(const s of states){const r=s.element.getBoundingClientRect();s.visible=r.bottom>0&&r.top<H;
 if(!s.visible)continue;
 // A small head start and full movement during the sticky travel, reversible as the user scrolls.
 const travel=s.element.classList.contains('chapter')?Math.max(H*.54,r.height-H*.34):Math.max(H*.55,r.height+H*.28);
 s.target=reduce.matches?1:clamp((H*.77-r.top)/travel);}
}
const moments=[['07:15 · Trailhead','It started together.','Meet the crew before the adventure.'],['08:04 · Along the trail','The climb was worth it.','Revisit the effort, routes and shared highlights.'],['09:10 · Finish','Every person has a story.','Compare each participant’s recorded adventure.'],['After the adventure','The memories stay.','Share photos and remember how it all unfolded.']];
function paint(s,t){if(s.scene)s.scene.render(t);
 if(s.story){s.story.style.setProperty('--story-progress',t.toFixed(3));const i=Math.min(3,Math.floor(t*4));if(i!==s.storyIndex){s.storyIndex=i;const [k,title,detail]=moments[i];s.story.querySelector('[data-story-kicker]').textContent=k;s.story.querySelector('[data-story-title]').textContent=title;s.story.querySelector('[data-story-description]').textContent=detail;[...s.story.querySelectorAll('.story-steps span')].forEach((el,j)=>el.classList.toggle('passed',j<=i))}}
 if(s.time){const sec=Math.floor(t*612);s.time.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
 if(s.waves){s.waves.style.setProperty('--phase',t);for(let i=0;i<s.waves.children.length;i++){const scale=.42+Math.abs(Math.sin(i*.62+t*17))*(.9+.65*Math.sin(i*.24)**2);s.waves.children[i].style.transform='scaleY('+scale.toFixed(3)+')'}if(s.message){s.message.style.transform='translateY('+((1-t)*14).toFixed(1)+'px)';s.message.style.opacity=.78+.22*t}}
 if(s.chart){for(let i=0;i<s.chart.children.length;i++)s.chart.children[i].style.transform='scaleY('+clamp(t*1.35-i*.027,.04,1).toFixed(3)+')';if(s.distance)s.distance.textContent=Math.round(t*128)}
}
function tick(now){raf=0;const dt=prior?Math.min(now-prior,40):16;prior=now;if(dirty||layoutDirty){measure();dirty=false}let active=false;
 if(layoutDirty)for(const s of states){if(s.scene)s.scene.resize();s.last=-1}
 for(const s of states){if(!s.visible)continue;if(s.t===null||reduce.matches)s.t=s.target;else{s.t=lerp(s.t,s.target,1-Math.exp(-dt/35));if(Math.abs(s.target-s.t)<.001)s.t=s.target}
 if(layoutDirty||Math.abs(s.t-s.last)>.0005){paint(s,s.t);s.last=s.t}
 if(Math.abs(s.t-s.target)>.001)active=true;}
 layoutDirty=false;if(active)schedule();else prior=0;
}
addEventListener('scroll',invalidate,{passive:true});addEventListener('resize',()=>{layoutDirty=true;invalidate()},{passive:true});if(window.ResizeObserver){const observer=new ResizeObserver(()=>{layoutDirty=true;invalidate()});for(const s of states)observer.observe(s.element)}
if(reduce.addEventListener)reduce.addEventListener('change',()=>{layoutDirty=true;invalidate()});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;prior=0}else invalidate()});
document.querySelectorAll('.menu nav a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));
document.querySelectorAll('.menu').forEach(menu=>{document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.removeAttribute('open')});document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.removeAttribute('open')})});
invalidate();
})();
