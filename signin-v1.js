'use strict';
const host='https://www.sybertrails.com',form=document.getElementById('login-form'),submit=document.getElementById('login-submit'),msg=document.getElementById('login-message'),handle=document.getElementById('handle'),pass=document.getElementById('password');
let ready=false;
async function init(){
 if(location.origin!==host){msg.textContent='For your account security, sign in only at www.sybertrails.com.';const a=document.createElement('a');a.href=host+'/signin.html';a.textContent=' Open secure sign-in';msg.append(a);return}
 try{
  const health=await fetch('/api/health',{credentials:'same-origin',cache:'no-store',redirect:'error'});
  if(!health.ok||!(await health.json()).ready)throw Error();
  const r=await fetch('/api/session',{credentials:'same-origin',cache:'no-store',redirect:'error'});
  if(r.ok){const data=await r.json();if(data.profile?.id){location.replace('/app.html');return}}
  if(r.status!==401&&r.status!==403)throw Error();
  ready=true;submit.disabled=false;msg.textContent='';
 }catch{msg.textContent='Sign-in service is not available right now. Your password has not been sent.'}
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!ready||submit.disabled)return;
 const h=handle.value.trim().toLowerCase();if(!/^[a-z0-9_]{3,32}$/.test(h)){msg.textContent='Enter your app handle (letters, numbers or underscores).';return}
 submit.disabled=true;msg.textContent='Signing in…';const payload={handle:h,password:pass.value};pass.value='';
 try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',redirect:'error',body:JSON.stringify(payload)});const j=await r.json();if(!r.ok||!j.profile?.id){msg.textContent=j.message||'Could not sign in.';return}location.replace('/app.html');}
 catch{msg.textContent='Could not reach the account service.'}
 finally{payload.password='';submit.disabled=false;}
});
window.addEventListener('pageshow',e=>{if(e.persisted){pass.value='';location.reload()}});
init();
