import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import * as THREE from "three";
import * as scene from "../src/scene/index.js";
import { buildBalcony } from "../src/balcony/index.js";
import { mergeStatic } from "../src/shared/parts.js";
import {
  balconyPanels, bathroomDoors, showerDoor, toiletDoor, partitionZ, slidingDoor, washerLid, mirrorDoors,
  canWalkBalcony, canSlideBalcony, swingDoorClearance
} from "../src/balcony/layout.js";
import { laundryLayout } from "../src/balcony/laundry.js";

test("阳台门关闭阻挡两侧，打开后右侧可进出、左侧仍不可穿过", () => {
  for (const x of [-.43, .43]) assert.equal(canWalkBalcony(x, -6.15, 0), false);
  for (let z = -5.95; z >= -6.70; z -= .025) assert.equal(canWalkBalcony(.43, z, 1), true, `threshold ${z}`);
  assert.equal(canWalkBalcony(-.43, -6.15, 1), false);
  assert.equal(canWalkBalcony(.92, -6.20, 1), false);
  assert.equal(canWalkBalcony(-.92, -6.20, 1), false);
  assert.equal(balconyPanels(1)[1].x, .4215 - .79);
});

test("固定设施、侧墙、栏杆和卫浴隔墙不可穿越", () => {
  for (const [x, z] of [[1.58, -7.1], [1.56, -8.12], [1.85, -7.1], [-1.85, -7.1], [0, -8.4], [-1.2, -6.55], [-.45, -8.0]]) {
    assert.equal(canWalkBalcony(x, z, 1), false, `${x},${z}`);
  }
  assert.equal(canWalkBalcony(.43, -7.25, 1), true);
  assert.equal(canWalkBalcony(.43, -8.15, 1), true);
});

test("卫浴分成淋浴间和厕所两间：各有一扇门，门关着都不通，打开后各自可进出", () => {
  // 关着门时，两扇门的门洞都不可穿过。
  assert.equal(canWalkBalcony(-.45, showerDoor.z - .35, 1, [0, 0]), false);
  assert.equal(canWalkBalcony(-.45, toiletDoor.z - .35, 1, [0, 0]), false);
  // 淋浴间路线：阳台 → 淋浴间 → 退出。
  const showerRoute = [];
  for (let z = -5.90; z >= -7.00; z -= .025) showerRoute.push([.43, z]);
  for (let x = .43; x >= -1.20; x -= .025) showerRoute.push([x, -7.00]);
  for (const [x, z] of [...showerRoute, ...showerRoute.toReversed()]) {
    assert.equal(canWalkBalcony(x, z, 1, [showerDoor.openAngle, 0]), true, `shower ${x},${z}`);
  }
  // 厕所路线：阳台 → 厕所间 → 退出。
  const toiletRoute = [];
  for (let z = -5.90; z >= -7.95; z -= .025) toiletRoute.push([.43, z]);
  for (let x = .43; x >= -1.20; x -= .025) toiletRoute.push([x, -7.95]);
  for (const [x, z] of [...toiletRoute, ...toiletRoute.toReversed()]) {
    assert.equal(canWalkBalcony(x, z, 1, [0, toiletDoor.openAngle]), true, `toilet ${x},${z}`);
  }
  // 两间之间由隔墙分开，不能横穿。
  for (const z of [partitionZ - .06, partitionZ, partitionZ + .06]) {
    assert.equal(canWalkBalcony(-1.20, z, 1, [showerDoor.openAngle, toiletDoor.openAngle]), false, `partition ${z}`);
  }
  // 开一扇门不会顺带打开另一扇。
  assert.equal(canWalkBalcony(-.45, toiletDoor.z - .35, 1, [showerDoor.openAngle, 0]), false);
  assert.equal(swingDoorClearance(-.45, showerDoor.z - .35, 0, showerDoor), 0);
});

test("推拉门不会开关穿过站在轨道上的人", () => {
  assert.equal(canSlideBalcony(.43, -6.12, 1, 0), false);
  assert.equal(canSlideBalcony(-.65, -6.12, 0, 1), false);
  assert.equal(canSlideBalcony(.43, -5.70, 0, 1), true);
  assert.equal(canSlideBalcony(.43, -6.65, 1, 0), true);
});

