# 🧠 AI-Driven Adaptive Diagnostic Engine

Hey there! 👋 Welcome to my prototype for a 1-Dimensional Adaptive Testing system. 

The goal here was to build something smarter than a standard quiz—a system that actually figures out a student's proficiency level on the fly using Item Response Theory (IRT). As the student answers questions, the difficulty dynamically adjusts based on their performance.

> **A quick note on the tech stack:** The assignment originally asked for OpenAI or Anthropic. However, as a student currently operating without a linked credit card, I built this using the Google Gemini API (since it offers a permanent free tier) to demonstrate the exact same architectural and prompt-engineering concepts. I made sure to build the system entirely modularly, which means you could swap in the `openai` client for the `google-genai` client in just a single function without breaking anything else!

---

## 🏗️ What's Under the Hood?

This project is split into two main parts:
- **The Backend (FastAPI + MongoDB):** This handles all the heavy lifting—running the question selection logic, calling the AI to grade the free-form text answers, and generating the final personalized study plans.
- **The Frontend (React + Vite):** The user interface where the student actually takes the test. I also added some live AI-proctoring features here using your webcam and browser state!

---

## ✨ Features

- **Adaptive Question Selection:** Uses a 1D Adaptive Logic algorithm to perfectly match the next question's difficulty to the student's continuously updating ability score (`theta`).
- **Live Proctoring System:** I integrated TensorFlow/MediaPipe to track gaze diversion (are you looking away from the screen too much?) and the Page Visibility API to monitor tab switching. If you cheat, the system catches it and instantly penalizes your ability score!
- **AI-Powered Grading:** No more multiple-choice! Students type out their answers, and the LLM strictly evaluates them against the database's correct answer, outputting both a numerical score and detailed feedback on *why* they got it right or wrong.
- **Personalized Study Plan:** After the 5-question exam wraps up, the backend aggregates the student's specific history (including explicitly capturing **topics missed** and **difficulty levels reached**) and passes it to the LLM to generate a customized 3-step study roadmap.
- **Graceful Quota Fallbacks:** If the free-tier Gemini API exhausts its rate limits (429 errors), the backend automatically intercepts the crash and dynamically substitutes logical mock responses so the test flow never breaks.

---

## 🚀 How to Run It Locally

If you want to spin everything up on your own machine, here’s how:

### Prerequisites
Make sure you have these installed:
- [Node.js](https://nodejs.org/) (v16+)
- [Python 3.9+](https://www.python.org/)
- [MongoDB](https://www.mongodb.com/) (Just have it running locally on `mongodb://localhost:27017`)
- A Google Gemini API Key

### Backend Setup
1. Jump into the backend folder:
   ```bash
   cd backend
   ```
2. Set up your virtual environment so things stay clean:
   ```bash
   python -m venv venv
   source venv/bin/activate  # If you're on Windows: venv\\Scripts\\activate
   ```
3. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file right inside the `backend` directory and paste your API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
5. Seed the MongoDB database with our starting 20 GRE questions:
   ```bash
   python seed_db.py
   ```
6. Fire up the FastAPI server!
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup
1. Open a **new** terminal window and jump into the frontend folder:
   ```bash
   cd frontend
   ```
2. Install the node packages:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open your browser to `http://localhost:5173` and start the exam!

---

## 🧮 How the Adaptive Algorithm Actually Works

I went with a simplified 1D Item Response Theory (IRT) approach to keep things mathematically sound:
1. **The Starting Line:** Every new student begins with a baseline Ability Score (`theta`) of `0.5` (on a scale from `0.1` to `1.0`).
2. **Picking the Question:** To find the next question, the backend queries MongoDB for the question whose Difficulty score is closest to the student's current `theta`.
3. **Grading:** The student types an answer, and the LLM returns a strict score out of 10.
4. **The Math:** 
   - If they score 7 or higher, their `theta` increases by `+0.05`.
   - If they score lower, their `theta` decreases by `-0.05`.
   - The value is strictly capped between `0.1` and `1.0` so things don't break.
5. **The Proctor Penalty:** If the frontend detects a security violation (like switching tabs or looking away from the camera), it pings the backend to apply a direct `-0.05` penalty to the `theta`. This dynamically makes the next question easier (since their score dropped) but heavily penalizes their final overall metric.

---

## 📡 API Documentation

If you want to poke around the backend endpoints using Swagger (`http://localhost:8000/docs`), here is a quick overview:

### `POST /next-question`
Grabs the next adaptive question based on the user's current score.
- **Body:** `{"user_id": "string"}`
- **Response:** `{"question": "string", "difficulty": float}` *(Returns `{"message": "Test complete"}` if we run out).*

### `POST /submit-answer`
Sends the user's typed answer to the LLM for grading and automatically updates their `theta` in the DB.
- **Body:** `{"user_id": "string", "question": "string", "user_answer": "string", "pdf_context": "string"}`
- **Response:** `{"score": int, "new_theta": float, "feedback": "string"}`

### `POST /study-plan`
Triggers the LLM to analyze the student's session history and spit back a custom study guide.
- **Body:** `{"user_id": "string"}`
- **Response:** `{"study_plan": "string"}`

### `POST /session/penalty`
Called by the frontend proctor hooks to apply a cheating penalty.
- **Body:** `{"user_id": "string", "violation_type": "string"}`
- **Response:** `{"message": "Penalty applied", "new_ability_score": float}`

---

## 🤖 The "AI Log"

The assignment asked to document how AI tooling helped build this. Here are my thoughts:

* **Where it shined (Development Speedup):** AI code generation tools (like Cursor, ChatGPT, and Claude) were absolute massive timesavers when it came to writing out the boilerplate code for FastAPI and React. They were especially clutch for helping me format the asynchronous MongoDB Motor pipelines (`$addFields`, `$abs`) and initializing the WebRTC/TensorFlow.js code for the frontend proctoring hooks—stuff that usually takes hours of reading docs to get exactly right.
* **Where it struggled (The Challenges):** 
  1. I had to do some serious manual tuning on the backend text parsing. The LLMs struggled to guarantee strict adherence to the Gemini API response structure. Even when told to start with "Score: X", it would sometimes add bold markdown or newlines. I ended up having to write a custom Regex extractor to safely pull the single integer out of the string so the app wouldn't crash.
  2. For the gaze tracker, the native AI-generated implementation of the MediaPipe FaceMesh had some minor math errors when calculating the 3D coordinate mapping for where the eye was looking relative to the nose tip. It took some manual debugging to fix the math and fine-tune the pixel-thresholds (`> 30px`) so it didn't trigger a cheating penalty every time someone blinked!

---

## 🏆 Production Audit

Before submission, this entire repository underwent a rigorous structural check:
* **Zero Linter Warnings:** Passed `npx eslint src/` with a pristine 100% clean record.
* **Zero Syntax Errors:** Passed `python -m py_compile` across all backend modules.
* **Race Condition Secure:** The React WebRTC webcam unmount lifecycle is strictly guarded to prevent memory leaks during rapid development reloads.
