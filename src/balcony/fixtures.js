import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { box, cylinder, group, mesh, tube } from "../shared/parts.js";
import { squatPan, washerLid, mirrorDoors } from "./layout.js";

function roundedLoop(path, cx, cy, width, height, radius) {
  const x = cx - width / 2, y = cy - height / 2, r = radius;
  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.quadraticCurveTo(x + width, y, x + width, y + r);
  path.lineTo(x + width, y + height - r);
  path.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  path.lineTo(x + r, y + height);
  path.quadraticCurveTo(x, y + height, x, y + height - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

// A real opening, rather than a dark rectangle drawn on a solid ceramic block.
export function buildSquatPan(parent, m) {
  const model = group(parent, squatPan.x, 0, squatPan.z);
  model.name = "squat-pan";
  const rim = roundedLoop(new THREE.Shape(), 0, 0, .60, .80, .035);
  rim.holes.push(roundedLoop(new THREE.Path(), 0, 0, .285, .625, .13));
  const rimGeometry = new THREE.ExtrudeGeometry(rim, { depth: .028, bevelEnabled: true,
    bevelSize: .004, bevelThickness: .004, bevelSegments: 2, steps: 1, curveSegments: 12 });
  rimGeometry.rotateX(-Math.PI / 2);
  mesh(model, rimGeometry, m.ceramic, 0, .020, 0);
  // Smooth concave bowl: successive elliptical rings taper down to the drain.
  const rings = [
    { rx: .1425, rz: .3125, y: .048, z: 0 },
    { rx: .137, rz: .293, y: .016, z: 0 },
    { rx: .115, rz: .245, y: -.038, z: -.015 },
    { rx: .080, rz: .145, y: -.085, z: -.050 },
    { rx: .046, rz: .053, y: -.118, z: -.075 }
  ];
  const positions = [], indices = [], segments = 64;
  for (const ring of rings) for (let j = 0; j <= segments; j++) {
    const a = j / segments * Math.PI * 2;
    positions.push(ring.rx * Math.cos(a), ring.y, ring.z + ring.rz * Math.sin(a));
  }
  for (let row = 0; row < rings.length - 1; row++) for (let j = 0; j < segments; j++) {
    const a = row * (segments + 1) + j, b = a + segments + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(positions.length / 3 * 2).fill(0), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const bowl = mesh(model, geometry, m.ceramic);
  bowl.name = "recessed-bowl";
  const drain = cylinder(model, m.dark, 0, -.13, -.075, .046, .012);
  drain.scale.z = 1.15;
  for (const x of [-.218, .218]) {
    box(model, m.ceramic, x, .047, 0, .135, .015, .65, .012);
    for (let i = 0; i < 17; i++) box(model, m.rib, x, .058, -.30 + i * .0375, .105, .007, .010, .003);
  }
  // Raised rear flushing lip, still recognisably a floor-mounted squat pan.
  box(model, m.ceramic, 0, .065, -.355, .27, .05, .075, .018);
  return model;
}

export function buildWasher(solids, scene, m) {
  const model = group(solids, 1.56, 0, -8.12, -Math.PI / 2);
  model.name = "washing-machine-shell";
  // Four side panels and a bottom leave the tub genuinely hollow when opened.
  for (const x of [-.303, .303]) box(model, m.washer, x, .47, 0, .026, .88, .64, .012);
  for (const z of [-.307, .307]) box(model, m.washer, 0, .47, z, .59, .88, .026, .012);
  box(model, m.dark, 0, .07, 0, .59, .12, .60, .012);
  const top = roundedLoop(new THREE.Shape(), 0, 0, .65, .66, .025);
  top.holes.push(new THREE.Path().absellipse(0, .025, .242, .242, 0, Math.PI * 2, true));
  const topGeometry = new THREE.ExtrudeGeometry(top, { depth: .04, bevelEnabled: false, curveSegments: 48 });
  topGeometry.rotateX(-Math.PI / 2);
  mesh(model, topGeometry, m.aluminum, 0, .91, 0);
  // Inner drum, rolled rim and bottom pulsator, modelled after a top-loader.
  mesh(model, new THREE.CylinderGeometry(.226, .207, .55, 64, 1, true), m.drum, 0, .635, -.025);
  const rim = mesh(model, new THREE.TorusGeometry(.233, .014, 10, 64), m.chrome, 0, .927, -.025);
  rim.rotation.x = Math.PI / 2;
  cylinder(model, m.drum, 0, .365, -.025, .208, .016);
  cylinder(model, m.aluminum, 0, .389, -.025, .175, .025);
  cylinder(model, m.chrome, 0, .414, -.025, .035, .022);
  for (let i = 0; i < 6; i++) {
    const vane = group(model, 0, .405, -.025, i * Math.PI / 3);
    box(vane, m.chrome, .095, .010, 0, .13, .020, .028, .012);
  }
  // Staggered perforations on the inside wall; no external texture dependency.
  for (let row = 0; row < 11; row++) for (let j = 0; j < 40; j++) {
    const a = (j + (row % 2) / 2) * Math.PI / 20;
    const y = .42 + row * .041, radius = .207 + (y - .36) / .55 * .019 - .001;
    const dot = mesh(model, new THREE.CircleGeometry(.004, 6), m.dark,
      radius * Math.sin(a), y, -.025 + radius * Math.cos(a), false);
    dot.rotation.y = a + Math.PI;
  }
  box(model, m.dark, 0, .960, .274, .54, .018, .075, .007);
  box(model, m.display, -.145, .972, .274, .13, .005, .035, .003);
  for (let i = 0; i < 4; i++) cylinder(model, m.chrome, .015 + i * .056, .975, .274, .015, .006);
  box(model, m.aluminum, 0, .50, .324, .50, .60, .008, .007);
  box(model, m.dark, 0, .64, .330, .16, .024, .003, .003);
  tube(solids, m.pipe, [[1.84, .58, -8.29], [1.90, .47, -8.26], [1.91, .17, -8.20]], .018);
  box(solids, m.plaster, 1.925, 1.23, -8.17, .035, .09, .075, .004);
  box(solids, m.dark, 1.902, 1.23, -8.17, .015, .035, .025, .003);
  const lid = group(scene, washerLid.x, washerLid.y, washerLid.z, washerLid.yaw);
  lid.name = "washer-lid";
  for (const x of [-.267, .267]) box(lid, m.aluminum, x, 0, .26, .026, .035, .52, .008);
  for (const z of [.015, .505]) box(lid, m.aluminum, 0, 0, z, .56, .035, .03, .008);
  box(lid, m.lid, 0, .003, .26, .51, .022, .46, .015);
  box(lid, m.chrome, 0, .023, .49, .19, .018, .025, .006);
  for (const x of [-.20, .20]) box(lid, m.dark, x, 0, 0, .065, .045, .045, .008);
  return { setOpen(progress) { lid.rotation.set(washerLid.openAngle * progress, washerLid.yaw, 0, "YXZ"); } };
}

function dentalSet(parent, m, centerZ, shelfY, index) {
  const set = group(parent, 1.815, shelfY, centerZ);
  set.name = `dental-set-${index}`;
  // Electric toothbrush, slim neck, brush head and visible bristles.
  const brush = group(set, 0, 0, -.085);
  cylinder(brush, m.toothbrush[index], 0, .073, 0, .013, .145);
  cylinder(brush, m.ceramic, 0, .165, 0, .005, .045);
  box(brush, m.ceramic, 0, .204, 0, .014, .035, .013, .005);
  for (let j = 0; j < 5; j++) box(brush, m.brush, -.009, .192 + j * .005, 0, .010, .003, .010, .001);
  box(brush, m.chrome, -.013, .10, 0, .003, .012, .006, .002);
  const paste = group(set, 0, 0, .075);
  cylinder(paste, m.ceramic, 0, .012, 0, .017, .024);
  box(paste, m.toothpaste, 0, .092, 0, .026, .135, .045, .009);
  box(paste, m.toothpaste, 0, .163, 0, .013, .012, .052, .003);
  box(paste, m.ceramic, -.014, .095, 0, .003, .07, .036, .002);
  box(paste, m.pasteLabel, -.016, .095, 0, .002, .05, .014, .001);
}

export function buildMirrorCabinet(solids, scene, m) {
  const center = -7.055, bottom = 1.225, top = 2.095;
  // Open-front carcass: the old solid backing at the mirror plane hid everything.
  box(solids, m.cabinetBack, 1.912, 1.66, center, .025, .87, 1.45);
  for (const z of [center - .727, center + .727, center - .2375, center + .2375]) {
    box(solids, m.cabinet, 1.82, 1.66, z, .20, .87, .018);
  }
  for (const y of [bottom, 1.51, 1.795, top]) box(solids, m.cabinet, 1.82, y, center, .20, .018, 1.47);
  const reflectors = [], doors = [];
  for (const descriptor of mirrorDoors) {
    const i = descriptor.index, door = group(scene, descriptor.x, 0, descriptor.z, descriptor.yaw);
    door.name = descriptor.id;
    box(door, m.cabinet, -.2325, 1.66, 0, .465, .85, .026, .005);
    box(door, m.mirrorBacking, -.2325, 1.66, -.015, .431, .816, .004);
    // Local -Z faces out of the cabinet; mirror follows its own hinged door.
    const mirror = new Reflector(new THREE.PlaneGeometry(.427, .812), {
      textureWidth: 256, textureHeight: 512, color: 0xc5cece, clipBias: .003
    });
    mirror.position.set(-.2325, 1.66, -.018);
    mirror.rotation.y = Math.PI;
    door.add(mirror);
    reflectors.push(mirror);
    for (const y of [1.39, 1.94]) box(door, m.chrome, -.012, y, .022, .025, .055, .022, .003);
    box(door, m.chrome, -.425, 1.30, -.03, .015, .085, .026, .004);
    dentalSet(solids, m, descriptor.z + .2325, 1.523, i);
    doors.push(door);
  }
  // Suppress only sibling reflection planes during a reflection render. This
  // prevents recursive render calls when the three doors face one another.
  for (const mirror of reflectors) {
    const draw = mirror.onBeforeRender;
    mirror.onBeforeRender = function (...args) {
      const visibility = reflectors.map(part => part.visible);
      for (const other of reflectors) if (other !== mirror) other.visible = false;
      try { draw.apply(this, args); }
      finally { reflectors.forEach((part, i) => { part.visible = visibility[i]; }); }
    };
  }
  return { update(progress, overview, eye) {
    doors.forEach((door, i) => { door.rotation.y = mirrorDoors[i].yaw + mirrorDoors[i].openAngle * (progress?.[i] ?? 0); });
    const showMirrors = !overview && (!eye || eye.z < -4.5);
    for (const mirror of reflectors) mirror.visible = showMirrors;
  } };
}

export function buildBuckets(parent, m) {
  for (const [index, z] of [-6.66, -7.45].entries()) {
    const model = group(parent, 1.52, .007, z);
    model.name = `bucket-${index}`;
    const scale = index === 0 ? 1 : .87;
    model.scale.setScalar(scale);
    const profile = [[0, .012], [.105, .012], [.145, .295], [.151, .302], [.150, .316],
      [.135, .316], [.131, .292], [.095, .032], [0, .032]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(model, new THREE.LatheGeometry(profile, 48), m.bucket[index]);
    const points = [];
    for (let j = 0; j <= 16; j++) {
      const a = j / 16 * Math.PI;
      points.push([-.014, .289 + .17 * Math.sin(a), .145 * Math.cos(a)]);
    }
    tube(model, m.rail, points, .005, 24);
    tube(model, m.dark, [[-.014, .452, -.04], [-.014, .459, 0], [-.014, .452, .04]], .009, 8);
  }
}
