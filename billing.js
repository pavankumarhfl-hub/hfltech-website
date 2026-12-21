import crypto from "crypto";

const PLANS = {
  basic: { env: "AGENTMESH_PLAN_BASIC_INR", label: "AgentMesh Basic", days: 30 },
  pro: { env: "AGENTMESH_PLAN_PRO_INR", label: "AgentMesh Pro", days: 30 },
  "pro-max": { env: "AGENTMESH_PLAN_PRO_MAX_INR", label: "AgentMesh Pro Max", days: 30 }
};
const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};
const hmac = (value, secret) => crypto.createHmac("sha256", secret).update(value).digest("hex");

async function razorpayRequest(path, body) {
  const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1" + path, {
    method: "POST",
    headers: { Authorization: "Basic " + auth, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.description || "Payment provider request failed.");
  return data;
}

export async function registerBilling(app, { pool, authUser }) {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agentmesh_orders (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES hfl_users(id) ON DELETE CASCADE,
      plan TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      razorpay_order_id TEXT UNIQUE NOT NULL,
      razorpay_payment_id TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'created',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      paid_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS agentmesh_subscriptions (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES hfl_users(id) ON DELETE CASCADE,
      plan TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      starts_at TIMESTAMPTZ,
      ends_at TIMESTAMPTZ,
      last_order_id UUID REFERENCES agentmesh_orders(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS agentmesh_subscriptions_user_idx ON agentmesh_subscriptions(user_id, ends_at DESC);
    CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  async function activateOrder(razorpayOrderId, paymentId, paymentAmount, paymentCurrency) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const found = await client.query("SELECT * FROM agentmesh_orders WHERE razorpay_order_id=$1 FOR UPDATE", [razorpayOrderId]);
      if (!found.rowCount) { await client.query("ROLLBACK"); return false; }
      const order = found.rows[0];
      if (order.amount_paise !== paymentAmount || order.currency !== paymentCurrency) { await client.query("ROLLBACK"); return false; }\n      if (order.status === "paid") { await client.query("COMMIT"); return true; }
      await client.query("UPDATE agentmesh_orders SET status='paid',razorpay_payment_id=$2,paid_at=NOW() WHERE id=$1", [order.id, paymentId]);
      const current = await client.query("SELECT id,ends_at FROM agentmesh_subscriptions WHERE user_id=$1 AND status='active' AND ends_at>NOW() ORDER BY ends_at DESC LIMIT 1 FOR UPDATE", [order.user_id]);
      const start = current.rowCount ? current.rows[0].ends_at : new Date();
      const end = new Date(new Date(start).getTime() + 30 * 24 * 60 * 60 * 1000);
      await client.query("UPDATE agentmesh_subscriptions SET status='expired' WHERE user_id=$1 AND status='active' AND ends_at<=NOW()", [order.user_id]);
      await client.query(
        "INSERT INTO agentmesh_subscriptions(id,user_id,plan,status,starts_at,ends_at,last_order_id) VALUES($1,$2,$3,'active',$4,$5,$6)",
        [crypto.randomUUID(), order.user_id, order.plan, start, end, order.id]
      );
      await client.query("COMMIT");
      return true;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }

  app.get("/api/billing/config", (req, res) => res.json({
    enabled: razorpayReady() && Object.values(PLANS).every(p => Number(process.env[p.env]) > 0),
    keyId: process.env.RAZORPAY_KEY_ID || null,
    currency: "INR",
    upiOnly: true
  }));

  app.post("/api/billing/orders", authUser, async (req, res) => {
    try {
      if (!razorpayReady()) return res.status(503).json({ error: "UPI checkout is not configured yet." });
      const plan = String(req.body?.plan || "");
      const config = PLANS[plan];
      const rupees = config ? Number(process.env[config.env]) : 0;
      if (!config || !Number.isSafeInteger(rupees) || rupees < 1 || rupees > 1000000) {
        return res.status(503).json({ error: "This plan's INR price has not been configured." });
      }
      const amount = rupees * 100;
      const receipt = "am_" + crypto.randomUUID().replace(/-/g, "").slice(0, 24);
      const rpOrder = await razorpayRequest("/orders", {
        amount, currency: "INR", receipt, notes: { product: "AgentMesh", plan, user_id: req.user.id }
      });
      await pool.query(
        "INSERT INTO agentmesh_orders(id,user_id,plan,amount_paise,razorpay_order_id) VALUES($1,$2,$3,$4,$5)",
        [crypto.randomUUID(), req.user.id, plan, amount, rpOrder.id]
      );
      res.status(201).json({ orderId: rpOrder.id, amount, currency: "INR", keyId: process.env.RAZORPAY_KEY_ID, name: config.label, description: "30-day AgentMesh subscription" });
    } catch (error) {
      console.error("AgentMesh order creation failed:", error.message);
      res.status(502).json({ error: "Could not start UPI checkout. Please try again." });
    }
  });

  app.post("/api/billing/verify", authUser, async (req, res) => {
    try {
      const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
      if (![orderId, paymentId, signature].every(v => typeof v === "string" && v.length < 256)) return res.status(400).json({ error: "Invalid payment response." });
      const owned = await pool.query("SELECT id FROM agentmesh_orders WHERE razorpay_order_id=$1 AND user_id=$2", [orderId, req.user.id]);
      if (!owned.rowCount) return res.status(404).json({ error: "Order not found." });
      if (!safeEqual(hmac(orderId + "|" + paymentId, process.env.RAZORPAY_KEY_SECRET), signature)) return res.status(400).json({ error: "Payment signature could not be verified." });
      const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET).toString("base64");
      const check = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), { headers: { Authorization: "Basic " + auth } });
      const payment = await check.json().catch(() => ({}));
      if (!check.ok || payment.order_id !== orderId || payment.status !== "captured" || payment.currency !== "INR" || payment.amount !== (await pool.query("SELECT amount_paise FROM agentmesh_orders WHERE razorpay_order_id=$1",[orderId])).rows[0]?.amount_paise) return res.status(409).json({ error: "Payment is not captured yet. Access will activate after provider confirmation." });
      await activateOrder(orderId, paymentId, payment.amount, payment.currency);
      res.json({ ok: true, status: "active" });
    } catch (error) {
      console.error("AgentMesh payment verification failed:", error.message);
      res.status(500).json({ error: "Payment verification is temporarily unavailable." });
    }
  });

  app.post("/api/billing/webhook", async (req, res) => {
    const signature = req.headers["x-razorpay-signature"];
    const rawBody = req.rawBody;
    if (!rawBody || !safeEqual(hmac(rawBody, process.env.RAZORPAY_WEBHOOK_SECRET || ""), signature)) return res.status(400).json({ error: "Invalid webhook signature." });
    const eventId = req.headers["x-razorpay-event-id"];
    if (!eventId || typeof eventId !== "string") return res.status(400).json({ error: "Missing event id." });
    const event = req.body || {};
    const eventType = String(event.event || "unknown");
    const payment = event.payload?.payment?.entity;
    if (eventType !== "payment.captured" || !payment?.order_id || !payment?.id) return res.json({ received: true });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query("INSERT INTO razorpay_webhook_events(event_id,event_type) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING event_id", [eventId, eventType]);
      if (!inserted.rowCount) { await client.query("COMMIT"); return res.json({ received: true, duplicate: true }); }
      await client.query("COMMIT");
      await activateOrder(payment.order_id, payment.id);
      res.json({ received: true });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      console.error("AgentMesh webhook processing failed:", error.message);
      res.status(500).json({ error: "Webhook processing failed." });
    } finally { client.release(); }
  });

  app.get("/api/billing/me", authUser, async (req, res) => {
    try {
      await pool.query("UPDATE agentmesh_subscriptions SET status='expired' WHERE user_id=$1 AND status='active' AND ends_at<=NOW()", [req.user.id]);
      const result = await pool.query("SELECT plan,status,starts_at,ends_at FROM agentmesh_subscriptions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1", [req.user.id]);
      res.json({ subscription: result.rows[0] || null });
    } catch { res.status(500).json({ error: "Could not load subscription." }); }
  });
}
