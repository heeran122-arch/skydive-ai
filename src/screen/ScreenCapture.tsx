import { useEffect, useRef, useState } from "react";
import { MonitorUp, Square, Sparkles, ShieldCheck, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export default function ScreenCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [active, setActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Share your screen to get started.");
  const [task, setTask] = useState("");
  const [answer, setAnswer] = useState("");
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    let mounted = true;
    invoke<{ modelReady: boolean; message: string }>("check_vision_status")
      .then(result => { if (mounted) { setReady(result.modelReady); setStatus(result.message); } })
      .catch(() => { if (mounted) { setReady(false); setStatus("Local vision is unavailable. Open the Skydive desktop app and start Ollama."); } });
    return () => {
      mounted = false;
      recognitionRef.current?.stop();
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus("Screen sharing is not supported here. Use the Skydive desktop app in a supported desktop environment.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        streamRef.current = null; setActive(false); setAnswer(""); setStatus("Screen sharing stopped.");
      }, { once: true });
      setActive(true);
      setStatus("Screen connected. Press the microphone and tell Skydive what you want done.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Screen sharing was cancelled."); }
  }

  async function analyzeWithTask(spokenTask: string) {
    const video = videoRef.current;
    if (!video || !active || video.readyState < 2 || busy) { setStatus("Share your screen first, then speak again."); return; }
    if (!ready) { setStatus("Local vision is not ready. Install/start Ollama and download qwen2.5vl:3b."); return; }
    setTask(spokenTask);
    setBusy(true); setAnswer(""); setStatus("Looking at your screen and understanding your request…");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not read the shared screen.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const screenshot = canvas.toDataURL("image/jpeg", 0.82);
      const result = await invoke<string>("analyze_screen", {
        imageBase64: screenshot,
        prompt: `The user spoke this request: "${spokenTask}". Inspect the currently shared screen. Explain what is visible and give the safest concrete steps to accomplish the request. Be direct and concise. You cannot click, type, edit files, or change settings. Never claim an action was completed. If the request needs computer control, say clearly that control is not available yet.`
      });
      setAnswer(result);
      setStatus("Skydive is speaking…");
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(result);
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => { setSpeaking(false); setStatus("Response finished. Tap the microphone to speak again."); };
        utterance.onerror = () => { setSpeaking(false); setStatus("Response ready. Audio playback was unavailable."); };
        window.speechSynthesis.speak(utterance);
      } else { setStatus("Response ready. Audio playback is not supported here."); }
    } catch (error) {
      setStatus(typeof error === "string" ? error : error instanceof Error ? error.message : "Could not analyze the shared screen.");
    } finally { setBusy(false); }
  }

  function startListening() {
    if (!active) { setStatus("Connect your screen first."); return; }
    if (!ready) { setStatus("Local vision is not ready yet. Start Ollama and install qwen2.5vl:3b."); return; }
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) { setStatus("Voice recognition is not supported by this browser. Use desktop Chrome or Edge."); return; }
    const recognition: SpeechRecognitionLike = new Speech();
    recognition.lang = "en-US"; recognition.interimResults = false; recognition.continuous = false;
    recognition.onresult = event => {
      const spoken = String(event.results?.[0]?.[0]?.transcript || "").trim();
      if (spoken) { setTask(spoken); void analyzeWithTask(spoken); }
      else setStatus("I didn't catch that. Press the microphone and try again.");
    };
    recognition.onerror = event => { setListening(false); setStatus(`Microphone issue: ${event.error || "please try again"}.`); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try { recognition.start(); setListening(true); setStatus("Listening… tell Skydive what you want it to do."); }
    catch { setListening(false); setStatus("Could not start the microphone. Check microphone permission."); }
  }

  function stopSharing() {
    recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); setSpeaking(false); setListening(false);
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null; setActive(false); setAnswer(""); setTask("");
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("Screen sharing stopped. Nothing is being captured.");
  }

  return (
    <div className="workspace-page screen-first">
      <div className="eyebrow">VOICE CONTROL · YOUR SCREEN</div>
      <h1>Just <span>tell Skydive.</span></h1>
      <p className="workspace-intro">No typing. No pasted clips. Connect your screen, speak naturally, and Skydive will inspect what is open and understand what you are asking.</p>
      <section className="workspace-card screen-first-card">
        <div className="screen-first-heading">
          <div><strong>Your screen</strong><small>{active ? "The selected screen is connected." : "Nothing is shared until you choose a screen."}</small></div>
          <span className={active ? "workspace-tag good" : "workspace-tag"}>{active ? "CONNECTED" : "NOT CONNECTED"}</span>
        </div>
        <div className="screen-live-wrap">
          <video ref={videoRef} className={active ? "screen-live" : "screen-live screen-live-hidden"} muted playsInline autoPlay />
          {!active && <div className="screen-empty screen-empty-overlay"><MonitorUp size={34}/><strong>Your desktop appears here</strong><span>Choose the screen or app window Skydive should see.</span></div>}
        </div>
        <div className="screen-actions">
          {!active ? <button className="screen-action primary" onClick={startSharing}><MonitorUp size={16}/> Connect my screen</button> :
            <button className="screen-action stop" onClick={stopSharing}><Square size={14}/> Stop session</button>}
        </div>
      </section>
      <section className="workspace-card screen-task-card voice-task-card">
        <div className="voice-center">
          <span className={listening ? "voice-pulse listening" : "voice-pulse"}><Mic size={25}/></span>
          <strong>{listening ? "I'm listening…" : busy ? "Working on your request…" : "What should I do?"}</strong>
          <small>{task ? `You said: “${task}”` : "Press the microphone and just say it out loud."}</small>
          <button className={listening ? "voice-button listening" : "voice-button"} onClick={() => listening ? recognitionRef.current?.stop() : startListening()} disabled={!active || busy}>
            {listening ? <><MicOff size={18}/> Stop listening</> : <><Mic size={18}/> {busy ? "Please wait…" : "Talk to Skydive"}</>}
          </button>
          {speaking && <button className="voice-stop-speaking" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); setStatus("Voice playback stopped."); }}><VolumeX size={15}/> Stop voice</button>}
          <span className="voice-status">{status}</span>
        </div>
        <p className="screen-privacy"><ShieldCheck size={14}/> Screen sharing starts only when you connect it. The microphone starts only when you press the button. Screen analysis uses your local Ollama model.</p>
        {!ready && <p className="workspace-hint">{status} Setup requires Ollama and qwen2.5vl:3b on the computer.</p>}
        {answer && <div className="screen-answer"><strong><Volume2 size={15}/> Skydive said</strong><p>{answer}</p></div>}
      </section>
      <p className="screen-capability-note">Important: voice input and screen understanding are being connected here. Actual mouse/keyboard control and automatic edits are not implemented yet, so Skydive will not pretend it changed anything. Those require a separate permission-controlled desktop automation layer.</p>
    </div>
  );
}
