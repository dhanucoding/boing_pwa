// Living Critter parts catalog, physics, and storybook vector renderer

const CRITTER_PARTS = {
  shapes: ["blob", "kitty", "bear", "cloud", "star", "dino", "heart"],
  colors: [
    { id: "pink", hex: "#ff7eb6", shade: "#e04f8c", light: "#ffc2dd" },
    { id: "coral", hex: "#ff785a", shade: "#d94d32", light: "#ffc0b0" },
    { id: "lemon", hex: "#ffd43b", shade: "#e0a500", light: "#fff0a6" },
    { id: "mint", hex: "#5ce07f", shade: "#2db353", light: "#b8f7c9" },
    { id: "sky", hex: "#4db8ff", shade: "#1f84cc", light: "#b8e2ff" },
    { id: "grape", hex: "#b280ff", shade: "#7c46d4", light: "#e0ccff" },
    { id: "peach", hex: "#ffad66", shade: "#db7a29", light: "#ffdcb8" },
    { id: "aqua", hex: "#38d9c0", shade: "#16a38d", light: "#a8f5e9" },
    { id: "cream", hex: "#fff4de", shade: "#d9be94", light: "#ffffff" },
    { id: "rainbow", hex: "rainbow", shade: "#9c4dcc", light: "#ffffff" },
  ],
  patterns: ["belly", "spots", "stripes", "none"],
  eyes: ["googly", "sparkle", "cyclops", "alien3", "happy", "sleepy", "glasses"],
  mouths: ["grin", "cat", "tongue", "fang", "sing", "tiny"],
  hats: ["none", "crown", "party", "sprout", "bunny", "unicorn", "wizard", "bowtie"],
};

function getColorInfo(colorId) {
  return CRITTER_PARTS.colors.find((c) => c.id === colorId) || CRITTER_PARTS.colors[0];
}

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeRandomSpec() {
  return {
    id: "c_" + Math.random().toString(36).slice(2, 9),
    shape: randomFrom(CRITTER_PARTS.shapes),
    color: randomFrom(CRITTER_PARTS.colors).id,
    pattern: randomFrom(CRITTER_PARTS.patterns),
    eyes: randomFrom(CRITTER_PARTS.eyes),
    mouth: randomFrom(CRITTER_PARTS.mouths),
    hat: randomFrom(CRITTER_PARTS.hats),
    wings: Math.random() < 0.32,
  };
}

function makeStarterSpecs() {
  return [
    {
      id: "starter_pip",
      shape: "kitty",
      color: "pink",
      pattern: "belly",
      eyes: "sparkle",
      mouth: "cat",
      hat: "sprout",
      wings: false,
    },
    {
      id: "starter_boing",
      shape: "blob",
      color: "sky",
      pattern: "spots",
      eyes: "googly",
      mouth: "grin",
      hat: "party",
      wings: false,
    },
    {
      id: "starter_sunny",
      shape: "star",
      color: "lemon",
      pattern: "none",
      eyes: "happy",
      mouth: "tongue",
      hat: "crown",
      wings: true,
    },
  ];
}

