import * as THREE from "three";
import { box, cylinder, group, mesh, tube } from "../shared/parts.js";
import { canvasTexture } from "../shared/materials.js";

function target(desk, x, y, z, hx, hy, hz) {
  const position = desk.localToWorld(new THREE.Vector3(x, y, z));
  return { x: position.x, y: position.y, z: position.z, hx: hz, hy, hz: hx };
}

function screen(parent, width, height, x, y, z, horizontal, pixels, invalidate) {
  let context;
  const texture = canvasTexture(...pixels, ctx => { context = ctx; });
  const face = mesh(parent, new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), x, y, z, false);
  if (horizontal) face.rotation.x = -Math.PI / 2;
  const touch = () => { texture.needsUpdate = true; invalidate(); };
  return { context, canvas: context.canvas, touch };
}

function vapor(parent, x, y, z, height, spread, invalidate) {
  const cloud = group(parent, x, y, z);
  const map = canvasTexture(64, 64, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(1, "#ffffff00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
  const puffs = Array.from({ length: 9 }, () => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    cloud.add(puff);
    return puff;
  });
  cloud.visible = false;
  return {
    show(on) { cloud.visible = on; invalidate(); },
    update(now) {
      if (!cloud.visible) return false;
      puffs.forEach((puff, index) => {
        const t = (now / 2300 + index / puffs.length) % 1;
        const drift = index * 2.4 + t * 4;
        puff.position.set(Math.sin(drift) * t * spread, height * t, Math.cos(drift) * t * spread * .6);
        puff.scale.setScalar(.010 + t * .060);
        puff.material.opacity = Math.sin(t * Math.PI) * .29;
      });
      return true;
    }
  };
}

const studyNotes = [
  ["高等数学 · 极限", ["lim (sin x) / x = 1", "连续函数的复合仍连续", "换元前检查趋近方向", "例题  ∫ cos x dx = sin x + C"]],
  ["高等数学 · 微分", ["f(x + h) = f(x) + f′(x)h + o(h)", "驻点满足 f′(x) = 0", "复合函数用链式法则", "f″(x) > 0 时图像向上弯曲"]],
  ["图形学 · 坐标变换", ["pclip = P · V · M · plocal", "M 把局部坐标变到世界坐标", "V 把世界坐标变到相机坐标", "透视除法  pndc = pclip / w"]],
  ["图形学 · 光照", ["Lambert  max(0, N · L)", "N 与 L 应先归一化", "同一表面需使用一致坐标系", "复习：粗糙度如何影响高光？"]]
];

function studyBook(desk, m, invalidate) {
  const book = group(desk, -.135, 0, .103, -.13);
  const cover = m.material("#875450", .72);
  const notes = studyNotes.map(([title, lines]) => new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTexture(320, 448, (ctx, w, h) => {
      ctx.fillStyle = "#f7efdc";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#464b60";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(title, 21, 57);
      ctx.fillStyle = "#ebd596";
      ctx.fillRect(18, 106, w - 35, 37);
      ctx.font = "19px sans-serif";
      lines.forEach((line, index) => {
        ctx.fillStyle = "#8694a65c";
        ctx.fillRect(18, 143 + index * 55, w - 36, 1);
        ctx.fillStyle = "#3a4457";
        ctx.fillText(line, 21, 133 + index * 55, w - 42);
      });
    })
  }));
  box(book, cover, .091, .004, 0, .193, .008, .247, .004);
  box(book, m.softPaper, .091, .015, 0, .183, .017, .235, .003);
  const left = mesh(book, new THREE.PlaneGeometry(.175, .230), notes[0], -.091, .026, 0, false);
  const right = mesh(book, left.geometry, notes[1], .091, .024, 0, false);
  left.rotation.x = right.rotation.x = -Math.PI / 2;
  left.visible = false;
  const hinged = group(book, 0, .024, 0);
  box(hinged, cover, .091, .003, 0, .193, .006, .247, .003);
  const leaf = group(book, 0, .025, 0);
  const upper = mesh(leaf, left.geometry, notes[1], .091, .001, 0, false);
  const lower = mesh(leaf, left.geometry, notes[2], .091, -.001, 0, false);
  upper.rotation.x = -Math.PI / 2;
  lower.rotation.set(Math.PI / 2, 0, Math.PI);
  leaf.visible = false;
  let open = false, spread = 0, turn = null;
  return {
    turn(now) {
      if (turn) return false;
      if (open) {
        upper.material = notes[(spread + 1) % notes.length];
        lower.material = notes[(spread + 2) % notes.length];
        right.material = notes[(spread + 3) % notes.length];
        leaf.visible = true;
        leaf.rotation.z = 0;
      }
      turn = { start: now, part: open ? leaf : hinged };
      invalidate();
      return true;
    },
    update(now) {
      if (!turn) return false;
      const t = Math.max(0, Math.min(1, (now - turn.start) / 550));
      turn.part.rotation.z = Math.PI * t * t * (3 - 2 * t);
      if (t >= 1) {
        if (open) spread = (spread + 2) % notes.length;
        open = true;
        left.visible = true;
        leaf.visible = false;
        left.material = notes[spread];
        turn = null;
      }
      return true;
    }
  };
}

