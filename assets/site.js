(()=>{if(!document.querySelector('link[data-hfl-unified]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/assets/hfl-unified.css';link.dataset.hflUnified='true';document.head.appendChild(link);}})();
(()=>{
  document.querySelectorAll('header.nav').forEach(header=>{
    header.innerHTML=`<div class="wrap nav-in"><a class="brand" href="/" aria-label="HFL Tech home"><span class="brand-mark" aria-hidden="true"></span><span>HFL Tech</span></a><nav class="links" aria-label="Primary"><button class="menu" data-dropdown="product-menu" aria-haspopup="true" aria-expanded="false">Product⌄</button><button class="menu" data-dropdown="solutions-menu" aria-haspopup="true" aria-expanded="false">Solutions⌄</button><a href="docs.html">Developers</a><button class="menu" data-dropdown="resources-menu" aria-haspopup="true" aria-expanded="false">Resources⌄</button><button class="menu" data-dropdown="company-menu" aria-haspopup="true" aria-expanded="false">Company⌄</button><button class="menu" data-dropdown="ecosystem-menu" aria-haspopup="true" aria-expanded="false">HFL Ecosystem⌄</button><a href="pricing.html">Pricing</a><a href="contact.html">Contact</a></nav><div class="actions"><a class="button" href="contact.html?topic=early-access">Request early access</a><button class="mobile-btn" aria-label="Open navigation" aria-expanded="false">☰</button></div></div><div class="dropdown" id="product-menu" hidden><a href="agentmesh.html"><b>AgentMesh</b><span>AI agent platform</span></a><a href="agentmesh-context.html"><b>Context</b><span>Understand the whole task</span></a><a href="agentmesh-control.html"><b>Control</b><span>Human approval boundaries</span></a></div><div class="dropdown" id="solutions-menu" hidden><a href="projects.html"><b>Major projects</b><span>AgentMesh, Superman robotics and Flux AI</span></a><a href="robotics.html"><b>Superman Robotics</b><span>Humanoid robotics project · Coming soon</span></a><a href="agentmesh.html#runtime"><b>Software engineering</b><span>Prototype and reference workflows</span></a><a href="research.html"><b>Research workflows</b><span>Organise context and evidence</span></a><a href="roadmap.html"><b>Operations</b><span>Automation concepts with human review</span></a></div><div class="dropdown" id="ecosystem-menu" hidden><a href="ecosystem.html"><b>HFL Ecosystem</b><span>Explore the initiatives</span></a><a href="foundation.html"><b>HFL Foundation</b><span>Community support and social impact</span></a><a href="education.html"><b>HFL Education</b><span>Learning and school engagement</span></a><a href="community.html"><b>HFL Community</b><span>People and volunteers</span></a><a href="cyber.html"><b>HFL Cyber Team</b><span>Digital safety and cybersecurity</span></a><a href="hfl-astra-space-technologies.html"><b>HFL Space Technology</b><span>Company and HFL Astra space project</span></a><a href="robotics.html"><b>HFL Robotics</b><span>Humanoid robotics initiative</span></a><a href="flux-ai.html"><b>Flux AI</b><span>Long-term AI direction</span></a></div><div class="dropdown" id="company-menu" hidden><a href="company.html"><b>About HFL Tech</b><span>Company and mission</span></a><a href="founder.html"><b>Founder</b><span>Pavan Kumar BN</span></a><a href="careers.html"><b>Careers</b><span>Open roles and hiring</span></a><a href="internships.html"><b>HFL Tech Internships</b><span>Online student internship information</span></a><a href="astra-internships.html"><b>HFL Astra Student Pathway</b><span>Space technology research interests</span></a><a href="trust-center.html"><b>Trust Center</b><span>Security, privacy and reliability</span></a><a href="contact.html"><b>Contact</b><span>Professional enquiries</span></a></div><div class="dropdown" id="resources-menu" hidden><a href="research.html"><b>Research</b><span>Engineering and system notes</span></a><a href="changelog.html"><b>Changelog</b><span>Product updates</span></a><a href="status.html"><b>Status</b><span>Service status</span></a><a href="press.html"><b>Press</b><span>Official company information</span></a></div><div class="mobile-pop" hidden><a href="agentmesh.html">AgentMesh</a><a href="evidence.html">Evidence</a><a href="docs.html">Developers &amp; docs</a><a href="projects.html">Major projects</a><a href="robotics.html">Superman Robotics</a><a href="pricing.html">Pricing</a><a href="research.html">Research</a><a href="changelog.html">Changelog</a><a href="company.html">Company</a><a href="founder.html">Founder</a><a href="ecosystem.html">HFL Ecosystem</a><a href="foundation.html">HFL Foundation</a><a href="education.html">HFL Education</a><a href="community.html">HFL Community</a><a href="cyber.html">HFL Cyber Team</a><a href="hfl-astra-space-technologies.html">HFL Space Technology / HFL Astra</a><a href="robotics.html">HFL Robotics</a><a href="internships.html">HFL Tech Internships</a><a href="astra-internships.html">HFL Astra Student Pathway</a><a href="flux-ai.html">Flux AI</a><a href="careers.html">Careers</a><a href="trust-center.html">Trust Center</a><a href="contact.html">Contact</a></div>`;
  });

  document.querySelectorAll('[data-dropdown]').forEach(btn=>{btn.addEventListener('click',e=>{e.stopPropagation();const id=btn.dataset.dropdown;document.querySelectorAll('.dropdown').forEach(x=>{if(x.id!==id)x.hidden=true});const el=document.getElementById(id);if(el){el.hidden=!el.hidden;btn.setAttribute('aria-expanded',String(!el.hidden));}})});
  document.addEventListener('click',()=>document.querySelectorAll('.dropdown').forEach(x=>{x.hidden=true;const b=document.querySelector('[data-dropdown="'+x.id+'"]');if(b)b.setAttribute('aria-expanded','false')}));
  const mobile=document.querySelector('.mobile-btn'),pop=document.querySelector('.mobile-pop'); mobile?.addEventListener('click',()=>{if(!pop)return;pop.hidden=!pop.hidden;mobile.setAttribute('aria-expanded',String(!pop.hidden));mobile.setAttribute('aria-controls','hfl-mobile-menu');pop.id='hfl-mobile-menu';mobile.setAttribute('aria-label',pop.hidden?'Open navigation':'Close navigation');mobile.textContent=pop.hidden?'☰':'×';});
  // Reveal content as it enters the viewport; preserve visibility for reduced motion and older browsers.
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
    const revealTargets=[...document.querySelectorAll('main section, main .card, main .feature, main .grid3 > *, main .page-grid > *, main .home-principle, main .home-workflow-grid > *, main .home-usecase-grid > *, main .control-list > div, main .home-product-frame, main .home-evidence-inner, main .home-final .wrap')];
    revealTargets.forEach(el=>{
      if(el.closest('header,footer') || el.hasAttribute('data-no-reveal') || el.dataset.scrollReveal) return;
      el.dataset.scrollReveal='up';
      const siblings=el.parentElement?[...el.parentElement.children].filter(node=>node.matches('article,.card,.home-principle,.home-usecase-grid>a,.home-workflow-grid>article,.control-list>div')):[];
      if(siblings.length>1) el.style.setProperty('--reveal-delay',Math.min(Math.max(siblings.indexOf(el),0),4)*70+'ms');
    });
    document.documentElement.classList.add('js-scroll-motion');
    const revealObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-in-view');revealObserver.unobserve(entry.target)}});
    },{threshold:0.12,rootMargin:'0px 0px -32px 0px'});
    revealTargets.forEach(el=>{if(el.dataset.scrollReveal)revealObserver.observe(el)});
  }
  document.querySelectorAll('.pill-btn').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.target)?.classList.toggle('open')));
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('revealed');io.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.reveal').forEach(x=>io.observe(x));}else document.querySelectorAll('.reveal').forEach(x=>x.classList.add('revealed'));
  document.querySelectorAll('form[data-demo-form]').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();form.hidden=true;document.querySelector(form.dataset.demoForm)?.removeAttribute('hidden')}));
  document.querySelectorAll('.brand').forEach(el=>{el.replaceChildren(document.createTextNode('HFL Tech'));el.setAttribute('aria-label','HFL Tech home');el.setAttribute('href','/');});if(!document.querySelector('link[data-hfl-site-polish]')){const polish=document.createElement('link');polish.rel='stylesheet';polish.href='/assets/site-wide-polish.css?v=20261020-v1';polish.dataset.hflSitePolish='true';document.head.appendChild(polish);}if(!document.querySelector('link[data-hfl-layout-repair]')){const repair=document.createElement('link');repair.rel='stylesheet';repair.href='/assets/hfl-layout-repair.css?v=20261216';repair.dataset.hflLayoutRepair='true';document.head.appendChild(repair);}
})();