test("阳台模型可装配、合并，所有顶点有限，动态门位置与碰撞一致", () => {
  const solids = new THREE.Group(), walls = new THREE.Group(), root = new THREE.Scene();
  const model = buildBalcony(solids, walls, root, {
    material: (color, roughness = .72, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
  });
  mergeStatic(solids, root);
  mergeStatic(walls, root);
  const movingLeaf = root.getObjectByName("balcony-leaf-1");
  const shower = root.getObjectByName(showerDoor.id), toilet = root.getObjectByName(toiletDoor.id);
  model.update({ balconyOpen: 1, bathroomAngles: [showerDoor.openAngle, toiletDoor.openAngle],
    washerOpen: 1, mirrorOpen: [1, 0, 1], overview: false });
  assert.equal(movingLeaf.position.x, balconyPanels(1)[1].x);
  assert.equal(shower.rotation.y, showerDoor.yaw + showerDoor.openAngle);
  assert.equal(toilet.rotation.y, toiletDoor.yaw + toiletDoor.openAngle);
  assert.equal(root.getObjectByName("washer-lid").rotation.x, washerLid.openAngle);
  mirrorDoors.forEach((door, i) => assert.equal(root.getObjectByName(door.id).rotation.y,
    door.yaw + door.openAngle * [1, 0, 1][i]));
  let vertices = 0;
  root.traverse(part => {
    if (!part.isMesh) return;
    for (const coordinate of part.geometry.attributes.position.array) assert.ok(Number.isFinite(coordinate));
    vertices += part.geometry.attributes.position.count;
  });
  assert.ok(vertices > 10000);
  model.update({ balconyOpen: 0, bathroomAngles: [0, 0], overview: true });
  const mirrors = [];
  root.traverse(child => { if (child.type === "Reflector") mirrors.push(child); });
  assert.equal(mirrors.length, 3);
  assert.ok(mirrors.every(mirror => !mirror.visible));
  // 玩家远离阳台时关闭镜面反射渲染，走近后恢复。
  model.update({ balconyOpen: 0, bathroomAngles: [0, 0], overview: false }, { x: 0, z: -2.0 });
  assert.ok(mirrors.every(mirror => !mirror.visible));
  model.update({ balconyOpen: 0, bathroomAngles: [0, 0], overview: false }, { x: .4, z: -6.8 });
  assert.ok(mirrors.every(mirror => mirror.visible));
});

test("阳台门外侧边框加宽，右扇拉手的凹槽在边框内", () => {
  const root = new THREE.Scene();
  buildBalcony(new THREE.Group(), new THREE.Group(), root, {
    material: (color, roughness = .72, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
  });
  root.updateMatrixWorld(true);
  const panels = balconyPanels();
  const left = root.getObjectByName("balcony-leaf-0");
  const right = root.getObjectByName("balcony-leaf-1");
  const outerOffset = slidingDoor.width / 2 - .045;
  function surfaceDepth(leaf, panel, x, face) {
    const ray = new THREE.Raycaster(new THREE.Vector3(panel.x + x, 1, panel.z + face * .08),
      new THREE.Vector3(0, 0, -face));
    const [hit] = ray.intersectObject(leaf, true);
    assert.ok(hit);
    return (hit.point.z - panel.z) * face;
  }
  for (const face of [-1, 1]) {
    assert.ok(surfaceDepth(left, panels[0], -outerOffset, face) > .020);
    assert.ok(surfaceDepth(right, panels[1], outerOffset - .030, face) > .020);
    const depth = surfaceDepth(right, panels[1], outerOffset, face);
    assert.ok(depth > 0 && depth < .005);
  }
});

test("新设施真实留空：蹲厕低于地面、洗衣机内桶、三套牙具和两个空桶", () => {
  const solids = new THREE.Group(), walls = new THREE.Group(), root = new THREE.Scene();
  buildBalcony(solids, walls, root, {
    material: (color, roughness = .72, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
  });
  const bowl = solids.getObjectByName("recessed-bowl");
  bowl.geometry.computeBoundingBox();
  assert.ok(bowl.geometry.boundingBox.min.y < -.11);
  solids.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(-1.20, 1, -8.105), new THREE.Vector3(0, -1, 0));
  // Nothing at floor level is allowed to cover the drain or bowl recess.
  assert.ok(ray.intersectObject(solids, true)[0].point.y < -.10);
  for (let i = 0; i < 3; i++) assert.ok(solids.getObjectByName(`dental-set-${i}`));
  for (let i = 0; i < 2; i++) {
    const bucket = solids.getObjectByName(`bucket-${i}`);
    assert.ok(bucket);
    assert.ok(bucket.position.y < .02);
  }
  const washer = solids.getObjectByName("washing-machine-shell");
  const drum = washer.children.find(part => part.geometry?.type === "CylinderGeometry" && part.geometry.parameters.openEnded);
  assert.ok(drum);
  assert.equal(drum.material.side, THREE.DoubleSide);
  ray.set(new THREE.Vector3(1.585, 1.1, -8.12), new THREE.Vector3(0, -1, 0));
  assert.ok(ray.intersectObject(washer, true)[0].point.y < .5);
});

// Exercise the real input/state code without requiring a GPU or exposing test hooks in production.
async function interactionHarness(demo = "balcony") {
  const elements = new Map(), listeners = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      hidden: true, textContent: "", classList: { add() {}, remove() {}, toggle() {} },
      addEventListener() {}, setAttribute() {}, focus() {}
    });
    return elements.get(id);
  };
  const sandbox = {
    document: { getElementById: element, body: element("body"), addEventListener() {} },
    window: { addEventListener: (name, callback) => listeners.set(name, callback) },
    DormScene: { ...scene, context: () => ({ render() {}, storagePanels: [], beds: [], desk: {} }) },
    location: { search: `?demo=${demo}`, protocol: "http:" }, URLSearchParams,
    performance: { now: () => 0 }, requestAnimationFrame() {}, console
  };
  const source = await readFile(new URL("../src/interaction/index.js", import.meta.url), "utf8");
  const marker = "  requestAnimationFrame(frame);\n})();";
  const normalized = source.replaceAll("\r\n", "\n").replace('import { createDeskActivities } from "./desk-activities.js";\n', "");
  assert.ok(normalized.includes(marker));
  vm.runInNewContext(normalized.replace(marker,
    "  globalThis.app = { eye, state, canWalk, move, frame, targetAt, useAimedObject };\n})();"), sandbox);
  return { ...sandbox.app, elements, key(code, up = false) {
    listeners.get(up ? "keyup" : "keydown")({ code, preventDefault() {}, repeat: false });
  } };
}

