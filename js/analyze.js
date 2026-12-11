
import { postForm } from "./api.js";

window.currentMode = "analyze";

window.analyzeResume = async function () {
  const file = resumeFile.files[0];
  const jd = jobDesc.value.trim();

  if (!file) return showToast("Please upload resume");
  if (!jd) return showToast("Please paste job description");

  if (file.type !== "application/pdf") {
    return showToast("Please upload a PDF resume");
  }

  analyzeBtn.disabled = true;
  loaderText.innerText = "Analyzing with AI...";
  loader.classList.remove("hidden");

  result.classList.add("hidden");
  rewriteResult.classList.add("hidden");
  roadmapResult.classList.add("hidden");

  try {
    const formData = new FormData();
    formData.append("file", file);

    const data = await postForm(
      `/analyze?job_desc=${encodeURIComponent(jd)}`,
      formData
    );

    console.log("ANALYZE DATA:", data);

    if (
      !data ||
      !Array.isArray(data.skill_gaps) ||
      !Array.isArray(data.ats_tips) ||
      !Array.isArray(data.suggestions)
    ) {
      throw new Error("Invalid analysis response from backend.");
    }

    const score = Number(data.score);
    const match = Number(data.match_percent);

    if (
      !Number.isFinite(score) ||
      !Number.isFinite(match)
    ) {
      throw new Error("Invalid score received from backend.");
    }

    animateScore(score);
    progressBar.style.width = match + "%";

    matchText.innerText =
      `Match Percentage: ${match}%`;

    renderArray(skillGaps, data.skill_gaps);
    renderArray(atsTips, data.ats_tips);
    renderArray(suggestions, data.suggestions);

    appState.currentReport = data;

    saveToHistory({
      score: data.score,
      skill_gaps: data.skill_gaps,
      ats_tips: data.ats_tips,
      suggestions: data.suggestions,
      date: new Date().toLocaleString()
    });

    loadHistory();

    result.classList.remove("hidden");

  } catch (error) {
    console.error("ANALYSIS ERROR:", error);
    showToast(error.message || "Analysis failed. Please try again.");

  } finally {
    loader.classList.add("hidden");
    analyzeBtn.disabled = false;
  }
};
