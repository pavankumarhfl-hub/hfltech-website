import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.HFL_PLATFORM_CONFIG||{};
const client=cfg.supabaseUrl&&cfg.supabasePublishableKey?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey):null;
const $=s=>document.querySelector(s);
const stageLabels={new:"New",contacted:"Contacted",qualified:"Qualified",proposal_sent:"Proposal sent",negotiation:"Negotiation",won:"Won",lost:"Lost",spam:"Spam"};
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function status(el,msg,kind=""){el.textContent=msg;el.className=kind?"field-status "+kind:"field-status";}
function countCard(label,value){return '<div class="kpi"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value??"—")+'</strong></div>';}
async function count(table){const {count,error}=await client.from(table).select("id",{count:"exact",head:true});return error?"—":count;}
function tableHtml(headers,rows){if(!rows.length)return '<div class="empty-state">No records available.</div>';return '<table><thead><tr>'+headers.map(h=>'<th>'+escapeHtml(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table>';}
async function renderLeads(){
 const el=$("#leads-table");const {data,error}=await client.from("leads").select("id,reference_code,full_name,service_category,stage,created_at").order("created_at",{ascending:false}).limit(15);
 if(error){el.innerHTML='<div class="empty-state">Lead access is not assigned to this account.</div>';return;}
 el.innerHTML=tableHtml(["Reference","Name","Service","Stage"],data.map(x=>'<tr><td>'+escapeHtml(x.reference_code)+'</td><td>'+escapeHtml(x.full_name)+'</td><td>'+escapeHtml(x.service_category)+'</td><td><select class="status-select" data-lead="'+x.id+'">'+Object.keys(stageLabels).map(k=>'<option value="'+k+'" '+(x.stage===k?'selected':'')+'>'+stageLabels[k]+'</option>').join("")+'</select></td></tr>'));
 el.querySelectorAll("[data-lead]").forEach(s=>s.addEventListener("change",async()=>{const {error}=await client.from("leads").update({stage:s.value}).eq("id",s.dataset.lead);if(error)status($("#dashboard-status"),"Could not update lead stage.");else status($("#dashboard-status"),"Lead stage updated.","success");}));
}
async function renderApplications(){
 const el=$("#applications-table");const {data,error}=await client.from("applications").select("id,reference_code,full_name,application_track,initiative,status,submitted_at").order("submitted_at",{ascending:false}).limit(15);
 if(error){el.innerHTML='<div class="empty-state">Recruitment access is not assigned to this account.</div>';return;}
 const stages=["submitted","screening","shortlisted","interview","offer","hired","rejected","withdrawn"];
 const rows=[];
 for(const x of data){
  const {data:files}=await client.from("application_files").select("object_path,original_filename,scan_status").eq("application_id",x.id).limit(1);
  let fileLabel="CV unavailable";
  if(files?.[0]?.scan_status==="clean"){const {data:signed}=await client.storage.from("candidate-resumes").createSignedUrl(files[0].object_path,60);if(signed?.signedUrl)fileLabel='<a href="'+escapeHtml(signed.signedUrl)+'" target="_blank" rel="noopener">View CV</a>';}else if(files?.[0]){fileLabel="Pending security scan";}
  rows.push('<tr><td>'+escapeHtml(x.reference_code)+'</td><td>'+escapeHtml(x.full_name)+'<small><br>'+escapeHtml(x.initiative)+'</small></td><td>'+escapeHtml(x.application_track)+'</td><td>'+fileLabel+'</td><td><select class="status-select" data-app="'+x.id+'">'+stages.map(k=>'<option value="'+k+'" '+(x.status===k?'selected':'')+'>'+k+'</option>').join("")+'</select></td></tr>');
 }
 el.innerHTML=tableHtml(["Reference","Applicant","Track","Resume","Stage"],rows);
 el.querySelectorAll("[data-app]").forEach(s=>s.addEventListener("change",async()=>{const previous=data.find(x=>x.id===s.dataset.app)?.status;const {error}=await client.from("applications").update({status:s.value}).eq("id",s.dataset.app);if(error){status($("#dashboard-status"),"Could not update application stage.");return;}await client.from("application_events").insert({application_id:s.dataset.app,from_status:previous,to_status:s.value,note:"Status updated from recruitment dashboard."});status($("#dashboard-status"),"Application stage updated.","success");}));
}
async function renderProjects(){
 const el=$("#projects-table");const {data,error}=await client.from("projects").select("id,project_code,name,status,due_date").order("created_at",{ascending:false}).limit(12);
 if(error){el.innerHTML='<div class="empty-state">Project access is not assigned to this account.</div>';return;}
 el.innerHTML=tableHtml(["Code","Project","Status","Due"],data.map(x=>'<tr><td>'+escapeHtml(x.project_code)+'</td><td>'+escapeHtml(x.name)+'</td><td>'+escapeHtml(x.status)+'</td><td>'+escapeHtml(x.due_date||"—")+'</td></tr>'));
}
async function renderTickets(){
 const el=$("#tickets-table");const {data,error}=await client.from("support_tickets").select("id,subject,priority,status,created_at").order("created_at",{ascending:false}).limit(12);
 if(error){el.innerHTML='<div class="empty-state">Support access is not assigned to this account.</div>';return;}
 el.innerHTML=tableHtml(["Subject","Priority","Status"],data.map(x=>'<tr><td>'+escapeHtml(x.subject)+'</td><td>'+escapeHtml(x.priority)+'</td><td>'+escapeHtml(x.status)+'</td></tr>'));
}
async function loadWorkspace(user){
 $("#auth-panel").hidden=true;$("#workspace").hidden=false;
 const {data:membership,error}=await client.from("staff_memberships").select("role,department").eq("user_id",user.id).eq("is_active",true);
 if(error||!membership?.length){$("#workspace").hidden=true;$("#auth-panel").hidden=false;status($("#auth-status"),"This account has no HFL Tech staff role yet. Ask the platform owner to assign your department access.");await client.auth.signOut();return;}
 const roles=membership.map(x=>x.role);$("#welcome-title").textContent="Welcome back";$("#role-label").textContent="Access: "+roles.join(", ");
 const [leads,apps,projects,tickets]=await Promise.all([count("leads"),count("applications"),count("projects"),count("support_tickets")]);
 $("#kpi-grid").innerHTML=countCard("Website enquiries",leads)+countCard("Applications",apps)+countCard("Projects",projects)+countCard("Support tickets",tickets);
 $("#leads-panel").hidden=!roles.some(x=>["owner","admin","sales"].includes(x));
 $("#applications-panel").hidden=!roles.some(x=>["owner","admin","recruiter"].includes(x));
 $("#projects-panel").hidden=!roles.some(x=>["owner","admin","project_manager","support","finance"].includes(x));
 $("#tickets-panel").hidden=!roles.some(x=>["owner","admin","support","project_manager"].includes(x));
 await Promise.all([$("#leads-panel").hidden?Promise.resolve():renderLeads(),$("#applications-panel").hidden?Promise.resolve():renderApplications(),$("#projects-panel").hidden?Promise.resolve():renderProjects(),$("#tickets-panel").hidden?Promise.resolve():renderTickets()]);
}
async function init(){
 if(!client){status($("#auth-status"),"Platform configuration is missing.");return;}
 const {data:{session}}=await client.auth.getSession();
 if(session?.user) await loadWorkspace(session.user);
 $("#login-form").addEventListener("submit",async e=>{e.preventDefault();const email=$("#login-email").value.trim(),password=$("#login-password").value;status($("#auth-status"),"Signing in…");const {data,error}=await client.auth.signInWithPassword({email,password});if(error){status($("#auth-status"),error.message,"error");return;}await loadWorkspace(data.user);});
 $("#signout").addEventListener("click",async()=>{await client.auth.signOut();$("#workspace").hidden=true;$("#auth-panel").hidden=false;status($("#auth-status"),"Signed out.");});
}
document.addEventListener("DOMContentLoaded",init);
