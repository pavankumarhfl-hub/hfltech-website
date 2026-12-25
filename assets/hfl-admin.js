import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.HFL_PLATFORM_CONFIG||{};
const client=cfg.supabaseUrl&&cfg.supabasePublishableKey?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const $=s=>document.querySelector(s);
const stageLabels={new:"New",contacted:"Contacted",qualified:"Qualified",proposal_sent:"Proposal sent",negotiation:"Negotiation",won:"Won",lost:"Lost",spam:"Spam"};
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function status(el,msg,kind=""){if(!el)return;el.textContent=msg;el.className=kind?"field-status "+kind:"field-status";}
function countCard(label,value){return '<div class="kpi"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value??"—")+'</strong></div>';}
async function count(table){const {count,error}=await client.from(table).select("id",{count:"exact",head:true});return error?"—":count;}
function tableHtml(headers,rows){if(!rows.length)return '<div class="empty-state">No records available.</div>';return '<table><thead><tr>'+headers.map(h=>'<th>'+escapeHtml(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table>';}
async function renderInbox(){
 const el=$("#inbox-table");
 const {data,error}=await client.from("inbox_messages").select("id,message_type,reference_code,sender_name,sender_email,subject,message,related_record_id,metadata,status,created_at").order("created_at",{ascending:false}).limit(50);
 if(error){el.innerHTML='<div class="empty-state">Inbox access is not assigned to this account.</div>';return;}
 const rows=[];
 for(const x of data||[]){
   let attachment="No attachment";
   if(x.message_type==="job_application"&&x.related_record_id){
     const {data:files}=await client.from("application_files").select("object_path,original_filename,scan_status").eq("application_id",x.related_record_id).limit(1);
     if(files?.[0]?.scan_status==="clean"){
       const {data:signed}=await client.storage.from("candidate-resumes").createSignedUrl(files[0].object_path,90);
       attachment=signed?.signedUrl?'<a href="'+escapeHtml(signed.signedUrl)+'" target="_blank" rel="noopener">'+escapeHtml(files[0].original_filename||"View resume")+'</a>':"Resume unavailable";
     } else if(files?.[0]) attachment="Quarantined · awaiting malware scan";
   }
   const type=x.message_type==="job_application"?"Application":"Website enquiry";
   const meta=x.metadata||{};
   const details='<details><summary>Read full message & details</summary><div class="inbox-detail"><p><b>From:</b> '+escapeHtml(x.sender_name)+' · '+escapeHtml(x.sender_email)+'</p><p><b>Subject:</b> '+escapeHtml(x.subject)+'</p><p><b>Message:</b></p><p class="message-body">'+escapeHtml(x.message)+'</p>'+(meta.company?'<p><b>Company:</b> '+escapeHtml(meta.company)+'</p>':'')+(meta.track?'<p><b>Track:</b> '+escapeHtml(meta.track)+'</p>':'')+(meta.education?'<p><b>Education:</b> '+escapeHtml(meta.education)+'</p>':'')+'<p><b>Attachment:</b> '+attachment+'</p></div></details>';
   const states=["unread","read","in_progress","resolved","archived"];
   rows.push('<tr><td><small>'+escapeHtml(x.reference_code)+'</small><br>'+escapeHtml(type)+'</td><td>'+escapeHtml(x.sender_name)+'<br><a href="mailto:'+encodeURIComponent(x.sender_email)+'">'+escapeHtml(x.sender_email)+'</a></td><td>'+escapeHtml(x.subject)+'<br>'+details+'</td><td><select class="status-select" data-inbox="'+x.id+'">'+states.map(k=>'<option value="'+k+'" '+(x.status===k?'selected':'')+'>'+k.replace("_"," ")+'</option>').join("")+'</select></td><td>'+new Date(x.created_at).toLocaleString()+'</td></tr>');
 }
 el.innerHTML=tableHtml(["Reference / Type","Sender","Message","Status","Received"],rows);
 el.querySelectorAll("[data-inbox]").forEach(s=>s.addEventListener("change",async()=>{
  const {error}=await client.from("inbox_messages").update({status:s.value,updated_at:new Date().toISOString()}).eq("id",s.dataset.inbox);
  status($("#dashboard-status"),error?"Could not update inbox status.":"Inbox status updated.",error?"error":"success");
 }));
}
async function renderLeads(){
 const el=$("#leads-table");const {data,error}=await client.from("leads").select("id,reference_code,full_name,email,service_category,stage,created_at").order("created_at",{ascending:false}).limit(15);
 if(error){el.innerHTML='<div class="empty-state">Sales access is not assigned.</div>';return;}
 el.innerHTML=tableHtml(["Reference","Name / email","Service","Stage"],(data||[]).map(x=>'<tr><td>'+escapeHtml(x.reference_code)+'</td><td>'+escapeHtml(x.full_name)+'<br>'+escapeHtml(x.email)+'</td><td>'+escapeHtml(x.service_category)+'</td><td><select class="status-select" data-lead="'+x.id+'">'+Object.keys(stageLabels).map(k=>'<option value="'+k+'" '+(x.stage===k?'selected':'')+'>'+stageLabels[k]+'</option>').join("")+'</select></td></tr>'));
 el.querySelectorAll("[data-lead]").forEach(s=>s.addEventListener("change",async()=>{const {error}=await client.from("leads").update({stage:s.value}).eq("id",s.dataset.lead);status($("#dashboard-status"),error?"Could not update enquiry stage.":"Enquiry stage updated.",error?"error":"success");}));
}
async function renderApplications(){
 const el=$("#applications-table");const {data,error}=await client.from("applications").select("id,reference_code,full_name,email,application_track,initiative,status,submitted_at").order("submitted_at",{ascending:false}).limit(15);
 if(error){el.innerHTML='<div class="empty-state">Recruitment access is not assigned.</div>';return;}
 const stages=["submitted","screening","shortlisted","interview","offer","hired","rejected","withdrawn"];
 el.innerHTML=tableHtml(["Reference","Applicant","Track","Stage"],(data||[]).map(x=>'<tr><td>'+escapeHtml(x.reference_code)+'</td><td>'+escapeHtml(x.full_name)+'<br>'+escapeHtml(x.email)+'</td><td>'+escapeHtml(x.initiative)+'<br>'+escapeHtml(x.application_track)+'</td><td><select class="status-select" data-app="'+x.id+'">'+stages.map(k=>'<option value="'+k+'" '+(x.status===k?'selected':'')+'>'+k+'</option>').join("")+'</select></td></tr>'));
 el.querySelectorAll("[data-app]").forEach(s=>s.addEventListener("change",async()=>{const previous=data.find(x=>x.id===s.dataset.app)?.status;const {error}=await client.from("applications").update({status:s.value}).eq("id",s.dataset.app);if(error){status($("#dashboard-status"),"Could not update application stage.","error");return;}await client.from("application_events").insert({application_id:s.dataset.app,from_status:previous,to_status:s.value,note:"Status updated from recruitment dashboard."});status($("#dashboard-status"),"Application stage updated.","success");}));
}
async function renderProjects(){
 const el=$("#projects-table");const {data,error}=await client.from("projects").select("id,project_code,name,status,due_date").order("created_at",{ascending:false}).limit(12);
 if(error){el.innerHTML='<div class="empty-state">Project access is not assigned.</div>';return;}
 el.innerHTML=tableHtml(["Code","Project","Status","Due"],(data||[]).map(x=>'<tr><td>'+escapeHtml(x.project_code)+'</td><td>'+escapeHtml(x.name)+'</td><td>'+escapeHtml(x.status)+'</td><td>'+escapeHtml(x.due_date||"—")+'</td></tr>'));
}
async function renderTickets(){
 const el=$("#tickets-table");const {data,error}=await client.from("support_tickets").select("id,subject,priority,status,created_at").order("created_at",{ascending:false}).limit(12);
 if(error){el.innerHTML='<div class="empty-state">Support access is not assigned.</div>';return;}
 el.innerHTML=tableHtml(["Subject","Priority","Status"],(data||[]).map(x=>'<tr><td>'+escapeHtml(x.subject)+'</td><td>'+escapeHtml(x.priority)+'</td><td>'+escapeHtml(x.status)+'</td></tr>'));
}
async function renderBilling(){
 const el=$("#billing-table");
 const {data,error}=await client.from("subscriptions").select("id,plan_code,status,provider,current_period_end,created_at,customers(company_name,contact_name,email)").order("created_at",{ascending:false}).limit(30);
 if(error){el.innerHTML='<div class="empty-state">Billing access is not assigned.</div>';return;}
 el.innerHTML=tableHtml(["Customer","Plan","Status","Provider","Period ends"],(data||[]).map(x=>'<tr><td>'+escapeHtml(x.customers?.company_name||x.customers?.contact_name||x.customers?.email||"Customer")+'<br><small>'+escapeHtml(x.customers?.email||"")+'</small></td><td>'+escapeHtml(x.plan_code)+'</td><td>'+escapeHtml(x.status)+'</td><td>'+escapeHtml(x.provider)+'</td><td>'+escapeHtml(x.current_period_end?new Date(x.current_period_end).toLocaleDateString():"—")+'</td></tr>'));
}
async function renderUsage(){
 const el=$("#usage-table");
 const {data,error}=await client.from("agent_usage_events").select("user_id,service,model,input_tokens,output_tokens,total_tokens,status,created_at").order("created_at",{ascending:false}).limit(40);
 if(error){el.innerHTML='<div class="empty-state">Usage access is not assigned.</div>';return;}
 el.innerHTML=tableHtml(["User","Service / model","Tokens","Status","Date"],(data||[]).map(x=>'<tr><td><small>'+escapeHtml(x.user_id)+'</small></td><td>'+escapeHtml(x.service)+'<br><small>'+escapeHtml(x.model||"—")+'</small></td><td>'+Number(x.total_tokens||0).toLocaleString()+'</td><td>'+escapeHtml(x.status)+'</td><td>'+new Date(x.created_at).toLocaleString()+'</td></tr>'));
}
async function loadWorkspace(user){
 $("#auth-panel").hidden=true;$("#workspace").hidden=false;
 const {data:membership,error}=await client.from("staff_memberships").select("role,department").eq("user_id",user.id).eq("is_active",true);
 if(error||!membership?.length){$("#workspace").hidden=true;$("#auth-panel").hidden=false;status($("#auth-status"),"This account is not authorized for the HFL Tech admin workspace.");await client.auth.signOut();return;}
 const roles=membership.map(x=>x.role);$("#welcome-title").textContent=roles.includes("owner")?"Pavan Kumar · Platform Owner":"HFL Tech Operations";$("#role-label").textContent="Access: "+roles.join(", ");
 const [leads,apps,projects,tickets,inbox,subscriptions,usage]=await Promise.all([count("leads"),count("applications"),count("projects"),count("support_tickets"),count("inbox_messages"),count("subscriptions"),count("agent_usage_events")]);
 $("#kpi-grid").innerHTML=countCard("Website enquiries",leads)+countCard("Applications",apps)+countCard("Projects",projects)+countCard("Support tickets",tickets)+countCard("Inbox messages",inbox)+countCard("Subscriptions",subscriptions)+countCard("Usage events",usage);
 $("#leads-panel").hidden=!roles.some(x=>["owner","admin","sales"].includes(x));
 $("#applications-panel").hidden=!roles.some(x=>["owner","admin","recruiter"].includes(x));
 $("#projects-panel").hidden=!roles.some(x=>["owner","admin","project_manager","support","finance"].includes(x));
 $("#tickets-panel").hidden=!roles.some(x=>["owner","admin","support","project_manager"].includes(x));
 $("#inbox-panel").hidden=!roles.some(x=>["owner","admin","sales","recruiter","support"].includes(x));
 await Promise.all([renderInbox(),$("#leads-panel").hidden?Promise.resolve():renderLeads(),$("#applications-panel").hidden?Promise.resolve():renderApplications(),$("#projects-panel").hidden?Promise.resolve():renderProjects(),$("#tickets-panel").hidden?Promise.resolve():renderTickets()]);
}
async function init(){
 if(!client){status($("#auth-status"),"Platform configuration is missing.");return;}
 const {data:{session}}=await client.auth.getSession();
 if(session?.user)await loadWorkspace(session.user);
 $("#login-form").addEventListener("submit",async e=>{e.preventDefault();const email=$("#login-email").value.trim(),password=$("#login-password").value;status($("#auth-status"),"Signing in…");const {data,error}=await client.auth.signInWithPassword({email,password});if(error){status($("#auth-status"),error.message,"error");return;}await loadWorkspace(data.user);});
 $("#admin-google").addEventListener("click",async()=>{status($("#auth-status"),"Opening Google sign-in…");const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+"/admin"}});if(error)status($("#auth-status"),error.message,"error");});
 $("#signout").addEventListener("click",async()=>{await client.auth.signOut();window.HFLPlatform?.reset?.();$("#workspace").hidden=true;$("#auth-panel").hidden=false;status($("#auth-status"),"Signed out.");});
}
document.addEventListener("DOMContentLoaded",init);
