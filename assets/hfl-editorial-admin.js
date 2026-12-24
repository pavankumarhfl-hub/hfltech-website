import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.HFL_PLATFORM_CONFIG||{};
const supabase=cfg.supabaseUrl&&cfg.supabasePublishableKey?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey):null;
const API="https://agentmesh-hfltech-api.onrender.com";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function note(msg,error=false){$("editorial-status").textContent=msg;$("editorial-status").className="field-status "+(error?"error":"success");}
async function token(){const {data}=await supabase.auth.getSession();return data.session?.access_token||"";}
async function api(path,method="GET",body){const access=await token();const res=await fetch(API+"/v1/editorial"+path,{method,headers:{"Authorization":"Bearer "+access,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});const data=await res.json().catch(()=>({detail:"Unexpected API response"}));if(!res.ok)throw new Error(data.detail||"Editorial request failed.");return data;}
async function load(){
 try{const rows=await api("/articles");$("editorial-articles").innerHTML=rows.length?'<table><thead><tr><th>Brand</th><th>Article</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead><tbody>'+rows.map(a=>'<tr><td>'+esc(a.brand.replace("_"," "))+'</td><td><strong>'+esc(a.title)+'</strong><br><small>'+esc(a.slug)+'</small></td><td>'+esc(a.status)+'</td><td>'+new Date(a.created_at).toLocaleDateString()+'</td><td>'+(a.status==="needs_review"?'<button class="btn secondary" data-approve="'+esc(a.id)+'">Approve</button>':"")+(a.status==="approved"?'<button class="btn" data-publish="'+esc(a.id)+'">Publish</button>':"")+'</td></tr>').join("")+'</tbody></table>':'<div class="empty-state">No editorial articles yet.</div>';
 $("editorial-articles").querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;try{await api("/articles/"+b.dataset.approve+"/status","PATCH",{status:"approved"});await load();note("Article approved. Publishing is still a separate action.");}catch(e){note(e.message,true);b.disabled=false;}}));
 $("editorial-articles").querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;try{await api("/articles/"+b.dataset.publish+"/publish","POST",{});await load();note("Publish deployment triggered. Verify the live article after the site rebuilds.");}catch(e){note(e.message,true);b.disabled=false;}}));
 }catch(e){$("editorial-articles").innerHTML='<div class="empty-state">'+esc(e.message)+'</div>';}
}
async function init(){
 if(!supabase)return;
 const {data:{session}}=await supabase.auth.getSession();if(!session)return;
 const {data:members}=await supabase.from("staff_memberships").select("role").eq("user_id",session.user.id).eq("is_active",true);
 if(!(members||[]).some(m=>["owner","admin"].includes(m.role)))return;
 $("editorial-panel").hidden=false;
 $("editorial-form").addEventListener("submit",async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;note("Generating a draft from the supplied source notes…");
 try{const result=await api("/generate","POST",{brand:$("editorial-brand").value,topic:$("editorial-topic").value,focus_keyword:$("editorial-keyword").value,sources:[1,2].map(i=>({url:$("editorial-url"+i).value,title:$("editorial-title"+i).value,notes:$("editorial-notes"+i).value}))});note("Draft created: "+result.title+". It is awaiting review.");$("editorial-form").reset();await load();}
 catch(err){note(err.message,true);}finally{button.disabled=false;}});
 $("editorial-refresh").addEventListener("click",load);await load();
}
document.addEventListener("DOMContentLoaded",init);