(function(){
  if(window.__hflAgentMeshLoaded || window.HFL_AGENTMESH_CHAT_ENABLED!==true)return;window.__hflAgentMeshLoaded=true;
  const API=window.HFL_AGENTMESH_API||'https://agentmesh-hfltech-api.onrender.com';
  const style=document.createElement('style');
  style.textContent=`
    .am-launch{position:fixed;right:22px;bottom:22px;z-index:9998;border:1px solid rgba(255,255,255,.24);background:#f2f2ed;color:#050505;border-radius:999px;padding:12px 17px;font:800 13px/1 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 16px 50px rgba(0,0,0,.42);cursor:pointer}
    .am-panel{position:fixed;right:22px;bottom:78px;width:min(420px,calc(100vw - 28px));height:min(650px,calc(100vh - 105px));z-index:9999;display:none;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.16);border-radius:18px;background:linear-gradient(145deg,#111315,#060708);box-shadow:0 30px 100px rgba(0,0,0,.62);color:#f4f4ef}
    .am-panel.open{display:flex}.am-head{display:flex;align-items:center;justify-content:space-between;padding:15px 16px;border-bottom:1px solid rgba(255,255,255,.1)}.am-title{display:flex;align-items:center;gap:10px}.am-dot{width:9px;height:9px;border-radius:50%;background:#d9d9d3;box-shadow:0 0 14px rgba(255,255,255,.4)}.am-title strong{font-size:14px}.am-title small{display:block;color:#8e908b;font-size:10px;margin-top:2px}.am-close{border:0;background:transparent;color:#aaa;cursor:pointer;font-size:22px}.am-messages{flex:1;overflow:auto;padding:18px 15px;display:flex;flex-direction:column;gap:13px}.am-msg{max-width:88%;padding:11px 13px;border-radius:13px;font-size:13px;line-height:1.62;white-space:pre-wrap}.am-user{align-self:flex-end;background:#f0f0eb;color:#080909;border-bottom-right-radius:4px}.am-ai{align-self:flex-start;background:#15181b;border:1px solid rgba(255,255,255,.09);color:#e3e4df;border-bottom-left-radius:4px}.am-status{padding:0 15px 8px;color:#858781;font-size:11px;min-height:18px}.am-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(255,255,255,.1);background:#090b0d}.am-input{flex:1;resize:none;min-height:42px;max-height:120px;border:1px solid rgba(255,255,255,.15);border-radius:11px;background:#111417;color:#f4f4ef;padding:11px 12px;font:500 13px/1.4 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;outline:none}.am-send{width:44px;border:0;border-radius:11px;background:#ededE8;color:#050505;font-weight:900;cursor:pointer}.am-send:disabled{opacity:.45;cursor:default}.am-note{padding:0 15px 10px;color:#656762;font-size:9px;line-height:1.4}@media(max-width:700px){.am-launch{right:14px;bottom:14px}.am-panel{right:8px;bottom:68px;width:calc(100vw - 16px);height:calc(100vh - 82px);border-radius:16px}}
  `;
  document.head.appendChild(style);
  const launch=document.createElement('button');launch.className='am-launch';launch.type='button';launch.textContent='Ask AgentMesh';
  const panel=document.createElement('section');panel.className='am-panel';panel.innerHTML='<div class="am-head"><div class="am-title"><i class="am-dot"></i><div><strong>AgentMesh</strong><small>HFL Tech assistant</small></div></div><button class="am-close" aria-label="Close">×</button></div><div class="am-messages"></div><div class="am-status"></div><div class="am-note">Do not submit passwords, payment details or other sensitive information.</div><form class="am-form"><textarea class="am-input" rows="1" placeholder="Ask about HFL Tech or AgentMesh…"></textarea><button class="am-send" type="submit">↑</button></form>';
  document.body.append(launch,panel);
  const messages=panel.querySelector('.am-messages'),input=panel.querySelector('.am-input'),form=panel.querySelector('.am-form'),send=panel.querySelector('.am-send'),status=panel.querySelector('.am-status');
  let sessionId=localStorage.getItem('hfl_agentmesh_session')||'';
  const add=(text,kind)=>{const el=document.createElement('div');el.className='am-msg '+(kind==='user'?'am-user':'am-ai');el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el};
  add("Hi. I’m the AgentMesh assistant from HFL Tech. Ask about HFL Tech, AgentMesh, Flux AI, technology, or general technical questions.",'ai');
  launch.addEventListener('click',()=>{panel.classList.add('open');input.focus()});panel.querySelector('.am-close').addEventListener('click',()=>panel.classList.remove('open'));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
  form.addEventListener('submit',async e=>{
    e.preventDefault();const message=input.value.trim();if(!message||send.disabled)return;add(message,'user');input.value='';send.disabled=true;status.textContent='AgentMesh is processing…';const ai=add('','ai');
    try{
      const res=await fetch(API+'/v1/chat/stream',{method:'POST',headers:{'Content-Type':'application/json',...(sessionId?{'X-Session-ID':sessionId}:{})},body:JSON.stringify({message})});
      if(!res.ok)throw new Error('Request failed.');
      const reader=res.body.getReader(),decoder=new TextDecoder();let buffer='';
      while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const parts=buffer.split('\n\n');buffer=parts.pop()||'';for(const part of parts){const line=part.split('\n').find(x=>x.startsWith('data:'));if(!line)continue;try{const data=JSON.parse(line.slice(5).trim());if(data.type==='delta'){ai.textContent+=data.text;messages.scrollTop=messages.scrollHeight}if(data.type==='done'&&data.session_id){sessionId=data.session_id;localStorage.setItem('hfl_agentmesh_session',sessionId)}}catch(_){}}}
      if(!ai.textContent)ai.textContent='AgentMesh returned an empty response.';
    }catch(_){ai.textContent='AgentMesh is currently unavailable. Please try again shortly.'}
    finally{send.disabled=false;status.textContent='';input.focus()}
  });
})();





