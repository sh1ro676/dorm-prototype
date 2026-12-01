// Metres, shared by the model and player collision. Dimensions are photo estimates.
export const balcony = { halfWidth: 1.95, frontZ: -6.20, backZ: -8.50, height: 2.92 };
// The wet area is split into two rooms: shower on the left (near the dorm) and
// the toilet on the right (near the balcony rail), each with its own door.
// `z` is the hinge edge of each door; the leaf spans towards -z by `width`.
export const partitionZ = -7.55;
export const showerDoor = {
  id: "shower-door", label: "淋浴间门",
  x: -.45, z: -6.70, width: .70, height: 2.05, bottom: .02,
  thickness: .04, yaw: -Math.PI / 2, openAngle: Math.PI / 2
};
export const toiletDoor = {
  id: "toilet-door", label: "厕所门",
  x: -.45, z: -7.67, width: .70, height: 2.05, bottom: .02,
  thickness: .04, yaw: -Math.PI / 2, openAngle: Math.PI / 2
};
export const bathroomDoors = [showerDoor, toiletDoor];
export const slidingDoor = { width: .843, height: 1.91, bottom: .045, travel: .79 };
export const squatPan = { x: -1.20, z: -8.03, width: .60, depth: .80 };
export const washerLid = {
  id: "washer-lid", label: "洗衣机盖", kind: "lid", x: 1.815, y: .958, z: -8.12,
  yaw: -Math.PI / 2, width: .56, depth: .52, thickness: .035, openAngle: -Math.PI * .53
};
export const mirrorDoors = [-7.53, -7.055, -6.58].map((z, index) => ({
  id: `mirror-${index}`, label: ["靠洗衣机的镜柜门", "中间镜柜门", "靠宿舍的镜柜门"][index],
  kind: "mirror", index, x: 1.72, z: z - .2325, width: .465, height: .85,
  bottom: 1.23, thickness: .026, yaw: Math.PI / 2, openAngle: -Math.PI / 2
}));
export const balconyFixtures = [washerLid, ...mirrorDoors];

export function balconyPanels(progress = 0) {
  return [
    { x: -.4215, y: 1, z: -6.178, hx: slidingDoor.width / 2, hy: .955, hz: .024 },
    { x: .4215 - slidingDoor.travel * progress, y: 1, z: -6.116, hx: slidingDoor.width / 2, hy: .955, hz: .024 }
  ];
}

export const balconyObstacles = [
  // Room rear-wall jambs, wet-room side wall between the two doors, the
  // partition inside the wet area, basin and washing machine.
  ...[-1, 1].map(side => ({ x: side * 1.383, z: -6.208, hx: 1.133 / 2, hz: .04 })),
  { x: -1.20, z: -6.55, hx: .75, hz: .055 },
  { x: -.45, z: -6.625, hx: .055, hz: .075 },
  { x: -.45, z: -7.535, hx: .055, hz: .135 },
  { x: -.45, z: -8.435, hx: .055, hz: .065 },
  { x: -1.20, z: partitionZ, hx: .75, hz: .05 },
  { x: 1.585, z: -7.055, hx: .345, hz: .725 },
  { x: 1.56, z: -8.12, hx: .325, hz: .33 }
];

export function circleOverlaps(x, z, obstacle, radius) {
  return Math.hypot(Math.max(Math.abs(x - obstacle.x) - obstacle.hx, 0),
    Math.max(Math.abs(z - obstacle.z) - obstacle.hz, 0)) < radius;
}

export function swingDoorClearance(x, z, angle = 0, panel = showerDoor) {
  const yaw = panel.yaw + angle;
  const dx = x - panel.x, dz = z - panel.z;
  const localX = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const localZ = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return Math.hypot(localX - Math.max(-panel.width, Math.min(0, localX)),
    Math.max(Math.abs(localZ) - panel.thickness / 2, 0));
}

// Called for the balcony AND the room/balcony threshold, not the rest of the room.
export function canWalkBalcony(x, z, progress = 0, bathroomAngles = [0, 0], radius = .155) {
  if (Math.abs(x) >= balcony.halfWidth - radius || z <= balcony.backZ + .035 + radius) return false;
  if ([...balconyObstacles, ...balconyPanels(progress)].some(obstacle => circleOverlaps(x, z, obstacle, radius))) return false;
  const angles = Array.isArray(bathroomAngles) ? bathroomAngles : [bathroomAngles ?? 0];
  return bathroomDoors.every((door, index) => swingDoorClearance(x, z, angles[index] ?? 0, door) >= radius);
}

export function canSlideBalcony(x, z, start, end, radius = .155) {
  // The moving leaf's swept rectangle; prevents closing through the player.
  const a = balconyPanels(start)[1], b = balconyPanels(end)[1];
  return !circleOverlaps(x, z, { ...a, x: (a.x + b.x) / 2, hx: a.hx + Math.abs(a.x - b.x) / 2 }, radius);
}
