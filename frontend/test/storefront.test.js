import test from "node:test";
import assert from "node:assert/strict";
import { csvCell, formatReportDate } from "../src/utils/reports.js";
import { catalogueItem } from "../src/utils/catalogue.js";
import { productImageCandidates } from "../src/utils/productImages.js";

test("chart dates are stable for date strings, timestamps and invalid input", () => {
  const day = formatReportDate("2024-02-29");
  assert.match(day, /29/);
  assert.equal(day, formatReportDate("2024-02-29T00:00:00.000Z"));
  assert.equal(day, formatReportDate(new Date("2024-02-29T00:00:00Z")));
  for (const value of ["2023-02-29", "bad", new Date(NaN), null]) assert.equal(formatReportDate(value), "");
});

test("CSV exports quote fields and protect spreadsheet formulas", () => {
  assert.equal(csvCell('A,"B"'), '"A,""B"""');
  assert.equal(csvCell(" =1+1"), "\"' =1+1\"");
  assert.equal(csvCell(0.29), '"0.29"');
});

test("size, price and availability match the same variant", () => {
  const product = { price: 9, stock_quantity: 0, variants: [
    { variant_id: 1, variant_value: "8 mm", price: 35, stock_quantity: 0 },
    { variant_id: 2, variant_value: "12 mm", price: 65, stock_quantity: 5, unit: "kg" },
    { variant_id: 3, variant_value: "16 mm", price: 30, stock_quantity: 4, is_available: 0 },
  ] };
  assert.equal(catalogueItem(product).price, 65);
  assert.equal(catalogueItem(product, { selectedSize:"8 mm", availability:"available" }), null);
  assert.equal(catalogueItem(product, { maxPrice:"40", availability:"available" }), null);
  assert.equal(catalogueItem(product, { selectedSize:"12 mm" }).selection, 2);
  assert.equal(catalogueItem({ ...product, is_available:0 }).stock_quantity, 0);
});

test("image gallery keeps the primary first and deduplicates fallback URLs", () => {
  assert.deepEqual(productImageCandidates({ product_name:"Floor Tiles", image_url:"a", gallery_images:["a", { image_url:"b" }] }),
    ["a", "b", "/images/floor-tiles.jpg"]);
});