(()=>{const scene=document.getElementById('mesh-3d');if(!scene)return;
const stages=[
{title:'Request',desc:'A task begins with a clear objective, boundaries and a definition of done. The system should know what success means before it acts.',status:'Goal defined'},
{title:'Context',desc:'Relevant sources, working state and constraints are assembled so the task is grounded in the information it is allowed to use.',status:'Context assembled'},
{title:'Plan',desc:'The task is broken into a sequence of steps. The plan identifies what needs a tool, what can be checked, and where risk may arise.',status:'Plan prepared'},
{title:'Tools',desc:'The agent can call only tools and resources that have been made available to it. Tool access is not the same as permission to perform every action.',status:'Scoped access'},
{title:'Human control',desc:'Actions with meaningful external impact can pause for review. Approval boundaries should be explicit, not hidden in the interface.',status:'Review boundary'},
{title:'Evaluate',desc:'The run records its outcome and trace so a person can inspect what happened, identify failures and decide what should happen next.',status:'Outcome inspectable'}];
const nodes=[...scene.querySelectorAll('.mesh-node')],tabs=[...document.querySelectorAll('.mesh-sequence button')];
const index=document.getElementById('mesh-index'),title=document.getElementById('mesh-title'),desc=document.getElementById('mesh-description'),status=document.getElementById('mesh-status');
function select(n){const s=stages[n];nodes.forEach((b,i)=>{b.classList.toggle('is-active',i===n);b.setAttribute('aria-pressed',String(i===n))});tabs.forEach((b,i)=>{b.classList.toggle('is-active',i===n);b.setAttribute('aria-pressed',String(i===n))});index.textContent=String(n+1).padStart(2,'0')+' / 06';title.textContent=s.title;desc.textContent=s.desc;status.textContent=s.status}
nodes.forEach((b,i)=>b.addEventListener('click',()=>select(i)));tabs.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
const run=document.getElementById('mesh-run');run.addEventListener('click',()=>{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){select(5);return}scene.classList.remove('is-running');void scene.offsetWidth;scene.classList.add('is-running');let n=0;select(0);run.disabled=true;run.textContent='Sequence running…';const tick=()=>{n++;if(n<stages.length){select(n);setTimeout(tick,520)}else{run.disabled=false;run.innerHTML='Run again <span>↗</span>';setTimeout(()=>scene.classList.remove('is-running'),800)}};setTimeout(tick,520)});
select(0);
})();


