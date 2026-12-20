(() => {
  const character = document.querySelector('.yumi');
  const image = character.querySelector('img');
  const canvas = character.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) return;

  // Coordinates follow the original 1200 × 960 illustration, including its perspective.
  const eyes = [
    {
      outline: new Path2D('M 530 450 C 464 446 485 292 545 268 C 622 237 592 450 530 450 Z'),
      x: 540, y: 359, radius: 17, rest: -10, tilt: -10
    },
    {
      outline: new Path2D('M 616 463 C 548 455 599 275 660 277 C 732 278 706 466 616 463 Z'),
      x: 644, y: 371, radius: 25, rest: -26, tilt: -14
    }
  ];
  const target = {x: 0, y: 0, active: false};
  const gaze = {x: 0, y: 0, active: 0};

  function drawEye(eye, blink) {
    const {x, y, tilt} = eye;
    ctx.save();
    if (blink > 0) {
      ctx.strokeStyle = '#0731bd';
      ctx.lineWidth = 8 * blink;
      ctx.stroke(eye.outline);
    }
    ctx.clip(eye.outline);
    const white = ctx.createRadialGradient(x - 18, y - 38, 6, x, y, 99);
    white.addColorStop(0, '#fffaf6');
    white.addColorStop(.73, '#ede4e5');
    white.addColorStop(1, '#b9afbd');
    ctx.fillStyle = white;
    ctx.fillRect(x - 80, y - 100, 160, 200);

    const down = 50 * (1 - gaze.active) + gaze.y * 41;
    const side = eye.rest * (1 - gaze.active) + gaze.x * eye.radius - gaze.y * 10;
    ctx.save();
    ctx.translate(x + side, y + down);
    ctx.rotate(.16);
    const pupil = ctx.createLinearGradient(0, -43, 0, 43);
    pupil.addColorStop(0, '#211916');
    pupil.addColorStop(.65, '#080709');
    pupil.addColorStop(1, '#11173a');
    ctx.fillStyle = pupil;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 43, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.ellipse(-10, -20, 6, 12, .38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (blink > 0) {
      // The upper and lower lids meet on a curved seam.
      const upper = y + 5 - (1 - blink) * 130;
      const lower = y + 5 + (1 - blink) * 115;
      const lids = new Path2D();
      for (const [edge, end] of [[upper, y-105], [lower, y+105]]) {
        lids.moveTo(x-80, edge + tilt);
        lids.quadraticCurveTo(x, edge + 30, x+80, edge - tilt);
        lids.lineTo(x+80, end);
        lids.lineTo(x-80, end);
        lids.closePath();
      }
      ctx.save();
      ctx.clip(lids);
      ctx.drawImage(image, 571, 130, 140, 129, x-80, y-105, 160, 210);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(x-80, upper + tilt);
      ctx.quadraticCurveTo(x, upper + 30, x+80, upper - tilt);
      ctx.strokeStyle = '#071860';
      ctx.lineWidth = 8;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Each strip bends between fixed edges. The lid and the key rows stay in place.
  function pressKey({ x, radius, top, pad, edge, slope, travel }, depth) {
    for (let offset = -radius; offset <= radius; offset++) {
      const column = x + offset;
      const weight = (1 + Math.cos(Math.PI * offset / radius)) / 2;
      const shift = depth * travel * weight;
      const bottom = Math.round(edge + slope * offset);
      const joint = Math.round(pad + slope * offset);
      const sourceJoint = joint - shift;
      // Integer destination boundaries avoid hairline gaps between strips.
      ctx.drawImage(image, column, top, 1, sourceJoint - top,
        column, top, 1, joint - top);
      ctx.drawImage(image, column, sourceJoint, 1, bottom - sourceJoint,
        column, joint, 1, bottom - joint);
    }
  }

  const left = { x: 362, radius: 90, top: 476, pad: 537, edge: 591, slope: .15, travel: 10 };
  const index = { x: 593, radius: 65, top: 602, pad: 775, edge: 794, slope: .17, travel: 9 };
  const middle = { x: 542, radius: 43, top: 630, pad: 762, edge: 780, slope: .17, travel: 8 };
  const strokes = [
    [0, left], [182, index], [430, middle], [580, left], [745, index],
    [1120, middle], [1290, left], [1480, index],
    [2350, left], [2520, middle], [2710, index], [2890, left], [3120, index]
  ];

  function type(time) {
    const phase = time % 4600;
    let active = false;
    for (const [start, finger] of strokes) {
      const age = phase - start;
      if (age < 0 || age >= 245) continue;
      // Raise the pad, tap quickly, then ease the pressure off the key.
      let depth;
      if (age < 95) depth = -.5 + .5 * Math.cos(Math.PI * age / 95);
      else if (age < 165) depth = -.35 - .65 * Math.cos(Math.PI * (age - 95) / 70);
      else depth = .15 + .15 * Math.cos(Math.PI * (age - 165) / 80);
      pressKey(finger, depth);
      active = true;
    }
    return active;
  }

  let visible = false;
  let frame;
  let previous = 0;
  let nextBlink = 1700;
  let elapsed = 0;
  let lastBlink = -1;
  let typing = false;
  function animate(now) {
    frame = requestAnimationFrame(animate);
    const delta = now - previous;
    if (delta < 15) return;
    previous = now;
    elapsed += Math.min(delta, 60);
    const progress = (elapsed - nextBlink) / 220;
    const blink = progress < 0 || progress > 1 ? 0 : Math.min(1, Math.sin(progress * Math.PI) * 1.18);
    if (progress > 1) nextBlink = elapsed + 2600 + Math.random() * 2700;

    let moved = false;
    for (const key of Object.keys(gaze)) {
      const diff = Number(target[key]) - gaze[key];
      if (Math.abs(diff) < .001) continue;
      gaze[key] += diff * (1 - Math.exp(-delta / 75));
      moved = true;
    }
    if (moved || lastBlink !== blink) {
      ctx.clearRect(470, 245, 250, 225);
      if (blink || gaze.active > .001) {
        for (const eye of eyes) drawEye(eye, blink);
      }
      lastBlink = blink;
    }

    if (typing) ctx.clearRect(270, 475, 390, 335);
    typing = type(elapsed);
  }

  function rest() {
    target.x = target.y = 0;
    target.active = false;
  }
  function updatePlayback() {
    cancelAnimationFrame(frame);
    rest();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    typing = false;
    lastBlink = -1;
    if (visible && !motion.matches && !document.hidden && image.naturalWidth) {
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  document.addEventListener('pointermove', event => {
    if (!visible || motion.matches || event.pointerType !== 'mouse') return;
    const rect = character.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width * .493;
    const dy = event.clientY - rect.top - rect.height * .38;
    const distance = Math.hypot(dx, dy, rect.width * .19);
    target.x = dx / distance;
    target.y = dy / distance;
    target.active = true;
  });
  document.documentElement.addEventListener('pointerleave', rest);
  window.addEventListener('blur', rest);
  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener('change', updatePlayback);
  image.addEventListener('load', updatePlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(character);
})();
