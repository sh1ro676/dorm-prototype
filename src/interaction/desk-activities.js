import { createDeskAudio } from "./desk-audio.js";
import { createDeskGame } from "./desk-game.js";

const focusLength = 25 * 60 * 1000;
const storageKey = "dorm-creative-desk-v1";
const photoStorageKey = "dorm-polaroid-photos-v1";
const musicModes = [null, "lofi", "rain"];
const musicLabels = ["唱机关", "播放 Lo-fi", "播放雨声"];

export function createFocusTimer() {
  let remaining = focusLength, deadline = null, ended = null, clock = false;
  return {
    toggle(at) {
      clock = false;
      if (deadline !== null && at < deadline) {
        remaining = deadline - at;
        deadline = null;
        return false;
      }
      if (!remaining || deadline !== null) remaining = focusLength;
      ended = null;
      deadline = at + remaining;
      return true;
    },
    switchDisplay() { clock = !clock; return clock; },
    reading(at, wallClock) {
      let completed = false;
      if (deadline !== null && at >= deadline) {
        ended = deadline;
        deadline = null;
        remaining = 0;
        clock = false;
        completed = true;
      }
      const seconds = Math.ceil((deadline === null ? remaining : deadline - at) / 1000);
      const minutes = clock ? wallClock.getHours() : Math.floor(seconds / 60);
      const rest = clock ? wallClock.getMinutes() : seconds % 60;
      return { digits: [minutes, rest].map(value => String(value).padStart(2, "0")).join(":"),
        label: clock ? "本地时间" : ended !== null ? "专注结束" : deadline !== null ? "专注中" : "番茄钟",
        flash: !clock && ended !== null && at - ended < 10000 && Math.floor((at - ended) / 400) % 2 === 0,
        completed };
    }
  };
}

function writeClock(screen, { digits, label, flash }) {
  const { context: ctx, canvas } = screen;
  ctx.fillStyle = flash ? "#863c43" : "#182728";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ink = flash ? "#fff3d2" : "#c3e8b5";
  const segments = [[8, 4, 35, 7], [43, 10, 7, 35], [43, 52, 7, 35], [8, 85, 35, 7],
    [3, 52, 7, 35], [3, 10, 7, 35], [8, 45, 35, 7]];
  const numeric = ["012345", "12", "01346", "01236", "1256", "02356", "023456", "012", "0123456", "012356"];
  let x = 43;
  for (const digit of digits) {
    if (digit === ":") {
      ctx.fillStyle = ink;
      ctx.fillRect(x + 5, 73, 8, 8);
      ctx.fillRect(x + 5, 105, 8, 8);
      x += 28;
      continue;
    }
    segments.forEach(([dx, dy, w, h], index) => {
      ctx.fillStyle = numeric[Number(digit)].includes(index) ? ink : "#839c7925";
      ctx.fillRect(x + dx, 37 + dy, w, h);
    });
    x += 69;
  }
  ctx.fillStyle = ink;
  ctx.font = "21px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, canvas.width / 2, 165);
  screen.touch();
}

function readJournal() {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? {}; } catch { return {}; }
}

