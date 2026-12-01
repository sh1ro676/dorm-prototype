import * as THREE from "three";
import { box, cylinder, group, mesh, tube } from "../shared/parts.js";
import { canvasTexture } from "../shared/materials.js";

export const deskPosition = { screen: [.33, 1.073, -.218], book: [-.17, .795, .27] };

export function buildDeskInteraction(station, m) {
  const screenArt = canvasTexture(512, 288, (ctx, w, h) => {
    const background = ctx.createLinearGradient(0, h, w, 0);
    background.addColorStop(0, "#182c3f");
    background.addColorStop(1, "#426576");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8cb8b884";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(333, 139, 180 + i * 8, 44 + i * 7, -.68, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = "#18242f";
    ctx.fillRect(0, h - 21, w, 21);
    ctx.fillStyle = "#e8dfc6";
    ctx.fillRect(22, 22, 30, 34);
    ctx.fillStyle = "#eff3f2";
    ctx.font = "13px Microsoft YaHei";
    ctx.fillText("课程笔记", 10, 74);
  });
  const screen = group(station, ...deskPosition.screen);
  screen.rotation.x = -.075;
  box(screen, m.black, 0, 0, -.011, .556, .331, .033, .011);
  const display = new THREE.PlaneGeometry(.525, .300);
  const off = m.material("#141d22", .36);
  const on = new THREE.MeshBasicMaterial({ map: screenArt, toneMapped: false });
  const face = mesh(screen, display, off, 0, .005, .007, false);
  const screenGlow = new THREE.PointLight("#94d8ff", 0, .68, 2);
  screenGlow.position.set(.33, 1.047, -.176);
  station.add(screenGlow);
  box(screen, m.material("#9caeb1", .4), .235, -.155, .008, .008, .004, .003, .001);
  box(station, m.black, .33, .893, -.265, .036, .205, .036, .009);
  for (const direction of [-1, 1]) {
    tube(station, m.black, [[.33, .792, -.288], [.33 + .063 * direction, .791, -.199], [.33 + .123 * direction, .793, -.114]], .015, 10);
  }

  const notebook = group(station, ...deskPosition.book);
  notebook.rotation.y = .067;
  const cover = m.material("#506e80", .77);
  box(notebook, cover, .057, -.002, 0, .124, .008, .214, .004);
  box(notebook, m.softPaper, .057, .003, 0, .116, .010, .205, .004);
  const hingedCover = group(notebook, 0, .013, 0);
  box(hingedCover, cover, .061, .0045, 0, .126, .006, .214, .003);
  box(hingedCover, m.softPaper, .061, .001, 0, .117, .003, .204, .002);
  const pageMaterial = m.material("#ffffff", .92);
  let pageContext;
  pageMaterial.map = canvasTexture(256, 400, (ctx) => { pageContext = ctx; });
  const page = mesh(notebook, new THREE.PlaneGeometry(.111, .195), pageMaterial, .058, .0095, 0, false);
  page.rotation.x = -Math.PI / 2;
  const written = "元宇宙大作业\n宿舍场景与交互";
  let printed = -1;
  function paintPage(count) {
    if (count === printed) return;
    printed = count;
    pageContext.fillStyle = "#f4efe0";
    pageContext.fillRect(0, 0, 256, 400);
    pageContext.strokeStyle = "#8c9cac7a";
    pageContext.lineWidth = 1.5;
    for (let y = 58; y < 394; y += 40) {
      pageContext.beginPath();
      pageContext.moveTo(15, y);
      pageContext.lineTo(244, y);
      pageContext.stroke();
    }
    pageContext.fillStyle = "#253647";
    pageContext.font = "600 27px Microsoft YaHei";
    const lines = written.slice(0, count).split("\n");
    lines.forEach((line, i) => pageContext.fillText(line, 17, 50 + i * 42));
    pageMaterial.map.needsUpdate = true;
  }
  paintPage(0);
  const pen = cylinder(notebook, m.black, .154, .010, .039, .0045, .144);
  pen.rotation.set(Math.PI / 2, 0, .13);
  let liveTexture = null;
  return {
    update(state) {
      if (face.material !== (state.screenOn ? on : off)) face.material = state.screenOn ? on : off;
      screenGlow.intensity = state.screenOn ? .065 : 0;
      hingedCover.rotation.z = state.book * Math.PI * .994;
      paintPage(Math.floor(state.ink * written.length));
    },
    // 把 v86 输出的 512×288 画布换成显示器贴图，返回需要手动标脏的纹理。
    showLiveScreen(source) {
      if (liveTexture) liveTexture.dispose();
      liveTexture = new THREE.CanvasTexture(source);
      liveTexture.colorSpace = THREE.SRGBColorSpace;
      liveTexture.minFilter = THREE.LinearFilter;
      liveTexture.magFilter = THREE.LinearFilter;
      liveTexture.generateMipmaps = false;
      on.map = liveTexture;
      on.needsUpdate = true;
      return liveTexture;
    },
    clearLiveScreen() {
      if (!liveTexture) return;
      liveTexture.dispose();
      liveTexture = null;
      on.map = screenArt;
      on.needsUpdate = true;
    }
  };
}