function traceBodyPath(ctx, shape, r) {
  ctx.beginPath();
  if (shape === "kitty") {
    // Round head with soft pointy cat ears
    ctx.moveTo(-r * 0.72, -r * 0.38);
    ctx.quadraticCurveTo(-r * 0.96, -r * 1.18, -r * 0.28, -r * 0.88);
    ctx.quadraticCurveTo(0, -r * 0.96, r * 0.28, -r * 0.88);
    ctx.quadraticCurveTo(r * 0.96, -r * 1.18, r * 0.72, -r * 0.38);
    ctx.bezierCurveTo(r * 1.12, r * 0.08, r * 1.05, r * 0.95, 0, r * 0.95);
    ctx.bezierCurveTo(-r * 1.05, r * 0.95, -r * 1.12, r * 0.08, -r * 0.72, -r * 0.38);
    ctx.closePath();
  } else if (shape === "bear") {
    // Round bear ears blended into squishy body
    ctx.arc(0, r * 0.04, r * 0.92, 0, Math.PI * 2);
  } else if (shape === "cloud") {
    const puffs = [
      [0, -r * 0.34, r * 0.56],
      [-r * 0.56, -r * 0.14, r * 0.44],
      [r * 0.56, -r * 0.14, r * 0.44],
      [-r * 0.58, r * 0.36, r * 0.46],
      [r * 0.58, r * 0.36, r * 0.46],
      [0, r * 0.46, r * 0.52],
    ];
    puffs.forEach(([px, py, pr]) => {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    });
  } else if (shape === "star") {
    const points = 5;
    const outer = r * 1.06;
    const inner = r * 0.66;
    for (let i = 0; i < points * 2; i++) {
      const ang = (i * Math.PI) / points - Math.PI / 2;
      const rad = i % 2 === 0 ? outer : inner;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const prevAng = ((i - 1) * Math.PI) / points - Math.PI / 2;
        const midAng = (prevAng + ang) / 2;
        const prevRad = (i - 1) % 2 === 0 ? outer : inner;
        const cpx = Math.cos(midAng) * ((rad + prevRad) * 0.56);
        const cpy = Math.sin(midAng) * ((rad + prevRad) * 0.56);
        ctx.quadraticCurveTo(cpx, cpy, x, y);
      }
    }
    ctx.closePath();
  } else if (shape === "dino") {
    // Cute chubby egg-dino silhouette
    ctx.moveTo(0, -r * 0.96);
    ctx.bezierCurveTo(r * 0.72, -r * 0.94, r * 1.06, -r * 0.05, r * 0.94, r * 0.6);
    ctx.bezierCurveTo(r * 0.82, r * 1.02, -r * 0.82, r * 1.02, -r * 0.94, r * 0.6);
    ctx.bezierCurveTo(-r * 1.06, -r * 0.05, -r * 0.72, -r * 0.94, 0, -r * 0.96);
    ctx.closePath();
  } else if (shape === "heart") {
    ctx.moveTo(0, r * 0.94);
    ctx.bezierCurveTo(-r * 1.32, r * 0.28, -r * 1.15, -r * 0.92, -r * 0.42, -r * 0.84);
    ctx.bezierCurveTo(-r * 0.14, -r * 0.8, 0, -r * 0.56, 0, -r * 0.5);
    ctx.bezierCurveTo(0, -r * 0.56, r * 0.14, -r * 0.8, r * 0.42, -r * 0.84);
    ctx.bezierCurveTo(r * 1.15, -r * 0.92, r * 1.32, r * 0.28, 0, r * 0.94);
    ctx.closePath();
  } else {
    // Squishy pudding blob
    ctx.moveTo(0, -r * 0.88);
    ctx.bezierCurveTo(r * 0.82, -r * 0.88, r * 1.08, -r * 0.18, r * 1.0, r * 0.48);
    ctx.bezierCurveTo(r * 0.92, r * 0.96, -r * 0.92, r * 0.96, -r * 1.0, r * 0.48);
    ctx.bezierCurveTo(-r * 1.08, -r * 0.18, -r * 0.82, -r * 0.88, 0, -r * 0.88);
    ctx.closePath();
  }
}

function getBodyFill(ctx, colorInfo, r, time = 0) {
  if (colorInfo.id === "rainbow") {
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    const shift = (time * 80) % 360;
    grad.addColorStop(0, `hsl(${(shift) % 360}, 92%, 72%)`);
    grad.addColorStop(0.35, `hsl(${(shift + 90) % 360}, 92%, 72%)`);
    grad.addColorStop(0.7, `hsl(${(shift + 190) % 360}, 92%, 72%)`);
    grad.addColorStop(1, `hsl(${(shift + 280) % 360}, 92%, 72%)`);
    return grad;
  }
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.42, r * 0.1, 0, 0, r * 1.25);
  grad.addColorStop(0, colorInfo.light);
  grad.addColorStop(0.58, colorInfo.hex);
  grad.addColorStop(1, colorInfo.shade);
  return grad;
}

