import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.HFL_PLATFORM_CONFIG||{};
const db=cfg.supabaseUrl&&cfg.supabasePublishableKey?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const $=id=>document.getElementById(id);
const safe=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"—";
const money=(minor,currency)=>new Intl.NumberFormat(undefined,{style:"currency",currency:currency||"USD"}).format((Number(minor)||0)/100);
function render(el,heads,data,fn){if(!data?.length){el.innerHTML='<p class="muted empty">Nothing to show yet.</p>';return;}el.innerHTML='<div class="table-scroll"><table><thead><tr>'+heads.map(h=>'<th>'+safe(h)+'</th>').join("")+'</tr></thead><tbody>'+data.map(fn).join("")+'</tbody></table></div>';}
async function main(){
 if(!db){$("portal-status").textContent="Platform configuration is missing.";return;}
 const {data:{session}}=await db.auth.getSession();
 if(!session?.user){location.replace("/login?next=%2Fportal");return;}
 const user=session.user;
 $("greeting").textContent="Welcome, "+(user.user_metadata?.full_name||user.email?.split("@")[0]||"there")+".";
 $("identity").textContent=user.email||"Signed-in HFL Tech account";
 const {data:profile}=await db.from("profiles").select("full_name,status").eq("id",user.id).maybeSingle();
 if(profile?.status==="disabled"){await db.auth.signOut();location.replace("/login");return;}
 if(profile?.full_name)$("greeting").textContent="Welcome, "+profile.full_name+".";
 const {data:customer}=await db.from("customers").select("id,company_name,contact_name,email").eq("user_id",user.id).maybeSingle();
 const customerId=customer?.id;
 const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
 const [subRes,usageRes,projectRes,invoiceRes,ticketRes]=await Promise.all([
  customerId?db.from("subscriptions").select("plan_code,status,current_period_end,cancel_at_period_end").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(1):Promise.resolve({data:[]}),
  db.from("agent_usage_events").select("id,service,model,input_tokens,output_tokens,total_tokens,status,created_at").eq("user_id",user.id).gte("created_at",monthStart.toISOString()).order("created_at",{ascending:false}).limit(100),
  customerId?db.from("projects").select("project_code,name,status,due_date,updated_at").eq("customer_id",customerId).order("updated_at",{ascending:false}).limit(20):Promise.resolve({data:[]}),
  customerId?db.from("invoices").select("invoice_number,currency,amount_minor,status,issued_at,due_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(20):Promise.resolve({data:[]}),
  customerId?db.from("support_tickets").select("subject,priority,status,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(20):Promise.resolve({data:[]})
 ]);
 const sub=subRes.data?.[0];$("plan").textContent=sub?.plan_code?.replace("_"," ").toUpperCase()||"No plan";$("plan-status").textContent=sub?sub.status+(sub.current_period_end?" · renews "+date(sub.current_period_end):""):"No subscription is linked to this account";
 const usage=usageRes.data||[];$("requests").textContent=usage.length;$("tokens").textContent=usage.reduce((n,x)=>n+(Number(x.total_tokens)||0),0).toLocaleString();$("tickets").textContent=(ticketRes.data||[]).filter(x=>!["resolved","closed"].includes(x.status)).length;
 render($("projects"),["Project","Status","Due"],projectRes.data||[],x=>'<tr><td><b>'+safe(x.name)+'</b><small>'+safe(x.project_code)+'</small></td><td>'+safe(x.status)+'</td><td>'+date(x.due_date)+'</td></tr>');
 render($("invoices"),["Invoice","Amount","Status","Issued"],invoiceRes.data||[],x=>'<tr><td>'+safe(x.invoice_number)+'</td><td>'+money(x.amount_minor,x.currency)+'</td><td>'+safe(x.status)+'</td><td>'+date(x.issued_at)+'</td></tr>');
 render($("usage"),["Service / model","Tokens","Status","Date"],usage,x=>'<tr><td>'+safe(x.service)+'<small>'+safe(x.model||"Model not recorded")+'</small></td><td>'+Number(x.total_tokens||0).toLocaleString()+'</td><td>'+safe(x.status)+'</td><td>'+date(x.created_at)+'</td></tr>');
 render($("support"),["Request","Priority","Status","Created"],ticketRes.data||[],x=>'<tr><td>'+safe(x.subject)+'</td><td>'+safe(x.priority)+'</td><td>'+safe(x.status)+'</td><td>'+date(x.created_at)+'</td></tr>');
 $("portal-status").textContent=customerId?"Your customer workspace is connected.":"Your account is active. A customer workspace has not yet been linked by HFL Tech; project and billing records will appear after onboarding.";
}
$("signout")?.addEventListener("click",async()=>{await db?.auth.signOut();location.replace("/login");});
main().catch(e=>{$("portal-status").textContent=e?.message||"Unable to load the customer workspace.";});
