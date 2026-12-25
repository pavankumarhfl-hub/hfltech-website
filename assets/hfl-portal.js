import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.HFL_PLATFORM_CONFIG||{};
const client=cfg.supabaseUrl&&cfg.supabasePublishableKey?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey):null;
const $=s=>document.querySelector(s);
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function msg(el,t,k=""){el.textContent=t;el.className=k?"field-status "+k:"field-status";}
function table(head,rows){return rows.length?'<table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table>':'<div class="empty-state">Nothing to display yet.</div>';}
let customer=null;
async function load(user){
 const {data:c,error}=await client.from("customers").select("id,contact_name,company_name").eq("user_id",user.id).maybeSingle();
 if(error||!c){msg($("#portal-auth-status"),"This login is not linked to an HFL Tech customer account. Contact your project manager.");await client.auth.signOut();return;}
 customer=c;$("#portal-auth").hidden=true;$("#portal-workspace").hidden=false;$("#portal-customer-name").textContent="Welcome, "+(c.contact_name||c.company_name||"customer");
 const {data:projects}=await client.from("projects").select("id,project_code,name,status,due_date").order("created_at",{ascending:false});
 $("#portal-projects").innerHTML=table(["Code","Project","Status","Due"],(projects||[]).map(p=>'<tr><td>'+esc(p.project_code)+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.status)+'</td><td>'+esc(p.due_date||"—")+'</td></tr>'));
 const {data:invoices}=await client.from("invoices").select("invoice_number,currency,amount_minor,status,due_at").order("created_at",{ascending:false});
 $("#portal-invoices").innerHTML=table(["Invoice","Amount","Status","Due"],(invoices||[]).map(i=>'<tr><td>'+esc(i.invoice_number)+'</td><td>'+esc(i.currency)+" "+(Number(i.amount_minor)/100).toFixed(2)+'</td><td>'+esc(i.status)+'</td><td>'+esc(i.due_at||"—")+'</td></tr>'));
 const {data:tickets}=await client.from("support_tickets").select("id,subject,priority,status,created_at").order("created_at",{ascending:false});
 $("#portal-tickets").innerHTML=table(["Ticket","Priority","Status"],(tickets||[]).map(t=>'<tr><td>'+esc(t.subject)+'</td><td>'+esc(t.priority)+'</td><td>'+esc(t.status)+'</td></tr>'));
 const ids=(projects||[]).map(p=>p.id);
 if(ids.length){
  const {data:updates}=await client.from("project_updates").select("project_id,title,body,created_at").in("project_id",ids).eq("is_customer_visible",true).order("created_at",{ascending:false}).limit(30);
  const {data:files}=await client.from("project_files").select("project_id,object_path,original_filename").in("project_id",ids).eq("is_customer_visible",true).limit(30);
  const rows=[];
  for(const u of updates||[]) rows.push('<tr><td>Update</td><td>'+esc(u.title)+'</td><td>'+esc(u.body)+'</td></tr>');
  for(const f of files||[]){const {data:s}=await client.storage.from("project-files").createSignedUrl(f.object_path,60);rows.push('<tr><td>File</td><td>'+esc(f.original_filename)+'</td><td>'+(s?.signedUrl?'<a href="'+esc(s.signedUrl)+'" target="_blank" rel="noopener">Download</a>':'Unavailable')+'</td></tr>');}
  $("#portal-updates").innerHTML=table(["Type","Item","Details"],rows);
 }else $("#portal-updates").innerHTML='<div class="empty-state">Project updates will appear here once a project is assigned.</div>';
}
async function init(){
 if(!client){msg($("#portal-auth-status"),"Portal configuration is missing.");return;}
 const {data:{session}}=await client.auth.getSession();if(session?.user)await load(session.user);
 $("#portal-login").addEventListener("submit",async e=>{e.preventDefault();msg($("#portal-auth-status"),"Signing in…");const {data,error}=await client.auth.signInWithPassword({email:$("#portal-email").value.trim(),password:$("#portal-password").value});if(error){msg($("#portal-auth-status"),error.message,"error");return;}await load(data.user);});
 $("#portal-signout").addEventListener("click",async()=>{await client.auth.signOut();location.reload();});
 $("#ticket-form").addEventListener("submit",async e=>{e.preventDefault();const d=new FormData(e.currentTarget);msg($("#portal-status"),"Creating ticket…");const {data:t,error}=await client.from("support_tickets").insert({customer_id:customer.id,subject:d.get("subject"),category:d.get("category")}).select("id").single();if(error){msg($("#portal-status"),"Unable to create ticket. Please retry.","error");return;}const {error:messageError}=await client.from("ticket_messages").insert({ticket_id:t.id,sender_id:(await client.auth.getUser()).data.user.id,message:d.get("message"),is_internal:false});if(messageError){msg($("#portal-status"),"Ticket created, but the message could not be saved. Contact support.","error");return;}e.currentTarget.reset();msg($("#portal-status"),"Support ticket created.","success");await load((await client.auth.getUser()).data.user);});
}
document.addEventListener("DOMContentLoaded",init);