function studyDesk(desk, m, invalidate) {
  const clock = group(desk, -.273, 0, -.264);
  box(clock, m.black, 0, .057, 0, .176, .114, .073, .011);
  box(clock, m.steel, 0, .113, 0, .074, .006, .031, .002);
  const clockScreen = screen(clock, .155, .077, 0, .062, .037, false, [384, 192], invalidate);
  const book = studyBook(desk, m, invalidate);
  const cup = group(desk, -.461, 0, .135);
  const ceramic = m.material("#c5d2c2", .38);
  const profile = [[0, 0], [.036, 0], [.045, .091], [.040, .091], [.032, .010], [0, .010]];
  mesh(cup, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 32), ceramic);
  cylinder(cup, m.material("#5d3523", .34), 0, .062, 0, .041, .004);
  tube(cup, ceramic, [[.041, .073, 0], [.061, .072, 0], [.067, .053, 0], [.056, .030, 0], [.039, .029, 0]], .005, 16);
  const steam = vapor(cup, 0, .075, 0, .155, .029, invalidate);
  return {
    targets: {
      timer: target(desk, -.273, .068, -.264, .09, .068, .042),
      book: target(desk, -.135, .025, .103, .20, .040, .137),
      brew: target(desk, -.451, .052, .135, .064, .058, .047)
    },
    clock: clockScreen, book, brew: steam.show,
    update(now) { const turning = book.update(now); return steam.update(now) || turning; }
  };
}

function turntable(desk, m) {
  const base = group(desk, .188, 0, -.245, -.055);
  box(base, m.wood, 0, .028, 0, .291, .056, .207, .008);
  const platter = group(base, -.034, .058, -.004);
  cylinder(platter, m.black, 0, .002, 0, .084, .008);
  const grooves = m.material("#44464c", .57);
  for (const radius of [.043, .054, .065, .077]) {
    mesh(platter, new THREE.TorusGeometry(radius, .0008, 4, 32), grooves, 0, .006, 0).rotation.x = -Math.PI / 2;
  }
  const label = m.material("#b7715e", .69);
  cylinder(platter, label, 0, .006, 0, .028, .001);
  box(platter, m.enamel, .008, .007, -.005, .023, .001, .005);
  cylinder(platter, m.steel, 0, .009, 0, .004, .006);
  cylinder(base, m.steel, .105, .060, -.067, .019, .014);
  tube(base, m.steel, [[.105, .075, -.067], [.092, .076, -.004], [.065, .073, .052]], .004, 12);
  box(base, m.black, .061, .067, .057, .016, .011, .025, .002);
  cylinder(base, m.black, .111, .033, .108, .011, .012).rotation.x = Math.PI / 2;
  const leds = Array.from({ length: 8 }, (_, index) => {
    const light = new THREE.MeshBasicMaterial({ color: "#325449" });
    return box(base, light, -.111 + index * .018, .027, .105, .011, .022, .002, .001, false);
  });
  return { platter, leds };
}

