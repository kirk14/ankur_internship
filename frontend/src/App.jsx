import React, { useState, useEffect } from 'react';
import { useWatchdog } from './hooks/useWatchdog';
import { useGazeTracker } from './hooks/useGazeTracker';
import { generateQuestions, gradeVivaAnswer } from './services/api';

const App = () => {
  const [userId] = useState("student_123");
  const [quizState, setQuizState] = useState("loading"); // loading | active | finished
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [gradedResponses, setGradedResponses] = useState([]);
  const [loading, setLoading] = useState(false);

  const { violationCount: tabViolations } = useWatchdog(userId);
  const { videoRef, gazeViolations, isTracking } = useGazeTracker(userId);

  // Load questions once on start
  useEffect(() => {
    const initExam = async () => {
      try {
        const data = await generateQuestions({
          pdf_text_content: "Zero-Trust Architecture (ZTA) is a strategic initiative that helps prevent data breaches by eliminating the concept of trust from an organization's network architecture.",
          user_id: userId
        });
        // Parse into array of 5 questions
        const lines = data.questions.split('\n').filter(l => l.match(/^\d\./));
        setQuestions(lines.slice(0, 5));
        setQuizState("active");
      } catch (e) { alert("Failed to fetch questions. Is backend running?"); }
    };
    initExam();
  }, [userId]);

  const handleNext = async () => {
    if (!currentAnswer.trim()) return;
    setLoading(true);
    try {
      const result = await gradeVivaAnswer({
        user_id: userId,
        question: questions[currentIndex],
        user_answer: currentAnswer,
        pdf_context: "Zero-Trust Architecture principles..."
      });

      setGradedResponses([...gradedResponses, { question: questions[currentIndex], ...result }]);

      if (currentIndex < 4) {
        setCurrentIndex(v => v + 1);
        setCurrentAnswer("");
      } else {
        setQuizState("finished");
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  if (quizState === "loading") return <div style={styles.center}><h2>Initializing Exam & AI Proctor...</h2></div>;

  return (
    <div style={styles.container}>
      {quizState === "active" ? (
        <div style={styles.grid}>
          {/* Main Exam Area */}
          <div style={styles.main}>
            <header style={styles.header}>
              <h2 style={{ color: (tabViolations + gazeViolations) > 0 ? '#f44336' : '#4caf50' }}>
                Security Status: {(tabViolations + gazeViolations) === 0 ? "🟢 Secure" : "🔴 Violations Detected"}
              </h2>
              <p>Tabs: {tabViolations} | Gaze: {gazeViolations}</p>
            </header>

            <div style={styles.card}>
              <span style={styles.badge}>Question {currentIndex + 1} of 5</span>
              <p style={styles.questionText}>{questions[currentIndex]}</p>
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                style={styles.textarea}
              />
              <button onClick={handleNext} disabled={loading} style={styles.button}>
                {loading ? "Professor is grading..." : currentIndex === 4 ? "Submit Final Exam" : "Next Question"}
              </button>
            </div>
          </div>

          {/* AI Vision Area */}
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
            <h2>Final Review</h2>
            <p>Total Violations: {tabViolations + gazeViolations}</p>
            <hr style={{ borderColor: '#444', margin: '20px 0' }} />
            {gradedResponses.map((res, i) => (
              <div key={i} style={{ marginBottom: '20px' }}>
                <strong style={{ color: '#4caf50' }}>Q{i + 1} Score: {res.score}/10</strong>
                <p style={{ fontSize: '0.9rem', fontStyle: 'italic', color: '#ccc' }}>{res.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Quick Styles Object
const styles = {
  container: { backgroundColor: '#111', color: '#fff', minHeight: '100vh', padding: '40px' },
  center: { color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' },
  grid: { display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', maxWidth: '1200px', margin: '0 auto' },
  card: { backgroundColor: '#222', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' },
  textarea: { width: '100%', height: '200px', backgroundColor: '#111', color: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #444', marginBottom: '20px' },
  button: { padding: '12px 25px', backgroundColor: '#646cff', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 'bold' },
  video: { width: '100%', borderRadius: '12px', transform: 'scaleX(-1)', border: '2px solid #444' },
  videoSub: { fontSize: '12px', color: '#888', marginTop: '10px', textAlign: 'center' },
  questionText: { fontSize: '1.2rem', margin: '20px 0' },
  badge: { backgroundColor: '#333', padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#aaa' }
};

export default App;