/* Syber Trails marketing illustrations. No live member data, map SDK, or background network requests. */
(() => {
'use strict';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const palette=['#c4f76d','#93c9ff','#fdc08d','#ceafff'];
const names=['You','Maya','Alex','Sam'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
/* Independent, smoothly interpolated routes. Arc-length sampling avoids speed
   jumps between segments; the group loop is closed for seamless playback. */
function makeRoute(nodes,closed=false){
 const n=nodes.length,raw=[];
 const at=i=>nodes[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<(closed?n:n-1);i++){
   const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
   for(let j=0;j<40;j++){const t=j/40,t2=t*t,t3=t2*t;
     raw.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)));}
 }
 raw.push(closed?nodes[0]:nodes[n-1]);
 const arc=[0];for(let i=1;i<raw.length;i++)arc.push(arc[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
 function point(t){const target=clamp(t)*arc.at(-1);let lo=0,hi=arc.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(arc[m]<target)lo=m;else hi=m}const f=(target-arc[lo])/(arc[hi]-arc[lo]||1);return [lerp(raw[lo][0],raw[hi][0],f),lerp(raw[lo][1],raw[hi][1],f)]}
 return {point,points:Array.from({length:301},(_,i)=>point(i/300)),start:nodes[0]};
}
const routes={
 explore:makeRoute([[.12,.84],[.27,.77],[.20,.60],[.37,.48],[.52,.55],[.63,.36],[.55,.22],[.73,.17],[.88,.12]]),
 group:makeRoute([[.13,.47],[.26,.23],[.54,.16],[.79,.25],[.87,.50],[.70,.74],[.44,.80],[.29,.66]],true),
 replay:makeRoute([[.13,.18],[.32,.29],[.42,.18],[.65,.24],[.78,.38],[.59,.48],[.40,.56],[.46,.69],[.70,.72],[.86,.86]]),
};
const branches=[
 makeRoute([[.27,.77],[.42,.85],[.55,.73],[.52,.55]]),
 makeRoute([[.37,.48],[.30,.30],[.43,.17],[.55,.22]]),
 makeRoute([[.63,.36],[.78,.46],[.88,.35],[.88,.12]])
];
function line(g,pts,t=1){const f=clamp(t)*(pts.length-1),n=Math.floor(f);g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<=n;i++)g.lineTo(...pts[i]);if(n<pts.length-1&&f>n)g.lineTo(lerp(pts[n][0],pts[n+1][0],f-n),lerp(pts[n][1],pts[n+1][1],f-n));}
function stroke(g,pts,col,w,t=1){line(g,pts,t);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()}
function label(g,x,y,name,col,w,h){g.font='600 11px system-ui';const sz=g.measureText(name).width+18,l=clamp(x-sz/2,6,w-sz-6),top=clamp(y-28,5,h-24);g.beginPath();g.roundRect(l,top,sz,19,9);g.fillStyle='#0c1a14e8';g.fill();g.fillStyle=col;g.fillText(name,l+9,top+13.5);}
function disc(g,x,y,col,r=4.5){g.beginPath();g.arc(x,y,r+6,0,Math.PI*2);g.fillStyle=col+'28';g.fill();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle='#102418';g.lineWidth=1.5;g.stroke()}
function mapBase(g,w,h,type){const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,type==='group'?'#25444b':'#354b36');grad.addColorStop(1,type==='group'?'#102e39':'#152c21');g.fillStyle=grad;g.fillRect(0,0,w,h);
  /* Nested flowing contour lines and subdued secondary trails, not angular zigzags. */
  for(let j=0;j<5;j++){const cx=w*(.13+j*.21),cy=h*(type==='group'?.78-(j%3)*.27:.20+(j%3)*.27);for(let k=1;k<10;k++){const radius=(.026+k*.024)*Math.min(w,h);g.beginPath();for(let i=0;i<=96;i++){const a=i*Math.PI*2/96,r=radius*(1+.16*Math.sin(a*3+j)+.07*Math.cos(a*5+k*.15));const x=cx+Math.cos(a)*r*1.8,y=cy+Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.strokeStyle=k%3===0?'#c5d5af35':'#c5d5af19';g.lineWidth=k%3===0?1:.65;g.stroke()}}
  g.lineCap='round';g.lineJoin='round';for(let j=0;j<4;j++){g.beginPath();g.moveTo(-10,(.2+j*.19)*h);g.bezierCurveTo(w*.27,(.05+j*.22)*h,w*.63,(.87-j*.20)*h,w+10,(.44+j*.12)*h);g.strokeStyle='#c8d4bb42';g.lineWidth=1.4;g.stroke()}
}
function ht(x,y){return .13*Math.sin(x*5.5+1)*Math.cos(y*4)+.34*Math.exp(-((x-.63)**2+(y-.25)**2)*9)+.045*Math.sin(x*12+y*5)}
function terrainBase(g,w,h,route){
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
 const {points:route,point,start}=routes[type];
 let w=0,h=0,d=1,g=canvas.getContext('2d',{alpha:false}),cache=document.createElement('canvas'),pts,project,valid=false;
 function rebuild(){const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return false;const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt(1300000/(r.width*r.height)));const nw=Math.round(r.width*ratio),nh=Math.round(r.height*ratio);
 if(valid&&canvas.width===nw&&canvas.height===nh&&Math.abs(w-r.width)<.5&&Math.abs(h-r.height)<.5)return true;
 w=r.width;h=r.height;d=ratio;canvas.width=cache.width=nw;canvas.height=cache.height=nh;
 const bg=cache.getContext('2d',{alpha:false});bg.setTransform(d,0,0,d,0,0);pts=route.map(p=>[p[0]*w,p[1]*h]);
 if(type==='replay')project=terrainBase(bg,w,h,route);else{mapBase(bg,w,h,type);if(type==='explore'){for(const branch of branches){bg.setLineDash([3,5]);stroke(bg,branch.points.map(p=>[p[0]*w,p[1]*h]),'#c0d3b473',1.4);bg.setLineDash([])}}stroke(bg,pts,'#102016bc',7);stroke(bg,pts,type==='group'?'#8fcfdfb0':'#8fa88b75',type==='group'?2.8:2.7);}
 valid=true;return true;}
 function render(t){if(!valid&&!rebuild())return;g.setTransform(1,0,0,1,0,0);g.drawImage(cache,0,0);g.setTransform(d,0,0,d,0,0);
 if(type==='explore'){stroke(g,pts,'#c4f76d',3.3,t);const [x,y]=point(t);disc(g,x*w,y*h,palette[0],4.5);label(g,start[0]*w,start[1]*h,'Trailhead','#e8f3de',w,h);if(t>.86){const [x,y]=point(1);label(g,x*w,y*h,'Summit',palette[0],w,h)}}
 if(type==='group'){for(let i=0;i<4;i++){const f=(t+.87-i*.19+1)%1,[x,y]=point(f),pulse=.5+.5*Math.sin(t*Math.PI*8+i);g.beginPath();g.arc(x*w,y*h,9+pulse*10,0,Math.PI*2);g.strokeStyle=palette[i]+'48';g.lineWidth=1.2;g.stroke();disc(g,x*w,y*h,palette[i],5);label(g,x*w,y*h,names[i],palette[i],w,h)}}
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
 states.push({element,type,scene,chart,waves,message:element.querySelector('.message'),time:element.querySelector('[data-replay-time]'),distance:element.querySelector('[data-distance]'),story:element.querySelector('.story-scene'),storyIndex:-1,elapsed:0,visible:false,last:-1});
}
let raf=0,dirty=true,prior=0,layoutDirty=true,paused=false;
const durations={explore:12,group:22,replay:20,voice:8,story:20,progress:13};
const motionButton=document.querySelector('[data-motion-toggle]');
const videos=[...document.querySelectorAll('video[data-demo-play]')].map(el=>({el,visible:false,userPaused:false,autoPause:false}));
function stopVideo(v){if(!v.el.paused){v.autoPause=true;v.el.pause()}}
function syncVideo(v){if(v.visible&&!paused&&!reduce.matches&&!document.hidden&&!v.userPaused){if(v.el.paused){v.autoPause=false;v.el.play().catch(()=>{})}}else stopVideo(v)}
for(const v of videos){v.el.addEventListener('pause',()=>{if(!v.autoPause)v.userPaused=true;v.autoPause=false});v.el.addEventListener('play',()=>{v.userPaused=false})}
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function invalidate(){dirty=true;schedule()}
function measure(){const H=window.innerHeight;for(const s of states){const r=s.element.querySelector('.scene')?.getBoundingClientRect()||s.element.getBoundingClientRect();s.visible=r.bottom>64&&r.top<H&&r.width>0&&r.height>0;}
 for(const v of videos){const r=v.el.getBoundingClientRect(),visible=r.bottom>64&&r.top<H&&Math.min(H,r.bottom)-Math.max(64,r.top)>Math.min(r.height*.35,180);if(v.visible!==visible){v.visible=visible;syncVideo(v)}}}
