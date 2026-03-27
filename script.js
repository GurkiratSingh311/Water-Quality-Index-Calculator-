const weights = { ph: 0.3, do: 0.4, bod: 0.3 };

const sampleRows = [
  { location: 'Canal A', ph: 7.2, do: 8.1, bod: 1.9 },
  { location: 'River Bend', ph: 6.8, do: 6.4, bod: 3.8 },
  { location: 'Reservoir 3', ph: 7.5, do: 7.2, bod: 2.5 },
  { location: 'Industrial Drain', ph: 5.9, do: 3.3, bod: 8.7 }
];

const form = document.getElementById('wqiForm');
const sampleBtn = document.getElementById('sampleBtn');
const resetBtn = document.getElementById('resetBtn');
const downloadBtn = document.getElementById('downloadBtn');
const sampleTableBody = document.getElementById('sampleTableBody');
const heroMeter = document.getElementById('heroMeter');
const heroScore = document.getElementById('heroScore');
const heroStatus = document.getElementById('heroStatus');

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function scorePH(ph) {
  const distance = Math.abs(ph - 7);
  return clamp(100 - distance * 25, 0, 100);
}

function scoreDO(doValue) {
  return clamp((doValue / 8) * 100, 0, 100);
}

function scoreBOD(bod) {
  return clamp(100 - ((bod - 1) / 9) * 100, 0, 100);
}

function classifyWQI(score) {
  if (score >= 90) return { label: 'Excellent', note: 'Water quality is excellent and highly suitable for most uses.' };
  if (score >= 75) return { label: 'Good', note: 'Water quality is good and acceptable for general use.' };
  if (score >= 60) return { label: 'Fair', note: 'Water quality is fair but may need monitoring or treatment.' };
  if (score >= 40) return { label: 'Poor', note: 'Water quality is poor and not ideal without treatment.' };
  return { label: 'Unsuitable', note: 'Water quality is unsuitable and needs serious attention.' };
}

function calculateWQI(ph, doValue, bod) {
  const phScore = scorePH(ph);
  const doScore = scoreDO(doValue);
  const bodScore = scoreBOD(bod);

  const wqi = round(
    phScore * weights.ph +
    doScore * weights.do +
    bodScore * weights.bod
  );

  return { phScore: round(phScore), doScore: round(doScore), bodScore: round(bodScore), wqi, ...classifyWQI(wqi) };
}

function resultColor(score) {
  if (score >= 90) return '#86efac';
  if (score >= 75) return '#49c7d8';
  if (score >= 60) return '#facc15';
  if (score >= 40) return '#fb923c';
  return '#fb7185';
}

function updateRing(score) {
  const ring = document.getElementById('scoreRing');
  const degrees = (score / 100) * 360;
  const color = resultColor(score);
  ring.style.background = `conic-gradient(${color} ${degrees}deg, rgba(255,255,255,0.08) ${degrees}deg)`;
}

function updateUI(result) {
  document.getElementById('scoreValue').textContent = Math.round(result.wqi);
  document.getElementById('qualityLabel').textContent = `${result.label} Quality`;
  document.getElementById('qualityMessage').textContent = result.note;
  document.getElementById('phScore').textContent = result.phScore;
  document.getElementById('doScore').textContent = result.doScore;
  document.getElementById('bodScore').textContent = result.bodScore;
  updateRing(result.wqi);
  drawChart(result);
}

function drawChart(result) {
  const canvas = document.getElementById('barChart');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const cssWidth = Math.max(320, Math.floor(rect.width || 900));
  const cssHeight = 340;
  canvas.width = cssWidth * dpr;
  canvas.height = cssHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const labels = ['pH Score', 'DO Score', 'BOD Score', 'WQI'];
  const values = [result.phScore, result.doScore, result.bodScore, result.wqi];
  const colors = ['#49c7d8', '#7dd3fc', '#86efac', resultColor(result.wqi)];

  const padding = { top: 24, right: 20, bottom: 60, left: 46 };
  const chartWidth = cssWidth - padding.left - padding.right;
  const chartHeight = cssHeight - padding.top - padding.bottom;
  const barWidth = Math.min(120, chartWidth / labels.length - 18);
  const gap = (chartWidth - barWidth * labels.length) / (labels.length + 1);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '12px Inter, sans-serif';

  for (let i = 0; i <= 5; i++) {
    const y = padding.top + (chartHeight / 5) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(cssWidth - padding.right, y);
    ctx.stroke();
    const value = 100 - i * 20;
    ctx.fillText(String(value), 12, y + 4);
  }

  values.forEach((value, index) => {
    const x = padding.left + gap + index * (barWidth + gap);
    const height = (value / 100) * chartHeight;
    const y = padding.top + chartHeight - height;

    const grad = ctx.createLinearGradient(0, y, 0, y + height);
    grad.addColorStop(0, colors[index]);
    grad.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = grad;
    drawRoundRect(ctx, x, y, barWidth, height, 18, true, false);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(value), x + barWidth / 2, y - 10);

    ctx.fillStyle = 'rgba(255,255,255,0.74)';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(labels[index], x + barWidth / 2, cssHeight - 18);
  });

  ctx.textAlign = 'start';
}

