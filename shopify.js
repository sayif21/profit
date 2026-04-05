import { getCogs, PRODUCT_DISPLAY } from "../../lib/cogs";

// Auto-refreshing token cache
let cachedToken = null;
let tokenExpiry = 0;

async function getToken(storeUrl, clientId, clientSecret) {
  if (cachedToken && Date.now() < tokenExpiry - 300000) return cachedToken;
  const res = await fetch(`https://${storeUrl}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
  });
  if (!res.ok) throw new Error(`Token error: ${res.status}`);
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

function getDateRange(period) {
  const now = new Date();
  const isDST = now.getMonth() >= 3 && now.getMonth() <= 9;
  const offsetMs = (isDST ? 2 : 1) * 3600000;
  const parisNow = new Date(now.getTime() + offsetMs);
  const end = now.toISOString();

  const todayMidnightParis = new Date(Date.UTC(
    parisNow.getUTCFullYear(), parisNow.getUTCMonth(), parisNow.getUTCDate()
  ));
  const todayStart = new Date(todayMidnightParis.getTime() - offsetMs).toISOString();
  const yesterdayStart = new Date(todayMidnightParis.getTime() - offsetMs - 86400000).toISOString();

  if (period === "today") return { start: todayStart, end };
  if (period === "yesterday") return { start: yesterdayStart, end: todayStart };
  if (period === "7d") return { start: new Date(now - 7 * 86400000).toISOString(), end };
  if (period === "30d") return { start: new Date(now - 30 * 86400000).toISOString(), end };
  return { start: todayStart, end };
}

function getCountry(order) {
  const code = order.shipping_address?.country_code || "DE";
  if (code === "AT") return "AT";
  if (code === "CH") return "CH";
  return "DE";
}

export default async function handler(req, res) {
  const { period = "today" } = req.query;
  const { start, end } = getDateRange(period);

  const now = new Date();
  const isDST = now.getMonth() >= 3 && now.getMonth() <= 9;
  const parisHour = new Date(now.getTime() + (isDST ? 2 : 1) * 3600000).getUTCHours();
  const isPartial = period === "today" && parisHour < 23;

  const STORE_URL = process.env.SHOPIFY_STORE1_URL;
  const CLIENT_ID = process.env.SHOPIFY_CLIENT_ID;
  const CLIENT_SECRET = process.env.SHOPIFY_CLIENT_SECRET;

  try {
    const token = await getToken(STORE_URL, CLIENT_ID, CLIENT_SECRET);

    const url = `https://${STORE_URL}/admin/api/2024-01/orders.json?financial_status=paid&created_at_min=${start}&created_at_max=${end}&limit=250&fields=id,line_items,total_price,shipping_address,created_at`;
    const response = await fetch(url, {
      headers: { "X-Shopify-Access-Token": token },
    });
    if (!response.ok) throw new Error(`Shopify ${response.status}`);

    const data = await response.json();
    const orders = data.orders || [];
    const products = {};

    for (const order of orders) {
      const country = getCountry(order);
      const grossTotal = order.line_items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);
      const actualTotal = parseFloat(order.total_price);
      const discountRatio = grossTotal > 0 ? actualTotal / grossTotal : 1;

      for (const item of order.line_items) {
        const displayName = PRODUCT_DISPLAY[item.title] || item.title;
        if (!products[displayName]) {
          products[displayName] = { name: displayName, sales: 0, cogs: 0, units: 0, orderIds: new Set() };
        }
        products[displayName].sales += parseFloat(item.price) * item.quantity * discountRatio;
        products[displayName].cogs += getCogs(item.title, item.quantity, country);
        products[displayName].orderIds.add(order.id);
        products[displayName].units += item.quantity;
      }
    }

    const result = Object.values(products).map(p => ({
      ...p,
      orders: p.orderIds.size,
      orderIds: undefined,
    }));

    res.status(200).json({ products: result, isPartial, period, ordersCount: orders.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