(()=> {
  const footer=document.querySelector('footer.footer, footer.site-footer, footer');
  if(!footer || footer.dataset.compactFooter==='true') return;
  footer.dataset.compactFooter='true';
  footer.innerHTML=`<div class="wrap compact-footer">
    <nav class="compact-footer-categories" aria-label="Footer directories">
      <a href="/product-directory.html">Product <span aria-hidden="true">↗</span></a>
      <a href="/company-directory.html">Company <span aria-hidden="true">↗</span></a>
      <a href="/trust-directory.html">Trust <span aria-hidden="true">↗</span></a>
      <a href="/ecosystem-directory.html">HFL Ecosystem <span aria-hidden="true">↗</span></a>
    </nav>
    <div class="compact-footer-bottom"><span>© ${new Date().getFullYear()} HFL Tech Private Limited</span><span><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/legal/cookies.html">Cookies</a><a href="/legal/acceptable-use.html">Acceptable use</a></span></div>
  </div>`;
  const style=document.createElement('style');
  style.textContent=`.compact-footer{padding-top:28px;padding-bottom:20px}.compact-footer-categories{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.compact-footer-categories a{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 0;border-top:1px solid var(--line,rgba(255,255,255,.13));color:var(--text,#eceff3);text-decoration:none;font-size:15px;font-weight:550;line-height:1.4}.compact-footer-categories a span{color:#a5a6ff;transition:transform .2s ease}.compact-footer-categories a:hover span{transform:translate(3px,-3px)}.compact-footer-bottom{margin-top:22px;padding-top:14px;border-top:1px solid var(--border,#232a33);display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;color:var(--muted,#9aa4b2);font-size:12px}.compact-footer-bottom a{color:var(--muted,#9aa4b2);text-decoration:none}.compact-footer-bottom span:last-child{display:flex;gap:18px;flex-wrap:wrap}@media(max-width:640px){.compact-footer{padding-top:22px}.compact-footer-categories{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 20px}.compact-footer-categories a{font-size:14px;padding:14px 0}.compact-footer-bottom{margin-top:16px}.compact-footer-bottom span:first-child{width:100%}}`;
  document.head.appendChild(style);
})();

