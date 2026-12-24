import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg = window.HFL_PLATFORM_CONFIG || {};
const client = cfg.supabaseUrl && cfg.supabasePublishableKey
  ? createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, { auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true} })
  : null;
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
let mode = params.get("mode") || (location.pathname === "/signup" ? "signup" : "login");
const nextPath = (() => { const n=params.get("next"); return n && n.startsWith("/") && !n.startsWith("//") ? n : ""; })();
const showError = msg => { const el=$("error"); el.textContent=msg; el.hidden=false; };
const clearError = () => { $("error").hidden=true; $("error").textContent=""; };
function setMode(next) {
  mode=next;
  const signup=mode==="signup";
  $("name-field").hidden=!signup;
  $("confirm-field").hidden=!signup;
  $("consent").hidden=!signup;
  $("title").textContent=signup?"Create your account":"Sign in";
  $("eyebrow").textContent=signup?"GET STARTED":"WELCOME BACK";
  $("subtitle").textContent=signup?"Create an HFL Tech account using your email and password.":"Continue to your HFL Tech workspace.";
  $("submit").textContent=signup?"Create account →":"Sign in →";
  $("switch").innerHTML=signup?'Already registered? <a href="/login">Sign in</a>':'New to HFL Tech? <a href="/signup">Create an account</a>';
  $("password").autocomplete=signup?"new-password":"current-password";
  history.replaceState({}, "", signup?"/signup":"/login");
}
async function destinationAfterAuth(user) {
  if (nextPath) return nextPath;
  const { data: memberships, error } = await client
    .from("staff_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .limit(1);
  if (!error && memberships?.length) return "/admin";
  return "/portal";
}
async function redirectAfterAuth(user) {
  if(client) client.auth.getSession().then(({data})=>{
    if(data.session) window.HFLPlatform?.identify?.(user);
  });
  location.replace(await destinationAfterAuth(user));
}
async function oauth(provider) {
  clearError();
  if(!client){showError("Account service is not configured.");return;}
  const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+"/auth/callback"+(nextPath?"?next="+encodeURIComponent(nextPath):"")}});
  if(error)showError(error.message);
}
async function init() {
  if(!client){showError("Account service is not configured. Please contact HFL Tech support.");return;}
  try {
    const {data:{session}}=await client.auth.getSession();
    if(session?.user) { location.replace(await destinationAfterAuth(session.user)); return; }
  } catch (error) {
    // A failed session lookup must not prevent the sign-in form from being usable.
    showError("We could not restore your existing session. You can still sign in below.");
  }
  client.auth.onAuthStateChange(async(event,session)=>{
    if(session?.user && ["SIGNED_IN","TOKEN_REFRESHED"].includes(event)) {
      window.HFLPlatform?.identify?.(session.user);
    }
  });
  $("auth-form").addEventListener("submit",async e=>{
    e.preventDefault();clearError();
    const email=$("email").value.trim().toLowerCase(),password=$("password").value;
    if(!email||password.length<8){showError("Enter a valid email and a password with at least 8 characters.");return;}
    const button=$("submit");button.disabled=true;button.textContent=mode==="signup"?"Creating account…":"Signing in…";
    try{
      if(mode==="signup"){
        if(!cfg.emailSignupWithoutConfirmation){
          throw new Error("Email sign-up is paused to prevent any authentication emails. HFL must first turn off email confirmations in Supabase Auth; email/password login remains available.");
        }
        if(password!==$("confirm").value)throw new Error("Passwords do not match.");
        if(!$("agree").checked)throw new Error("Please accept the Terms and Privacy Policy.");
        const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:$("name").value.trim()}}});
        if(error)throw error;
        if(!data.session)throw new Error("Account created, but Supabase is still requiring email confirmation. No confirmation email was sent by this page. Contact the HFL administrator to activate the account.");
        await redirectAfterAuth(data.user);
      } else {
        const {data,error}=await client.auth.signInWithPassword({email,password});
        if(error)throw error;
        await redirectAfterAuth(data.user);
      }
    }catch(err){showError(err.message||"Unable to complete sign-in.");}
    finally{button.disabled=false;button.textContent=mode==="signup"?"Create account →":"Sign in →";}
  });
  $("google").addEventListener("click",()=>oauth("google"));
  $("github").addEventListener("click",()=>oauth("github"));
  $("toggle").addEventListener("click",()=>{const p=$("password");p.type=p.type==="password"?"text":"password";$("toggle").textContent=p.type==="password"?"Show":"Hide";});
  setMode(mode);
}
document.addEventListener("DOMContentLoaded",init);