test("真实交互代码：E 开阳台门、淋浴间门开合、进出淋浴间、返回宿舍", async () => {
  const app = await interactionHarness();
  assert.equal(app.state.balconyOpen, 0);
  assert.equal(app.targetAt().label(), "打开阳台推拉门");
  app.key("KeyW");
  for (let i = 0; i < 30; i++) app.move(.05);
  app.key("KeyW", true);
  app.key("KeyE");
  app.frame(1000);
  assert.equal(app.state.balconyOpen, 1);
  app.key("KeyW");
  for (let i = 0; i < 200 && app.eye.z > -7.05; i++) app.move(.05);
  app.key("KeyW", true);
  assert.ok(app.eye.z < -7.0);
  // 拉开淋浴间门
  Object.assign(app.eye, { x: .20, z: -7.05, yaw: Math.PI / 2, pitch: 0 });
  assert.equal(app.targetAt().label(), "打开淋浴间门");
  app.key("KeyE");
  app.frame(2000);
  assert.equal(app.state.bathroomAngles[0], showerDoor.openAngle);
  assert.equal(app.state.bathroomAngles[1], 0);
  // 走进淋浴间
  app.key("KeyW");
  for (let i = 0; i < 200 && app.eye.x > -1.20; i++) app.move(.05);
  app.key("KeyW", true);
  assert.ok(app.eye.x < -1.10);
  // 从淋浴间内部关门、再开门（站到门扇摆动范围外）
  Object.assign(app.eye, { x: -1.70, z: -7.05, yaw: -Math.PI / 2, pitch: 0 });
  app.useAimedObject();
  app.frame(3000);
  assert.equal(app.state.bathroomAngles[0], 0);
  assert.equal(app.canWalk(-.45, -7.05), false);
  app.useAimedObject();
  app.frame(4000);
  assert.equal(app.state.bathroomAngles[0], showerDoor.openAngle);
  // 走出淋浴间和阳台
  Object.assign(app.eye, { x: .43, z: -7.05, yaw: Math.PI });
  app.key("KeyW");
  for (let i = 0; i < 300 && app.eye.z < -5.5; i++) app.move(.05);
  app.key("KeyW", true);
  assert.ok(app.eye.z > -5.6);
});