/* Global usability helpers: mobile navigation for legacy headers, current year, and favicon. */
(()=> {
  if(!document.querySelector('link[rel="icon"]')){
    const icon=document.createElement('link');icon.rel='icon';icon.type='image/svg+xml';icon.href='/favicon.svg';document.head.appendChild(icon);
  }
  document.querySelectorAll('footer').forEach(footer=>{
    footer.querySelectorAll('*').forEach(el=>{
      if(el.children.length===0 && /©\s*20\d{2}/.test(el.textContent)) el.textContent=el.textContent.replace(/©\s*20\d{2}/,'© '+new Date().getFullYear());
    });
  });
  document.querySelectorAll('header.site-header, header:not(.nav)').forEach(header=>{
    const nav=header.querySelector('nav');if(!nav||header.querySelector('.mobile-btn'))return;
    const button=document.createElement('button');button.type='button';button.className='mobile-btn';button.setAttribute('aria-label','Open navigation');button.setAttribute('aria-expanded','false');button.textContent='☰';
    const pop=document.createElement('nav');pop.className='mobile-pop';pop.hidden=true;pop.setAttribute('aria-label','Mobile navigation');
    [...nav.querySelectorAll('a[href]')].forEach(a=>{const clone=a.cloneNode(true);pop.appendChild(clone)});
    const parent=nav.parentElement||header;parent.appendChild(button);header.appendChild(pop);
    button.addEventListener('click',()=>{pop.hidden=!pop.hidden;button.setAttribute('aria-expanded',String(!pop.hidden));button.setAttribute('aria-label',pop.hidden?'Open navigation':'Close navigation');button.textContent=pop.hidden?'☰':'×'});
    pop.addEventListener('click',e=>{if(e.target.closest('a')){pop.hidden=true;button.setAttribute('aria-expanded','false');button.setAttribute('aria-label','Open navigation');button.textContent='☰'}});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.mobile-pop').forEach(p=>p.hidden=true);document.querySelectorAll('.mobile-btn').forEach(b=>{b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Open navigation');b.textContent='☰'});document.querySelectorAll('.dropdown').forEach(p=>p.hidden=true)}});
})();

(()=>{document.querySelectorAll('img').forEach((img,i)=>{if(i>0&&!img.hasAttribute('loading'))img.loading='lazy';if(!img.hasAttribute('decoding'))img.decoding='async'});document.querySelectorAll('a[href^="mailto:"]').forEach(a=>{if(!a.hasAttribute('aria-label'))a.setAttribute('aria-label','Email '+a.textContent.trim())})})();

(()=>{const icon=document.querySelector('link[rel~="icon"]');if(icon&&icon.getAttribute('href')==='/favicon.svg')icon.href='/assets/favicon.svg';if(!icon){const n=document.createElement('link');n.rel='icon';n.type='image/svg+xml';n.href='/assets/favicon.svg';document.head.appendChild(n)}})();

/* Shared immersive design system and 3D motion layer across legacy and product pages. */
(()=> {
  if(!document.querySelector('link[data-hfl-immersive-style]')){
    const link=document.createElement('link');link.rel='stylesheet';link.href='/assets/antimatter-pages.css';link.dataset.hflImmersiveStyle='true';document.head.appendChild(link);
  }
  if(!document.querySelector('script[data-hfl-immersive]')){
    const script=document.createElement('script');script.src='/assets/immersive-site.js';script.defer=true;script.dataset.hflImmersive='true';document.body.appendChild(script);
  }
})();

/* Compact footer legal-link wrapping on narrow screens. */
(()=>{if(document.querySelector('[data-hfl-footer-mobile-fix]'))return;const s=document.createElement('style');s.dataset.hflFooterMobileFix='true';s.textContent="\n/* Mobile QA pass: prevent footer legal links and page layouts from colliding. */\nhtml{width:100%;max-width:100%;overflow-x:clip}\nbody{width:100%;max-width:100%;overflow-x:clip}\nimg,video,canvas,svg,iframe{max-width:100%}\n@media(max-width:640px){\n .wrap,.container,.shell{width:min(100% - 32px, var(--max,1160px));max-width:100%}\n .compact-footer{width:100%;min-width:0;padding:22px 0 18px}\n .compact-footer-categories{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}\n .compact-footer-categories>a{min-width:0;overflow-wrap:anywhere;padding:14px 0;font-size:14px}\n .compact-footer-bottom{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}\n .compact-footer-bottom>span{min-width:0;width:100%}\n .compact-footer-bottom>span:last-child{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;align-items:start}\n .compact-footer-bottom a{display:block;min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.55;font-size:12px}\n .footer-bottom,.footer-legal{min-width:0}\n .footer-legal{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px!important;align-items:start}\n .footer-legal a{min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.55}\n .footer-top{min-width:0}\n .footer-col,.footer-brand{min-width:0;overflow-wrap:anywhere}\n .footer-bottom{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}\n}\n@media(max-width:380px){\n .wrap,.container,.shell{width:calc(100% - 28px)}\n .compact-footer-categories{column-gap:14px}\n .compact-footer-bottom>span:last-child,.footer-legal{column-gap:12px!important}\n}\n";document.head.appendChild(s)})();

