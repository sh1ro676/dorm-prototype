import * as THREE from "three";
import { box, cylinder, group, mesh, tube } from "../shared/parts.js";
import { balcony, balconyPanels, bathroomDoors, partitionZ, slidingDoor, squatPan } from "./layout.js";
import { buildSquatPan, buildWasher, buildMirrorCabinet, buildBuckets } from "./fixtures.js";
import { buildLaundry } from "./laundry.js";

function floor(parent, m) {
  const slab = new THREE.Shape();
  slab.moveTo(-1.95, 6.20); slab.lineTo(1.95, 6.20);
  slab.lineTo(1.95, 8.50); slab.lineTo(-1.95, 8.50); slab.closePath();
  const opening = new THREE.Path();
  opening.moveTo(squatPan.x - .15, -squatPan.z - .32);
  opening.lineTo(squatPan.x - .15, -squatPan.z + .32);
  opening.lineTo(squatPan.x + .15, -squatPan.z + .32);
  opening.lineTo(squatPan.x + .15, -squatPan.z - .32); opening.closePath();
  slab.holes.push(opening);
  const geometry = new THREE.ExtrudeGeometry(slab, { depth: .15, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  // Recess the grout 3 mm below the tile tops to prevent depth fighting.
  mesh(parent, geometry, m.grout, 0, -.153, 0);
  const cut = { left: squatPan.x - .30, right: squatPan.x + .30,
    back: squatPan.z - .40, front: squatPan.z + .40 };
  function tile(left, right, back, front, material) {
    if (right - left > .001 && front - back > .001)
      box(parent, material, (left + right) / 2, -.006, (back + front) / 2, right - left, .012, front - back);
  }
  const size = .39;
  for (let row = 0; row < 6; row++) for (let col = 0; col < 10; col++) {
    const back = Math.max(balcony.backZ, balcony.frontZ - (row + 1) * size);
    const front = balcony.frontZ - row * size;
    const left = -1.95 + col * size + .0025, right = left + size - .005;
    const b = back + .0025, f = front - .0025, material = m.floor[(row + col * 3) % 3];
    if (right <= cut.left || left >= cut.right || f <= cut.back || b >= cut.front) tile(left, right, b, f, material);
    else {
      tile(left, Math.min(right, cut.left), b, f, material);
      tile(Math.max(left, cut.right), right, b, f, material);
      tile(Math.max(left, cut.left), Math.min(right, cut.right), b, Math.min(f, cut.back), material);
      tile(Math.max(left, cut.left), Math.min(right, cut.right), Math.max(b, cut.front), f, material);
    }
  }
}

function architecture(parent, enclosure, m) {
  floor(parent, m);
  box(enclosure, m.plaster, 0, 2.975, -7.35, 4.1, .11, 2.4);
  box(enclosure, m.grout, -2.0, 1.46, -7.35, .10, 2.92, 2.30);
  box(enclosure, m.grout, 2.0, 1.46, -7.35, .10, 2.92, 2.30);
  // Grey staggered facing brick on the washbasin wall.
  for (let row = 0; row < 23; row++) {
    for (let col = -1; col < 9; col++) {
      const start = Math.max(-8.50, -8.50 + col * .30 + (row % 2) * .15);
      const end = Math.min(-6.20, -8.50 + (col + 1) * .30 + (row % 2) * .15);
      if (end > start) box(enclosure, m.brick[(row + col + 10) % 3], 1.943, row * .127 + .061,
        (start + end) / 2, .016, .120, end - start - .006);
    }
  }
  // Wet area: shower room on the left (near the dorm), toilet room on the right
  // (near the rail), divided by a full-height partition with two doors.
  box(parent, m.grout, -1.20, 1.46, -6.55, 1.50, 2.92, .11);
  box(parent, m.tile, -1.20, 1.46, -6.612, 1.49, 2.92, .014);
  box(enclosure, m.tile, -1.943, 1.46, -7.55, .015, 2.92, 1.89);
  box(enclosure, m.tile, -1.20, 1.46, -8.50, 1.50, 2.92, .10);
  // Side wall (x = -.45) with a door opening for each room.
  for (const [z, depth] of [[-6.625, .15], [-7.535, .27], [-8.435, .13]]) {
    box(parent, m.grout, -.45, 1.46, z, .11, 2.92, depth);
    box(parent, m.tile, -.512, 1.46, z, .014, 2.92, depth);
  }
  // Lintels above the two doorways.
  for (const door of bathroomDoors) {
    box(parent, m.grout, -.45, 2.485, door.z - door.width / 2, .11, .87, door.width);
    box(parent, m.tile, -.512, 2.485, door.z - door.width / 2, .014, .87, door.width);
  }
  // Partition between the shower room and the toilet room.
  box(parent, m.grout, -1.20, 1.46, partitionZ, 1.50, 2.92, .10);
  for (const z of [partitionZ + .056, partitionZ - .056]) box(parent, m.tile, -1.20, 1.46, z, 1.49, 2.92, .012);
  // Tile joints on the wet-room interior; no loose bathroom accessories.
  for (let y = .30; y < 2.92; y += .30) {
    box(enclosure, m.joint, -1.932, y, -7.55, .003, .004, 1.88);
    box(enclosure, m.joint, -1.20, y, -8.444, 1.46, .004, .003);
    box(parent, m.joint, -1.20, y, -6.623, 1.46, .004, .003);
  }
  for (const z of [-8.2, -7.8, -7.4, -7.0]) box(enclosure, m.joint, -1.932, 1.46, z, .003, 2.92, .004);
  for (const x of [-1.55, -1.15, -.75]) {
    box(enclosure, m.joint, x, 1.46, -8.444, .004, 2.92, .003);
    box(parent, m.joint, x, 1.46, -6.623, .004, 2.92, .003);
  }
  const railStart = -.39, railEnd = 1.95;
  box(parent, m.grout, .78, .105, -8.50, 2.34, .21, .13);
  for (let x = railStart; x <= railEnd + .001; x += .195) box(parent, m.rail, x, .64, -8.49, .025, 1.02, .035, .004);
  for (const y of [.23, .68, 1.16]) box(parent, m.rail, .78, y, -8.49, 2.36, .037, .05, .006);
  // Structural end post, matching the brick side wall.
  box(enclosure, m.grout, 1.89, 1.46, -8.46, .12, 2.92, .13);
}

function washbasin(parent, m) {
  const center = -7.055, length = 1.45;
  box(parent, m.stone, 1.58, .744, center, .65, .065, length, .012);
  box(parent, m.stone, 1.255, .82, center, .055, .19, length, .008);
  box(parent, m.stone, 1.902, .91, center, .045, .36, length, .006);
  for (const z of [center - length / 2 + .025, center + length / 2 - .025]) {
    box(parent, m.stone, 1.58, .82, z, .65, .19, .05, .008);
    for (const x of [1.29, 1.87]) box(parent, m.chrome, x, .365, z, .025, .71, .025, .003);
    box(parent, m.chrome, 1.58, .24, z, .60, .025, .028, .003);
  }
  for (const x of [1.29, 1.87]) box(parent, m.chrome, x, .24, center, .025, .025, 1.40, .003);
  cylinder(parent, m.chrome, 1.57, .781, center, .036, .006);
  cylinder(parent, m.dark, 1.57, .786, center, .020, .003);
  tube(parent, m.pipe, [[1.57, .71, center], [1.57, .53, center], [1.70, .44, center], [1.89, .44, center]], .022);
  for (const z of [center - .40, center + .40]) {
    tube(parent, m.chrome, [[1.91, 1.08, z], [1.78, 1.08, z], [1.66, 1.05, z], [1.65, .995, z]], .014);
    box(parent, m.chrome, 1.805, 1.13, z, .065, .015, .018, .004);
    const plate = cylinder(parent, m.chrome, 1.911, 1.08, z, .031, .018);
    plate.rotation.z = Math.PI / 2;
  }
}

function bathroom(parent, m) {
  // Toilet room (right): recessed squat pan and a low cistern ledge at the back.
  buildSquatPan(parent, m);
  box(parent, m.ceramic, -1.20, .91, -8.35, .41, .42, .17, .032);
  box(parent, m.ceramic, -1.20, 1.13, -8.35, .43, .035, .19, .009);
  cylinder(parent, m.chrome, -1.20, 1.153, -8.35, .025, .008);
  tube(parent, m.pipe, [[-1.20, .71, -8.35], [-1.20, .15, -8.35], [-1.20, .085, -8.26]], .025);
  box(parent, m.chrome, -1.20, 1.58, -8.30, .56, .018, .25, .005);
  box(parent, m.chrome, -1.20, 1.46, -8.39, .56, .025, .025, .004);
  // Shower room (left): mixer, flexible hose, slide rail, hand-held head and a drain.
  const showerZ = -7.00;
  tube(parent, m.chrome, [[-1.88, .96, showerZ], [-1.82, .96, showerZ], [-1.82, .96, showerZ + .20]], .025);
  box(parent, m.chrome, -1.79, 1.01, showerZ + .10, .10, .018, .05, .006);
  tube(parent, m.chrome, [[-1.87, 1.32, showerZ], [-1.87, 2.05, showerZ]], .010);
  tube(parent, m.hose, [[-1.81, .94, showerZ + .06], [-1.68, .63, showerZ + .07],
    [-1.64, .60, showerZ - .05], [-1.69, 1.30, showerZ - .07], [-1.82, 1.88, showerZ]], .011);
  tube(parent, m.chrome, [[-1.84, 1.80, showerZ], [-1.81, 1.94, showerZ], [-1.70, 2.01, showerZ]], .020);
  const head = cylinder(parent, m.chrome, -1.69, 2.015, showerZ, .045, .024);
  head.rotation.z = -.8;
  const spray = cylinder(parent, m.dark, -1.677, 2.002, showerZ, .038, .004);
  spray.rotation.z = -.8;
  box(parent, m.chrome, -1.68, .012, showerZ + .28, .12, .015, .12, .008);
  for (let i = 0; i < 5; i++) box(parent, m.dark, -1.72 + i * .02, .022, showerZ + .28, .006, .003, .085);
}

function recessedPullStile(leaf, m, x, width, height, depth) {
  function slot(path, radius) {
    const halfStraight = .052;
    path.absarc(0, halfStraight, radius, 0, Math.PI, false);
    path.absarc(0, -halfStraight, radius, Math.PI, 2 * Math.PI, false);
    path.closePath();
    return path;
  }

  const openingRadius = .022;
  const stile = new THREE.Shape([
    new THREE.Vector2(-width / 2, -height / 2), new THREE.Vector2(width / 2, -height / 2),
    new THREE.Vector2(width / 2, height / 2), new THREE.Vector2(-width / 2, height / 2)
  ]);
  stile.holes.push(slot(new THREE.Path(), openingRadius));
  const extrusion = { bevelEnabled: false, curveSegments: 8 };
  mesh(leaf, new THREE.ExtrudeGeometry(stile, { ...extrusion, depth }), m.frame, x, 1, -depth / 2);

  // The backing divides the opening into two recessed finger pulls.
  box(leaf, m.dark, x, 1, 0, .046, .152, .008);
  const rim = slot(new THREE.Shape(), openingRadius - .0002);
  rim.holes.push(slot(new THREE.Path(), .018));
  const rimGeometry = new THREE.ExtrudeGeometry(rim, { ...extrusion, depth: .003 });
  for (const face of [-1, 1]) {
    const trim = mesh(leaf, rimGeometry, m.aluminum, x, 1, face * (depth / 2 - .004));
    trim.rotation.y = face === 1 ? 0 : Math.PI;
  }
}

function doors(parent, m) {
  const outerStileWidth = .090, meetingStileWidth = .032;
  const stileHeight = 1.91, frameDepth = .041;
  const halfWidth = slidingDoor.width / 2;
  const leaves = balconyPanels().map((panel, index) => {
    const leaf = group(parent, panel.x, 0, panel.z);
    leaf.name = `balcony-leaf-${index}`;
    const moving = index === 1;
    const outerSide = moving ? 1 : -1;
    const outerX = outerSide * (halfWidth - outerStileWidth / 2);
    const meetingX = -outerSide * (halfWidth - meetingStileWidth / 2);
    if (moving) recessedPullStile(leaf, m, outerX, outerStileWidth, stileHeight, frameDepth);
    else box(leaf, m.frame, outerX, 1, 0, outerStileWidth, stileHeight, frameDepth, .003);
    box(leaf, m.frame, meetingX, 1, 0, meetingStileWidth, stileHeight, frameDepth, .003);
    for (const y of [.060, 1.94]) box(leaf, m.frame, 0, y, 0, slidingDoor.width, .032, frameDepth, .003);
    const glassWidth = slidingDoor.width - outerStileWidth - meetingStileWidth;
    const glassX = -outerSide * (outerStileWidth - meetingStileWidth) / 2;
    mesh(leaf, new THREE.PlaneGeometry(glassWidth, 1.848), m.glass, glassX, 1, 0, false);
    return leaf;
  });
  const bathDoors = bathroomDoors.map(d => {
    const bath = group(parent, d.x, 0, d.z, d.yaw);
    bath.name = d.id;
    box(bath, m.frosted, -d.width / 2, 1.20, 0, d.width - .05, 1.58, .018, .004);
    for (const x of [-d.width + .016, -.016]) box(bath, m.aluminum, x, 1.04, 0, .030, d.height, .04, .003);
    for (const y of [.036, .38, 2.068]) box(bath, m.aluminum, -d.width / 2, y, 0, d.width, .032, .04, .003);
    box(bath, m.dark, -d.width / 2, .20, 0, d.width - .05, .30, .02);
    for (let y = .07; y < .36; y += .034) {
      const louver = box(bath, m.aluminum, -d.width / 2, y, 0, d.width - .05, .018, .033);
      louver.rotation.x = -.35;
    }
    for (const face of [-1, 1]) {
      box(bath, m.chrome, -d.width + .06, 1.00, face * .027, .030, .13, .014, .005);
      tube(bath, m.chrome, [[-d.width + .06, 1.05, face * .035], [-d.width + .06, 1.05, face * .062],
        [-d.width + .14, 1.05, face * .062]], .009);
    }
    return bath;
  });
  // Door frames: jambs on both sides of each opening plus the header.
  for (const door of bathroomDoors) {
    for (const z of [door.z + .018, door.z - door.width - .018])
      box(parent, m.aluminum, -.45, 1.10, z, .125, 2.14, .034, .003);
    box(parent, m.aluminum, -.45, 2.10, door.z - door.width / 2, .125, .034, door.width + .07, .003);
  }
  return { leaves, bathDoors };
}

export function buildBalcony(solids, enclosure, scene, materials) {
  const mat = materials.material;
  const m = {
    grout: mat("#8f918b"), plaster: mat("#d6d2c5"), joint: mat("#c7bfaa"), tile: mat("#b7aa8e", .62),
    floor: ["#aaa69a", "#b5b0a2", "#afaa9e"].map(c => mat(c)),
    brick: ["#757d79", "#818783", "#7a827e"].map(c => mat(c)),
    stone: mat("#d9cfb4", .58), ceramic: mat("#eeeae0", .21), rib: mat("#d7d3c7", .36), bowl: mat("#b5b7a8", .42),
    chrome: mat("#b3bdc0", .23, { metalness: .8 }), aluminum: mat("#a5b0af", .4, { metalness: .65 }),
    rail: mat("#737e80", .35, { metalness: .72 }), pipe: mat("#d0cec0", .6), hose: mat("#8a9597", .42, { metalness: .55 }),
    dark: mat("#303b3d", .5), frame: mat("#2d3336", .53), washer: mat("#adb5b3", .4, { metalness: .2 }),
    lid: mat("#344d57", .2, { metalness: .4 }), display: mat("#749b9c", .35), mirrorBacking: mat("#80999d", .1, { metalness: 1 }),
    drum: mat("#aeb9bc", .26, { metalness: .8, side: THREE.DoubleSide }),
    cabinet: mat("#dfd8bc", .48), cabinetBack: mat("#8e9286", .7),
    toothbrush: ["#e4e5df", "#c7d7d5", "#d1c5cb"].map(c => mat(c, .35)),
    brush: mat("#e6e9ce", .7), toothpaste: mat("#b5dfe6", .4), pasteLabel: mat("#6bbabe", .5),
    bucket: ["#c7463c", "#4c8294"].map(c => mat(c, .38)),
    laundry: color => new THREE.MeshStandardMaterial({ color, roughness: .9, side: THREE.DoubleSide }),
    detergentBody: new THREE.MeshStandardMaterial({ color: "#cfe6f2", roughness: .22, metalness: .05,
      transparent: true, opacity: .72 }),
    detergentLiquid: mat("#2f6ba8", .30),
    detergentCap: mat("#1d5fa8", .42), detergentHandle: mat("#b7d6e8", .30),
    detergentLabel: mat("#f4f8f9", .62), detergentLabelBlue: mat("#1d5fa8", .50),
    rod: mat("#b9c0bd", .35, { metalness: .72 }), rodBracket: mat("#9aa3a1", .4, { metalness: .6 }),
    hanger: mat("#c9d0d2", .3, { metalness: .7 }),
    frosted: mat("#c5dcda", .45),
    glass: new THREE.MeshPhysicalMaterial({ color: "#d5e5e8", roughness: .14, transparent: true,
      opacity: .10, depthWrite: false, side: THREE.DoubleSide })
  };
  architecture(solids, enclosure, m);
  washbasin(solids, m);
  bathroom(solids, m);
  const { leaves, bathDoors } = doors(scene, m);
  const washer = buildWasher(solids, scene, m);
  const cabinet = buildMirrorCabinet(solids, scene, m);
  buildBuckets(solids, m);
  const laundry = buildLaundry(scene, m);
  const light = new THREE.PointLight("#e8e6db", 5, 4.0, 2);
  light.position.set(.30, 2.58, -7.38);
  scene.add(light);
  // One lamp for each wet room, now that the shower and toilet are separate.
  for (const [z, intensity] of [[-7.05, 2.6], [-8.02, 2.6]]) {
    const bathLight = new THREE.PointLight("#fff1d6", intensity, 2.3, 2);
    bathLight.position.set(-1.20, 2.58, z);
    scene.add(bathLight);
    box(enclosure, m.ceramic, -1.20, 2.88, z, .23, .06, .23, .025);
  }
  return {
    update(state, eye) {
      leaves[1].position.x = balconyPanels(state.balconyOpen ?? 0)[1].x;
      const angles = state.bathroomAngles ?? [0, 0];
      bathDoors.forEach((bath, index) => {
        bath.rotation.y = bathroomDoors[index].yaw + (angles[index] ?? 0);
      });
      washer.setOpen(state.washerOpen ?? 0);
      cabinet.update(state.mirrorOpen, state.overview, eye);
      laundry.update(state);
    }
  };
}
