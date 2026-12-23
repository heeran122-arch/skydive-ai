import { useEffect, useRef, useState } from "react";
import { MonitorUp, Square, Sparkles, ShieldCheck } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";

export default function ScreenCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Share your screen to get started.");
  const [task, setTask] = useState("");
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    let mounted = true;
    invoke<{ modelReady: boolean; message: string }>("check_vision_status")
      .then(result => {
        if (!mounted) return;
        setReady(result.modelReady);
        setStatus(result.message);
      })
      .catch(() => {
        if (mounted) {
          setReady(false);
          setStatus("Local vision is unavailable. Open the Skydive desktop app and start Ollama.");
        }
      });
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus("Screen sharing is not supported in this browser. Use the Skydive desktop app.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        streamRef.current = null;
        setActive(false);
        setAnswer("");
        setStatus("Screen sharing stopped.");
      }, { once: true });
      setActive(true);
      setStatus("Your screen is shared with Skydive. Tell it what you need help with.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Screen sharing was cancelled.");
    }
  }

  async function askAboutScreen() {
    const video = videoRef.current;
    if (!video || !active || video.readyState < 2 || busy) {
      setStatus("Share your screen first, then try again.");
      return;
    }
    if (!task.trim()) {
      setStatus("Type what you want Skydive to look at.");
      return;
    }
    if (!ready) {
      setStatus("Local vision is not ready yet. Install/start Ollama and download qwen2.5vl:3b.");
      return;
    }
    setBusy(true);
    setAnswer("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not read the shared screen.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const screenshot = canvas.toDataURL("image/jpeg", 0.82);
      const result = await invoke<string>("analyze_screen", {
        imageBase64: screenshot,
        prompt: `Look at the user's currently shared screen and help with this task: ${task.trim()}. First describe only what is visibly present, then give clear, short next steps. If the task involves editing code or changing settings, explain what to click or change. Never claim you clicked, typed, changed a file, or completed an action. Ask before any risky or irreversible step.`
      });
      setAnswer(result);
      setStatus("Screen checked. Review Skydive's guidance before making changes.");
    } catch (error) {
      setStatus(typeof error === "string" ? error : error instanceof Error ? error.message : "Could not analyze the shared screen.");
    } finally {
      setBusy(false);
    }
  }

  function stopSharing() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setActive(false);
    setAnswer("");
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("Screen sharing stopped. Nothing is being captured.");
  }

  return (
    <div className="workspace-page screen-first">
      <div className="eyebrow">YOUR SCREEN · LOCAL VISION</div>
      <h1>Work on <span>your screen</span></h1>
      <p className="workspace-intro">No code to paste and no screenshots to upload. Share your screen, tell Skydive what you're trying to do, and it will look at what is open.</p>
      <section className="workspace-card screen-first-card">
        <div className="screen-first-heading">
          <div><strong>Your screen</strong><small>{active ? "Skydive can see the screen you selected." : "Nothing is shared until you choose a screen."}</small></div>
          <span className={active ? "workspace-tag good" : "workspace-tag"}>{active ? "SHARING" : "NOT SHARED"}</span>
        </div>
        <div className="screen-live-wrap">
          <video ref={videoRef} className={active ? "screen-live" : "screen-live screen-live-hidden"} muted playsInline autoPlay />
          {!active && <div className="screen-empty screen-empty-overlay"><MonitorUp size={34}/><strong>Your desktop appears here</strong><span>Choose a screen or app window to begin.</span></div>}
        </div>
        <div className="screen-actions">
          {!active ? <button className="screen-action primary" onClick={startSharing}><MonitorUp size={16}/> Share my screen</button> :
            <button className="screen-action stop" onClick={stopSharing}><Square size={14}/> Stop sharing</button>}
        </div>
      </section>
      <section className="workspace-card screen-task-card">
        <label htmlFor="screen-task">What do you want Skydive to do?</label>
        <textarea id="screen-task" className="screen-task-input" value={task} onChange={event => setTask(event.target.value)} placeholder="Example: Find the error on my screen and help me fix it..." rows={3}/>
        <button className="screen-action primary screen-ask-button" onClick={askAboutScreen} disabled={!active || busy || !task.trim() || !ready}>
          <Sparkles size={16}/>{busy ? "Looking at your screen..." : "Ask Skydive"}
        </button>
        <p className="screen-privacy"><ShieldCheck size={14}/> Screen analysis runs through your local Ollama model. Stop sharing whenever you want.</p>
        {!ready && <p className="workspace-hint">{status} Setup requires Ollama and the qwen2.5vl:3b vision model on the computer.</p>}
        {answer && <div className="screen-answer"><strong><Sparkles size={15}/> Skydive</strong><p>{answer}</p></div>}
      </section>
      <p className="screen-capability-note">Current capability: Skydive can see and understand the shared screen and guide you. It does not yet control your mouse/keyboard or make changes on your behalf. That needs a separate, permission-controlled desktop action system.</p>
    </div>
  );
}