/* Cinematic scroll choreography: progressive reveals, staggered rows, no scroll hijacking. */
(()=> {
 if(window.__hflFilmMotion) return;
 window.__hflFilmMotion=true;
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const main=document.querySelector('main');
 if(!main||reduce){if(main)main.querySelectorAll('.film-reveal,.film-reveal-left,.film-line').forEach(el=>el.classList.add('is-visible'));return;}
 const selectors=['main section:not(:first-child) > .wrap','main .section-heading','main .section-head','main .work-card','main .directory-item','main .ecosystem-chapter','main .astra-story','main .company-meta > div','main .timeline-pro article','main .project-row','main .robotics-grid article','main .section > .wrap > h2','main .section > .wrap > p'];
 const seen=new Set();
 selectors.forEach(selector=>main.querySelectorAll(selector).forEach((el,index)=>{
  if(seen.has(el)||el.closest('.hero,.page-hero,.robotics-hero,.founder-hero,.astra-hero,.story-hero,.ecosystem-hero,.directory-hero'))return;
  seen.add(el);el.classList.add('film-reveal');
  if(el.matches('.work-card,.directory-item,.ecosystem-chapter,.astra-story,.company-meta > div,.timeline-pro article,.project-row,.robotics-grid article'))el.style.setProperty('--film-delay',Math.min(index%4,3)*85+'ms');
 }));
 main.querySelectorAll('hr,.section-heading:after,.section-head:after').forEach(el=>el.classList.add('film-line'));
 const reveal=el=>el.classList.add('is-visible');
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){reveal(entry.target);io.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -7% 0px'});
  seen.forEach(el=>io.observe(el));main.querySelectorAll('.film-line').forEach(el=>io.observe(el));
 }else{seen.forEach(reveal);main.querySelectorAll('.film-line').forEach(reveal)}
 const hero=main.querySelector('.hero,.page-hero,.robotics-hero,.founder-hero,.astra-hero,.story-hero,.ecosystem-hero,.directory-hero');
 if(hero){hero.querySelectorAll('h1,p,.eyebrow,.hero-actions,.button,.btn').forEach((el,i)=>{el.style.setProperty('--film-order',i);el.style.animationDelay=(Math.min(i,5)*90)+'ms'})}
})();

/* Cinematic story engine: page-specific atmosphere, scroll chapters, light parallax, progress. */
(()=> {
 if(window.__hflCinematicV2)return;window.__hflCinematicV2=true;
 const body=document.body,main=document.querySelector('main');if(!body||!main)return;
 const path=(location.pathname+' '+document.title+' '+(main.querySelector('h1')?.textContent||'')).toLowerCase();
 const scene=path.includes('astra')||path.includes('space')?'astra':path.includes('robot')||path.includes('superman')?'robotics':path.includes('agentmesh')||path.includes('flux')?'agentmesh':path.includes('founder')?'founder':path.includes('ecosystem')||path.includes('directory')?'ecosystem':'hfltech';
 body.dataset.cineScene=scene;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const progress=document.createElement('div');progress.className='cine-progress';progress.setAttribute('aria-hidden','true');body.appendChild(progress);
 const vignette=document.createElement('div');vignette.className='cine-vignette';vignette.setAttribute('aria-hidden','true');body.appendChild(vignette);
 const candidates=[...main.querySelectorAll('section')];
 const hero=candidates[0];
 if(hero){const art=hero.querySelector('canvas, .hero-art, .hero-visual, .page-scene-canvas, .robot-visual, .space-visual, img');if(art)art.classList.add('cine-hero-art','cine-art-ready')}
 const chapters=new Set();
 candidates.forEach((section,si)=>{
   section.dataset.cineChapter=String(si+1);
   const nodes=section.querySelectorAll(':scope > .wrap > .section-heading,:scope > .wrap > .section-head,:scope > .wrap > h2,:scope > .wrap > .eyebrow,:scope > .wrap > .work-grid > *, :scope > .wrap > .directory-item,:scope > .wrap > .ecosystem-chapter,:scope > .wrap > .astra-story,:scope > .wrap > .project-row,:scope > .wrap > .timeline-pro article');
   nodes.forEach((el,i)=>{if(el.closest('.hero,.page-hero,.robotics-hero,.founder-hero,.astra-hero,.story-hero,.ecosystem-hero,.directory-hero'))return;el.classList.add('cine-chapter');if((i%3)===1)el.classList.add('cine-from-left');el.style.setProperty('--cine-stagger',Math.min(i%5,4)*75+'ms');chapters.add(el)});
   const rule=section.querySelector('hr');if(rule){rule.classList.add('cine-rule');chapters.add(rule)}
 });
 if(reduce){chapters.forEach(el=>el.classList.add('cine-visible'));body.classList.add('cine-ready');return}
 if('IntersectionObserver'in window){
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('cine-visible');if(e.target.matches('section'))e.target.classList.add('cine-in-view');io.unobserve(e.target)}}),{threshold:.13,rootMargin:'0px 0px -6% 0px'});
  candidates.forEach(s=>io.observe(s));chapters.forEach(el=>io.observe(el));
 }else chapters.forEach(el=>el.classList.add('cine-visible'));
 body.classList.add('cine-ready');
 let scheduled=false;
 const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+ (max>0?Math.min(1,scrollY/max):0)+')';if(!reduce&&innerWidth>640){const art=hero?.querySelector('.cine-hero-art');if(art){const rect=hero.getBoundingClientRect();const offset=Math.max(-18,Math.min(18,-rect.top*.035));art.style.setProperty('--cine-parallax',offset+'px')}}scheduled=false};
 const onScroll=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update)}};
 addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll,{passive:true});update();
})();

