// frontend/src/services/api.js
const API_BASE = "http://localhost:8000";

export const gradeVivaAnswer = async (payload) => {
    const response = await fetch(`${API_BASE}/viva/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error("Grading failed");
    return response.json();
};

export const generateQuestions = async (payload) => {
    const response = await fetch(`${API_BASE}/viva/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return response.json();
};