function phase(s){
 if(reduce.matches)return s.type==='story'?.82:s.type==='group'?.25:s.type==='replay'?.62:1;
 const cycle=s.elapsed/durations[s.type]%1;
 // Open tracks complete, rest, then restart; group continuously loops at steady speed.
 if(s.type==='group'||s.type==='voice'||s.type==='story')return cycle;
 return clamp(cycle/.88);
}
function updateMotion(){if(motionButton){motionButton.textContent=paused?'Play animations':'Pause animations';motionButton.setAttribute('aria-pressed',String(paused))}for(const v of videos)syncVideo(v);prior=0;invalidate()}
if(motionButton)motionButton.addEventListener('click',()=>{paused=!paused;updateMotion()});
const moments=[['07:15 · Trailhead','It started together.','Meet the crew before the adventure.'],['08:04 · Along the trail','The climb was worth it.','Revisit the effort, routes and shared highlights.'],['09:10 · Finish','Every person has a story.','Compare each participant’s recorded adventure.'],['After the adventure','The memories stay.','Share photos and remember how it all unfolded.']];
function paint(s,t){if(s.scene){if(Math.abs(t-s.last)>.0001)s.scene.render(t);
  // Ease the transition between completed journeys and their next loop.
  const cycle=s.elapsed/durations[s.type]%1;
  const fade=!reduce.matches&&(s.type==='explore'||s.type==='replay')?Math.min(1,cycle/.025,(1-cycle)/.035):1;
  s.element.querySelector('canvas').style.opacity=String(.30+.70*fade);
 }
 if(s.story){s.story.style.setProperty('--story-progress',t.toFixed(3));const i=Math.min(3,Math.floor(t*4));if(i!==s.storyIndex){s.storyIndex=i;const [k,title,detail]=moments[i];s.story.querySelector('[data-story-kicker]').textContent=k;s.story.querySelector('[data-story-title]').textContent=title;s.story.querySelector('[data-story-description]').textContent=detail;[...s.story.querySelectorAll('.story-steps span')].forEach((el,j)=>el.classList.toggle('passed',j<=i))}}
 if(s.time){const sec=Math.floor(t*612);s.time.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
 if(s.waves){s.waves.style.setProperty('--phase',t);for(let i=0;i<s.waves.children.length;i++){const scale=.42+Math.abs(Math.sin(i*.62+t*Math.PI*6))*(.9+.65*Math.sin(i*.24)**2);s.waves.children[i].style.transform='scaleY('+scale.toFixed(3)+')'}if(s.message){s.message.style.transform='translateY('+((1-Math.cos(t*Math.PI*2))*2).toFixed(1)+'px)';s.message.style.opacity=1}}
 if(s.chart){for(let i=0;i<s.chart.children.length;i++)s.chart.children[i].style.transform='scaleY('+clamp(t*1.35-i*.027,.04,1).toFixed(3)+')';if(s.distance)s.distance.textContent=Math.round(t*128)}
}
function tick(now){raf=0;const dt=prior?Math.min(now-prior,48)/1000:0;prior=now;if(dirty||layoutDirty){measure();dirty=false}let active=false;
 if(layoutDirty)for(const s of states){if(s.scene)s.scene.resize();s.last=-1}
 for(const s of states){if(!s.visible)continue;
  if(!paused&&!reduce.matches){s.elapsed+=dt;active=true}
  const t=phase(s);if(layoutDirty||Math.abs(t-s.last)>.0001||(!paused&&!reduce.matches&&s.scene&&(s.type==='explore'||s.type==='replay'))){paint(s,t);s.last=t}
 }
 layoutDirty=false;if(active)schedule();else prior=0;
}
addEventListener('scroll',invalidate,{passive:true});addEventListener('resize',()=>{layoutDirty=true;invalidate()},{passive:true});
if(window.ResizeObserver){const observer=new ResizeObserver(()=>{layoutDirty=true;invalidate()});for(const s of states)observer.observe(s.element)}
if(reduce.addEventListener)reduce.addEventListener('change',()=>{layoutDirty=true;updateMotion()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;prior=0;for(const v of videos)stopVideo(v)}else{for(const v of videos)syncVideo(v);invalidate()}});
document.querySelectorAll('.menu nav a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));
document.querySelectorAll('.menu').forEach(menu=>{document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.removeAttribute('open')});document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.removeAttribute('open')})});
invalidate();
})();
