import React, { useState, useEffect } from 'react';
import { useWatchdog } from './hooks/useWatchdog';
import { useGazeTracker } from './hooks/useGazeTracker';
import { getNextQuestion, submitAnswer, generateStudyPlan } from './services/api';

const App = () => {
  const [userId] = useState("student_123");
  const [quizState, setQuizState] = useState("loading");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [gradedResponses, setGradedResponses] = useState([]);
  const [studyPlan, setStudyPlan] = useState("");
  const [loading, setLoading] = useState(false);

  const { violationCount: tabViolations } = useWatchdog(userId);
  const { videoRef, gazeViolations } = useGazeTracker(userId);

  useEffect(() => {
    const initExam = async () => {
      try {
        const q = await getNextQuestion({ user_id: userId });
        if (q.detail) throw new Error(typeof q.detail === 'string' ? q.detail : JSON.stringify(q.detail));

        if (q.message === "Test complete") {
          setQuizState("finished");
          return;
        }
        setCurrentQuestion(q);
        setQuizState("active");
      } catch (e) { alert("Failed to fetch. Is backend running? " + e.message); }
    };
    initExam();
  }, [userId]);

  const finishExam = async () => {
    setQuizState("loading");
    try {
      const plan = await generateStudyPlan({ user_id: userId });
      if (plan.detail) throw new Error(typeof plan.detail === 'string' ? plan.detail : JSON.stringify(plan.detail));
      setStudyPlan(plan.study_plan);
      setQuizState("finished");
    } catch (e) {
      alert("Failed to generate study plan: " + e.message);
      setQuizState("finished");
    }
  };

  const handleNext = async () => {
    if (!currentAnswer.trim()) return;
    setLoading(true);
    try {
      const result = await submitAnswer({
        user_id: userId,
        question: currentQuestion.question,
        user_answer: currentAnswer,
        pdf_context: "GRE Evaluation"
      });

      if (result.detail) {
        throw new Error(typeof result.detail === 'string' ? result.detail : JSON.stringify(result.detail));
      }

      setGradedResponses([...gradedResponses, { question: currentQuestion.question, ...result }]);

      if (currentIndex < 4) {
        const nextQ = await getNextQuestion({ user_id: userId });
        if (nextQ.detail) throw new Error(typeof nextQ.detail === 'string' ? nextQ.detail : JSON.stringify(nextQ.detail));

        if (nextQ.message === "Test complete") {
          await finishExam();
        } else {
          setCurrentQuestion(nextQ);
          setCurrentIndex(v => v + 1);
          setCurrentAnswer("");
        }
      } else {
        await finishExam();
      }
    } catch (e) {
      alert("Failed to submit answer. Please try again. Error: " + e.message);
      console.error(e);
    } finally { setLoading(false); }
  };

  if (quizState === "loading") return <div style={styles.center}><h2>Loading System & AI...</h2></div>;

  return (
    <div style={styles.container}>
      {quizState === "active" && currentQuestion ? (
        <div style={styles.grid}>
          <div style={styles.main}>
            <header style={styles.header}>
              <h2 style={{ color: (tabViolations + gazeViolations) > 0 ? '#f44336' : '#4caf50' }}>
                Security Status: {(tabViolations + gazeViolations) === 0 ? "🟢 Secure" : "🔴 Violations Detected"}
              </h2>
            </header>

            <div style={styles.card}>
              <span style={styles.badge}>Question {currentIndex + 1} of 5</span>
              <span style={styles.badgeDiff}>Difficulty: {currentQuestion.difficulty}</span>
              <p style={styles.questionText}>{currentQuestion.question}</p>
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                style={styles.textarea}
              />
              <button onClick={handleNext} disabled={loading} style={styles.button}>
                {loading ? "Processing..." : currentIndex === 4 ? "Submit Final Exam" : "Next Question"}
              </button>
            </div>
          </div>

          <div style={styles.sidebar}>
            <h3 style={{ textAlign: 'center' }}>Live AI Proctor</h3>
            <video ref={videoRef} autoPlay playsInline muted style={styles.video} />
            <p style={styles.videoSub}>Keep your eyes on the screen to avoid penalties.</p>
          </div>
        </div>
      ) : (
        <div style={styles.summaryContainer}>
          <h1 style={{ color: '#646cff' }}>Exam Complete</h1>
          <div style={styles.card}>
            <h2>Personalized 3-Step Study Plan</h2>
            <div style={{ backgroundColor: '#111', padding: '20px', borderRadius: '8px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
              {studyPlan}
            </div>

            <h2 style={{ marginTop: '40px' }}>Question Review</h2>
            <hr style={{ borderColor: '#444', margin: '20px 0' }} />
            {gradedResponses.map((res, i) => (
              <div key={i} style={{ marginBottom: '20px' }}>
                <strong style={{ color: '#4caf50' }}>Q{i + 1} Score: {res.score}/10 (New Theta: {res.new_theta.toFixed(2)})</strong>
                <p style={{ fontSize: '0.9rem', fontStyle: 'italic', color: '#ccc' }}>{res.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: { backgroundColor: '#111', color: '#fff', minHeight: '100vh', padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', boxSizing: 'border-box' },
  center: { color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' },
  grid: { display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '30px', width: '100%' },
  summaryContainer: { width: '100%', maxWidth: '800px', margin: '0 auto' },
  card: { backgroundColor: '#222', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' },
  textarea: { width: '100%', height: '150px', backgroundColor: '#111', color: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #444', marginBottom: '20px', boxSizing: 'border-box' },
  button: { padding: '12px 25px', backgroundColor: '#646cff', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 'bold' },
  video: { width: '100%', borderRadius: '12px', transform: 'scaleX(-1)', border: '2px solid #444' },
  videoSub: { fontSize: '12px', color: '#888', marginTop: '10px', textAlign: 'center' },
  questionText: { fontSize: '1.2rem', margin: '20px 0' },
  badge: { backgroundColor: '#333', padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#aaa', marginRight: '10px' },
  badgeDiff: { backgroundColor: '#4caf50', padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#fff' }
};

export default App;