test("真实交互代码：厕所门是独立的一扇，开合不影响淋浴间", async () => {
  const app = await interactionHarness();
  app.state.balconyOpen = 1;
  Object.assign(app.eye, { x: .20, z: -7.95, yaw: Math.PI / 2, pitch: 0 });
  assert.equal(app.targetAt().label(), "打开厕所门");
  app.key("KeyE");
  app.frame(1000);
  assert.equal(app.state.bathroomAngles[1], toiletDoor.openAngle);
  assert.equal(app.state.bathroomAngles[0], 0);
  app.key("KeyW");
  for (let i = 0; i < 200 && app.eye.x > -1.20; i++) app.move(.05);
  app.key("KeyW", true);
  assert.ok(app.eye.x < -1.10);
  // 在厕所间里仍不能穿过隔墙去淋浴间
  assert.equal(app.canWalk(-1.20, partitionZ), false);
  // 从里面关门再开门退出
  Object.assign(app.eye, { x: -1.70, z: -7.95, yaw: -Math.PI / 2, pitch: 0 });
  app.useAimedObject();
  app.frame(2000);
  assert.equal(app.state.bathroomAngles[1], 0);
  app.useAimedObject();
  app.frame(3000);
  assert.equal(app.state.bathroomAngles[1], toiletDoor.openAngle);
});

test("真实交互代码：站在门轨道或卫浴门摆动范围内不会被门穿过", async () => {
  const app = await interactionHarness();
  app.state.balconyOpen = 1;
  Object.assign(app.eye, { x: .43, z: -6.12 });
  app.useAimedObject();
  app.frame(1000);
  assert.equal(app.state.balconyOpen, 1);
  assert.match(app.elements.get("feedback").textContent, /轨道/);
  // 站在淋浴间门的摆动扇形里（门铰链在 z=-6.70），关门会被拒绝。
  Object.assign(app.eye, { x: -1.0, z: -7.10, yaw: -Math.PI / 2, pitch: 0 });
  app.useAimedObject();
  app.frame(2000);
  assert.equal(app.state.bathroomAngles[0], 0);
  assert.match(app.elements.get("feedback").textContent, /转动范围/);
});

test("室内原有边界与大门状态保留", async () => {
  const app = await interactionHarness("");
  assert.equal(app.state.doorAngle, scene.door.openAngle);
  assert.equal(app.canWalk(0, -3.0), true);
  assert.equal(app.canWalk(1.43, -4.58), false);
  assert.equal(app.canWalk(2, -3), false);
  assert.equal(app.canWalk(.43, -6.15), false);
  assert.equal(app.canWalk(0, 1.2), true);
});

function aimAt(app, x, y, z) {
  const dx = x - app.eye.x, dy = y - app.eye.y, dz = z - app.eye.z;
  app.eye.yaw = Math.atan2(-dx, -dz);
  app.eye.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}

test("真实交互代码：洗衣机盖在关闭和掀起后都能瞄准开合", async () => {
  const app = await interactionHarness("fixtures");
  Object.assign(app.eye, { x: .95, z: -8.12 });
  aimAt(app, 1.555, .958, -8.12);
  assert.equal(app.targetAt().label(), "打开洗衣机盖");
  app.key("KeyE"); app.frame(1000);
  assert.equal(app.state.washerOpen, 1);
  const center = new THREE.Vector3(0, 0, washerLid.depth / 2).applyEuler(
    new THREE.Euler(washerLid.openAngle, washerLid.yaw, 0, "YXZ"));
  aimAt(app, washerLid.x + center.x, washerLid.y + center.y, washerLid.z + center.z);
  assert.equal(app.targetAt().label(), "合上洗衣机盖");
  app.useAimedObject(); app.frame(2000);
  assert.equal(app.state.washerOpen, 0);
});