// Draw a critter centered at (0,0) with radius `r`.
// opts: { time, lookX, lookY, blink, mouthOpen, sleeping, disco, armWave, happy }
function drawCritterVector(ctx, spec, r, opts = {}) {
  const time = opts.time || 0;
  const lookX = opts.lookX || 0;
  const lookY = opts.lookY || 0;
  const blink = !!opts.blink;
  const mouthOpen = opts.mouthOpen || 0;
  const sleeping = !!opts.sleeping;
  const armWave = opts.armWave || 0;
  const colorInfo = getColorInfo(spec.color);
  const strokeColor = "#422a40";
  const lw = Math.max(2.2, r * 0.08);

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // 1. Wings (behind body)
  if (spec.wings) {
    const flap = Math.sin(time * (opts.disco ? 14 : 6)) * 0.28;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.85, -r * 0.06);
      ctx.rotate(side * (-0.25 + flap));
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(side * r * 0.65, -r * 0.58, side * r * 0.92, r * 0.05, side * r * 0.36, r * 0.22);
      ctx.bezierCurveTo(side * r * 0.65, r * 0.36, side * r * 0.35, r * 0.6, 0, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // 2. Back shape extras (dino spikes, bear ears)
  if (spec.shape === "bear") {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = colorInfo.id === "rainbow" ? "#ff92c2" : colorInfo.hex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(side * r * 0.64, -r * 0.66, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffbfd6";
      ctx.beginPath();
      ctx.arc(side * r * 0.64, -r * 0.64, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (spec.shape === "dino") {
    const spikeColors = ["#ffd43b", "#ff7eb6", "#4dabf7"];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = spikeColors[i];
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      const ang = -1.15 - i * 0.34;
      const bx = Math.cos(ang) * r * 0.85;
      const by = Math.sin(ang) * r * 0.82;
      ctx.arc(bx, by, r * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Cute tapping feet
  const footBob = opts.disco ? Math.sin(time * 16) * r * 0.12 : 0;
  [-1, 1].forEach((side, i) => {
    ctx.fillStyle = colorInfo.id === "rainbow" ? "#ffd43b" : colorInfo.shade;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(
      side * r * 0.42,
      r * 0.9 + (i === 0 ? footBob : -footBob),
      r * 0.24,
      r * 0.15,
      side * 0.18,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
  });

  // 4. Little stubby waving arms
  [-1, 1].forEach((side, i) => {
    ctx.save();
    ctx.translate(side * r * 0.9, r * 0.14);
    const waveAng =
      side * (0.28 + Math.sin(time * 5 + i * Math.PI) * 0.18 + armWave * 0.55);
    ctx.rotate(waveAng);
    ctx.fillStyle = colorInfo.id === "rainbow" ? "#62ec79" : colorInfo.hex;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.12, 0, r * 0.22, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // 5. Main body fill & pattern (clipped)
  const bodyFill = getBodyFill(ctx, colorInfo, r, time);
  ctx.save();
  traceBodyPath(ctx, spec.shape, r);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.clip();

  // Patterns
  if (spec.pattern === "belly") {
    ctx.fillStyle = "rgba(255,255,255,0.52)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.54, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.pattern === "spots") {
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    [
      [-r * 0.58, -r * 0.36, r * 0.2],
      [r * 0.62, -r * 0.24, r * 0.16],
      [-r * 0.52, r * 0.48, r * 0.18],
      [r * 0.52, r * 0.54, r * 0.22],
      [r * 0.15, -r * 0.66, r * 0.13],
    ].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (spec.pattern === "stripes") {
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(-r * 1.2, i * r * 0.36 - r * 0.08, r * 2.4, r * 0.14);
    }
  }

  // Soft inner gloss highlight
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.45, r * 0.28, r * 0.15, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Inner kitty ears
  if (spec.shape === "kitty") {
    ctx.fillStyle = "rgba(255,190,215,0.75)";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.62, -r * 0.5);
      ctx.lineTo(side * r * 0.58, -r * 0.86);
      ctx.lineTo(side * r * 0.36, -r * 0.68);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();

  // Body outline (draw stroke cleanly for cloud too by stroking puffs slightly)
  traceBodyPath(ctx, spec.shape, r);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lw;
  if (spec.shape === "cloud") {
    // Stroke at double width then re-fill inside so overlapping puff borders vanish cleanly
    ctx.save();
    ctx.lineWidth = lw * 2;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = bodyFill;
    ctx.fill();
    // Redraw clean highlight + pattern inside cloud
    ctx.save();
    ctx.clip();
    if (spec.pattern === "belly") {
      ctx.fillStyle = "rgba(255,255,255,0.52)";
      ctx.beginPath();
      ctx.ellipse(0, r * 0.42, r * 0.5, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.pattern === "spots") {
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      [[-r * 0.5, -r * 0.18, r * 0.16], [r * 0.55, r * 0.25, r * 0.15], [0, -r * 0.55, r * 0.13]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.42, r * 0.24, r * 0.12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.stroke();
  }

  // 6. Rosy cheeks
  ctx.fillStyle = "rgba(255, 95, 145, 0.48)";
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.52, r * 0.12, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 7. Eyes!
  const eyeY = -r * 0.12;
  const drawSingleEye = (ex, ey, er, sparkle = false) => {
    if (sleeping || blink) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.arc(ex, ey + er * 0.1, er * 0.65, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const maxOff = er * 0.34;
    const px = ex + Math.max(-maxOff, Math.min(maxOff, lookX * maxOff));
    const py = ey + Math.max(-maxOff, Math.min(maxOff, lookY * maxOff));
    ctx.fillStyle = "#2b1d2e";
    ctx.beginPath();
    ctx.arc(px, py, er * (sparkle ? 0.62 : 0.46), 0, Math.PI * 2);
    ctx.fill();

    // Highlights
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - er * 0.2, py - er * 0.22, er * 0.22, 0, Math.PI * 2);
    ctx.fill();
    if (sparkle) {
      ctx.beginPath();
      ctx.arc(px + er * 0.18, py + er * 0.18, er * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  if (spec.eyes === "cyclops") {
    drawSingleEye(0, eyeY - r * 0.04, r * 0.34, true);
  } else if (spec.eyes === "alien3") {
    drawSingleEye(-r * 0.42, eyeY + r * 0.02, r * 0.18, false);
    drawSingleEye(0, eyeY - r * 0.18, r * 0.21, true);
    drawSingleEye(r * 0.42, eyeY + r * 0.02, r * 0.18, false);
  } else if (spec.eyes === "happy") {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw * 1.25;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.arc(side * r * 0.32, eyeY + r * 0.08, r * 0.18, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    });
  } else if (spec.eyes === "sleepy") {
    drawSingleEye(-r * 0.32, eyeY, r * 0.2, false);
    drawSingleEye(r * 0.32, eyeY, r * 0.2, false);
    if (!blink && !sleeping) {
      ctx.fillStyle = colorInfo.id === "rainbow" ? "#ff92c2" : colorInfo.hex;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw * 0.8;
      [-r * 0.32, r * 0.32].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY, r * 0.21, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }
  } else if (spec.eyes === "glasses") {
    drawSingleEye(-r * 0.32, eyeY, r * 0.19, false);
    drawSingleEye(r * 0.32, eyeY, r * 0.19, false);
    ctx.strokeStyle = "#3b2e58";
    ctx.lineWidth = lw * 1.3;
    ctx.beginPath();
    ctx.arc(-r * 0.32, eyeY, r * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.32, eyeY, r * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, eyeY);
    ctx.lineTo(r * 0.06, eyeY);
    ctx.stroke();
  } else if (spec.eyes === "sparkle") {
    drawSingleEye(-r * 0.32, eyeY, r * 0.24, true);
    drawSingleEye(r * 0.32, eyeY, r * 0.24, true);
  } else {
    // googly (one slightly bigger for goofy charm!)
    drawSingleEye(-r * 0.33, eyeY, r * 0.25, false);
    drawSingleEye(r * 0.32, eyeY + r * 0.03, r * 0.19, false);
  }

  // 8. Mouth!
  const my = r * 0.24;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lw * 1.05;
  if (mouthOpen > 0.18) {
    // Big happy open mouth when eating/giggling/singing
    const mw = r * (0.24 + mouthOpen * 0.12);
    const mh = r * (0.18 + mouthOpen * 0.24);
    ctx.fillStyle = "#5c1630";
    ctx.beginPath();
    ctx.ellipse(0, my + r * 0.06, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff6b9d";
    ctx.beginPath();
    ctx.ellipse(0, my + r * 0.06 + mh * 0.45, mw * 0.62, mh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.mouth === "cat") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, my);
    ctx.quadraticCurveTo(-r * 0.1, my + r * 0.16, 0, my + r * 0.02);
    ctx.quadraticCurveTo(r * 0.1, my + r * 0.16, r * 0.2, my);
    ctx.stroke();
  } else if (spec.mouth === "tongue") {
    ctx.fillStyle = "#ff6b9d";
    ctx.beginPath();
    ctx.arc(r * 0.04, my + r * 0.09, r * 0.14, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, my);
    ctx.quadraticCurveTo(0, my + r * 0.16, r * 0.24, my);
    ctx.stroke();
  } else if (spec.mouth === "fang") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, my);
    ctx.quadraticCurveTo(0, my + r * 0.22, r * 0.24, my);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, my + r * 0.05);
    ctx.lineTo(-r * 0.07, my + r * 0.2);
    ctx.lineTo(-r * 0.01, my + r * 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.mouth === "sing") {
    ctx.fillStyle = "#ff6b81";
    ctx.beginPath();
    ctx.ellipse(0, my + r * 0.08, r * 0.12, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (spec.mouth === "tiny") {
    ctx.beginPath();
    ctx.arc(0, my - r * 0.02, r * 0.12, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else {
    // Big goofy grin
    ctx.fillStyle = "#ff6b81";
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, my - r * 0.02);
    ctx.quadraticCurveTo(0, my + r * 0.34, r * 0.28, my - r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, my - r * 0.01);
    ctx.quadraticCurveTo(0, my + r * 0.08, r * 0.18, my - r * 0.01);
    ctx.closePath();
    ctx.fill();
  }

  // 9. Hats & Accessories!
  const hatY = -r * 0.82;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lw;
  if (spec.hat === "crown") {
    ctx.save();
    ctx.translate(0, hatY);
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, r * 0.12);
    ctx.lineTo(-r * 0.48, -r * 0.36);
    ctx.lineTo(-r * 0.16, -r * 0.12);
    ctx.lineTo(0, -r * 0.48);
    ctx.lineTo(r * 0.16, -r * 0.12);
    ctx.lineTo(r * 0.48, -r * 0.36);
    ctx.lineTo(r * 0.42, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff4d6d";
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (spec.hat === "party") {
    ctx.save();
    ctx.translate(0, hatY + r * 0.08);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#ff6b9d";
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, 0);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.arc(0, -r * 0.74, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (spec.hat === "sprout") {
    ctx.save();
    ctx.translate(0, hatY + r * 0.02);
    ctx.strokeStyle = "#2b8a3e";
    ctx.lineWidth = lw * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.08);
    ctx.quadraticCurveTo(0, -r * 0.34, -r * 0.08, -r * 0.42);
    ctx.stroke();
    ctx.fillStyle = "#69db7c";
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lw * 0.85;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.22, -r * 0.34, r * 0.24, r * 0.13, side * -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  } else if (spec.hat === "bunny") {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.36, hatY + r * 0.04);
      ctx.rotate(side * 0.18 + Math.sin(time * 4 + side) * 0.05);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.36, r * 0.2, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffb3d1";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.36, r * 0.1, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (spec.hat === "unicorn") {
    ctx.save();
    ctx.translate(0, hatY + r * 0.06);
    const hg = ctx.createLinearGradient(0, -r * 0.72, 0, 0);
    hg.addColorStop(0, "#ffd43b");
    hg.addColorStop(0.5, "#ff7eb6");
    hg.addColorStop(1, "#4dabf7");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, 0);
    ctx.lineTo(0, -r * 0.74);
    ctx.lineTo(r * 0.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little unicorn ears
    ctx.fillStyle = "#fff";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.36, -r * 0.06, r * 0.14, r * 0.22, side * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  } else if (spec.hat === "wizard") {
    ctx.save();
    ctx.translate(0, hatY + r * 0.1);
    ctx.fillStyle = "#6741d9";
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0);
    ctx.lineTo(r * 0.08, -r * 0.85);
    ctx.lineTo(r * 0.45, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.arc(r * 0.04, -r * 0.34, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (spec.hat === "bowtie") {
    ctx.save();
    ctx.translate(0, r * 0.62);
    ctx.fillStyle = "#ff4d6d";
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * r * 0.36, -r * 0.18);
      ctx.lineTo(side * r * 0.36, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// Live physics entity for the Playground World
class CritterEntity {
  constructor(spec, x, y, r = 52) {
    this.spec = { ...spec };
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 90;
    this.vy = -120;
    this.r = r;
    this.baseR = r;
    // Spring squash & stretch
    this.sx = 1;
    this.sy = 1;
    this.vsx = 0;
    this.vsy = 0;
    this.tilt = 0;
    this.vtilt = 0;
    // Personality & timers
    this.pitchMul = 0.8 + Math.random() * 0.65;
    this.hopTimer = 1 + Math.random() * 2.5;
    this.blinkTimer = 1.5 + Math.random() * 3.5;
    this.blinkLeft = 0;
    this.mouthOpen = 0;
    this.armWave = 0;
    this.dragging = false;
    this.lastTap = 0;
    this.sleeping = false;
    this.idleTime = 0;
    this.happyTimer = 0;
  }

  squash(sx = 1.32, sy = 0.72) {
    this.sx = sx;
    this.sy = sy;
    this.vsx = 0;
    this.vsy = 0;
  }

  bounce(power = 420) {
    this.vy = -power;
    this.squash(0.76, 1.32);
    this.armWave = 1.1;
    this.mouthOpen = 0.85;
    this.happyTimer = 0.9;
    this.sleeping = false;
    this.idleTime = 0;
  }

  update(dt, bounds, target, treats, bubbles, skyMode, disco, clouds) {
    const gravity = this.spec.wings ? 700 : 1080;

    // Spring-damper squash & stretch back to (1,1)
    const k = 180;
    const damp = 14;
    this.vsx += ((1 - this.sx) * k - this.vsx * damp) * dt;
    this.vsy += ((1 - this.sy) * k - this.vsy * damp) * dt;
    this.sx = Math.max(0.55, Math.min(1.55, this.sx + this.vsx * dt));
    this.sy = Math.max(0.55, Math.min(1.55, this.sy + this.vsy * dt));

    // Spring tilt
    const targetTilt = disco ? Math.sin(performance.now() * 0.009 + this.x * 0.02) * 0.22 : 0;
    this.vtilt += ((targetTilt - this.tilt) * 140 - this.vtilt * 12) * dt;
    this.tilt += this.vtilt * dt;

    // Timers
    this.mouthOpen = Math.max(0, this.mouthOpen - dt * 1.4);
    this.armWave = Math.max(0, this.armWave - dt * 1.5);
    this.happyTimer = Math.max(0, this.happyTimer - dt);

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkLeft = 0.14;
      this.blinkTimer = 2.2 + Math.random() * 4;
    }
    if (this.blinkLeft > 0) this.blinkLeft -= dt;

    // Sleepy at night when idle
    if (skyMode === "night" && !disco && !this.dragging && treats.length === 0) {
      this.idleTime += dt;
      if (this.idleTime > 4) this.sleeping = true;
    } else {
      this.sleeping = false;
      this.idleTime = 0;
    }

    if (this.dragging) {
      this.mouthOpen = 0.6;
      this.armWave = 1.0;
      return;
    }

    // Gravity
    this.vy += gravity * dt;

    // Chase nearest treat!
    let nearestTreat = null;
    let minD = Infinity;
    for (const tr of treats) {
      const d = Math.hypot(tr.x - this.x, tr.y - this.y);
      if (d < minD) {
        minD = d;
        nearestTreat = tr;
      }
    }

    const onGround = this.y >= bounds.groundY - this.r - 4;
    if (nearestTreat && minD < 680) {
      const dir = nearestTreat.x > this.x ? 1 : -1;
      this.vx += dir * 480 * dt;
      this.mouthOpen = Math.max(this.mouthOpen, minD < this.r * 2.8 ? 0.9 : 0.4);
      if (onGround && nearestTreat.y < this.y - this.r * 0.6 && Math.abs(nearestTreat.x - this.x) < 180) {
        this.bounce(430 + Math.random() * 140);
      }
    } else if (disco && onGround) {
      this.hopTimer -= dt;
      if (this.hopTimer <= 0) {
        this.bounce(310 + Math.random() * 150);
        this.vx += (Math.random() - 0.5) * 180;
        this.hopTimer = 0.36 + Math.random() * 0.25;
      }
    } else if (!this.sleeping && onGround) {
      this.hopTimer -= dt;
      if (this.hopTimer <= 0) {
        this.bounce(220 + Math.random() * 180);
        // Gentle wandering toward middle
        const centerPull = (bounds.width * 0.5 - this.x) * 0.2;
        this.vx += centerPull + (Math.random() - 0.5) * 240;
        this.hopTimer = 2.0 + Math.random() * 3.0;
      }
    }

    // Air drag
    this.vx *= Math.pow(0.28, dt);
    this.vx = Math.max(-560, Math.min(560, this.vx));

    const prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Bounce off drawn rainbow trampoline clouds!
    if (this.vy > 40) {
      for (const cl of clouds) {
        if (Math.abs(this.x - cl.x) < cl.r + this.r * 0.45) {
          if (prevY + this.r * 0.65 <= cl.y && this.y + this.r * 0.9 >= cl.y - cl.r * 0.25) {
            this.y = cl.y - cl.r * 0.25 - this.r * 0.85;
            this.vy = -Math.max(540, Math.min(760, Math.abs(this.vy) * 1.15 + 220));
            this.squash(1.36, 0.66);
            this.armWave = 1.2;
            this.mouthOpen = 0.95;
            cl.bounce = 1;
            if (this.onCloudBounce) this.onCloudBounce(this, cl);
            break;
          }
        }
      }
    }

    // Walls
    if (this.x < bounds.left + this.r) {
      this.x = bounds.left + this.r;
      this.vx = Math.abs(this.vx) * 0.72 + 40;
      this.squash(0.78, 1.2);
    } else if (this.x > bounds.right - this.r) {
      this.x = bounds.right - this.r;
      this.vx = -Math.abs(this.vx) * 0.72 - 40;
      this.squash(0.78, 1.2);
    }

    // Ceiling
    if (this.y < bounds.top + this.r) {
      this.y = bounds.top + this.r;
      this.vy = Math.abs(this.vy) * 0.55;
    }

    // Ground
    if (this.y > bounds.groundY - this.r) {
      const impact = this.vy;
      this.y = bounds.groundY - this.r;
      if (impact > 220) {
        this.vy = -impact * 0.38;
        const sq = Math.min(0.45, impact / 1500);
        this.squash(1 + sq, 1 - sq * 0.85);
      } else {
        this.vy = 0;
      }
    }

    // Look target
    this.lookX = 0;
    this.lookY = 0;
    const lookObj = nearestTreat || target;
    if (lookObj) {
      const dx = lookObj.x - this.x;
      const dy = lookObj.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      this.lookX = dx / d;
      this.lookY = dy / d;
    }
  }

  draw(ctx, time, disco, groundY) {
    // Soft ground contact shadow
    const heightAboveGround = Math.max(0, groundY - (this.y + this.r));
    const shadowScale = Math.max(0.28, 1 - heightAboveGround / 480);
    ctx.save();
    ctx.fillStyle = "rgba(30, 80, 45, 0.2)";
    ctx.beginPath();
    ctx.ellipse(
      this.x,
      groundY + 4,
      this.r * 0.9 * shadowScale,
      this.r * 0.2 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y + this.r);
    ctx.rotate(this.tilt);
    ctx.scale(this.sx, this.sy);
    ctx.translate(0, -this.r);

    drawCritterVector(ctx, this.spec, this.r, {
      time,
      lookX: this.lookX,
      lookY: this.lookY,
      blink: this.blinkLeft > 0,
      mouthOpen: this.mouthOpen,
      sleeping: this.sleeping,
      disco,
      armWave: this.armWave,
    });
    ctx.restore();

    // Floating Zzz when sleeping
    if (this.sleeping) {
      ctx.save();
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.textAlign = "center";
      const zOff = (time * 28) % 36;
      ctx.globalAlpha = 1 - zOff / 36;
      ctx.fillText("Z", this.x + this.r * 0.72, this.y - this.r * 0.5 - zOff);
      ctx.fillText("z", this.x + this.r * 0.98, this.y - this.r * 0.25 - zOff * 0.75);
      ctx.restore();
    }
  }
}

window.CRITTER_PARTS = CRITTER_PARTS;
window.getColorInfo = getColorInfo;
window.makeRandomSpec = makeRandomSpec;
window.makeStarterSpecs = makeStarterSpecs;
window.drawCritterVector = drawCritterVector;
window.CritterEntity = CritterEntity;
