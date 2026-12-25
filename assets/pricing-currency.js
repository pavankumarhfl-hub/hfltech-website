(function(){
  'use strict';
  const buttons=[...document.querySelectorAll('[data-currency]')];
  const prices=[...document.querySelectorAll('.price[data-usd]')];
  const status=document.getElementById('rate-status');
  let currency='INR';
  function render(){
    prices.forEach(el=>{
      const value=el.querySelector('.price-value');
      if(!value)return;
      value.textContent=currency==='INR'
        ? new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(el.dataset.inr))
        : new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(el.dataset.usd));
    });
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.currency===currency)));
    if(status)status.textContent=currency==='INR'?'Fixed INR monthly pricing':'USD monthly pricing';
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{currency=button.dataset.currency;render();}));
  render();
})();
