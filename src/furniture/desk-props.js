import * as THREE from "three";
import { box, cylinder, group, mesh, tube } from "../shared/parts.js";

function openVessel(parent, material, profile, x, y, z) {
  const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
  return mesh(parent, new THREE.LatheGeometry(points, 32), material, x, y, z);
}

function studyDesk(desk, m, palette) {
  const ruling = m.material("#abb8c3", .90);
  cylinder(desk, m.black, .083, .005, .13, .0045, .144).rotation.x = Math.PI / 2;

  const cup = group(desk, -.52, 0, -.24);
  openVessel(cup, palette[0], [[0, 0], [.041, 0], [.047, .093], [.042, .093], [.036, .007], [0, .007]], 0, 0, 0);
  for (const [index, x, z, height, tilt] of [
    [1, -.019, -.009, .159, .13], [3, -.003, .012, .132, -.09], [5, .012, -.018, .168, -.12], [6, .018, .015, .145, .09]
  ]) {
    const pen = group(cup, x, .009, z);
    pen.rotation.z = tilt;
    cylinder(pen, palette[index], 0, height / 2, 0, .005, height);
    cylinder(pen, m.steel, 0, height - .010, 0, .0055, .004);
  }

  const books = group(desk, .15, 0, -.254, .08);
  box(books, palette[3], 0, .024, 0, .269, .048, .185, .004);
  box(books, m.softPaper, 0, .024, .006, .247, .036, .177, .002);
  box(books, palette[1], -.016, .065, -.014, .212, .034, .145, .005);
  box(books, m.softPaper, -.016, .065, -.008, .191, .023, .137, .002);

  const calculator = group(desk, .282, 0, .154, .17);
  box(calculator, m.black, 0, .011, 0, .084, .022, .141, .007);
  box(calculator, ruling, 0, .022, -.043, .062, .003, .024, .002);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      box(calculator, row === 0 ? palette[5] : m.enamel, (col - 1) * .021, .024, -.015 + row * .021,
        .014, .005, .014, .002);
    }
  }
}

function musicDesk(desk, m, palette) {
  for (const side of [-1, 1]) {
    const speaker = group(desk, side * .48, 0, -.26, -side * .15);
    box(speaker, m.wood, 0, .094, 0, .116, .188, .132, .009);
    box(speaker, m.black, 0, .094, .066, .101, .174, .010, .005);
    for (const [y, radius] of [[.064, .038], [.140, .023]]) {
      cylinder(speaker, m.steel, 0, y, .073, radius, .008).rotation.x = Math.PI / 2;
      cylinder(speaker, m.foam, 0, y, .078, radius * .84, .005).rotation.x = Math.PI / 2;
      cylinder(speaker, m.black, 0, y, .081, radius * .34, .004).rotation.x = Math.PI / 2;
    }
  }

  const stand = group(desk, -.13, 0, -.23, -.12);
  cylinder(stand, m.black, 0, .009, 0, .075, .018);
  box(stand, m.steel, 0, .134, -.035, .015, .244, .016, .004);
  box(stand, m.steel, 0, .249, -.012, .076, .015, .058, .006);
  tube(stand, m.foam, [[-.091, .122, 0], [-.087, .188, 0], [-.061, .237, 0], [0, .262, 0],
    [.061, .237, 0], [.087, .188, 0], [.091, .122, 0]], .012, 24);
  for (const side of [-1, 1]) {
    cylinder(stand, palette[3], side * .090, .126, 0, .046, .024).rotation.z = Math.PI / 2;
    cylinder(stand, m.foam, side * .073, .126, 0, .042, .015).rotation.z = Math.PI / 2;
  }
}

function livingDesk(desk, m, palette) {
  const pot = group(desk, -.47, 0, -.27);
  const clay = m.material("#b97357", .63);
  const soil = m.material("#43382e", .97);
  openVessel(pot, clay, [[0, 0], [.055, 0], [.077, .085], [.080, .087], [.080, .099],
    [.070, .099], [.065, .081], [.047, .009], [0, .009]], 0, 0, 0);
  cylinder(pot, soil, 0, .076, 0, .068, .012);
  const leafMaterials = [m.material("#64886d", .68), m.material("#83a379", .62)];
  const leafGeometry = new THREE.SphereGeometry(1, 14, 8);
  for (const [count, length, spread, tilt, phase, color] of [
    [7, .069, .030, -.98, 0, 0], [5, .060, .019, -.64, .38, 1], [3, .048, .010, -.37, .75, 1]
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = phase + i * 2 * Math.PI / count;
      const stem = group(pot, Math.sin(angle) * spread, .077 + length * .31, Math.cos(angle) * spread, angle);
      const leaf = mesh(stem, leafGeometry, leafMaterials[color]);
      leaf.scale.set(.012, length / 2, .006);
      leaf.rotation.x = -tilt;
    }
  }

  const mug = group(desk, .13, 0, .146, -.31);
  cylinder(mug, clay, 0, .004, 0, .060, .008);
  openVessel(mug, m.enamel, [[0, 0], [.036, 0], [.043, .085], [.042, .091], [.037, .091],
    [.034, .010], [0, .010]], 0, .008, 0);
  tube(mug, m.enamel, [[.041, .079, 0], [.061, .079, 0], [.071, .061, 0],
    [.061, .039, 0], [.039, .032, 0]], .006, 18);

  const tissues = group(desk, .457, 0, -.24, .12);
  box(tissues, palette[0], 0, .042, 0, .199, .084, .108, .010);
  box(tissues, m.drawerGap, 0, .084, 0, .108, .002, .021, .004);
  const tissue = box(tissues, m.softPaper, -.012, .100, .004, .086, .034, .002, .001, false);
  tissue.rotation.z = -.14;
  tissue.rotation.x = -.29;
}

export function buildDeskProps(desk, materials, palette, position) {
  const layouts = [null, musicDesk, studyDesk, livingDesk];
  layouts[position](desk, materials, palette);
}
