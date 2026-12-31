// Same-origin read-only web adapter to the existing Syber Trails account service.
// No new database, secret, admin access, tester setting, or backend mutation.
const SITE='https://www.sybertrails.com';
const UPSTREAM='https://sybermtb-community.avadutala.workers.dev';
const COOKIE='__Host-syberweb';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN=/^[a-f0-9]{64}$/;
const BASE_HEADERS={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow'};
const ENDPOINTS=Object.freeze({
 'session':{path:'/v1/me',query:{}},
 'activities':{path:'/v1/feed',query:{before:'int',beforeId:'uuid'} ,fixed:{mine:'1'}},
 'community':{path:'/v1/feed',query:{before:'int',beforeId:'uuid'}},
 'media':{path:'/v1/activity/media',query:{activityId:'uuid'},required:['activityId']},
 'relationships':{path:'/v1/relationships',query:{}},
 'groups':{path:'/v1/groups/shared',query:{}},
 'plans':{path:'/v1/plans',query:{}},
 'past-plans':{path:'/v1/plans/past',query:{before:'int',beforeId:'uuid'}},
 'past-plan':{path:'/v1/plans/past/plan',query:{planId:'uuid'},required:['planId']},
 'plan-route':{path:'/v1/plans/past/media',query:{planId:'uuid',activityId:'uuid'},required:['planId','activityId'],fixed:{part:'route'}},
 'backup-status':{path:'/v1/backup/status',query:{}},
 'backup-manifest':{path:'/v1/backup/manifest',query:{}},
 'backup-ride':{path:'/v1/backup/ride',query:{id:'uuid'},required:['id'],binary:true},
});
function json(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{...BASE_HEADERS,'Content-Type':'application/json; charset=utf-8',...extra}});}
const clear=()=>COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0';
const set=(token,age)=>COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
function cookie(req){const matches=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(matches.length!==1)return null;const value=matches[0].slice(COOKIE.length+1);return TOKEN.test(value)?value:null;}
function error(status,code,message,extra={}){return json({code,message},status,extra);}
async function smallJSON(req){if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return null;const size=Number(req.headers.get('content-length')||0);if(!Number.isFinite(size)||size>2048)return null;let read=0,body=[];const reader=req.body?.getReader();if(!reader)return null;try{for(;;){const {done,value}=await reader.read();if(done)break;read+=value.byteLength;if(read>2048){await reader.cancel();return null}body.push(value)}const bytes=new Uint8Array(read);let i=0;for(const v of body){bytes.set(v,i);i+=v.byteLength}return JSON.parse(new TextDecoder().decode(bytes))}catch{return null}}
function buildURL(config,source){const dest=new URL(config.path,UPSTREAM);const seen=new Set();for(const [key,val] of source.searchParams){if(seen.has(key)||!Object.hasOwn(config.query,key))return null;seen.add(key);const type=config.query[key];if(type==='uuid'&&!UUID.test(val)||type==='int'&&(!/^\d{1,12}$/.test(val)||!Number.isSafeInteger(Number(val))))return null;dest.searchParams.set(key,val)}if(config.required?.some(k=>!seen.has(k)))return null;if(seen.has('before')!==seen.has('beforeId'))return null;for(const [key,val] of Object.entries(config.fixed||{}))dest.searchParams.set(key,val);return dest}
async function backend(url,method,token,body,fetcher){const headers={'accept':'application/json','cache-control':'no-store'};if(token)headers.authorization='Bearer '+token;if(body!==undefined)headers['content-type']='application/json';return fetcher(url.toString(),{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(15000)})}
function failure(status){if(status===401)return ['unauthenticated','Sign in again.'];if(status===403)return ['not_allowed','Access is not approved or is no longer available.'];if(status===404)return ['not_found','This item is not available.'];if(status===429)return ['rate_limit','Please wait before trying again.'];if(status>=500)return ['unavailable','The account service is temporarily unavailable.'];return ['request_failed','The account service could not complete this request.'];}
function profile(p){if(!p||typeof p.id!=='string'||!UUID.test(p.id)||typeof p.name!=='string'||typeof p.handle!=='string')return null;return {id:p.id,name:p.name,handle:p.handle};}
async function sessionFailure(r){const status=(r.status>=400&&r.status<=599)?r.status:502;let code=null;try{if((r.headers.get('content-type')||'').includes('application/json'))code=(await r.json()).code}catch{}const [generic,message]=failure(status);const ended=status===401||code==='account_suspended';return error(status,ended?'session_ended':generic,message,ended?{'Set-Cookie':clear()}:{});}
export async function handle(request,fetcher=fetch){
 const u=new URL(request.url),m=request.method.toUpperCase();
 // Preview or alternate hosts can never collect credentials or use production sessions.
 if(u.origin!==SITE)return error(403,'canonical','Open www.sybertrails.com to sign in.');
 const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site');
 if((origin&&origin!==SITE)||(site&&site!=='same-origin'&&site!=='none')||m==='POST'&&origin!==SITE)return error(403,'origin','Request not permitted.');
 if(u.pathname==='/api/health'&&m==='GET'&&!u.search)return json({ready:true,account:'existing',version:1});
 const key=u.pathname.startsWith('/api/')?u.pathname.slice(5):'',token=cookie(request);
 try{
  if(key==='login'&&m==='POST'&&!u.search){
   if(token)return error(409,'already_signed_in','Sign out before changing accounts.');
   const data=await smallJSON(request);
   if(!data||typeof data.handle!=='string'||typeof data.password!=='string'||!/^[a-z0-9_]{3,32}$/.test(data.handle.trim().toLowerCase())||data.password.length<12||data.password.length>128)return error(400,'invalid_input','Enter your Syber Trails handle and password.');
   const r=await backend(new URL('/v1/login',UPSTREAM),'POST',null,{handle:data.handle.trim().toLowerCase(),password:data.password},fetcher);
   if(r.status!==200){const status=r.status>=400&&r.status<=599?r.status:502;const messages={401:'Incorrect handle or password.',403:'Your account is not approved. Contact support.',429:'Too many attempts. Please wait before trying again.'};return error(status,'sign_in_failed',messages[status]||failure(status)[1]);}
   const data2=await r.json(),p=profile(data2.profile),age=Math.min(8*3600,Math.floor(data2.expiresAt-Date.now()/1000));
   if(!p||!TOKEN.test(data2.token||'')||!Number.isInteger(age)||age<1)return error(502,'invalid_session','Account verification could not be completed.');
   return json({profile:p},200,{'Set-Cookie':set(data2.token,age)});
  }
  if(key==='logout'&&m==='POST'&&!u.search){
   if(!token)return json({signedOut:true},200,{'Set-Cookie':clear()});
   try{const r=await backend(new URL('/v1/logout',UPSTREAM),'POST',token,undefined,fetcher);if(r.ok||r.status===401)return json({signedOut:true},200,{'Set-Cookie':clear()});}catch{}
   return error(503,'logout_unconfirmed','Signed out on this browser; server sign-out was not confirmed.',{'Set-Cookie':clear()});
  }
  if(m!=='GET'||!Object.hasOwn(ENDPOINTS,key))return error(404,'not_found','Unknown endpoint.');
  if(!token)return error(401,'unauthenticated','Sign in first.');
  const cfg=ENDPOINTS[key],dest=buildURL(cfg,u);if(!dest)return error(400,'invalid_request','Invalid request.');
  const r=await backend(dest,'GET',token,undefined,fetcher);
  if(!r.ok)return sessionFailure(r);
  if(key==='session'){const p=profile((await r.json()).profile);return p?json({profile:p}):error(502,'invalid_session','Account verification could not be completed.',{'Set-Cookie':clear()});}
  const ct=(r.headers.get('content-type')||'').toLowerCase();
  if(cfg.binary){const sha=r.headers.get('x-backup-sha256')||'';if(!ct.startsWith('application/octet-stream')||!TOKEN.test(sha))return error(502,'invalid_backup','Backup integrity information unavailable.');return new Response(r.body,{status:200,headers:{...BASE_HEADERS,'Content-Type':'application/octet-stream','X-Backup-Sha256':sha}});}
  if(!ct.startsWith('application/json'))return error(502,'invalid_response','Unexpected account service response.');
  // Preserve the backend's per-viewer decisions. Never fetch as an administrator or client-supplied token.
  return new Response(r.body,{status:200,headers:{...BASE_HEADERS,'Content-Type':'application/json; charset=utf-8'}});
 }catch{return error(503,'unavailable','The account service is temporarily unavailable.');}
}
export const onRequest=context=>handle(context.request);