function deskFan(desk, m) {
  const fan = group(desk, .494, 0, .160, -.18);
  cylinder(fan, m.blueShade, 0, .009, 0, .062, .018);
  box(fan, m.blueShade, 0, .078, -.012, .025, .132, .029, .006);
  const pivot = group(fan, 0, .163, -.013);
  const rim = new THREE.TorusGeometry(.075, .005, 8, 40);
  mesh(pivot, rim, m.steel, 0, 0, -.013);
  mesh(pivot, rim, m.steel, 0, 0, .029);
  cylinder(pivot, m.blueShade, 0, 0, -.009, .021, .051).rotation.x = Math.PI / 2;
  const blades = group(pivot, 0, 0, .012);
  const shape = new THREE.Shape();
  shape.moveTo(0, .009);
  shape.bezierCurveTo(-.030, .027, -.027, .057, -.008, .066);
  shape.bezierCurveTo(.013, .063, .018, .041, .009, .012);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: .003, bevelEnabled: false });
  for (let i = 0; i < 3; i++) mesh(blades, geometry, m.blue, 0, 0, 0, false).rotation.z = i * Math.PI * 2 / 3;
  for (let i = 0; i < 8; i++) {
    const spoke = group(pivot, 0, 0, .030);
    spoke.rotation.z = i * Math.PI / 4;
    box(spoke, m.steel, 0, .043, 0, .002, .064, .003, 0, false);
  }
  cylinder(pivot, m.enamel, 0, 0, .031, .016, .014).rotation.x = Math.PI / 2;
  return { pivot, blades };
}

function musicDesk(desk, m, invalidate) {
  const record = turntable(desk, m);
  const fan = deskFan(desk, m);
  const player = group(desk, -.169, 0, .130, -.13);
  const shell = m.material("#746b8d", .46);
  box(player, shell, 0, .013, 0, .293, .026, .160, .010);
  box(player, m.black, 0, .026, 0, .151, .004, .147, .004);
  const game = screen(player, .130, .130, 0, .0285, 0, true, [360, 360], invalidate);
  box(player, m.black, -.109, .028, 0, .045, .008, .014, .002);
  box(player, m.black, -.109, .028, 0, .014, .008, .045, .002);
  cylinder(player, m.enamel, .105, .029, .023, .012, .009);
  cylinder(player, m.enamel, .124, .029, -.003, .012, .009);
  let sound = null, fanOn = false, last = null;
  const resetLeds = () => record.leds.forEach(led => { led.scale.y = .18; led.material.color.set("#325449"); });
  resetLeds();
  return {
    targets: {
      music: target(desk, .188, .039, -.245, .153, .052, .111),
      game: target(desk, -.169, .025, .130, .155, .032, .104),
      fan: target(desk, .494, .116, .160, .098, .127, .078)
    },
    game,
    playback(measure) { sound = measure; if (!sound) resetLeds(); invalidate(); },
    fan(on) { fanOn = on; if (!on) fan.pivot.rotation.y = 0; invalidate(); },
    update(now) {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, .08);
      last = now;
      if (sound) {
        record.platter.rotation.y -= dt * 3.49;
        const bands = sound(now);
        record.leds.forEach((led, index) => {
          const strength = bands[index] ?? 0;
          led.scale.y = .18 + strength * .92;
          led.material.color.set(strength > .58 ? "#d5bd74" : "#74ba92");
        });
      }
      if (fanOn) {
        fan.pivot.rotation.y = Math.sin(now / 900) * .48;
        fan.blades.rotation.z -= dt * 28;
      }
      return Boolean(sound) || fanOn;
    }
  };
}

