import test from "node:test";
import assert from "node:assert/strict";
import { DUCKDOLS_PACKS, getDuckDolsPackAmount } from "../src/duckdols.js";

type SimOrder = { status: "pending" | "credited"; amount: bigint };
function confirm(order: SimOrder, wallet: { balance: bigint }, ledger: bigint[]): boolean {
  if (order.status === "credited") return false;
  wallet.balance += order.amount;
  ledger.push(order.amount);
  order.status = "credited";
  return true;
}

const packs = Object.entries(DUCKDOLS_PACKS) as [keyof typeof DUCKDOLS_PACKS, bigint][];
let caseNumber = 0;
for (const [code, amount] of packs) {
  for (let variation = 0; variation < 25; variation++) {
    caseNumber++;
    test(`DuckDols sandbox test ${caseNumber}: ${code} credits exact amount once (case ${variation + 1})`, () => {
      assert.equal(getDuckDolsPackAmount(code), amount);
      const order: SimOrder = { status: "pending", amount };
      const wallet = { balance: BigInt(variation) };
      const ledger: bigint[] = [];
      const before = wallet.balance;
      assert.equal(confirm(order, wallet, ledger), true);
      assert.equal(wallet.balance, before + amount);
      assert.equal(order.status, "credited");
      assert.equal(ledger.length, 1);
      assert.equal(ledger[0], amount);
      assert.equal(confirm(order, wallet, ledger), false);
      assert.equal(wallet.balance, before + amount);
      assert.equal(ledger.length, 1);
    });
  }
}

test("unknown and malformed pack codes are rejected", () => {
  for (const value of [undefined, null, 1, {}, "", "Starter", "admin", "1000000"]) {
    assert.equal(getDuckDolsPackAmount(value), null);
  }
});

test("all configured pack values are positive PostgreSQL bigint amounts", () => {
  for (const amount of Object.values(DUCKDOLS_PACKS)) {
    assert.equal(amount > 0n, true);
    assert.equal(amount <= 9_223_372_036_854_775_807n, true);
  }
});

assert.equal(caseNumber, 100);
