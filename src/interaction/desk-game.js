const directions = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0]
};
const size = 15;
const at = ([x, y], [otherX, otherY]) => x === otherX && y === otherY;

export function createDeskGame(screen, setStatus, random = Math.random) {
  const ctx = screen.context, cell = screen.canvas.width / size;
  let snake, food, direction, queued, score, phase, deadline;
  function paint() {
    ctx.fillStyle = "#192832";
    ctx.fillRect(0, 0, cell * size, cell * size);
    ctx.fillStyle = "#253843";
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
    }
    snake.forEach(([x, y], index) => {
      ctx.fillStyle = index === 0 ? "#b7e8ba" : "#74ad97";
      ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    });
    if (food) {
      ctx.fillStyle = "#edb784";
      ctx.beginPath();
      ctx.arc((food[0] + .5) * cell, (food[1] + .5) * cell, cell * .32, 0, Math.PI * 2);
      ctx.fill();
    }
    screen.touch();
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const point = [x, y];
        if (!snake.some(section => at(section, point))) free.push(point);
      }
    }
    return free[Math.floor(random() * free.length)];
  }
  function reset() {
    snake = [[6, 7], [5, 7], [4, 7]];
    direction = [1, 0];
    queued = null;
    score = 0;
    phase = "ready";
    deadline = null;
    food = [10, 7];
    paint();
    setStatus("分数 0 · 按方向键开始");
  }
  reset();
  return {
    reset,
    pause() {
      if (phase !== "running") return;
      phase = "ready";
      deadline = null;
      setStatus(`分数 ${score} · 按方向键继续`);
    },
    key(code, now) {
      const next = directions[code];
      if (!next) return false;
      if (phase === "ended") return true;
      if (!queued && !at(next, direction) && !at(next, [-direction[0], -direction[1]])) queued = next;
      if (phase === "ready") {
        phase = "running";
        deadline = now + 140;
        setStatus(`分数 ${score}`);
      }
      return true;
    },
    update(now) {
      if (phase !== "running" || now < deadline) return;
      deadline = now + Math.max(75, 140 - score * 4);
      direction = queued ?? direction;
      queued = null;
      const next = [snake[0][0] + direction[0], snake[0][1] + direction[1]];
      const eating = at(next, food);
      const body = eating ? snake : snake.slice(0, -1);
      if (next.some(axis => axis < 0 || axis >= size) || body.some(section => at(section, next))) {
        phase = "ended";
        setStatus(`结束 · 得分 ${score}`);
        return;
      }
      snake = [next, ...body];
      if (eating) {
        score++;
        food = placeFood();
        if (!food) phase = "ended";
        setStatus(food ? `分数 ${score}` : `通关 · 得分 ${score}`);
      }
      paint();
    }
  };
}