/* Add cinematic scene FX only to matching page-specific hero areas; provide graceful reduced-motion fallback. */
(()=> {
 if(window.__hflCineV3)return;window.__hflCineV3=true;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const astra=document.querySelector('.space-scene-hero,.astra-hero');
 if(astra&&!astra.querySelector('.cine-launch-fx')){
  const fx=document.createElement('div');fx.className='cine-launch-fx';fx.setAttribute('aria-hidden','true');
  const smoke=document.createElement('div');smoke.className='cine-smoke';smoke.innerHTML='<i></i><i></i><i></i><i></i>';smoke.setAttribute('aria-hidden','true');fx.appendChild(smoke);astra.appendChild(fx);
 }
 const robot=document.querySelector('.robotics-scene-hero,.robotics-hero');
 if(robot&&!robot.querySelector('.cine-robotics-fx')){
  const fx=document.createElement('div');fx.className='cine-robotics-fx';fx.setAttribute('aria-hidden','true');const hud=document.createElement('div');hud.className='cine-hud';fx.appendChild(hud);robot.appendChild(fx);
 }
 if(reduce)return;
 const wipe=document.createElement('div');wipe.className='cine-scene-wipe';wipe.setAttribute('aria-hidden','true');document.body.appendChild(wipe);
 document.querySelectorAll('a[href]').forEach(a=>{
  if(a.target==='_blank'||a.hasAttribute('download')||a.origin!==location.origin||a.hash&&a.pathname===location.pathname)return;
  a.addEventListener('click',e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   const url=new URL(a.href);if(url.pathname===location.pathname&&url.search===location.search)return;
   wipe.classList.remove('is-entering');wipe.classList.add('is-leaving');
   e.preventDefault();setTimeout(()=>{location.href=url.href},220);
  });
 });
})();

/* Scroll-driven editorial motion — native view timelines where supported, safe static fallback elsewhere. */
(()=>{
 const root=document.documentElement;
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 if(CSS.supports('animation-timeline:view()')){root.classList.add('hfl-reveal-ready');return;}
 if(!('IntersectionObserver'in window))return;
 root.classList.add('hfl-reveal-ready');
 const targets='main .section-head,main .section-heading,main .section-intro,main .grid3,main .page-grid,main .feature-grid,main .card,main .panel,main .feature-card,main article,main blockquote,main .final .wrap,main .made,main .early-access,main h1,main h2,main h3';
 document.querySelectorAll(targets).forEach((el,i)=>{el.classList.add('hfl-scroll-reveal');if(/^H[123]$/.test(el.tagName))el.classList.add('hfl-scroll-title');if(el.matches('.card,article'))el.style.setProperty('--hfl-reveal-delay',Math.min(i%4,3)*65+'ms');});
 const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('hfl-in-view');io.unobserve(entry.target);}}),{threshold:.12,rootMargin:'0px 0px -7% 0px'});
 document.querySelectorAll('.hfl-scroll-reveal').forEach(el=>io.observe(el));
})();