function drawRoundRect(ctx, x, y, width, height, radius, fill, stroke) {
  if (width < 2 * radius) radius = width / 2;
  if (height < 2 * radius) radius = height / 2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function renderSampleTable() {
  sampleTableBody.innerHTML = '';
  sampleRows.forEach((row) => {
    const result = calculateWQI(row.ph, row.do, row.bod);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.location}</td>
      <td>${row.ph}</td>
      <td>${row.do}</td>
      <td>${row.bod}</td>
      <td>${result.wqi}</td>
      <td>${result.label}</td>
    `;
    sampleTableBody.appendChild(tr);
  });
}

function updateHeroPreview() {
  const result = calculateWQI(7.3, 7.8, 2.1);
  heroScore.textContent = Math.round(result.wqi);
  heroStatus.textContent = `${result.label} Quality`;
  heroMeter.style.height = `${result.wqi}%`;
  heroMeter.style.background = `linear-gradient(180deg, #86efac, ${resultColor(result.wqi)})`;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const ph = parseFloat(document.getElementById('ph').value);
  const doValue = parseFloat(document.getElementById('do').value);
  const bod = parseFloat(document.getElementById('bod').value);
  const result = calculateWQI(ph, doValue, bod);
  updateUI(result);
});

sampleBtn.addEventListener('click', () => {
  document.getElementById('sampleName').value = 'Sample River Point';
  document.getElementById('ph').value = 7.4;
  document.getElementById('do').value = 7.6;
  document.getElementById('bod').value = 2.3;
  const result = calculateWQI(7.4, 7.6, 2.3);
  updateUI(result);
});

resetBtn.addEventListener('click', () => {
  form.reset();
  document.getElementById('ph').value = 7.0;
  document.getElementById('do').value = 8.0;
  document.getElementById('bod').value = 2.0;
  document.getElementById('sampleName').value = '';
  document.getElementById('scoreValue').textContent = '0';
  document.getElementById('qualityLabel').textContent = 'Awaiting Input';
  document.getElementById('qualityMessage').textContent = 'Enter values and calculate the water quality index.';
  document.getElementById('phScore').textContent = '0';
  document.getElementById('doScore').textContent = '0';
  document.getElementById('bodScore').textContent = '0';
  updateRing(0);
  drawChart({ phScore: 0, doScore: 0, bodScore: 0, wqi: 0 });
});

window.addEventListener('resize', () => {
  const current = Number(document.getElementById('scoreValue').textContent) || 0;
  drawChart({
    phScore: Number(document.getElementById('phScore').textContent) || 0,
    doScore: Number(document.getElementById('doScore').textContent) || 0,
    bodScore: Number(document.getElementById('bodScore').textContent) || 0,
    wqi: current,
  });
});

downloadBtn.addEventListener('click', () => {
  const name = document.getElementById('sampleName').value.trim() || 'Unnamed Sample';
  const ph = document.getElementById('ph').value;
  const doValue = document.getElementById('do').value;
  const bod = document.getElementById('bod').value;
  const score = document.getElementById('scoreValue').textContent;
  const quality = document.getElementById('qualityLabel').textContent;
  const note = document.getElementById('qualityMessage').textContent;

  const report = `Water Quality Index Report\n\nSample Name: ${name}\npH: ${ph}\nDO (mg/L): ${doValue}\nBOD (mg/L): ${bod}\nWQI Score: ${score}\nCategory: ${quality}\nRemarks: ${note}\n\nGenerated from the Water Quality Index Calculator website.`;
  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wqi-report.txt';
  a.click();
  URL.revokeObjectURL(url);
});

renderSampleTable();
updateHeroPreview();
updateRing(0);
drawChart({ phScore: 0, doScore: 0, bodScore: 0, wqi: 0 });