function creativeDesk(desk, m, invalidate, cameraGrip) {
  const frame = group(desk, .110, .285, -.431);
  box(frame, m.wood, 0, 0, 0, .604, .320, .027, .007);
  const photos = screen(frame, .574, .292, 0, 0, .014, false, [768, 390], invalidate);
  const photoTargets = Array.from({ length: 6 }, (_, i) =>
    target(desk, .110 + (i % 3 - 1) * .183, .285 + (i < 3 ? .070 : -.071), -.415, .080, .065, .017));

  const camera = group(desk, .369, 0, .190, -.15);
  const shell = m.material("#c69d82", .48);
  box(camera, shell, 0, .050, 0, .151, .100, .065, .010);
  box(camera, m.black, 0, .026, .033, .122, .005, .003, .001);
  cylinder(camera, m.black, -.015, .063, .041, .027, .022).rotation.x = Math.PI / 2;
  cylinder(camera, m.blueShade, -.015, .063, .054, .018, .005).rotation.x = Math.PI / 2;
  box(camera, m.enamel, .047, .080, .034, .031, .019, .005, .004);
  cylinder(camera, m.black, .055, .101, 0, .010, .005);
  box(camera, m.black, -.020, .058, -.033, .082, .054, .004, .005);
  box(camera, m.blueShade, -.020, .058, -.0355, .072, .044, .002, .003);
  cylinder(camera, m.black, .048, .061, -.035, .008, .006).rotation.x = Math.PI / 2;
  const homePosition = camera.position.clone(), homeRotation = camera.quaternion.clone();
  const shadowCasters = camera.children.filter(part => part.castShadow);

  const pad = group(desk, -.172, 0, .046, .16);
  box(pad, m.black, 0, .010, 0, .327, .020, .252, .010);
  const drawing = screen(pad, .302, .229, 0, .021, 0, true, [600, 454], invalidate);
  cylinder(pad, m.steel, -.179, .005, 0, .004, .143).rotation.x = Math.PI / 2;

  const humidifier = group(desk, -.228, 0, -.259);
  const ceramic = m.material("#d2c5aa", .48);
  cylinder(humidifier, ceramic, 0, .046, 0, .060, .092, .86);
  const indicator = new THREE.MeshBasicMaterial({ color: "#756e62" });
  cylinder(humidifier, indicator, 0, .013, 0, .059, .006);
  cylinder(humidifier, m.black, 0, .091, 0, .011, .004);
  const light = new THREE.PointLight("#ffc284", 0, .73, 2);
  light.position.set(0, .108, .041);
  humidifier.add(light);
  const mist = vapor(humidifier, 0, .093, 0, .215, .044, invalidate);
  return {
    targets: {
      camera: target(desk, .369, .061, .190, .086, .068, .055),
      drawing: target(desk, -.172, .025, .046, .176, .029, .147),
      humidifier: target(desk, -.228, .053, -.259, .065, .063, .065)
    },
    photoTargets, photos, drawing,
    holdCamera(on) {
      if (on) {
        cameraGrip.add(camera);
        camera.position.set(0, 0, 0);
        camera.rotation.set(-.08, Math.PI, .12, "YXZ");
      } else {
        desk.add(camera);
        camera.position.copy(homePosition);
        camera.quaternion.copy(homeRotation);
      }
      for (const part of shadowCasters) part.castShadow = !on;
      invalidate(true);
    },
    humidifier(on) {
      indicator.color.set(on ? "#ffd192" : "#756e62");
      light.intensity = on ? .20 : 0;
      mist.show(on);
    },
    update: mist.update
  };
}

const themes = [null, musicDesk, studyDesk, creativeDesk];
export function buildDeskTheme(desk, materials, position, invalidate, cameraGrip) {
  return themes[position](desk, materials, invalidate, cameraGrip);
}