test("真实交互代码：三扇镜柜门各自开合，不影响其他门", async () => {
  const app = await interactionHarness("fixtures");
  for (const door of mirrorDoors) {
    Object.assign(app.eye, { x: .85, z: door.z + .2325 });
    aimAt(app, 1.70, 1.66, door.z + .2325);
    assert.equal(app.targetAt().label(), "打开" + door.label);
    app.key("KeyE"); app.frame(1000);
    assert.equal(app.state.mirrorOpen[door.index], 1);
  }
  for (const door of mirrorDoors) {
    Object.assign(app.eye, { x: .85, z: door.z + .2325 });
    aimAt(app, door.x - .2325, 1.66, door.z);
    assert.equal(app.targetAt().label(), "合上" + door.label);
    app.useAimedObject(); app.frame(2000);
    assert.equal(app.state.mirrorOpen[door.index], 0);
  }
});

test("不能隔着卫浴墙或从宿舍远处操作阳台设施", async () => {
  const app = await interactionHarness();
  for (const position of [{ x: -1.2, z: -7.55 }, { x: .43, z: -5.7 }]) {
    Object.assign(app.eye, position);
    aimAt(app, 1.72, 1.66, -7.53);
    assert.ok(!app.targetAt()?.label().includes("镜柜"));
  }
  assert.deepEqual(Array.from(app.state.mirrorOpen), [0, 0, 0]);
});

