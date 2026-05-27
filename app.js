"use strict";

const fileInput = document.getElementById("fileInput");
const loadDefaultBtn = document.getElementById("loadDefaultBtn");
const saveBtn = document.getElementById("saveBtn");
const statusText = document.getElementById("statusText");
const navSection = document.getElementById("navSection");
const recordSection = document.getElementById("recordSection");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const indexText = document.getElementById("indexText");
const sentenceText = document.getElementById("sentenceText");
const predictionList = document.getElementById("predictionList");

let records = [];
let currentIndex = 0;
const reviewState = [];

function setStatus(message) {
  statusText.textContent = message;
}

function safeText(value) {
  return value == null ? "" : String(value);
}

function initReviewState(data) {
  reviewState.length = 0;
  data.forEach((item) => {
    const preds = Array.isArray(item.prediction) ? item.prediction : [];
    if (preds.length > 0) {
      reviewState.push({
        predictions: preds.map((p) => ({
          verdict: p.verdict || "",
          comment: p.comment || ""
        })),
        noExtraction: null
      });
    } else {
      const existing = item.no_extraction_review || {};
      reviewState.push({
        predictions: [],
        noExtraction: {
          verdict: existing.verdict || "",
          comment: existing.comment || ""
        }
      });
    }
  });
}

function totalJudgements() {
  return reviewState.reduce((sum, entry) => {
    if (entry.predictions.length > 0) return sum + entry.predictions.length;
    return sum + 1;
  }, 0);
}

function completedJudgements() {
  return reviewState.reduce((sum, entry) => {
    if (entry.predictions.length > 0) {
      return sum + entry.predictions.filter((p) => p.verdict === "right" || p.verdict === "wrong").length;
    }
    return sum + (entry.noExtraction && (entry.noExtraction.verdict === "right" || entry.noExtraction.verdict === "wrong") ? 1 : 0);
  }, 0);
}

function refreshHeader() {
  const total = totalJudgements();
  const completed = completedJudgements();
  indexText.textContent = `Example ${currentIndex + 1} of ${records.length} | Completed ${completed}/${total} judgements`;
}

function makeChoiceGroup(name, selected, onChange) {
  const row = document.createElement("div");
  row.className = "choice-row";

  ["right", "wrong"].forEach((option) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = name;
    radio.value = option;
    radio.checked = selected === option;
    radio.addEventListener("change", () => onChange(option));
    label.appendChild(radio);
    label.append(` ${option}`);
    row.appendChild(label);
  });

  return row;
}

function makeCommentArea(value, onInput) {
  const textarea = document.createElement("textarea");
  textarea.placeholder = "Optional comment";
  textarea.value = value || "";
  textarea.addEventListener("input", () => onInput(textarea.value));
  return textarea;
}

function renderRecord() {
  if (!records.length) return;

  const item = records[currentIndex];
  const state = reviewState[currentIndex];
  const preds = Array.isArray(item.prediction) ? item.prediction : [];

  sentenceText.textContent = safeText(item.sentence);
  predictionList.innerHTML = "";

  if (preds.length > 0) {
    preds.forEach((pred, i) => {
      const card = document.createElement("article");
      card.className = "prediction-item";

      const title = document.createElement("div");
      title.className = "keyline";
      title.innerHTML = `<strong>Extraction ${i + 1}</strong>`;

      const label = document.createElement("div");
      label.className = "keyline";
      label.innerHTML = `<strong>Label:</strong> ${safeText(pred.label)}`;

      const evidence = document.createElement("div");
      evidence.className = "keyline";
      evidence.innerHTML = `<strong>Evidence:</strong> ${safeText(pred.evidence)}`;

      const choices = makeChoiceGroup(
        `v_${currentIndex}_${i}`,
        state.predictions[i].verdict,
        (value) => {
          state.predictions[i].verdict = value;
          refreshHeader();
        }
      );

      const comment = makeCommentArea(state.predictions[i].comment, (value) => {
        state.predictions[i].comment = value;
      });

      card.appendChild(title);
      card.appendChild(label);
      card.appendChild(evidence);
      card.appendChild(choices);
      card.appendChild(comment);
      predictionList.appendChild(card);
    });
  } else {
    const card = document.createElement("article");
    card.className = "prediction-item";

    const title = document.createElement("div");
    title.className = "keyline";
    title.innerHTML = "<strong>No extractions predicted for this sentence.</strong>";

    const choices = makeChoiceGroup(
      `empty_${currentIndex}`,
      state.noExtraction.verdict,
      (value) => {
        state.noExtraction.verdict = value;
        refreshHeader();
      }
    );

    const comment = makeCommentArea(state.noExtraction.comment, (value) => {
      state.noExtraction.comment = value;
    });

    card.appendChild(title);
    card.appendChild(choices);
    card.appendChild(comment);
    predictionList.appendChild(card);
  }

  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex === records.length - 1;
  refreshHeader();
}

function showApp() {
  navSection.classList.remove("hidden");
  recordSection.classList.remove("hidden");
  saveBtn.disabled = false;
}

function loadData(raw) {
  if (!Array.isArray(raw)) {
    throw new Error("Expected top-level JSON array.");
  }

  records = raw;
  currentIndex = 0;
  initReviewState(records);
  showApp();
  renderRecord();
  setStatus(`Loaded ${records.length} examples.`);
}

function parseJsonText(text) {
  return JSON.parse(text);
}

function exportReviewedData() {
  if (!records.length) return;

  const out = records.map((item, idx) => {
    const cloned = structuredClone(item);
    const state = reviewState[idx];
    const preds = Array.isArray(cloned.prediction) ? cloned.prediction : [];

    if (preds.length > 0) {
      cloned.prediction = preds.map((pred, i) => ({
        ...pred,
        verdict: state.predictions[i].verdict || "",
        comment: state.predictions[i].comment || ""
      }));
      delete cloned.no_extraction_review;
    } else {
      cloned.no_extraction_review = {
        verdict: (state.noExtraction && state.noExtraction.verdict) || "",
        comment: (state.noExtraction && state.noExtraction.comment) || ""
      };
    }

    return cloned;
  });

  const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "batch1_reviewed.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    loadData(parseJsonText(text));
  } catch (error) {
    setStatus(`Could not load file: ${error.message}`);
  }
});

loadDefaultBtn.addEventListener("click", async () => {
  try {
    const res = await fetch("./batch1.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    loadData(json);
  } catch (error) {
    setStatus("Could not load ./batch1.json. Use 'Load JSON' or run from a local server.");
  }
});

prevBtn.addEventListener("click", () => {
  if (currentIndex > 0) {
    currentIndex -= 1;
    renderRecord();
  }
});

nextBtn.addEventListener("click", () => {
  if (currentIndex < records.length - 1) {
    currentIndex += 1;
    renderRecord();
  }
});

saveBtn.addEventListener("click", exportReviewedData);

setStatus("Load a JSON file to begin.");
