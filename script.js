/* =========================================================
   ClearBin demo logic
   - Login is client-side only (localStorage), for demo/SIH use.
   - Classification is SIMULATED: replace classifyImage() with a
     real API/model call when you're ready to go beyond the demo.
   ========================================================= */

function setSession(username) {
  localStorage.setItem("cb_session", username);
}
function getSession() {
  return localStorage.getItem("cb_session");
}
function clearSession() {
  localStorage.removeItem("cb_session");
}

/* ---------------- LOGIN PAGE ----------------
   Demo mode: ANY username + password combo logs in successfully.
   This is intentional for an SIH demo — swap in real auth
   (API call, Firebase, etc.) when you're ready to go further. */
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  const errorMsg = document.getElementById("errorMsg");

  // If already logged in, skip straight to dashboard
  if (getSession()) window.location.href = "dashboard.html";

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!username || !password) {
      errorMsg.textContent = "Enter any username and password to continue.";
      return;
    }
    setSession(username);
    window.location.href = "dashboard.html";
  });
}

/* ---------------- DASHBOARD PAGE ---------------- */
const dashBody = document.querySelector(".dash-body");
if (dashBody) {
  // Guard: bounce back to login if no session
  const session = getSession();
  if (!session) {
    window.location.href = "index.html";
  } else {
    document.getElementById("userGreeting").textContent = `Hi, ${session}`;
  }

  document.getElementById("logoutBtn").addEventListener("click", () => {
    clearSession();
    window.location.href = "index.html";
  });

  /* --- Category data: label + disposal advice --- */
  const CATEGORIES = {
    wet: {
      label: "Wet waste",
      advice: "Compostable organic waste. Put it in the green bin; keep it separate from packaging so it can be composted."
    },
    dry: {
      label: "Dry waste",
      advice: "Recyclable material like paper, plastic, or metal. Rinse if needed and place in the blue recyclables bin."
    },
    hazard: {
      label: "Hazardous",
      advice: "Batteries, chemicals, or sharp items. Do not mix with regular waste — take it to a hazardous-waste collection point."
    },
    ewaste: {
      label: "E-waste",
      advice: "Electronics or cables. Drop it at a certified e-waste collection center rather than the household bin."
    }
  };

  let scannedCount = Number(localStorage.getItem("cb_scanned") || 0);
  let categoryCounts = JSON.parse(localStorage.getItem("cb_counts") || "{}");
  let historyItems = JSON.parse(localStorage.getItem("cb_history") || "[]");

  const statScanned = document.getElementById("statScanned");
  const statDiverted = document.getElementById("statDiverted");
  const statTop = document.getElementById("statTop");
  const historyList = document.getElementById("historyList");

  function renderStats() {
    statScanned.textContent = scannedCount;
    const nonHazardCount = Object.entries(categoryCounts)
      .filter(([k]) => k !== "hazard")
      .reduce((sum, [, v]) => sum + v, 0);
    const diverted = scannedCount ? Math.round((nonHazardCount / scannedCount) * 100) : 0;
    statDiverted.textContent = `${diverted}%`;

    const top = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
    statTop.textContent = top ? CATEGORIES[top[0]].label : "—";
  }

  function renderHistory() {
    if (!historyItems.length) {
      historyList.innerHTML = `<li class="empty-row">Nothing scanned yet — try the upload panel.</li>`;
      return;
    }
    historyList.innerHTML = historyItems
      .slice(-6)
      .reverse()
      .map(h => `<li><span>${h.label}</span><span class="mono">${h.confidence}%</span></li>`)
      .join("");
  }

  renderStats();
  renderHistory();

  /* --- Bin-tab filter (visual filter for the history log) --- */
  const binTabs = document.getElementById("binTabs");
  binTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".bin-tab");
    if (!btn) return;
    binTabs.querySelectorAll(".bin-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const cat = btn.dataset.cat;
    const filtered = cat === "all" ? historyItems : historyItems.filter(h => h.cat === cat);
    if (!filtered.length) {
      historyList.innerHTML = `<li class="empty-row">No scans in this category yet.</li>`;
    } else {
      historyList.innerHTML = filtered
        .slice(-6)
        .reverse()
        .map(h => `<li><span>${h.label}</span><span class="mono">${h.confidence}%</span></li>`)
        .join("");
    }
  });

  /* --- Upload + preview --- */
  const dropzone = document.getElementById("dropzone");
  const imageInput = document.getElementById("imageInput");
  const preview = document.getElementById("preview");
  const classifyBtn = document.getElementById("classifyBtn");
  const timelineSteps = document.querySelectorAll(".tl-step");

  let currentFile = null;

  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    if (!file) return;
    currentFile = file;
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    classifyBtn.disabled = false;
    resetTimeline();
    markStepDone(1);
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.style.borderColor = "var(--forest-light)";
  });
  dropzone.addEventListener("dragleave", () => {
    dropzone.style.borderColor = "";
  });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.style.borderColor = "";
    const file = e.dataTransfer.files[0];
    if (file) {
      imageInput.files = e.dataTransfer.files;
      imageInput.dispatchEvent(new Event("change"));
    }
  });

  function resetTimeline() {
    timelineSteps.forEach(s => s.classList.remove("done"));
  }
  function markStepDone(n) {
    document.querySelector(`.tl-step[data-step="${n}"]`)?.classList.add("done");
  }

  /* --- Simulated classification ---
     Replace this function with a real fetch() call to your model/API.
     Example:
       const res = await fetch('/api/classify', { method:'POST', body: formData });
       const data = await res.json(); // { category, confidence }
  */
  function classifyImage() {
    const cats = Object.keys(CATEGORIES);
    const cat = cats[Math.floor(Math.random() * cats.length)];
    const confidence = Math.floor(70 + Math.random() * 28); // 70-98%
    return { cat, confidence };
  }

  const resultCard = document.getElementById("resultCard");
  const resultCategory = document.getElementById("resultCategory");
  const confidenceFill = document.getElementById("confidenceFill");
  const confidenceLabel = document.getElementById("confidenceLabel");
  const resultAdvice = document.getElementById("resultAdvice");

  classifyBtn.addEventListener("click", () => {
    if (!currentFile) return;
    classifyBtn.disabled = true;
    classifyBtn.textContent = "Scanning...";

    markStepDone(2);

    setTimeout(() => {
      markStepDone(3);
      const { cat, confidence } = classifyImage();
      const info = CATEGORIES[cat];

      setTimeout(() => {
        markStepDone(4);

        resultCard.hidden = false;
        resultCategory.textContent = info.label;
        confidenceFill.style.width = confidence + "%";
        confidenceLabel.textContent = `Confidence: ${confidence}%`;
        resultAdvice.textContent = info.advice;

        // update stats + history
        scannedCount += 1;
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
        historyItems.push({ cat, label: info.label, confidence });
        localStorage.setItem("cb_scanned", scannedCount);
        localStorage.setItem("cb_counts", JSON.stringify(categoryCounts));
        localStorage.setItem("cb_history", JSON.stringify(historyItems));
        renderStats();
        renderHistory();

        classifyBtn.disabled = false;
        classifyBtn.textContent = "Classify item";
      }, 600);
    }, 700);
  });
}