function journalDrawing(surface, panel, get) {
  const { context: display, canvas: screen } = surface;
  const canvas = get("desk-drawing-canvas"), ctx = canvas.getContext("2d");
  const note = get("desk-note"), status = get("desk-save-status");
  const saved = readJournal();
  note.value = typeof saved.note === "string" ? saved.note.slice(0, note.maxLength) : "";
  let picture = typeof saved.picture === "string" && saved.picture.startsWith("data:image/png;") ? saved.picture : "";
  let ink = "#345e73", drawing = null, changed = false;
  function paint() {
    display.fillStyle = "#eee7d6";
    display.fillRect(0, 0, screen.width, screen.height);
    display.fillStyle = "#fbf7ed";
    display.fillRect(14, 14, 572, 298);
    display.drawImage(canvas, 14, 14, 572, 298);
    display.font = "19px sans-serif";
    display.fillStyle = "#3c4e56";
    const lines = [""];
    for (const char of note.value) {
      const index = lines.length - 1;
      if (char === "\n") lines.push("");
      else if (display.measureText(lines[index] + char).width > 554) lines.push(char);
      else lines[index] += char;
    }
    lines.slice(0, 5).forEach((line, i) => display.fillText(line, 23, 338 + 22 * i));
    surface.touch();
  }
  function save(includePicture) {
    try {
      if (includePicture) picture = canvas.toDataURL("image/png");
      localStorage.setItem(storageKey, JSON.stringify({ note: note.value, picture }));
      status.textContent = "已保存到此浏览器";
    } catch { status.textContent = "此浏览器当前无法保存"; }
  }
  if (picture) {
    const image = new Image();
    image.onload = () => { if (!changed) { ctx.drawImage(image, 0, 0, canvas.width, canvas.height); paint(); } };
    image.src = picture;
  }
  const point = event => {
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) * canvas.width / rect.width, (event.clientY - rect.top) * canvas.height / rect.height];
  };
  function stroke(from, to) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    paint();
  }
  canvas.addEventListener("pointerdown", event => {
    if (drawing || event.button !== 0) return;
    const [x, y] = point(event);
    changed = true;
    drawing = { pointer: event.pointerId, point: [x, y] };
    canvas.setPointerCapture(event.pointerId);
    stroke([x, y], [x + .01, y]);
  });
  canvas.addEventListener("pointermove", event => {
    if (drawing?.pointer !== event.pointerId) return;
    const to = point(event);
    stroke(drawing.point, to);
    drawing.point = to;
  });
  const finish = event => {
    if (!drawing || (event && drawing.pointer !== event.pointerId)) return;
    drawing = null;
    save(true);
  };
  canvas.addEventListener("pointerup", finish);
  canvas.addEventListener("pointercancel", finish);
  panel.addEventListener("close", () => finish());
  note.addEventListener("input", () => { paint(); save(false); });
  const brushes = [...get("desk-brushes").querySelectorAll("button[data-ink]")];
  for (const brush of brushes) brush.addEventListener("click", () => {
    ink = brush.dataset.ink;
    for (const option of brushes) option.setAttribute("aria-pressed", String(option === brush));
  });
  get("desk-clear-drawing").addEventListener("click", () => {
    changed = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paint();
    save(true);
  });
  paint();
}

function photoBoard(surface, records) {
  const { context: ctx, canvas } = surface;
  ctx.fillStyle = "#a47d57";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#7d55352f";
  for (let i = 0; i < 380; i++) ctx.fillRect((i * 173) % 768, (i * 307) % 390, 3 + i % 5, 2);
  for (let i = 0; i < 6; i++) {
    const x = 30 + i % 3 * 245, y = 20 + Math.floor(i / 3) * 188;
    const record = records[i];
    if (!record?.image.complete || !record.image.naturalWidth) {
      ctx.strokeStyle = "#e3c5a786";
      ctx.strokeRect(x, y, 216, 159);
      continue;
    }
    ctx.fillStyle = "#fbf5e6";
    ctx.fillRect(x, y, 216, 159);
    ctx.drawImage(record.image, x + 9, y + 8, 198, 124);
    ctx.fillStyle = "#8a5948";
    ctx.beginPath();
    ctx.arc(x + 108, y + 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#625052";
    ctx.font = "14px monospace";
    ctx.fillText(record.date, x + 9, y + 151);
  }
  surface.touch();
}

function readPhotos() {
  try {
    const parsed = JSON.parse(localStorage.getItem(photoStorageKey));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item => typeof item?.url === "string" && item.url.startsWith("data:image/")).slice(0, 6);
  } catch { return []; }
}

function writePhotos(records) {
  try {
    localStorage.setItem(photoStorageKey, JSON.stringify(records.map(({ url, date }) => ({ url, date }))));
  } catch {
    // 隐私模式或存储空间不足时退回仅内存保存
  }
}

