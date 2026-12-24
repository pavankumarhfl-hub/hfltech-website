(function(){
  'use strict';
  const CACHE_KEY='hfl_usd_inr_rate_v1';
  const REFRESH_AFTER=48*60*60*1000;
  const FALLBACK_RATE=92.8311;
  const buttons=[...document.querySelectorAll('[data-currency]')];
  const prices=[...document.querySelectorAll('.price[data-usd]')];
  const status=document.getElementById('rate-status');
  let currency=(navigator.language||'').toLowerCase().includes('en-in')?'INR':'USD';
  let rate=null, rateTime=null;
  function render(){
    prices.forEach(el=>{
      const usd=Number(el.dataset.usd);
      const value=el.querySelector('.price-value');
      if(!value)return;
      if(currency==='INR') value.textContent=rate?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Math.round(usd*rate)):'₹—';
      else value.textContent=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(usd);
    });
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.currency===currency)));
  }
  function setStatus(message){if(status)status.textContent=message;}
  function applyRate(data){rate=Number(data.rate);rateTime=Number(data.fetchedAt)||Date.now();try{localStorage.setItem(CACHE_KEY,JSON.stringify({rate,fetchedAt:rateTime}));}catch(e){}render();setStatus('1 USD = '+rate.toFixed(4)+' INR · Rate refreshed '+new Date(rateTime).toLocaleString());}
  async function loadRate(){
    let cached=null;try{cached=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');}catch(e){}
    if(cached&&Number.isFinite(Number(cached.rate))&&Date.now()-Number(cached.fetchedAt)<REFRESH_AFTER){applyRate(cached);return;}
    try{
      const response=await fetch('https://api.frankfurter.app/latest?from=USD&to=INR',{cache:'no-store'});
      if(!response.ok)throw new Error('Exchange-rate service unavailable');
      const data=await response.json();
      const next=Number(data.rates&&data.rates.INR);
      if(!Number.isFinite(next)||next<=0)throw new Error('Invalid exchange rate');
      applyRate({rate:next,fetchedAt:Date.now()});
    }catch(error){
      if(cached&&Number.isFinite(Number(cached.rate))){applyRate(cached);setStatus('Using previously saved USD/INR rate · Last refreshed '+new Date(rateTime).toLocaleString());}
      else{rate=FALLBACK_RATE;rateTime=0;render();setStatus('Using fallback reference rate (92.8311); live rate could not be reached.');}
    }
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{currency=button.dataset.currency;render();}));
  render();loadRate();
})();
