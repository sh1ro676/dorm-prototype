import test from "node:test";
import assert from "node:assert/strict";
import { createFocusTimer } from "../src/interaction/desk-activities.js";
import { createDeskGame } from "../src/interaction/desk-game.js";

test("番茄钟暂停后保留时间，时钟模式不停止倒计时，到点只提示一次", () => {
  const timer = createFocusTimer();
  const clock = new Date(2026, 11, 1, 16, 3);
  assert.equal(timer.reading(0, clock).digits, "25:00");
  assert.equal(timer.toggle(0), true);
  assert.equal(timer.reading(2000, clock).digits, "24:58");
  assert.equal(timer.toggle(2000), false);
  assert.equal(timer.reading(92000, clock).digits, "24:58");
  assert.equal(timer.toggle(92000), true);
  timer.switchDisplay();
  assert.equal(timer.reading(95000, clock).digits, "16:03");
  const end = 92000 + 1498000;
  assert.deepEqual(timer.reading(end, clock), { digits: "00:00", label: "专注结束", flash: true, completed: true });
  assert.equal(timer.reading(end + 450, clock).flash, false);
  assert.equal(timer.reading(end + 450, clock).completed, false);
  assert.equal(timer.toggle(end + 1000), true);
  assert.equal(timer.reading(end + 1000, clock).digits, "25:00");
});

test("掌机每步刷新屏幕，拾取加分，合上面板后暂停，撞墙后可重开", () => {
  let renders = 0, status;
  const context = { fillRect() {}, beginPath() {}, arc() {}, fill() {} };
  const game = createDeskGame({ canvas: { width: 360 }, context, touch() { renders++; } }, value => { status = value; }, () => 0);
  assert.equal(renders, 1);
  assert.equal(game.key("Digit1", 0), false);
  assert.equal(game.key("ArrowRight", 0), true);
  for (let step = 1; step <= 4; step++) game.update(step * 140);
  assert.equal(status, "分数 1");
  assert.equal(renders, 5);
  game.pause();
  game.update(3000);
  assert.equal(renders, 5);
  game.key("ArrowRight", 3000);
  for (let step = 1; step <= 5; step++) game.update(3000 + step * 140);
  assert.equal(status, "结束 · 得分 1");
  game.reset();
  assert.match(status, /分数 0/);
});
