(() => {
  const API = "https://agentmesh-hfltech-api.onrender.com";
  const status = document.getElementById("billing-status");
  const token = () => sessionStorage.getItem("hfltech_session") || "";
  const buttons = [...document.querySelectorAll(".agentmesh-buy")];
  fetch(API + "/billing/config").then((r) => r.json()).then((config) => {
    if (!config.enabled) {
      buttons.forEach((button) => { button.disabled = true; button.setAttribute("aria-disabled", "true"); });
      say("UPI checkout is being prepared. HFL Tech must finish persistent account storage, database setup, Razorpay merchant configuration and INR plan pricing before purchases can open.");
    } else {
      say("Secure UPI checkout is available. Payments are confirmed automatically after Razorpay capture.");
    }
  }).catch(() => {
    buttons.forEach((button) => { button.disabled = true; button.setAttribute("aria-disabled", "true"); });
    say("Billing status could not be checked. Checkout is temporarily unavailable.");
  });
  const say = (message) => { if (status) status.textContent = message; };
  buttons.forEach((button) => {
    button.addEventListener("click", async () => {
      if (!token()) {
        location.href = "/auth.html?mode=login&next=" + encodeURIComponent("/pricing");
        return;
      }
      if (!window.Razorpay) {
        say("Secure checkout could not load. Please refresh and try again.");
        return;
      }
      const plan = button.dataset.plan;
      button.disabled = true;
      say("Preparing secure UPI checkout…");
      try {
        const response = await fetch(API + "/billing/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
          body: JSON.stringify({ plan })
        });
        const order = await response.json();
        if (!response.ok) throw new Error(order.error || "Could not create your order.");
        const checkout = new Razorpay({
          key: order.key_id,
          amount: order.amount,
          currency: order.currency,
          name: "HFL Tech",
          description: order.description,
          order_id: order.order_id,
          image: "https://hfltech.in/assets/hfl-tech-og.svg",
          prefill: {},
          theme: { color: "#d7d7d7" },
          method: { upi: true, card: false, netbanking: false, wallet: false, emi: false, paylater: false },
          handler: async (result) => {
            say("Payment received by checkout. Verifying capture with Razorpay…");
            try {
              const verified = await fetch(API + "/billing/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
                body: JSON.stringify(result)
              });
              const data = await verified.json();
              if (!verified.ok) throw new Error(data.error || "Payment is awaiting confirmation.");
              say("Payment verified. Your AgentMesh subscription is active for 30 days.");
            } catch (error) {
              say(error.message + " Your access will activate automatically when the verified payment webhook arrives.");
            }
          },
          modal: { ondismiss: () => say("Checkout closed. No subscription was activated.") }
        });
        checkout.on("payment.failed", (event) => say(event.error?.description || "UPI payment failed. You can try again."));
        checkout.open();
        say("Complete your payment in your UPI app. Keep this page open until confirmation.");
      } catch (error) {
        say(error.message);
      } finally {
        button.disabled = false;
      }
    });
  });
})();