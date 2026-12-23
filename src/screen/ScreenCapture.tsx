import { useEffect, useRef, useState } from "react";
import { Camera, MonitorUp, Square, ShieldCheck } from "lucide-react";

export default function ScreenCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("Screen sharing is off. Nothing is being captured.");

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus("Screen capture is unavailable in this desktop webview or browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        streamRef.current = null;
        setActive(false);
        setPreview("");
        setStatus("Screen sharing stopped.");
      }, { once: true });
      setActive(true);
      setStatus("Screen selected. Capture a screenshot when you want Skydive to inspect it.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Screen sharing was cancelled or unavailable.";
      setStatus(message);
    }
  }

  function captureScreenshot() {
    const video = videoRef.current;
    if (!video || !active || video.readyState < 2) {
      setStatus("The selected screen is not ready yet. Try again in a moment.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setStatus("Could not create a screenshot preview.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPreview(canvas.toDataURL("image/jpeg", 0.82));
    setStatus("Screenshot captured locally. It has not been uploaded or sent to an AI model.");
  }

  function stopSharing() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setActive(false);
    setPreview("");
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("Screen sharing stopped. No screen capture is active.");
  }

  return (
    <div className="workspace-page">
      <div className="eyebrow">SCREEN AWARENESS · USER CONTROLLED</div>
      <h1>Screen <span>sharing</span></h1>
      <p className="workspace-intro">Choose a screen or app window, then take still screenshots when you decide. Skydive does not record in the background.</p>
      <section className="workspace-card">
        <div className="workspace-card-head">
          <div><strong>Capture controls</strong><small>Sharing starts only after you press the button and choose a source.</small></div>
          <span className={active ? "workspace-tag good" : "workspace-tag"}>{active ? "SHARING ACTIVE" : "OFF"}</span>
        </div>
        <div className="screen-actions">
          {!active ? <button className="screen-action primary" onClick={startSharing}><MonitorUp size={16}/> Choose screen or window</button> : <>
            <button className="screen-action primary" onClick={captureScreenshot}><Camera size={16}/> Capture screenshot</button>
            <button className="screen-action stop" onClick={stopSharing}><Square size={14}/> Stop sharing</button>
          </>}
        </div>
        <p className="workspace-hint"><ShieldCheck size={14}/> {status}</p>
        <video ref={videoRef} className="screen-source" muted playsInline aria-hidden="true" />
      </section>
      {preview && <section className="workspace-card">
        <div className="workspace-card-head"><div><strong>Latest screenshot</strong><small>Local preview only. Not stored between sessions.</small></div><span className="workspace-tag good">CAPTURED</span></div>
        <img className="screen-preview" src={preview} alt="Screenshot captured from the selected screen"/>
        <p className="workspace-hint">This is a local capture preview. The AI vision and debugging connection has not been wired yet.</p>
      </section>}
      <section className="workspace-card">
        <div className="workspace-card-head"><div><strong>Current integration status</strong><small>What this milestone does and does not do.</small></div></div>
        <div className="language-row"><span>Choose a screen/window</span><strong>Implemented in webview</strong></div>
        <div className="language-row"><span>Manual still screenshot</span><strong>Implemented</strong></div>
        <div className="language-row"><span>Background recording</span><strong>Not used</strong></div>
        <div className="language-row"><span>OCR and AI visual analysis</span><strong>Not connected</strong></div>
        <div className="language-row"><span>Computer control</span><strong>Not enabled</strong></div>
      </section>
    </div>
  );
}