/* HFL premium scroll motion: progressive reveal, restrained 3D lift and kinetic headings. */
(()=>{
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ready=()=>{
  const root=document.documentElement;
  const sections=[...document.querySelectorAll('main section')];
  const revealSelectors=['.section-head','.section-heading','.section-intro','.card','.panel','.feature-card','.project-row','.principle','.astra-story','.investor-card','.role','.culture','.resource-links>a','.ecosystem-grid>article','.career-intro>div','.company-meta>div','.about-panel>div','.trust-card','.work-card','.notice','.apply-box','.astra-info','.astra-job','.comparison-row','.comparison-head','.system-node','.editorial-row','.capital-side','.founder-editorial-aside'];
  const seen=new Set();
  sections.forEach(section=>{
   if(section.matches('.cinema-hero,.astra-hero,.page-hero,.hero,.story-hero,.no-scroll-motion'))return;
   revealSelectors.forEach(sel=>section.querySelectorAll(sel).forEach(el=>{
    if(seen.has(el)||el.closest('header,footer,[data-no-reveal]'))return;seen.add(el);
    el.setAttribute('data-hfl-reveal',(/card|story|investor|role|principle|article|resource-links|astra-job/i.test(sel)?'depth':'up'));
    const siblings=[...el.parentElement.children].filter(n=>n.matches(sel));
    if(siblings.length>1)el.style.setProperty('--hfl-delay',Math.min(siblings.indexOf(el),5)*75+'ms');
   }));
  });
  if(reduce){document.querySelectorAll('[data-hfl-reveal]').forEach(el=>el.classList.add('hfl-in-view'));return;}
  root.classList.add('hfl-motion-ready');
  if(!('IntersectionObserver'in window)){document.querySelectorAll('[data-hfl-reveal]').forEach(el=>el.classList.add('hfl-in-view'));return;}
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('hfl-in-view');io.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -28px 0px'});
  document.querySelectorAll('[data-hfl-reveal]').forEach(el=>io.observe(el));
  /* Animate only the main display headline; keep body copy readable and selectable. */
  document.querySelectorAll('main .page-hero h1,main .hero h1,main .astra-hero h1,main .story-hero h1,main .cinema-hero h1').forEach(h=>{
   if(h.querySelector('video,svg,img,[data-typewriter]')||h.dataset.kineticDone)return;
   h.dataset.kineticDone='1';h.classList.add('hfl-display-title');
  });
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();


/* HFL Motion System v2: shared scroll progress + viewport reveals on every page loading site.js. */
(()=> {
 const doc=document.documentElement;
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!document.querySelector('.hfl-scroll-progress')){
  const bar=document.createElement('div');bar.className='hfl-scroll-progress';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
 }
 let raf=false;
 const update=()=>{const max=doc.scrollHeight-window.innerHeight;doc.style.setProperty('--hfl-scroll-progress',max>0?(window.scrollY/max).toFixed(4):'0');raf=false;};
 const onScroll=()=>{if(!raf){raf=true;requestAnimationFrame(update)}};
 window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',update,{passive:true});update();
 const init=()=>{
  const selectors=[
   'main .section-head','main .section-heading','main .section-intro','main .feature:not(.hero)',
   'main .feature-grid > *','main .grid > *','main .grid3 > *','main .page-grid > *',
   'main .card','main .feature-card','main .project-card','main .ecosystem-card',
   'main .editorial-row','main .story-chapter','main .astra-story','main .principle',
   'main .faq-item','main .resource-links > *','main .final-cta','main .early-access',
   'main blockquote','main .timeline-item','main .comparison-row'
  ];
  const found=new Set();
  selectors.forEach(sel=>document.querySelectorAll(sel).forEach(el=>{
   if(found.has(el)||el.closest('header,footer,[data-no-motion],.no-scroll-motion'))return;
   if(el.getBoundingClientRect().height<8)return;
   found.add(el);
   const isCard=el.matches('.card,.feature-card,.project-card,.ecosystem-card,.grid > *, .grid3 > *, .page-grid > *, .feature-grid > *, .resource-links > *, .timeline-item');
   el.dataset.hflMotion=isCard?'depth':'reveal';
   const siblings=[...el.parentElement.children].filter(n=>n.dataset.hflMotion);
   el.style.setProperty('--hfl-motion-delay',Math.min(Math.max(siblings.indexOf(el),0),5)*65+'ms');
   if(isCard)el.classList.add('hfl-motion-sheen');
  }));
  if(reduce||!('IntersectionObserver'in window)){found.forEach(el=>el.classList.add('hfl-motion-visible'));return;}
  doc.classList.add('hfl-motion-ready');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('hfl-motion-visible');observer.unobserve(entry.target)}
  }),{threshold:.12,rootMargin:'0px 0px -36px 0px'});
  found.forEach(el=>observer.observe(el));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();


/* HFL keyboard command palette shared by legacy and editorial routes. */
(()=>{if(window.__hflSitePalette)return;window.__hflSitePalette=true;const rows=[["Home","/"],["Company","/company.html"],["Technology","/technology.html"],["AgentMesh","/agentmesh.html"],["Flux AI","/flux-ai.html"],["Robotics","/robotics.html"],["HFL Astra","/hfl-astra-space-technologies.html"],["Education","/education.html"],["Cybersecurity","/cyber.html"],["Careers","/careers.html"],["Research","/research.html"],["Projects","/projects.html"],["Insights","/blog.html"],["Contact","/contact.html"],["HFL Foundation","https://hflfoundation.in/"]];function init(){if(document.querySelector(".hfl-cmd-overlay"))return;const trigger=document.createElement("button");trigger.type="button";trigger.className="hfl-command-trigger";trigger.textContent="⌕ Search";trigger.setAttribute("aria-label","Search HFL Tech");const nav=document.querySelector("header nav,.site-header nav,.nav-links")||document.querySelector("header");(nav||document.body).append(trigger);const overlay=document.createElement("div");overlay.className="hfl-cmd-overlay";overlay.innerHTML='<section class="hfl-cmd-dialog" role="dialog" aria-modal="true" aria-label="Search HFL Tech"><div class="hfl-cmd-search"><input type="search" placeholder="Search pages and products…" aria-label="Search"></div><div class="hfl-cmd-results"></div><div class="hfl-cmd-footer">↑ ↓ Navigate · ↵ Open <span>ESC Close</span></div></section>';document.body.append(overlay);const input=overlay.querySelector("input"),results=overlay.querySelector(".hfl-cmd-results");let active=0,filtered=[];function render(){filtered=rows.filter(r=>r.join(" ").toLowerCase().includes(input.value.toLowerCase()));active=0;results.innerHTML="";filtered.forEach((r,i)=>{const b=document.createElement("button");b.className="hfl-cmd-result";b.type="button";b.setAttribute("aria-selected",i===0?"true":"false");b.textContent=r[0];b.onclick=()=>location.href=r[1];results.append(b)});if(!filtered.length)results.textContent="No matching pages."}function open(){overlay.classList.add("is-open");input.value="";render();input.focus()}function close(){overlay.classList.remove("is-open")}trigger.onclick=open;input.oninput=render;overlay.onclick=e=>{if(e.target===overlay)close()};document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open()}else if(overlay.classList.contains("is-open")){if(e.key==="Escape")close();if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const els=[...results.querySelectorAll("button")];if(!els.length)return;active=(active+(e.key==="ArrowDown"?1:-1)+els.length)%els.length;els.forEach((n,i)=>n.setAttribute("aria-selected",i===active?"true":"false"))}if(e.key==="Enter")results.querySelector('[aria-selected="true"]')?.click()}});render()}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init()})();
