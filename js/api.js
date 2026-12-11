
const API_BASE = "https://ai-resume-analyzer-icxy.onrender.com";

async function handleResponse(res) {
  const text = await res.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Server returned an invalid response.");
  }

  if (!res.ok) {
    throw new Error(
      data.detail || `Server error: ${res.status}`
    );
  }

  return data;
}

export async function postForm(endpoint, formData) {
  const res = await fetch(API_BASE + endpoint, {
    method: "POST",
    body: formData
  });

  return handleResponse(res);
}

export async function postJSON(endpoint, data) {
  const res = await fetch(API_BASE + endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  return handleResponse(res);
}
