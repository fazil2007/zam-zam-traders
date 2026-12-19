const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");

// Run against an empty local schema only. This test creates synthetic records.
test("end-to-end API with isolated transactions and real report queries", { skip: process.env.RUN_DB_TESTS !== "1" }, async t => {
  assert.equal(process.env.NODE_ENV, "test");
  assert.equal(process.env.DB_HOST, "127.0.0.1");
  assert.equal(process.env.DB_NAME, "zamzam_test");
  process.env.JWT_SECRET = randomUUID();
  const app = require("../server");
  const db = require("../db").promise();
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => { server.close(); await db.end(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  let token;
  async function api(path, method = "GET", body, status = 200) {
    const response = await fetch(origin + path, {
      method, body: JSON.stringify(body),
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    const data = await response.json();
    if (status === null) return response.status;
    assert.equal(response.status, status, `${method} ${path}: ${data.message}`);
    return data;
  }

  const [[counts]] = await db.query(`SELECT (SELECT COUNT(*) FROM orders) + (SELECT COUNT(*) FROM admins)
    + (SELECT COUNT(*) FROM categories) + (SELECT COUNT(*) FROM products) AS n`);
  assert.equal(Number(counts.n), 0, "Use a fresh empty test schema.");
  await api("/health/live");
  await api("/health/ready");
  for (const path of ["inventory","orders","customers","invoices","payments","analytics/overview","financial-reports/summary","quotations"]) {
    await api("/api/" + path, "GET", undefined, 401);
  }
  const password = randomUUID();
  await db.query("INSERT INTO admins(username,password_hash) VALUES (?,?)", ["test-admin",await require("bcryptjs").hash(password, 4)]);
  token = (await api("/api/auth/login","POST",{ username:"test-admin",password })).token;
  assert.ok(token);
  const [[{ today }]] = await db.query("SELECT CURDATE() AS today");
  const period = `?from=${today}&to=${today}`;
  await api("/api/financial-reports/summary?from=2025-02-29&to=2025-03-01","GET",undefined,400);
  await api("/api/analytics/overview?from=2025-03-02&to=2025-03-01","GET",undefined,400);
  assert.equal((await api("/api/analytics/overview")).summary.order_count,0);

  const [category] = await db.query("INSERT INTO categories (category_name) VALUES ('Materials')");
  const product = { category_id:category.insertId, price:"10.10", unit:"Bag", product_name:"Cement", quantity:3 };
  const { product_id: base } = await api("/api/products","POST",product,201);
  const { product_id: steel } = await api("/api/products","POST",{ ...product,product_name:"Steel" },201);
  await api(`/api/products/${base}`, "PUT", { ...product, brand:"Demo" });
  const path = `/api/products/${steel}`;
  const variant = { variant_name:"Size", variant_value:"12 mm", unit:"kg", price:"12.29" };
  const { variant_id } = await api(path+"/variants","POST",variant,201);
  await api(`${path}/variants/${variant_id}`,"PUT",{ ...variant,sku:"T12" });
  await api(`/api/inventory/variants/${variant_id}`,"PUT",{ quantity:2,reorder_level:1 });
  const { image_id } = await api(path+"/media","POST",{ image_url:"https://example.invalid/product.jpg",is_primary:true },201);
  assert.equal((await api(path+"/media"))[0].is_primary,1);
  await api(`${path}/media/${image_id}`,"DELETE");
  assert.equal((await api("/api/products")).find(p => p.product_id === steel).image_url,"");

  const buyer = { customer_name:"Test Buyer",phone:"0000000000",delivery_address:"Synthetic address" };
  const line = { product_id:steel,variant_id,quantity:2,price:1 };
  const order = items => ({ ...buyer,items });
  await api("/api/orders","POST",order([{ product_id:steel, quantity:1 }]),400);
  await api("/api/orders","POST",order([{ product_id:base,quantity:1 },{ ...line,quantity:3 }]),409);
  const stock = async () => Number((await api("/api/inventory")).find(p => p.product_id === base).quantity);
  assert.equal(await stock(),3);
  const two = () => api("/api/orders","POST",order([line]),null);
  assert.deepEqual((await Promise.all([two(),two()])).sort(),[201,409]);
  const [{ order_id: cancelled }] = await api("/api/orders");
  const cancel = () => api(`/api/orders/${cancelled}/status`,"PUT",{ order_status:"Cancelled" });
  assert.equal((await Promise.all([cancel(),cancel()])).filter(r => r.stock_restored).length,1);
  assert.equal(Number((await api("/api/inventory/variants"))[0].quantity),2);
  const { order_id, total_amount } = await api("/api/orders","POST",order([line]),201);
  assert.equal(total_amount,24.58);
  assert.equal((await api("/api/orders/track","POST",{ order_id,phone:buyer.phone })).items[0].unit,"kg");
  await api(`${path}/variants/${variant_id}`,"DELETE",undefined,409);
  const quote = await api("/api/quotations","POST",{ customer_name:buyer.customer_name,customer_phone:buyer.phone,items:[line] },201);
  assert.equal(quote.quotation.subtotal,24.58);
  await api(`/api/quotations/${quote.quotation.quotation_id}/status`,"PATCH",{ status:"Approved" });
  const receipt = (amount, status) => api(`/api/payments/${order_id}`,"POST",{ amount,payment_method:"UPI" },status);
  await receipt("0.001",400);
  assert.equal((await receipt("0.29",201)).balance_due,24.29);
  assert.deepEqual((await Promise.all([receipt("15",null),receipt("15",null)])).sort(),[201,400]);
  const invoice = { invoice_number:"ZZT/26-27/00001",customer_name:buyer.customer_name,order_id,invoice_total:24.58,snapshot:{ items:[line] } };
  await api("/api/invoices","POST",invoice,201);
  assert.equal((await api("/api/invoices","POST",invoice)).already_exists,true);
  assert.equal((await api("/api/invoices")).length,1);

  const overview = await api("/api/analytics/overview"+period);
  const finance = await api("/api/financial-reports/summary"+period);
  assert.equal(overview.summary.new_customers,1);
  assert.equal(overview.summary.approved_quotations,1);
  assert.equal(Number(overview.summary.order_value),24.58);
  assert.equal(Number(overview.summary.collected),15.29);
  assert.equal(Number(overview.summary.outstanding),9.29);
  assert.equal(overview.summary.order_count,1);
  assert.equal(overview.summary.order_value,finance.summary.order_value);
  assert.equal(overview.trend[0].report_date,today);
  assert.equal(overview.trend[0].order_value,finance.daily[0].order_value);
  for (const days of [7,30,90]) {
    const daily = await api(`/api/analytics/daily-sales?days=${days}`);
    assert.equal(daily.length,days);
    assert.equal(daily.at(-1).sales_date,today);
    assert.equal(Number(daily.at(-1).total_sales),24.58);
  }
  await db.query("UPDATE orders SET created_at=DATE_SUB(CURDATE(), INTERVAL 1 DAY) WHERE order_id=?", [order_id]);
  const after = (await api("/api/financial-reports/summary"+period)).summary;
  assert.equal(Number(after.order_value),0);
  assert.equal(Number(after.collected),15.29);
  for (const endpoint of ["analytics/summary","analytics/top-products","analytics/product-count","analytics/low-stock",
    "customers","categories","quotations","payments","payments/history","payments/summary"]) await api("/api/"+endpoint);
});
