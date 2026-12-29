import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import { drizzle } from "drizzle-orm/node-postgres";
import database from "../src/index.js";
import router from "../routes/expenses.route.js";

test("expense reads filter by ID and authenticated user", async () => {
  const userId = "91111111-1111-4111-8111-111111111111";
  const otherUserId = "92222222-2222-4222-8222-222222222222";
  const expenseId = "868b8eb7-bc94-4c51-8711-6b4d921cd217";
  const otherExpenseId = "b8bb2851-a790-47fe-85cf-4a77798c17fc";
  const rows = [
    { id: otherExpenseId, userId: otherUserId },
    { id: expenseId, userId },
  ];
  const originalSelect = database.select;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";
  database.select = () => ({
    from: (table) => ({
      where: (condition) => {
        const query = drizzle.mock().select().from(table).where(condition).toSQL();
        if (query.params.length === 2) {
          assert.match(query.sql, /"expenses"\."id" = \$1 and "expenses"\."userId" = \$2/);
          return rows.filter((row) => row.id === query.params[0] && row.userId === query.params[1]);
        }
        assert.match(query.sql, /"expenses"\."userId" = \$1/);
        assert.equal(query.params.length, 1);
        return rows.filter((row) => row.userId === query.params[0]);
      },
    }),
  });

  const app = express();
  app.use(router);
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const get = (path) => fetch(`${baseUrl}${path}`, {
      headers: { authorization: `Bearer ${jwt.sign({ id: userId }, process.env.JWT_SECRET)}` },
    });

    const found = await get(`/getExpenseById/${expenseId}`);
    assert.equal(found.status, 200);
    assert.equal((await found.json()).data.id, expenseId);
    assert.equal((await get(`/getExpenseById/${otherExpenseId}`)).status, 404);
    assert.equal((await get("/getExpenseById/93333333-3333-4333-8333-333333333333")).status, 404);
    const all = await get("/getAllExpenses");
    assert.deepEqual((await all.json()).data, [rows[1]]);
  } finally {
    database.select = originalSelect;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await database.$client.end();
  }
});
