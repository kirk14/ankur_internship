const API_BASE = "http://localhost:8000";

export const getNextQuestion = async (payload) => {
  const response = await fetch(`${API_BASE}/next-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return response.json();
};

export const submitAnswer = async (payload) => {
  const response = await fetch(`${API_BASE}/submit-answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return response.json();
};

export const generateStudyPlan = async (payload) => {
  const response = await fetch(`${API_BASE}/study-plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return response.json();
};

// Issue 3 Fixed: Centralized penalty API call
export const logSessionPenalty = async (payload) => {
  const response = await fetch(`${API_BASE}/session/penalty`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return response.json();
};