import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import { temporaryDatabase } from "../server/temporary.js";
import { createApp } from "../server/app.js";
import { status } from "../shared/items.js";
let db, client, server, temp;
before(async () => {
  temp = await temporaryDatabase();
  client = await new MongoClient(temp.getUri()).connect();
  db = client.db("tests");
  const app = await createApp(db);
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
});
beforeEach(async () => {
  await db.collection("items").deleteMany({});
});
after(async () => {
  server?.close();
  await client?.close();
  await temp?.stop();
});
async function request(method, path = "", body) {
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/items" + path,
    {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  return { code: response.status, data: await response.json() };
}
const details = {
  sku: " m-1 ",
  name: "Mouse",
  minimum: 2,
  category: "Electronics",
};
const item = { ...details, quantity: 5 };
test("create, list, enforce unique SKU, update metadata and delete", async () => {
  const { code, data } = await request("POST", "", item);
  assert.equal(code, 201);
  assert.equal(data.sku, "M-1");
  assert.deepEqual((await request("GET")).data.items, [data]);
  assert.equal((await request("POST", "", { ...item, sku: "M-1" })).code, 409);
  const path = "/" + data._id;
  assert.equal((await request("PUT", path, item)).code, 400);
  const updated = await request("PUT", path, { ...details, name: "New mouse" });
  assert.equal(updated.data.name, "New mouse");
  assert.equal(updated.data.quantity, 5);
  assert.equal((await request("DELETE", path)).code, 200);
  assert.equal((await request("DELETE", path)).code, 404);
  assert.equal(await db.collection("items").countDocuments(), 0);
});
test("reject malformed IDs, invalid fields and noninteger balances", async () => {
  assert.equal((await request("DELETE", "/oops")).code, 400);
  for (const invalid of [
    { name: " " },
    { quantity: -1 },
    { quantity: 0.1 },
    { category: "invalid" },
    { sku: { $ne: null } },
    { minimum: 1000000 },
  ]) {
    const result = await request("POST", "", { ...item, ...invalid });
    assert.equal(result.code, 400);
    assert.ok(result.data.error);
  }
});
test("concurrent withdrawals cannot overdraw or create phantom history", async () => {
  const { data } = await request("POST", "", item);
  const change = (delta) =>
    request("POST", "/" + data._id + "/adjust", { delta, note: "test" });
  assert.equal((await change(0)).code, 400);
  const results = await Promise.all([change(-4), change(-4)]);
  assert.deepEqual(results.map((r) => r.code).sort(), [200, 409]);
  const stored = await db
    .collection("items")
    .findOne({ _id: new ObjectId(data._id) });
  assert.equal(stored.quantity, 1);
  assert.deepEqual(
    stored.history.map((h) => h.delta),
    [5, -4],
  );
  assert.equal(status(stored), "Low stock");
  assert.equal(status((await change(-1)).data), "Out of stock");
  assert.equal(status((await change(2)).data), "Low stock");
  assert.equal(status((await change(1)).data), "In stock");
  assert.equal((await change(999999)).code, 409);
});

test("history retains the latest 50 movements without losing units", async () => {
  const { data } = await request("POST", "", item);
  const path = "/" + data._id + "/adjust";
  for (let i = 1; i <= 51; i++) {
    const response = await request("POST", path, { delta: 1, note: String(i) });
    assert.equal(response.code, 200);
  }
  const [stored] = (await request("GET")).data.items;
  assert.equal(stored.quantity, 56);
  assert.equal(stored.history.length, 50);
  assert.equal(stored.history[0].note, "2");
  assert.equal(stored.history.at(-1).note, "51");
});
