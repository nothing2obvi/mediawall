import test from "node:test";
import assert from "node:assert/strict";
import { DisplayWork, ScanImages } from "./display-work.js";

test("overlapping same-space polls share work; spaces remain independent and completed work is not cached", async () => {
  const work = new DisplayWork<number>();
  let release!: (value: number) => void;
  let calls = 0;
  const task = () => { calls++; return new Promise<number>(resolve => { release = resolve; }); };
  const first = work.run("wall", task);
  const second = work.run("wall", task);
  assert.equal(first, second);
  assert.equal(await work.run("other", async () => 9), 9);
  await Promise.resolve();
  assert.equal(calls, 1);
  release(4);
  assert.equal(await second, 4);
  assert.equal(work.active, 0);
  assert.equal(await work.run("wall", async () => 5), 5);
});
test("failed snapshot work is released so the next poll can recover", async () => {
  const work = new DisplayWork<number>();
  await assert.rejects(work.run("wall", async () => { throw new Error("offline"); }));
  assert.equal(work.active, 0);
  assert.equal(await work.run("wall", async () => 1), 1);
});
test("scan images reuse success across spaces, retry failures, and reset for a new scan", async () => {
  const images = new ScanImages(); let calls = 0;
  const warm = async () => { calls++; return true; };
  assert.equal(await images.warm("image", warm), true);
  assert.equal(await images.warm("image", warm), true);
  assert.equal(calls, 1);
  assert.equal(await images.warm("failed", async () => false), false);
  assert.equal(await images.warm("failed", warm), true);
  assert.equal(calls, 2);
  await new ScanImages().warm("image", warm);
  assert.equal(calls, 3);
});

import { RequestOrder } from "../src/request-order.js";
test("slow older refreshes cannot replace a newer track or its error state", () => {
  const order = new RequestOrder();
  const old = order.begin(), current = order.begin();
  assert.equal(order.accept(current), true);
  assert.equal(order.accept(old), false);
  assert.equal(order.accept(order.begin()), true);
});
test("in-order results remain usable while a later refresh is still pending", () => {
  const order = new RequestOrder();
  const first = order.begin(), second = order.begin();
  assert.equal(order.accept(first), true);
  assert.equal(order.accept(second), true);
});
