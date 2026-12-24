(() => {
  const STORAGE_KEY_RESULTS = "toeic_part7_results_v1";
  const STORAGE_KEY_SYNC_URL = "toeic_part7_apps_script_url";
  const TOTAL = window.APP_CONFIG.TOTAL_QUESTIONS;
  const SHEET_NAME = window.APP_CONFIG.SHEET_NAME || "650_Mini test Part 7 Đơn_ 29Qs";
  const EF = window.ToeicExamFeatures;
  const TIMER_KEY = "part7_main";

  let studentName = "";
  let selectedAnswers = {};
  let isSubmitted = false;
  let adminUnlocked = false;
  // Held strictly in private closure memory after server verification; never stored in frontend config or Web Storage
  let adminPasscode = "";
  let cachedResults = [];

  // DOM elements
  const nameModal = document.getElementById("nameModal");
  const nameForm = document.getElementById("nameForm");
  const studentNameInput = document.getElementById("studentNameInput");
  const nameError = document.getElementById("nameError");
  const modalAdminBtn = document.getElementById("modalAdminBtn");
  const studentBadge = document.getElementById("studentBadge");
  const studentNameDisplay = document.getElementById("studentNameDisplay");

  const tabTestBtn = document.getElementById("tabTestBtn");
  const tabAdminBtn = document.getElementById("tabAdminBtn");
  const testTab = document.getElementById("testTab");
  const adminTab = document.getElementById("adminTab");

  const passagesContainer = document.getElementById("passagesContainer");
  const questionNavPills = document.getElementById("questionNavPills");
  const answeredCountEl = document.getElementById("answeredCount");
  const answeredCountBottomEl = document.getElementById("answeredCountBottom");
  const progressFill = document.getElementById("progressFill");
  const cloudStatusBadge = document.getElementById("cloudStatusBadge");

  const submitTestBtn = document.getElementById("submitTestBtn");
  const submitBar = document.getElementById("submitBar");
  const resultBanner = document.getElementById("resultBanner");
  const finalScoreEl = document.getElementById("finalScore");
  const finalTotalEl = document.getElementById("finalTotal");
  const finalPercentEl = document.getElementById("finalPercent");
  const resultStudentNameEl = document.getElementById("resultStudentName");
  const saveStatusTextEl = document.getElementById("saveStatusText");
  const retakeBtn = document.getElementById("retakeBtn");

  // Admin DOM
  const adminLockCard = document.getElementById("adminLockCard");
  const adminDashboard = document.getElementById("adminDashboard");
  const adminPasscodeForm = document.getElementById("adminPasscodeForm");
  const adminPasscodeInput = document.getElementById("adminPasscodeInput");
  const passcodeError = document.getElementById("passcodeError");
  const lockAdminBtn = document.getElementById("lockAdminBtn");
  const refreshResultsBtn = document.getElementById("refreshResultsBtn");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const clearLocalBtn = document.getElementById("clearLocalBtn");
  const adminSearchInput = document.getElementById("adminSearchInput");
  const resultsTableBody = document.getElementById("resultsTableBody");
  const statTotalCount = document.getElementById("statTotalCount");
  const statAvgScore = document.getElementById("statAvgScore");
  const statMaxScore = document.getElementById("statMaxScore");
  const appsScriptUrlInput = document.getElementById("appsScriptUrlInput");
  const saveSyncUrlBtn = document.getElementById("saveSyncUrlBtn");
  const syncSaveMsg = document.getElementById("syncSaveMsg");

  function getAppsScriptUrl() {
    return localStorage.getItem(STORAGE_KEY_SYNC_URL) || window.APP_CONFIG.APPS_SCRIPT_URL || "";
  }

  function buildSheetSyncUrl(baseUrl) {
    if (!baseUrl) return "";
    const sep = baseUrl.includes("?") ? "&" : "?";
    return `${baseUrl}${sep}sheet=${encodeURIComponent(SHEET_NAME)}`;
  }

  function getLocalResults() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_RESULTS) || "[]");
    } catch {
      return [];
    }
  }

  function saveLocalResult(entry) {
    const existing = getLocalResults();
    existing.unshift(entry);
    localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(existing));
  }

  function markLocalEntrySynced(id) {
    const list = getLocalResults();
    let changed = false;
    list.forEach((item) => {
      if (item.id === id) {
        item.source = "Cloud";
        changed = true;
      }
    });
    if (changed) localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(list));
  }

  function sanitizeCsvCell(val) {
    let s = String(val ?? "").replace(/"/g, '""');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s}"`;
  }

  // Tab switching
  function switchTab(tab) {
    const isTest = tab === "test";
    tabTestBtn.classList.toggle("active", isTest);
    tabAdminBtn.classList.toggle("active", !isTest);
    testTab.classList.toggle("hidden", !isTest);
    adminTab.classList.toggle("hidden", isTest);

    if (!isTest) {
      nameModal.classList.add("hidden");
      if (adminUnlocked) {
        loadAdminResults();
      }
    } else if (!studentName && !isSubmitted) {
      nameModal.classList.remove("hidden");
    }
  }

  tabTestBtn.addEventListener("click", () => switchTab("test"));
  tabAdminBtn.addEventListener("click", () => switchTab("admin"));
  if (modalAdminBtn) modalAdminBtn.addEventListener("click", () => switchTab("admin"));

  // Name Modal
  nameForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = studentNameInput.value.trim();
    if (val.length < 2) {
      nameError.classList.remove("hidden");
      return;
    }
    nameError.classList.add("hidden");
    studentName = val;
    if (EF) EF.ensureStudent(val);
    studentNameDisplay.textContent = studentName;
    studentBadge.classList.remove("hidden");
    nameModal.classList.add("hidden");
    refreshStartGate();
  });

  function refreshStartGate() {
    if (!EF) return;
    EF.syncStartGate({
      isActiveOrDone: isSubmitted || EF.isStarted(TIMER_KEY),
      badge: "TOEIC PART 7 • MINI TEST",
      title: "Sẵn sàng làm bài Reading Part 7",
      subtitle: "Bài gồm 29 câu hỏi (Câu 147–175). Nhấn Bắt đầu làm bài để mở đề và bắt đầu tính thời gian làm bài.",
      chips: [`Học viên: ${studentName || "Chưa nhập"}`, "29 câu hỏi (147–175)"],
      buttonText: "▶ Bắt đầu làm bài",
      onStart: () => {
        EF.startTimer(TIMER_KEY);
        refreshStartGate();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  // Render Test
  function renderTest() {
    passagesContainer.innerHTML = "";
    questionNavPills.innerHTML = "";

    window.TEST_PASSAGES.forEach((group) => {
      const card = document.createElement("article");
      card.className = "passage-card";

      const header = document.createElement("div");
      header.className = "passage-header";
      header.innerHTML = `
        <span class="passage-title">${escapeHtml(group.title)}</span>
        <span class="passage-type">${escapeHtml(group.type)}</span>
      `;
      card.appendChild(header);

      const grid = document.createElement("div");
      grid.className = "passage-grid";

      const passageBody = document.createElement("div");
      passageBody.className = "passage-body";
      passageBody.textContent = group.passage;
      grid.appendChild(passageBody);

      const questionsList = document.createElement("div");
      questionsList.className = "questions-list";

      group.questions.forEach((q) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "q-pill";
        pill.id = `pill-${q.number}`;
        pill.textContent = q.number;
        pill.addEventListener("click", () => {
          document.getElementById(`question-${q.number}`).scrollIntoView({ behavior: "smooth", block: "center" });
        });
        questionNavPills.appendChild(pill);

        const qItem = document.createElement("div");
        qItem.className = "question-item";
        qItem.id = `question-${q.number}`;

        const promptEl = document.createElement("div");
        promptEl.className = "question-prompt";
        promptEl.textContent = `${q.number}. ${q.prompt.replace(/^Question \d+:\s*/i, "")}`;
        qItem.appendChild(promptEl);

        const optionsList = document.createElement("div");
        optionsList.className = "options-list";

        ["A", "B", "C", "D"].forEach((letter) => {
          const optLabel = document.createElement("label");
          optLabel.className = "option-label";
          optLabel.id = `opt-${q.number}-${letter}`;

          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = `q_${q.number}`;
          radio.value = letter;
          radio.addEventListener("change", () => {
            if (isSubmitted) return;
            selectedAnswers[q.number] = letter;
            updateProgress();
          });

          const textSpan = document.createElement("span");
          textSpan.textContent = `(${letter}) ${q.options[letter]}`;

          optLabel.appendChild(radio);
          optLabel.appendChild(textSpan);
          optionsList.appendChild(optLabel);
        });

        const feedbackEl = document.createElement("div");
        feedbackEl.className = "question-feedback hidden";
        feedbackEl.id = `feedback-${q.number}`;

        qItem.appendChild(optionsList);
        qItem.appendChild(feedbackEl);
        questionsList.appendChild(qItem);
      });

      grid.appendChild(questionsList);
      card.appendChild(grid);
      passagesContainer.appendChild(card);
    });

    updateProgress();
    refreshStartGate();
  }

  function updateProgress() {
    const count = Object.keys(selectedAnswers).length;
    answeredCountEl.textContent = count;
    answeredCountBottomEl.textContent = count;
    progressFill.style.width = `${Math.round((count / TOTAL) * 100)}%`;

    for (let num = 147; num <= 175; num++) {
      const pill = document.getElementById(`pill-${num}`);
      if (pill && !isSubmitted) {
        pill.classList.toggle("answered", Boolean(selectedAnswers[num]));
      }
    }
  }

  function applyGradingUI(chosenMap) {
    const mode = EF && EF.getGradingMode ? EF.getGradingMode("default") : "show_answers";
    for (let num = 147; num <= 175; num++) {
      const correct = window.ANSWER_KEY[num];
      const chosen = chosenMap[num] || null;
      const isRight = chosen === correct;

      document.querySelectorAll(`input[name="q_${num}"]`).forEach((inp) => {
        inp.disabled = true;
      });
      ["A", "B", "C", "D"].forEach((letter) => {
        const opt = document.getElementById(`opt-${num}-${letter}`);
        if (opt) {
          opt.classList.add("locked");
          opt.classList.remove("correct-answer", "wrong-selected", "chosen-correct", "chosen-wrong");
        }
      });

      const qCard = document.getElementById(`question-${num}`);
      const pill = document.getElementById(`pill-${num}`);
      const feedback = document.getElementById(`feedback-${num}`);

      if (qCard) qCard.classList.remove("is-correct", "is-wrong");
      if (pill) pill.classList.remove("answered", "correct", "wrong");

      if (mode === "score_only") {
        if (pill) pill.classList.toggle("answered", Boolean(chosen));
        if (feedback) {
          feedback.textContent = "";
          feedback.classList.add("hidden");
        }
        continue;
      }

      if (qCard) qCard.classList.add(isRight ? "is-correct" : "is-wrong");
      if (pill) pill.classList.add(isRight ? "correct" : "wrong");

      if (mode === "right_wrong_only") {
        if (chosen) {
          const chosenOpt = document.getElementById(`opt-${num}-${chosen}`);
          if (chosenOpt) chosenOpt.classList.add(isRight ? "chosen-correct" : "chosen-wrong");
        }
        if (feedback) {
          feedback.classList.remove("hidden");
          feedback.textContent = isRight
            ? `✓ Đúng — Bạn chọn (${chosen})`
            : chosen
              ? `✗ Sai — Bạn chọn (${chosen})`
              : "✗ Sai — Chưa chọn đáp án";
        }
      } else {
        const correctOpt = document.getElementById(`opt-${num}-${correct}`);
        if (correctOpt) correctOpt.classList.add("correct-answer");
        if (!isRight && chosen) {
          const chosenOpt = document.getElementById(`opt-${num}-${chosen}`);
          if (chosenOpt) chosenOpt.classList.add("wrong-selected");
        }
        if (feedback) {
          feedback.classList.remove("hidden");
          feedback.textContent = isRight
            ? `✓ Chính xác (${correct})`
            : chosen
              ? `✗ Bạn chọn (${chosen}) — Đáp án đúng: (${correct})`
              : `✗ Chưa chọn — Đáp án đúng: (${correct})`;
        }
      }
    }

    const noteEl = document.querySelector("#resultBanner .muted-note");
    if (noteEl) {
      noteEl.textContent =
        mode === "score_only"
          ? "Chế độ hiện tại chỉ hiển thị tổng điểm bài làm."
          : mode === "right_wrong_only"
            ? "Kéo xuống để xem câu Đúng/Sai (đáp án đúng đang được ẩn)."
            : "Kéo xuống để đối chiếu đáp án chi tiết: câu đúng tô xanh, câu sai tô đỏ kèm đáp án đúng.";
    }
  }

  // Submit & Grade
  submitTestBtn.addEventListener("click", async () => {
    if (!studentName) {
      nameModal.classList.remove("hidden");
      return;
    }
    if (isSubmitted) return;

    const answered = Object.keys(selectedAnswers).length;
    if (answered < TOTAL) {
      const ok = confirm(`Bạn mới trả lời ${answered}/${TOTAL} câu. Bạn vẫn muốn nộp bài chứ?`);
      if (!ok) return;
    }

    isSubmitted = true;
    let score = 0;

    for (let num = 147; num <= 175; num++) {
      const correct = window.ANSWER_KEY[num];
      const chosen = selectedAnswers[num] || null;
      if (chosen === correct) score++;
    }
    applyGradingUI(selectedAnswers);

    const durationSeconds = EF ? EF.getElapsedSeconds(TIMER_KEY) : 0;
    const durationFormatted = EF ? EF.formatDuration(durationSeconds) : "";
    if (EF) EF.clearTimer(TIMER_KEY);

    const allQuestions = [];
    window.TEST_PASSAGES.forEach((g) => g.questions.forEach((q) => allQuestions.push(q)));
    const questionDetails = EF ? EF.buildQuestionDetails(allQuestions, selectedAnswers, window.ANSWER_KEY) : [];

    const percentage = Math.round((score / TOTAL) * 100);
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: studentName,
      score,
      total: TOTAL,
      percentage,
      durationSeconds,
      durationFormatted,
      sheet: SHEET_NAME,
      timestamp: new Date().toISOString(),
      source: "Local"
    };

    saveLocalResult(entry);

    finalScoreEl.textContent = score;
    finalTotalEl.textContent = TOTAL;
    finalPercentEl.textContent = `${percentage}%`;
    resultStudentNameEl.textContent = studentName;
    resultBanner.classList.remove("hidden");
    submitBar.classList.add("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const syncUrl = getAppsScriptUrl();
    if (syncUrl) {
      saveStatusTextEl.textContent = "Đang lưu lên Google Sheets...";
      cloudStatusBadge.textContent = "Đang đồng bộ...";
      try {
        const res = await fetch(buildSheetSyncUrl(syncUrl), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            ...entry,
            examLabel: "TOEIC Part 7 Mini Test (Câu 147–175)",
            questionDetails
          })
        });
        const respData = await res.json().catch(() => null);
        const ok = res.ok && (!respData || respData.status === "ok" || respData.result === "success");
        if (ok) {
          markLocalEntrySynced(entry.id);
          saveStatusTextEl.textContent = "Đã lưu cục bộ & đồng bộ lên Google Sheets.";
          cloudStatusBadge.textContent = "Đã đồng bộ Cloud";
        } else {
          saveStatusTextEl.textContent = "Đã lưu cục bộ (Google Sheets phản hồi lỗi đồng bộ).";
          cloudStatusBadge.textContent = "Lưu cục bộ";
        }
      } catch {
        saveStatusTextEl.textContent = "Đã lưu cục bộ (lỗi kết nối Google Sheets).";
        cloudStatusBadge.textContent = "Lưu cục bộ";
      }
    } else {
      saveStatusTextEl.textContent = "Đã lưu trên trình duyệt này (chưa cấu hình Google Sheets).";
      cloudStatusBadge.textContent = "Lưu cục bộ";
    }
  });

  // Retake
  retakeBtn.addEventListener("click", () => {
    isSubmitted = false;
    selectedAnswers = {};
    if (EF) EF.clearTimer(TIMER_KEY);
    studentName = "";
    studentNameInput.value = "";
    studentBadge.classList.add("hidden");
    resultBanner.classList.add("hidden");
    submitBar.classList.remove("hidden");
    cloudStatusBadge.textContent = "Sẵn sàng";
    renderTest();
    nameModal.classList.remove("hidden");
  });

  function extractTargetRows(data) {
    if (!data || data.status !== "ok" || !Array.isArray(data.results)) return null;
    const rows = data.multiTab
      ? data.results
      : data.results.filter((r) => Number(r.total) === TOTAL);
    return rows.map((r) => ({ ...r, source: "Cloud" }));
  }

  // Admin Passcode (verified against Google Apps Script backend; never stored in frontend)
  adminPasscodeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = adminPasscodeInput.value.trim();
    if (!entered) return;

    const syncUrl = getAppsScriptUrl();
    if (!syncUrl) {
      passcodeError.textContent = "Chưa cấu hình URL Google Apps Script để xác thực.";
      passcodeError.classList.remove("hidden");
      return;
    }

    const submitBtn = adminPasscodeForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang kiểm tra...";
    passcodeError.classList.add("hidden");

    try {
      const url = `${buildSheetSyncUrl(syncUrl)}&passcode=${encodeURIComponent(entered)}&_t=${Date.now()}`;
      const res = await fetch(url);
      const data = await res.json();
      const cloudRows = extractTargetRows(data);

      if (cloudRows !== null) {
        adminUnlocked = true;
        adminPasscode = entered;
        adminPasscodeInput.value = "";
        adminLockCard.classList.add("hidden");
        adminDashboard.classList.remove("hidden");
        appsScriptUrlInput.value = syncUrl;
        if (EF) EF.onAdminUnlocked(entered, data);
        mergeAndRenderResults(cloudRows);
      } else {
        passcodeError.textContent = "Passcode không đúng. Vui lòng thử lại.";
        passcodeError.classList.remove("hidden");
      }
    } catch {
      passcodeError.textContent = "Không thể kết nối máy chủ xác thực. Vui lòng thử lại.";
      passcodeError.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  });

  lockAdminBtn.addEventListener("click", () => {
    adminUnlocked = false;
    adminPasscode = "";
    cachedResults = [];
    if (EF) EF.onAdminLocked();
    adminDashboard.classList.add("hidden");
    adminLockCard.classList.remove("hidden");
  });

  function buildFingerprint(item) {
    const normName = String(item.name || "").trim().toLowerCase();
    const t = new Date(item.timestamp).getTime();
    const bucket = Number.isFinite(t) ? Math.floor(t / 10000) : String(item.timestamp || "");
    return `${normName}|${Number(item.score)}|${Number(item.total || TOTAL)}|${bucket}`;
  }

  function mergeAndRenderResults(cloud) {
    const local = getLocalResults();
    const seenIds = new Set();
    const seenPrints = new Set();
    const merged = [];
    [...cloud, ...local].forEach((item) => {
      const idKey = String(item.id || "").trim();
      const fpKey = buildFingerprint(item);
      if ((idKey && seenIds.has(idKey)) || seenPrints.has(fpKey)) return;
      if (idKey) seenIds.add(idKey);
      seenPrints.add(fpKey);
      merged.push(item);
    });

    merged.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    cachedResults = merged;
    renderAdminTable();
  }

  async function loadAdminResults() {
    if (!adminUnlocked || !adminPasscode) return;
    if (!cachedResults.length) mergeAndRenderResults([]);
    let cloud = [];
    const syncUrl = getAppsScriptUrl();

    if (syncUrl) {
      try {
        const res = await fetch(`${buildSheetSyncUrl(syncUrl)}&passcode=${encodeURIComponent(adminPasscode)}&_t=${Date.now()}`);
        const data = await res.json();
        if (data && data.status === "unauthorized") {
          lockAdminBtn.click();
          return;
        }
        const rows = extractTargetRows(data);
        if (rows !== null) {
          cloud = rows;
          if (EF) EF.applyCloudMetadata(data);
        }
      } catch {
        // Fallback to local only
      }
    }

    mergeAndRenderResults(cloud);
  }

  function renderAdminTable() {
    const q = adminSearchInput.value.trim().toLowerCase();
    const filtered = cachedResults.filter((r) =>
      String(r.name || "").toLowerCase().includes(q)
    );

    statTotalCount.textContent = cachedResults.length;
    if (cachedResults.length > 0) {
      const sum = cachedResults.reduce((acc, r) => acc + Number(r.score || 0), 0);
      const max = Math.max(...cachedResults.map((r) => Number(r.score || 0)));
      statAvgScore.textContent = `${(sum / cachedResults.length).toFixed(1)} / ${TOTAL}`;
      statMaxScore.textContent = `${max} / ${TOTAL}`;
    } else {
      statAvgScore.textContent = `0 / ${TOTAL}`;
      statMaxScore.textContent = `0 / ${TOTAL}`;
    }

    if (filtered.length === 0) {
      const msg = cachedResults.length ? "Không tìm thấy học viên phù hợp." : "Chưa có dữ liệu bài làm.";
      resultsTableBody.innerHTML = `<tr><td colspan="7" class="empty-cell">${msg}</td></tr>`;
      return;
    }

    resultsTableBody.innerHTML = filtered
      .map((r, idx) => {
        const dateStr = new Date(r.timestamp).toLocaleString("vi-VN");
        const pct = r.percentage ?? Math.round((Number(r.score) / TOTAL) * 100);
        const dur = r.durationFormatted || (EF && r.durationSeconds ? EF.formatDurationCompact(r.durationSeconds) : "—");
        return `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td><strong>${r.score} / ${r.total || TOTAL}</strong></td>
            <td>${pct}%</td>
            <td>${escapeHtml(dur)}</td>
            <td>${escapeHtml(dateStr)}</td>
            <td>${escapeHtml(r.source || "Local")}</td>
          </tr>
        `;
      })
      .join("");
  }

  adminSearchInput.addEventListener("input", renderAdminTable);
  refreshResultsBtn.addEventListener("click", loadAdminResults);

  clearLocalBtn.addEventListener("click", () => {
    if (confirm("Xóa toàn bộ kết quả lưu cục bộ trên trình duyệt này?")) {
      localStorage.removeItem(STORAGE_KEY_RESULTS);
      loadAdminResults();
    }
  });

  exportCsvBtn.addEventListener("click", () => {
    const q = adminSearchInput.value.trim().toLowerCase();
    const rowsToExport = cachedResults.filter((r) => String(r.name || "").toLowerCase().includes(q));
    if (rowsToExport.length === 0) {
      alert("Chưa có dữ liệu để xuất.");
      return;
    }
    const header = ["STT", "Ho ten", "Diem", "Tong cau", "Ti le (%)", "Thoi luong", "Thoi gian", "Nguon"];
    const rows = rowsToExport.map((r, i) => [
      i + 1,
      sanitizeCsvCell(r.name || ""),
      r.score,
      r.total || TOTAL,
      r.percentage ?? Math.round((Number(r.score) / TOTAL) * 100),
      sanitizeCsvCell(r.durationFormatted || (EF && r.durationSeconds ? EF.formatDurationCompact(r.durationSeconds) : "")),
      sanitizeCsvCell(new Date(r.timestamp).toLocaleString("vi-VN")),
      sanitizeCsvCell(r.source || "Local")
    ]);
    const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `toeic-part7-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  saveSyncUrlBtn.addEventListener("click", () => {
    const val = appsScriptUrlInput.value.trim();
    if (val) {
      localStorage.setItem(STORAGE_KEY_SYNC_URL, val);
      syncSaveMsg.textContent = "Đã lưu URL Google Apps Script. Đang tải lại dữ liệu...";
    } else {
      localStorage.removeItem(STORAGE_KEY_SYNC_URL);
      syncSaveMsg.textContent = "Đã xóa URL cấu hình cục bộ.";
    }
    loadAdminResults();
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Initialize
  if (EF && EF.onGradingModesUpdated) {
    EF.onGradingModesUpdated(() => {
      if (isSubmitted) applyGradingUI(selectedAnswers);
    });
  }
  renderTest();
})();