export function createDeskActivities(themes, { capturePhoto, message, onOpen, isHandsBusy }) {
  const get = id => document.getElementById(id);
  const dialog = get("desk-panel"), title = get("desk-panel-title");
  const sections = { game: get("desk-game"), journal: get("desk-journal"), photo: get("desk-photo") };
  let panel = null, selectedPhoto = 0, holdingCamera = false;
  const records = [];
  const timer = createFocusTimer(), audio = createDeskAudio();
  const { 1: music, 2: study, 3: creative } = themes;
  let playback = 0, fan = false, steam = false, humidifier = false, previousClock = "";

  get("desk-game-screen").append(music.game.canvas);
  music.game.canvas.setAttribute("aria-label", "贪吃蛇棋盘");
  const game = createDeskGame(music.game, value => { get("desk-game-score").textContent = value; });
  journalDrawing(creative.drawing, dialog, get);
  for (const saved of readPhotos()) {
    const image = new Image();
    const record = { image, url: saved.url, date: typeof saved.date === "string" ? saved.date : "" };
    records.push(record);
    image.onload = () => photoBoard(creative.photos, records);
    image.src = saved.url;
  }
  photoBoard(creative.photos, records);
  get("desk-game-restart").addEventListener("click", game.reset);
  for (const button of get("desk-game-controls").querySelectorAll("button")) {
    button.addEventListener("click", () => game.key(button.dataset.direction, performance.now()));
  }

  function open(section, label) {
    onOpen();
    panel = section;
    title.textContent = label;
    for (const [name, element] of Object.entries(sections)) element.hidden = section !== name;
    if (!dialog.open) dialog.showModal();
    get("desk-panel-close").focus();
  }
  const close = () => dialog.close();
  get("desk-panel-close").addEventListener("click", close);
  dialog.addEventListener("close", () => { panel = null; game.pause(); });

  const photoImage = get("desk-photo-image"), photoIndex = get("desk-photo-index");
  const previousPhoto = get("desk-photo-prev"), nextPhoto = get("desk-photo-next");
  function showPhoto(index) {
    if (!records[index]) return;
    selectedPhoto = index;
    photoImage.src = records[index].url;
    photoIndex.textContent = `${index + 1} / ${records.length}`;
    previousPhoto.disabled = index === 0;
    nextPhoto.disabled = index === records.length - 1;
    open("photo", "拍立得照片");
  }
  previousPhoto.addEventListener("click", () => showPhoto(selectedPhoto - 1));
  nextPhoto.addEventListener("click", () => showPhoto(selectedPhoto + 1));

  function toggleCamera() {
    if (!holdingCamera && isHandsBusy?.()) {
      message("手上还拿着洗衣物品，先放回阳台再拿相机");
      return;
    }
    holdingCamera = !holdingCamera;
    creative.holdCamera(holdingCamera);
    message(holdingCamera ? "已拿起相机 · 按 P 拍照，回 3 号桌按 1 放回" : "相机已放回桌上");
  }

  function shoot() {
    if (!holdingCamera) { message("先到 3 号桌拿起相机"); return; }
    let url;
    try { url = capturePhoto(); } catch { message("这次没有拍到画面，请再试一次"); return; }
    if (!url?.startsWith("data:image/")) { message("这次没有拍到画面，请再试一次"); return; }
    const image = new Image();
    const record = { image, url, date: new Date().toLocaleDateString() };
    records.unshift(record);
    if (records.length > creative.photoTargets.length) records.pop();
    writePhotos(records);
    image.onload = () => photoBoard(creative.photos, records);
    image.src = url;
    message("已贴到照片墙，点击相片可放大");
  }

  function toggleTimer() {
    audio.unlock();
    const running = timer.toggle(performance.now());
    message(running ? "番茄钟已开始或继续 · 点击钟面切换时钟" : "番茄钟已暂停");
  }
  function toggleDisplay() {
    message(timer.switchDisplay() ? "显示本地时间 · 按 1 控制番茄钟" : "显示番茄钟 · 按 1 启动或暂停");
  }
  function changePlayback() {
    playback = (playback + 1) % musicModes.length;
    music.playback(audio.play(musicModes[playback]));
    message(musicLabels[playback]);
  }

  const commands = {
    1: {
      "1": { label: "切换唱机", action: changePlayback, point: music.targets.music },
      "2": { label: "打开掌机", action: () => open("game", "掌机 · 贪吃蛇"), point: music.targets.game },
      L: { label: "开关小风扇", action: () => music.fan(fan = !fan), point: music.targets.fan }
    },
    2: {
      "1": { label: "启动或暂停番茄钟", action: toggleTimer },
      "2": { label: "翻一页参考书", action: () => study.book.turn(performance.now()), point: study.targets.book },
      E: { label: "切换番茄钟和时钟", action: toggleDisplay, point: study.targets.timer },
      brew: { label: "切换咖啡热气", action: () => study.brew(steam = !steam), point: study.targets.brew }
    },
    3: {
      "1": { action: toggleCamera },
      "2": { label: "打开画板和留言", action: () => open("journal", "画板和留言"), point: creative.targets.drawing },
      L: { label: "开关加湿器", action: () => creative.humidifier(humidifier = !humidifier), point: creative.targets.humidifier }
    }
  };
  const hints = { 1: "1 唱机 · 2 掌机 · L 风扇", 2: "1 番茄钟 · 2 翻书 · L 台灯" };
  const cameraTarget = creative.targets.camera;
  const cameraSpot = {
    ...cameraTarget,
    command: { id: "camera-pickup", key: "1", label: () => holdingCamera ? "放回相机" : "拿起相机", run: toggleCamera }
  };
  const standingSwitchTargets = [
    { ...music.targets.fan, command: { key: "L", label: "开关小风扇", run: commands[1].L.action } },
    { ...creative.targets.humidifier, command: { key: "L", label: "开关加湿器", run: commands[3].L.action } }
  ];
  const roomTargets = Object.fromEntries(Object.entries(commands).map(([chair, set]) => [chair,
    Object.entries(set).filter(([, command]) => command.point).map(([key, command]) => ({ ...command.point,
      command: { key: key === "brew" ? "E" : key, label: command.label, run: command.action } }))]));

  function update(now) {
    const reading = timer.reading(now, new Date());
    if (reading.completed) { audio.chime(); message("番茄钟结束"); }
    const clockKey = `${reading.digits}/${reading.label}/${reading.flash}`;
    if (previousClock !== clockKey) { previousClock = clockKey; writeClock(study.clock, reading); }
    if (panel === "game") game.update(now);
  }
  update(performance.now());

  return {
    get open() { return dialog.open; },
    get holdingCamera() { return holdingCamera; },
    close,
    shoot,
    panelKey(code) { return panel === "game" && game.key(code, performance.now()); },
    run(chair, key) {
      const command = commands[chair]?.[key];
      if (command) command.action();
      return Boolean(command);
    },
    toggleNearby(eye) {
      let best = null, distance = 1.35;
      for (const item of standingSwitchTargets) {
        const d = Math.hypot(eye.x - item.x, eye.z - item.z);
        if (d < distance) { distance = d; best = item; }
      }
      if (best) best.command.run();
      return Boolean(best);
    },
    targets(chair, eye) {
      const targets = roomTargets[chair] ?? [];
      if (chair === undefined) {
        const standing = [];
        if (Math.hypot(eye.x - cameraTarget.x, eye.z - cameraTarget.z) < 1.35) standing.push(cameraSpot);
        for (const item of standingSwitchTargets) {
          if (Math.hypot(eye.x - item.x, eye.z - item.z) < 1.35) standing.push(item);
        }
        return standing;
      }
      if (chair !== 3) return targets;
      return [...targets, cameraSpot, ...records.map((_, index) => ({ ...creative.photoTargets[index],
        command: { key: "E", label: "查看拍立得", run: () => showPhoto(index) } }))];
    },
    hint(chair) { return chair === 3 ? (holdingCamera ? "1 放回相机 · 2 画板 · L 加湿器" : "1 拿相机 · 2 画板 · L 加湿器") : hints[chair]; },
    update
  };
}