test("洗衣模型：桶里的脏衣服、洗衣液瓶、洗衣机里的衣物和晾衣杆挂衣", () => {
  const solids = new THREE.Group(), walls = new THREE.Group(), root = new THREE.Scene();
  const model = buildBalcony(solids, walls, root, {
    material: (color, roughness = .72, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
  });
  const dirty = root.getObjectByName("laundry-dirty");
  const bundle = root.getObjectByName("laundry-bundle");
  const hanging = root.getObjectByName("laundry-hanging");
  const bottle = root.getObjectByName("detergent-bottle");
  for (const part of [dirty, bundle, hanging, bottle]) assert.ok(part);
  const base = { balconyOpen: 0, bathroomAngles: [0, 0], washerOpen: 0, mirrorOpen: [0, 0, 0], overview: false };
  model.update({ ...base, laundry: { bucket: 1, carrying: 0, washer: 0, wash: 0, drying: 0 } });
  assert.equal(dirty.visible, true);
  assert.equal(bundle.visible, false);
  assert.equal(hanging.visible, false);
  model.update({ ...base, laundry: { bucket: 0, carrying: 2, washer: 1, wash: .5, drying: 1 } });
  assert.equal(dirty.visible, false);
  assert.equal(bundle.visible, true);
  assert.equal(hanging.visible, true);
  assert.ok(Math.abs(bundle.rotation.y) > 1);
  model.update({ ...base, laundry: { bucket: 0, carrying: 3, washer: 1, wash: .5, drying: 1, bottle: 0 } });
  assert.equal(bottle.visible, false);
});

test("真实交互代码：洗衣液、洗衣机盖和晾衣杆的交互在阳台外不可用", async () => {
  const app = await interactionHarness("");
  Object.assign(app.eye, { x: .43, z: -5.7 });
  aimAt(app, laundryLayout.bucket.x, .42, laundryLayout.bucket.z);
  assert.ok(!app.targetAt()?.label().includes("脏衣服"));
  aimAt(app, laundryLayout.detergent.x, .96, laundryLayout.detergent.z);
  assert.ok(!app.targetAt()?.label().includes("洗衣液"));
  assert.equal(app.state.laundry.bucket, 1);
  assert.equal(app.state.laundry.detergent, 0);
});

test("真实交互代码：拿着衣服时拿不了洗衣液", async () => {
  const app = await interactionHarness("laundry");
  const feedback = () => app.elements.get("feedback").textContent;
  aimAt(app, laundryLayout.bucket.x, .42, laundryLayout.bucket.z);
  app.key("KeyE");
  app.frame(1000);
  assert.equal(app.state.laundry.carrying, 1);
  Object.assign(app.eye, { x: 1.02, z: -6.62 });
  aimAt(app, laundryLayout.detergent.x, laundryLayout.detergent.y + .18, laundryLayout.detergent.z);
  app.key("KeyE");
  app.frame(2000);
  assert.equal(app.state.laundry.carrying, 1);
  assert.equal(app.state.laundry.bottle, 1);
  assert.match(feedback(), /手上已经拿着/);
});

test("真实交互代码：桶里拿衣服 → 放进洗衣机 → 洗衣液 → 洗涤 → 取出 → 晾到晾衣杆", async () => {
  const app = await interactionHarness("laundry");
  const laundry = () => app.state.laundry;
  const feedback = () => app.elements.get("feedback").textContent;

  // 1) 桶里的脏衣服
  aimAt(app, laundryLayout.bucket.x, .42, laundryLayout.bucket.z);
  assert.equal(app.targetAt().label(), "从桶里拿出脏衣服");
  app.key("KeyE");
  app.frame(1000);
  assert.equal(laundry().bucket, 0);
  assert.equal(laundry().carrying, 1);

  // 2) 打开洗衣机盖，把衣服放进去
  Object.assign(app.eye, { x: 1.02, z: -8.12 });
  aimAt(app, 1.555, washerLid.y, washerLid.z);
  assert.equal(app.targetAt().label(), "打开洗衣机盖");
  app.key("KeyE");
  app.frame(2000);
  assert.equal(app.state.washerOpen, 1);
  aimAt(app, laundryLayout.drum.x, laundryLayout.drum.y - .06, laundryLayout.drum.z);
  assert.equal(app.targetAt().label(), "把脏衣服放进洗衣机");
  app.key("KeyE");
  app.frame(3000);
  assert.equal(laundry().washer, 1);
  assert.equal(laundry().carrying, 0);

  // 3) 没有洗衣液不能启动
  aimAt(app, laundryLayout.panel.x, laundryLayout.panel.y, laundryLayout.panel.z);
  assert.match(feedback(), /洗涤|洗衣液|洗衣机/);
  app.useAimedObject();
  app.frame(3500);
  assert.equal(laundry().washStart, null);

  // 4) 拿起洗衣液，走到洗衣机旁倒进去
  Object.assign(app.eye, { x: 1.02, z: -6.62 });
  aimAt(app, laundryLayout.detergent.x, laundryLayout.detergent.y + .18, laundryLayout.detergent.z);
  assert.equal(app.targetAt().label(), "拿起洗衣液瓶");
  app.key("KeyE");
  app.frame(4000);
  assert.equal(laundry().carrying, 3);
  assert.equal(laundry().bottle, 0);
  assert.equal(laundry().detergent, 0);
  Object.assign(app.eye, { x: 1.02, z: -8.12 });
  aimAt(app, laundryLayout.drum.x, laundryLayout.drum.y - .06, laundryLayout.drum.z);
  assert.equal(app.targetAt().label(), "把洗衣液倒进洗衣机");
  app.key("KeyE");
  app.frame(4200);
  assert.equal(laundry().detergent, 1);
  assert.equal(laundry().carrying, 0);
  assert.equal(laundry().bottle, 1);

  // 5) 合上盖子才能启动
  Object.assign(app.eye, { x: 1.02, z: -8.12 });
  const openCenter = new THREE.Vector3(0, 0, washerLid.depth / 2).applyEuler(
    new THREE.Euler(washerLid.openAngle, washerLid.yaw, 0, "YXZ"));
  aimAt(app, washerLid.x + openCenter.x, washerLid.y + openCenter.y, washerLid.z + openCenter.z);
  assert.equal(app.targetAt().label(), "合上洗衣机盖");
  app.useAimedObject();
  app.frame(5000);
  assert.equal(app.state.washerOpen, 0);
  aimAt(app, laundryLayout.panel.x, laundryLayout.panel.y, laundryLayout.panel.z);
  assert.equal(app.targetAt().label(), "启动洗衣机");
  app.key("KeyE");
  app.frame(6000);
  assert.notEqual(laundry().washStart, null);

  // 6) 洗完取出
  app.frame(6000 + 9100);
  assert.equal(laundry().washed, 1);
  assert.equal(laundry().wash, 1);
  aimAt(app, 1.555, washerLid.y, washerLid.z);
  assert.equal(app.targetAt().label(), "打开洗衣机盖");
  app.key("KeyE");
  app.frame(17000);
  assert.equal(app.state.washerOpen, 1);
  aimAt(app, laundryLayout.drum.x, laundryLayout.drum.y - .06, laundryLayout.drum.z);
  assert.equal(app.targetAt().label(), "取出洗好的衣服");
  app.key("KeyE");
  app.frame(18000);
  assert.equal(laundry().washer, 0);
  assert.equal(laundry().carrying, 2);

  // 7) 晾到晾衣杆上，再收下来
  Object.assign(app.eye, { x: .4, z: -7.95 });
  aimAt(app, laundryLayout.rod.x, laundryLayout.rod.y - .06, laundryLayout.rod.z);
  assert.equal(app.targetAt().label(), "把洗好的衣服晾上去");
  app.key("KeyE");
  app.frame(19000);
  assert.equal(laundry().drying, 1);
  assert.equal(laundry().carrying, 0);
  aimAt(app, laundryLayout.rod.x, laundryLayout.rod.y - .06, laundryLayout.rod.z);
  assert.equal(app.targetAt().label(), "收下晾着的衣服");
  app.key("KeyE");
  app.frame(20000);
  assert.equal(laundry().drying, 0);
  assert.equal(laundry().carrying, 2);
  assert.equal(laundry().detergent, 0);

  // 8) 把收好的衣服放回红桶后，状态复位，可重新开始下一轮洗衣
  Object.assign(app.eye, { x: .38, z: -6.94 });
  aimAt(app, laundryLayout.bucket.x, .42, laundryLayout.bucket.z);
  assert.equal(app.targetAt().label(), "收好衣服并开始下一轮洗衣");
  app.key("KeyE");
  app.frame(21000);
  assert.equal(laundry().carrying, 0);
  assert.equal(laundry().bucket, 1);
});

test("真实交互代码：合盖时不能倒洗衣液，洗涤运转中不能开盖，手持物品可放回", async () => {
  const app = await interactionHarness("laundry");
  const laundry = () => app.state.laundry;
  const feedback = () => app.elements.get("feedback").textContent;

  // 拿脏衣服再放回红桶
  aimAt(app, laundryLayout.bucket.x, .42, laundryLayout.bucket.z);
  app.key("KeyE");
  app.frame(500);
  assert.equal(laundry().carrying, 1);
  assert.equal(app.targetAt().label(), "把脏衣服放回红桶");
  app.key("KeyE");
  app.frame(1000);
  assert.equal(laundry().carrying, 0);
  assert.equal(laundry().bucket, 1);

  // 拿起洗衣液：合盖时对控制面板不能隔空倒入，且可放回台面
  Object.assign(app.eye, { x: 1.02, z: -6.62 });
  aimAt(app, laundryLayout.detergent.x, laundryLayout.detergent.y + .18, laundryLayout.detergent.z);
  app.key("KeyE");
  app.frame(1500);
  assert.equal(laundry().carrying, 3);
  Object.assign(app.eye, { x: 1.02, z: -8.12 });
  aimAt(app, laundryLayout.panel.x, laundryLayout.panel.y, laundryLayout.panel.z);
  assert.equal(app.targetAt().label(), "先打开洗衣机盖再倒洗衣液");
  app.key("KeyE");
  app.frame(2000);
  assert.equal(laundry().detergent, 0);
  assert.equal(laundry().carrying, 3);
  assert.match(feedback(), /打开洗衣机盖/);
  Object.assign(app.eye, { x: 1.02, z: -6.62 });
  aimAt(app, laundryLayout.detergent.x, laundryLayout.detergent.y + .18, laundryLayout.detergent.z);
  assert.equal(app.targetAt().label(), "把洗衣液放回台面");
  app.key("KeyE");
  app.frame(2500);
  assert.equal(laundry().carrying, 0);
  assert.equal(laundry().bottle, 1);

  // 洗涤运转中禁止掀开洗衣机盖
  laundry().washer = 1;
  laundry().detergent = 1;
  app.state.washerOpen = 0;
  Object.assign(app.eye, { x: 1.02, z: -8.12 });
  aimAt(app, laundryLayout.panel.x, laundryLayout.panel.y, laundryLayout.panel.z);
  app.key("KeyE");
  app.frame(3000);
  assert.notEqual(laundry().washStart, null);
  aimAt(app, 1.555, washerLid.y, washerLid.z);
  assert.equal(app.targetAt().label(), "洗衣机正在洗涤…");
  app.key("KeyE");
  app.frame(3500);
  assert.equal(app.state.washerOpen, 0);
  assert.match(feedback(), /正在洗涤/);
});
