
import { CONFIG } from "./config.js";
import { drawFighter } from "./render.js";

export function computeGrade(winnerStats, roundsWon, hpLeft) {
  const score =
    winnerStats.damageDealt +
    winnerStats.maxCombo * 10 +
    roundsWon * 20 +
    (winnerStats.supersUsed || 0) * 15 +
    Math.round(hpLeft);
  const grade = score >= 280 ? "S" : score >= 220 ? "A" : score >= 150 ? "B" : "C";
  return { grade, score };
}

export function updateResults(input) {
  if (input.enterPressed()) return "rematch";
  if (input.keyPressed("KeyC")) return "change";
  return null;
}

const ROWS = [
  { label: "DAMAGE DEALT", get: (s) => s.damageDealt },
  { label: "MAX COMBO", get: (s) => `x${s.maxCombo}` },
  { label: "HITS LANDED", get: (s) => s.hitsLanded },
  { label: "BLOCKS", get: (s) => s.blocks },
  { label: "PARRIES", get: (s) => s.parries },
  { label: "COUNTERS", get: (s) => s.counters },
  { label: "SUPERS USED", get: (s) => s.supersUsed || 0 },
  { label: "ROUNDS WON", get: (s, r, side) => (side === "p1" ? r.p1Wins : r.p2Wins) },
];

const GRADE_COLORS = { S: "#ffd23f", A: "#7dff5e", B: "#38e1ff", C: "#c8c8d8" };

export function drawResults(ctx, p1, p2, p1Stats, p2Stats, rounds, gradeInfo) {
  const { width } = CONFIG;
  const winnerIsP1 = rounds.winner === "p1";
  const wName = winnerIsP1 ? p1.name : p2.name;

  ctx.fillStyle = "rgba(5,5,12,0.45)";
  ctx.fillRect(0, 0, width, CONFIG.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 72px sans-serif";
  ctx.shadowColor = "#ff2e63";
  ctx.shadowBlur = 26;
  ctx.fillText(`${wName} WINS!`, width / 2, 96);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(
    `GRADE ${gradeInfo.grade}  ·  SCORE ${gradeInfo.score}  ·  ${rounds.p1Wins} — ${rounds.p2Wins}  ·  BEST OF 3`,
    width / 2,
    132,
  );

  const tx = 440;
  const tw = 400;
  const ty = 168;
  const rowH = 40;
  ctx.fillStyle = "rgba(10,10,20,0.86)";
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, 44 + ROWS.length * rowH + 14, 12);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#c8c8d8";
  ctx.fillText("MATCH STATS", tx + 20, ty + 30);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ff5a2e";
  ctx.fillText(winnerIsP1 ? `${p1.name} ★` : p1.name, tx + tw - 104, ty + 30);
  ctx.fillStyle = "#38e1ff";
  ctx.fillText(!winnerIsP1 ? `${p2.name} ★` : p2.name, tx + tw - 20, ty + 30);

  ctx.font = "17px sans-serif";
  ROWS.forEach((row, i) => {
    const y = ty + 44 + 30 + i * rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(tx + 8, y - 24, tw - 16, rowH);
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#d8d8e8";
    ctx.fillText(row.label, tx + 20, y);
    ctx.textAlign = "right";
    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(row.get(p1Stats, rounds, "p1")), tx + tw - 104, y);
    ctx.fillText(String(row.get(p2Stats, rounds, "p2")), tx + tw - 20, y);
    ctx.font = "17px sans-serif";
  });

  const winner = winnerIsP1 ? p1 : p2;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(1075, 544, 62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const wx = winner.x, wf = winner.facing;
  winner.x = 1075;
  winner.facing = -1;
  drawFighter(ctx, winner, 0.6, { scale: 0.75, feetY: 540, noShadow: true, noLabel: true, pose: "taunt" });
  winner.x = wx;
  winner.facing = wf;

  const gx = 330;
  const gy = 300;
  ctx.save();
  ctx.fillStyle = "rgba(10,10,20,0.86)";
  ctx.beginPath();
  ctx.arc(gx, gy, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GRADE_COLORS[gradeInfo.grade];
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = GRADE_COLORS[gradeInfo.grade];
  ctx.font = "bold 96px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = GRADE_COLORS[gradeInfo.grade];
  ctx.shadowBlur = 24;
  ctx.fillText(gradeInfo.grade, gx, gy + 4);
  ctx.restore();
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "center";
  const by = 596;
  ctx.font = "bold 26px sans-serif";
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.roundRect(width / 2 - 330, by, 300, 54, 10);
  ctx.fill();
  ctx.fillStyle = "#1a1a08";
  ctx.fillText("REMATCH — ENTER", width / 2 - 180, by + 36);
  ctx.fillStyle = "rgba(10,10,20,0.86)";
  ctx.beginPath();
  ctx.roundRect(width / 2 + 30, by, 300, 54, 10);
  ctx.fill();
  ctx.strokeStyle = "#38e1ff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillText("CHANGE FIGHTER — C", width / 2 + 180, by + 36);
}
