// Balcony laundry props: dirty clothes in the bucket, the clean bundle inside the
// top-loader drum, the detergent bottle on the basin, and the drying rods.
// Positions live here so the model and the interaction code share one source.
import * as THREE from "three";
import { box, cloth, cylinder, group, mesh, tube } from "../shared/parts.js";

export const washDuration = 9000;

export const laundryLayout = Object.freeze({
  // Body of the dirty-clothes pile sitting in the front bucket.
  bucket: { x: 1.52, z: -6.66, y: .33 },
  // Detergent bottle standing at the front end of the stone basin.
  detergent: { x: 1.42, z: -6.60, y: .782 },
  // Top-loader: lid, panel and drum centre in world space (model yaw -90 deg).
  washer: { x: 1.56, z: -8.12 },
  drum: { x: 1.585, y: .86, z: -8.12 },
  panel: { x: 1.30, y: .972, z: -8.12 },
  lid: { x: 1.815, y: .958, z: -8.12 },
  // Drying rods span the open balcony only: the wet room occupies x < -0.45.
  rod: { x: .72, y: 2.36, z: -8.16 }
});

function hangingGarment(parent, m, x, width, height, folds, color) {
  const material = m.laundry(color);
  // Hanger bar sits just under the rod; the wire hook curls over the rod itself.
  const hook = group(parent, x, 0, 0);
  tube(hook, m.hanger, [[-.19, 0, 0], [-.05, .05, 0], [.05, .05, 0], [.19, 0, 0]], .007, 12);
  tube(hook, m.hanger, [[0, .05, 0], [0, .10, 0]], .007, 8);
  cloth(hook, material, 0, -height / 2 - .02, 0, width, height, folds, .026);
  return hook;
}

export function buildLaundry(parent, m) {
  // ---- dirty clothes overflowing the front bucket --------------------------
  const dirty = group(parent, laundryLayout.bucket.x, laundryLayout.bucket.y, laundryLayout.bucket.z);
  dirty.name = "laundry-dirty";
  const dirtyA = m.laundry("#8a7b63"), dirtyB = m.laundry("#a08d72"), sock = m.laundry("#c6bcab");
  box(dirty, dirtyA, 0, .02, 0, .21, .15, .20, .05);
  const foldA = box(dirty, dirtyB, .03, .11, .01, .15, .07, .12, .03);
  foldA.rotation.set(.3, .5, .2);
  const foldB = box(dirty, dirtyA, -.05, .13, -.03, .10, .06, .09, .03);
  foldB.rotation.set(-.4, .2, -.3);
  const hangingSock = box(dirty, sock, .12, .17, .11, .06, .18, .05, .02);
  hangingSock.rotation.set(.2, .3, -.55);
  box(dirty, sock, .16, .05, .13, .08, .05, .06, .02).rotation.set(.1, .6, .3);

  // ---- clean bundle waiting inside the drum --------------------------------
  const bundle = group(parent, laundryLayout.drum.x, laundryLayout.drum.y, laundryLayout.drum.z);
  bundle.name = "laundry-bundle";
  box(bundle, m.laundry("#cdd8da"), 0, 0, 0, .30, .11, .27, .045);
  const bundleFold = box(bundle, m.laundry("#e4e9e6"), .02, .075, .01, .22, .08, .17, .035);
  bundleFold.rotation.y = .45;
  box(bundle, m.laundry("#b9c9c9"), -.06, .045, -.09, .12, .06, .10, .025).rotation.set(.2, .9, .3);

  // ---- 蓝月亮式大瓶洗衣液：扁方瓶身、侧面提手、蓝色量杯盖 -------------------
  const bottle = group(parent, laundryLayout.detergent.x, laundryLayout.detergent.y, laundryLayout.detergent.z);
  bottle.name = "detergent-bottle";
  bottle.rotation.y = -Math.PI / 2 + .2;
  // 半透明的瓶身 + 里面颜色更深的液体，读起来像一整瓶洗衣液。
  box(bottle, m.detergentBody, 0, .130, 0, .185, .260, .108, .028);
  box(bottle, m.detergentLiquid, 0, .115, 0, .150, .205, .080, .022);
  box(bottle, m.detergentBody, 0, .268, 0, .140, .050, .092, .020);
  cylinder(bottle, m.detergentBody, 0, .296, 0, .034, .026);
  // 量杯式瓶盖，顶部有一圈加强筋。
  cylinder(bottle, m.detergentCap, 0, .330, 0, .052, .056);
  cylinder(bottle, m.detergentCap, 0, .357, 0, .040, .006);
  // 侧面的提手：一条从肩部绕到底部的环形把手。
  tube(bottle, m.detergentHandle, [[.104, .040, 0], [.140, .092, 0], [.142, .200, 0], [.104, .262, 0]], .015, 14);
  // 正面标签：白底 + 蓝色条带。
  box(bottle, m.detergentLabel, 0, .135, .0555, .124, .150, .003, .002);
  box(bottle, m.detergentLabelBlue, 0, .185, .0575, .124, .034, .002, .001);
  box(bottle, m.detergentLabelBlue, 0, .095, .0575, .124, .016, .002, .001);

  // ---- drying rods ---------------------------------------------------------
  tube(parent, m.rod, [[-.40, 2.36, -8.16], [1.88, 2.36, -8.16]], .016, 6);
  tube(parent, m.rod, [[-.30, 2.30, -8.34], [1.60, 2.30, -8.34]], .010, 6);
  for (const x of [-.40, 1.88]) box(parent, m.rodBracket, x, 2.36, -8.16, .07, .06, .15, .012);

  // ---- clothes hanging from the rod ---------------------------------------
  const hanging = group(parent, .52, 2.30, -8.16);
  hanging.name = "laundry-hanging";
  hangingGarment(hanging, m, -.32, .40, .58, 3, "#a8c1cd");
  hangingGarment(hanging, m, .33, .30, .46, 2, "#cfc6b3");

  return {
    update(state) {
      const laundry = state.laundry ?? { bucket: 1, washer: 0, drying: 0, wash: 0 };
      dirty.visible = (laundry.bucket ?? 0) > 0;
      bundle.visible = (laundry.washer ?? 0) > 0;
      hanging.visible = (laundry.drying ?? 0) > 0;
      // 洗衣液被拿在手上时从台面上消失。
      bottle.visible = (laundry.bottle ?? 1) > 0;
      // Tumble the bundle while the drum runs; the merged shell itself cannot spin.
      const wash = laundry.wash ?? 0;
      bundle.rotation.y = wash * Math.PI * 18;
      bundle.position.y = laundryLayout.drum.y + Math.sin(wash * Math.PI * 24) * .018;
      if (dirty.visible) {
        const carry = laundry.carrying ?? 0;
        dirty.scale.setScalar(carry === 0 ? 1 : .92);
      }
    }
  };
}
