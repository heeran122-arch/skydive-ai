import { useCallback, useEffect, useRef, useState } from "react";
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

type VoiceTurn = { role: "user" | "assistant"; text: string };

export default function ScreenCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionRef = useRef(false);
  const busyRef = useRef(false);
  const speakingRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [voiceSession, setVoiceSession] = useState(false);
  const [status, setStatus] = useState("Share your screen to get started.");
  const [answer, setAnswer] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [turns, setTurns] = useState<VoiceTurn[]>([]);

  useEffect(() => {
    let mounted = true;
    invoke<{ modelReady: boolean; message: string }>("check_vision_status")
      .then(result => { if (mounted) { setReady(result.modelReady); setStatus(result.message); } })
      .catch(() => { if (mounted) { setReady(false); setStatus("Local vision is unavailable. Open the Skydive desktop app and start Ollama."); } });
    return () => {
      mounted = false;
      sessionRef.current = false;
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus("Screen sharing is not supported here. Use Skydive on a supported desktop environment.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        stopVoiceSession();
        streamRef.current = null;
        setActive(false);
        setStatus("Screen sharing stopped.");
      }, { once: true });
      setActive(true);
      setStatus("Screen connected. Start Voice Mode when you're ready.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Screen sharing was cancelled."); }
  }

  const startRecognition = useCallback(() => {
    if (!sessionRef.current || busyRef.current || speakingRef.current || !active) return;
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) {
      setStatus("Voice recognition is not supported here. Try desktop Chrome or Edge.");
      setVoiceSession(false);
      sessionRef.current = false;
      return;
    }
    try {
      const recognition: SpeechRecognitionLike = new Speech();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.onresult = event => {
        const spoken = String(event.results?.[0]?.[0]?.transcript || "").trim();
        if (spoken) {
          setTurns(previous => [...previous, { role: "user", text: spoken }]);
          void analyzeWithTask(spoken);
        } else {
          setStatus("I didn't catch that. Listening again…");
        }
      };
      recognition.onerror = event => {
        setListening(false);
        if (sessionRef.current) setStatus(`Microphone issue: ${event.error || "please try again"}.`);
      };
      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
        if (sessionRef.current && !busyRef.current && !speakingRef.current) {
          if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
          restartTimerRef.current = window.setTimeout(() => startRecognition(), 350);
        }
      };
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
      setStatus("Listening… speak naturally.");
    } catch {
      setListening(false);
      setStatus("Could not start the microphone. Check microphone permission and try again.");
    }
  }, [active]);

  function stopVoiceSession() {
    sessionRef.current = false;
    setVoiceSession(false);
    setListening(false);
    setSpeaking(false);
    speakingRef.current = false;
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    window.speechSynthesis?.cancel();
    setStatus("Voice session paused. Start Voice Mode whenever you're ready.");
  }

  async function analyzeWithTask(spokenTask: string) {
    const video = videoRef.current;
    if (!video || !active || video.readyState < 2 || busyRef.current) {
      setStatus("The shared screen is not ready yet.");
      return;
    }
    if (!ready) {
      setStatus("Local vision is not ready. Install/start Ollama and download qwen2.5vl:3b.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setAnswer("");
    setStatus("Thinking… checking the shared screen.");
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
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
        prompt: `The user said: "${spokenTask}". Look at this screenshot of their currently shared screen. Respond conversationally and helpfully, as a voice assistant would. Use the visible screen context. Give concise, practical help. You cannot click, type, edit files, or change settings. Never claim an action was completed. If they ask you to perform an action, explain that direct computer control is not enabled yet and guide them safely.`
      });
      setAnswer(result);
      setTurns(previous => [...previous, { role: "assistant", text: result }]);
      setStatus("Skydive is replying…");
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(result);
        utterance.rate = 1;
        utterance.onstart = () => {
          speakingRef.current = true;
          setSpeaking(true);
          setStatus("Skydive is speaking…");
        };
        utterance.onend = () => {
          speakingRef.current = false;
          setSpeaking(false);
          if (sessionRef.current) {
            setStatus("Your turn. Listening…");
            startRecognition();
          } else setStatus("Reply finished.");
        };
        utterance.onerror = () => {
          speakingRef.current = false;
          setSpeaking(false);
          if (sessionRef.current) startRecognition();
          else setStatus("Reply is ready, but audio playback was unavailable.");
        };
        window.speechSynthesis.speak(utterance);
      } else {
        setStatus("Reply ready. Audio playback is not supported here.");
        if (sessionRef.current) startRecognition();
      }
    } catch (error) {
      const message = typeof error === "string" ? error : error instanceof Error ? error.message : "Could not analyze the shared screen.";
      setStatus(message);
      if (sessionRef.current) {
        if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = window.setTimeout(() => startRecognition(), 900);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function startVoiceMode() {
    if (!active) { setStatus("Connect your screen first."); return; }
    if (!ready) { setStatus("Local vision is not ready yet. Start Ollama and install qwen2.5vl:3b."); return; }
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) { setStatus("Voice recognition is not supported by this browser. Try desktop Chrome or Edge."); return; }
    sessionRef.current = true;
    setVoiceSession(true);
    setTurns([]);
    setStatus("Starting your voice session…");
    startRecognition();
  }

  function stopSharing() {
    stopVoiceSession();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setActive(false);
    setAnswer("");
    setTurns([]);
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("Screen sharing stopped. Nothing is being captured.");
  }

  function interruptAndListen() {
    if (!voiceSession || busy) return;
    window.speechSynthesis?.cancel();
    speakingRef.current = false;
    setSpeaking(false);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
    startRecognition();
  }

  return (
    <div className="workspace-page screen-first">
      <div className="eyebrow">SKYDIVE VOICE MODE</div>
      <h1>Talk to <span>Skydive.</span></h1>
      <p className="workspace-intro">Have a natural back-and-forth conversation. Share your screen so Skydive can use what you're looking at as context.</p>
      <section className="workspace-card screen-first-card">
        <div className="screen-first-heading">
          <div><strong>Your screen</strong><small>{active ? "Your selected screen is connected." : "Nothing is shared until you choose a screen."}</small></div>
          <span className={active ? "workspace-tag good" : "workspace-tag"}>{active ? "CONNECTED" : "NOT CONNECTED"}</span>
        </div>
        <div className="screen-live-wrap">
          <video ref={videoRef} className={active ? "screen-live" : "screen-live screen-live-hidden"} muted playsInline autoPlay />
          {!active && <div className="screen-empty screen-empty-overlay"><MonitorUp size={34}/><strong>Your desktop appears here</strong><span>Choose the screen or app window Skydive should see.</span></div>}
        </div>
        <div className="screen-actions">
          {!active ? <button className="screen-action primary" onClick={startSharing}><MonitorUp size={16}/> Share screen</button> :
            <button className="screen-action stop" onClick={stopSharing}><Square size={14}/> End screen share</button>}
        </div>
      </section>
      <section className="workspace-card screen-task-card voice-task-card">
        <div className="voice-center">
          <span className={listening ? "voice-pulse listening" : speaking ? "voice-pulse speaking" : "voice-pulse"}><Mic size={25}/></span>
          <strong>{listening ? "Listening…" : speaking ? "Skydive is speaking…" : busy ? "Thinking…" : voiceSession ? "Voice session active" : "Ready when you are"}</strong>
          <small>{voiceSession ? "Speak naturally. Skydive will listen again after each reply." : "Start one voice session. No typing required."}</small>
          {!voiceSession ?
            <button className="voice-button" onClick={startVoiceMode} disabled={!active || busy}><Mic size={18}/> Start Voice Mode</button> :
            <div className="voice-session-actions">
              <button className="voice-button listening" onClick={interruptAndListen} disabled={busy}><Mic size={18}/> Talk / interrupt</button>
              <button className="voice-stop-speaking" onClick={stopVoiceSession}><MicOff size={15}/> End voice session</button>
            </div>}
          <span className="voice-status">{status}</span>
        </div>
        <p className="screen-privacy"><ShieldCheck size={14}/> Screen sharing and microphone access start only after you choose them. Screen images are sent to your local Ollama model for analysis.</p>
        {!ready && <p className="workspace-hint">{status} Setup requires the Skydive desktop app, Ollama, and qwen2.5vl:3b.</p>}
        {turns.length > 0 && <div className="screen-answer voice-transcript"><strong><Volume2 size={15}/> Conversation</strong>{turns.slice(-8).map((turn, index) => <p key={index}><b>{turn.role === "user" ? "You" : "Skydive"}:</b> {turn.text}</p>)}</div>}
        {answer && <div className="screen-answer"><strong><Sparkles size={15}/> Latest reply</strong><p>{answer}</p>{speaking && <button className="voice-stop-speaking" onClick={() => { window.speechSynthesis.cancel(); speakingRef.current = false; setSpeaking(false); if (sessionRef.current) startRecognition(); }}><VolumeX size={15}/> Stop speaking</button>}</div>}
      </section>
      <p className="screen-capability-note">This is a continuous turn-taking prototype, not the same real-time speech engine as ChatGPT. Speech recognition and spoken replies use browser-provided features and may require internet or supported desktop browsers. Screen understanding uses your local Ollama model. Skydive still cannot directly click, type, or edit your computer yet.</p>
    </div>
  );
}
