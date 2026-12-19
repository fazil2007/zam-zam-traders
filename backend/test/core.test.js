const test = require("node:test");
const assert = require("node:assert/strict");
const { hundredths } = require("../amounts");
const { validDate, dashboardFields } = require("../reporting");
const rateLimit = require("../middleware/rateLimit");

test("rupees convert to paise without binary rounding errors", () => {
  for (const [input, expected] of [[0.29, 29], ["1.10",110], [8,800], ["0",0], ["99999999.99",9999999999]]) {
    assert.equal(hundredths(input,8), expected);
  }
  for (const input of [null, true, "", " ", "1.001", -1, Infinity, "2e3", {}, [], "100000000"]) {
    assert.equal(hundredths(input,8), null);
  }
});

test("calendar dates require an actual day, including leap years", () => {
  assert.ok(validDate("2024-02-29"));
  for (const v of ["2025-02-29","2024-04-31","2024-05-01Z","0000-01-01",["2024-01-01"],undefined]) assert.ok(!validDate(v));
  assert.deepEqual(dashboardFields({ report_date:"2024-02-29", order_count:2, order_value:"123.45" }),
    { sales_date:"2024-02-29", total_orders:2, total_sales:"123.45" });
});

test("request limits are independent across routes", () => {
  const first = rateLimit({ max: 1 });
  const second = rateLimit({ max: 1 });
  const response = { setHeader() {}, status(code) { return { json: () => code }; } };
  const request = { ip: "127.0.0.1" };
  assert.equal(first(request, response, () => 200), 200);
  assert.equal(first(request, response, () => 200), 429);
  assert.equal(second(request, response, () => 200), 200);
});
