import React, { useRef, useEffect, useState } from "react";
import * as posedetection from "@tensorflow-models/pose-detection";
import "@tensorflow/tfjs";
import "./App.css";

// ---------------- DRILLS ----------------
const DRILLS = [
  {
    name: "Ball Between Arms (Connection Drill)",
    focus: "Prevent flying elbows + improve body connection",
    safe: true,
    desc: "Place a small ball or towel between your forearms and keep it there during slow swings.",
    youtube: "https://www.youtube.com/embed/6y8Q3x5g6Yk"
  },
  {
    name: "Slow Motion Swing",
    focus: "Tempo control",
    safe: true,
    desc: "Swing at 50% speed focusing on balance and rhythm.",
    youtube: "https://www.youtube.com/embed/0YfJX1k9p5A"
  },
  {
    name: "Gate Putting Drill",
    focus: "Putting accuracy",
    safe: true,
    desc: "Place two tees slightly wider than your putter head and roll balls through.",
    youtube: "https://www.youtube.com/embed/2m6J0p7vQ3Q"
  },
  {
    name: "Towel Under Arms",
    focus: "Eliminate chicken wing",
    safe: true,
    desc: "Hold towel under armpits while swinging slowly.",
    youtube: "https://www.youtube.com/embed/5vQ9p0x1K2M"
  }
];

// ---------------- PLANNER ----------------
function generatePlan(time, type) {
  const base = {
    30: ["Warm-up", "1 Drill", "Short practice"],
    60: ["Warm-up", "2 Drills", "Practice reps", "Cool down"],
    90: ["Warm-up", "3 Drills", "Mixed practice", "On-course simulation"],
    120: ["Full warm-up", "4 Drills", "AI correction focus", "Game simulation"]
  };

  if (type === "swing") {
    return base[time].concat(["AI Feedback Focus Drills"]);
  }

  return base[time].concat(["Putting", "Chipping", "Approach", "Driving"]);
}

// ---------------- MAIN APP ----------------
function AICoach() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [feedback, setFeedback] = useState("");
  const [score, setScore] = useState(0);
  const [tab, setTab] = useState("analyzer");
  const [plan, setPlan] = useState([]);

  const pathPoints = useRef([]);
  const swingFrames = useRef([]);

  function trackSwing(pose) {
    const wrist = pose.keypoints.find(p => p.name === "right_wrist");
    if (wrist && wrist.score > 0.4) {
      pathPoints.current.push({ x: wrist.x, y: wrist.y });
      swingFrames.current.push({ y: wrist.y, time: Date.now() });

      if (pathPoints.current.length > 60) pathPoints.current.shift();
      if (swingFrames.current.length > 40) swingFrames.current.shift();
    }
  }

  function compareSwing(user) {
    if (user.length < 8) return 0;

    let variance = 0;
    for (let i = 1; i < user.length; i++) {
      variance += Math.abs(user[i] - user[i - 1]);
    }

    const stability = Math.max(0, 100 - variance / 5);
    return stability;
  }

  function getFeedback(score) {
    if (score > 85) return "Elite swing 🔥";
    if (score > 70) return "Good — minor adjustments";
    if (score > 50) return "Inconsistent — work on tempo";
    return "Needs fundamentals — use drills";
  }

  useEffect(() => {
    const run = async () => {
      const detector = await posedetection.createDetector(
        posedetection.SupportedModels.MoveNet
      );

      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const ctx = canvasRef.current.getContext("2d");

      const loop = async () => {
        const poses = await detector.estimatePoses(videoRef.current);
        ctx.clearRect(0, 0, 400, 300);

        if (poses.length > 0) {
          const pose = poses[0];
          trackSwing(pose);

          const pattern = swingFrames.current.map(f => f.y);
          const aiScore = compareSwing(pattern);

          setScore(Math.round(aiScore));
          setFeedback(getFeedback(aiScore));

          pose.keypoints.forEach(p => {
            if (p.score > 0.4) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 5, 0, 2 * Math.PI);
              ctx.fillStyle = "lime";
              ctx.fill();
            }
          });
        }

        requestAnimationFrame(loop);
      };

      loop();
    };

    run();
  }, []);

  return (
    <div style={{ textAlign: "center", fontFamily: "Arial" }}>
      <h2>AI Golf Coach Pro</h2>

      <div>
        <button onClick={() => setTab("analyzer")}>Swing Analyzer</button>
        <button onClick={() => setTab("drills")}>Drills</button>
        <button onClick={() => setTab("planner")}>Planner</button>
      </div>

      {tab === "analyzer" && (
        <>
          <video ref={videoRef} width="400" autoPlay playsInline />
          <canvas ref={canvasRef} width="400" height="300" />
          <h3>Score: {score}</h3>
          <p>{feedback}</p>
        </>
      )}

      {tab === "drills" && (
        <div>
          {DRILLS.map((d, i) => (
            <div key={i} style={{ margin: 20 }}>
              <h3>{d.name}</h3>
              <p>{d.focus}</p>
              <p>{d.desc}</p>
              <iframe
                width="360"
                height="215"
                src={d.youtube}
                title={d.name}
                allowFullScreen
              />
            </div>
          ))}
        </div>
      )}

      {tab === "planner" && (
        <div>
          <h3>AI Planner</h3>

          {[30, 60, 90, 120].map(t => (
            <div key={t} style={{ margin: 10 }}>
              <button onClick={() => setPlan(generatePlan(t, "swing"))}>
                Swing Fix {t} min
              </button>
              <button onClick={() => setPlan(generatePlan(t, "all"))}>
                Full Game {t} min
              </button>
            </div>
          ))}

          <ul>
            {plan.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return <AICoach />;
}
