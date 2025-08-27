const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const toggleButton = document.getElementById("toggle");
const smoothEl = document.getElementById("smooth");
const gainEl = document.getElementById("gain");
const stats = document.getElementById("stats");

let audioCtx;
let analyser;
let source;
let stream;
let running = false;
let timeData;
let freqData;

async function startMic() {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = Number(smoothEl.value);
  source = audioCtx.createMediaStreamSource(stream);
  source.connect(analyser);
  timeData = new Uint8Array(analyser.fftSize);
  freqData = new Uint8Array(analyser.frequencyBinCount);
}

function stopMic() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
  analyser = null;
  source = null;
}

async function toggle() {
  if (!running) {
    try {
      await startMic();
      running = true;
      toggleButton.textContent = "Stop Mic";
    } catch {
      stats.textContent = "Microphone permission denied or unavailable.";
    }
  } else {
    running = false;
    stopMic();
    toggleButton.textContent = "Start Mic";
    stats.textContent = "RMS: 0.000 | Peak: 0.000";
  }
}

toggleButton.addEventListener("click", toggle);

smoothEl.addEventListener("input", () => {
  if (analyser) analyser.smoothingTimeConstant = Number(smoothEl.value);
});

function draw() {
  ctx.fillStyle = "rgba(4, 9, 20, 0.16)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (running && analyser) {
    analyser.getByteTimeDomainData(timeData);
    analyser.getByteFrequencyData(freqData);

    const gain = Number(gainEl.value);
    let sumSq = 0;
    let peak = 0;

    for (let i = 0; i < timeData.length; i += 1) {
      const v = ((timeData[i] - 128) / 128) * gain;
      sumSq += v * v;
      peak = Math.max(peak, Math.abs(v));
    }

    const rms = Math.sqrt(sumSq / timeData.length);
    stats.textContent = `RMS: ${rms.toFixed(3)} | Peak: ${peak.toFixed(3)}`;

    const meterWidth = canvas.width * 0.22;
    const meterHeight = canvas.height * 0.75;
    const mx = 70;
    const my = canvas.height * 0.12;

    ctx.strokeStyle = "#4d7db6";
    ctx.strokeRect(mx, my, meterWidth, meterHeight);

    const level = Math.min(1, rms * 2.8);
    const fillHeight = meterHeight * level;
    const grad = ctx.createLinearGradient(0, my + meterHeight, 0, my);
    grad.addColorStop(0, "#1ce08d");
    grad.addColorStop(0.7, "#f4d03f");
    grad.addColorStop(1, "#ff5f56");
    ctx.fillStyle = grad;
    ctx.fillRect(mx, my + meterHeight - fillHeight, meterWidth, fillHeight);

    const startX = canvas.width * 0.36;
    const bandW = (canvas.width * 0.6) / freqData.length;

    for (let i = 0; i < freqData.length; i += 3) {
      const val = (freqData[i] / 255) * gain;
      const h = Math.min(canvas.height * 0.72, val * canvas.height * 0.55);
      ctx.fillStyle = `hsla(${180 + i * 0.25}, 88%, 62%, 0.65)`;
      ctx.fillRect(startX + i * bandW, canvas.height - h - 40, bandW * 2.4, h);
    }
  }

  requestAnimationFrame(draw);
}

ctx.fillStyle = "#040914";
ctx.fillRect(0, 0, canvas.width, canvas.height);
requestAnimationFrame(draw);
