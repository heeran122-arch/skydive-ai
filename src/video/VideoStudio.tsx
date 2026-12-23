import { useEffect, useRef, useState } from "react";
import { Camera, Clapperboard, Download, Film, MonitorUp, Scissors, Square, Trash2, Upload, Video } from "lucide-react";
import { moveItem, splitRange, trimRange } from "./timeline";

type Mode = "record" | "edit";
type Clip = { id: string; file: File; url: string; start: number; end: number; duration: number };

function formatTime(value: number) {
  if (!Number.isFinite(value)) return "0:00";
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function supportedWebmType() {\n  if (typeof MediaRecorder === "undefined") return "";\n  return ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type)) || "";\n}\n\nfunction waitFor(target: HTMLVideoElement, event: "loadedmetadata" | "seeked") {
  return new Promise<void>((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error("The selected video could not be loaded.")); };
    const cleanup = () => { target.removeEventListener(event, done); target.removeEventListener("error", fail); };
    target.addEventListener(event, done, { once: true });
    target.addEventListener("error", fail, { once: true });
  });
}

export function VideoRecorder() {
  const previewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [source, setSource] = useState<"screen" | "camera">("screen");
  const [includeAudio, setIncludeAudio] = useState(true);
  const [recording, setRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [status, setStatus] = useState("Recording is off. Choose a source to begin.");
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function startRecording() {
    if (recording || busy) return;
    const mimeType = supportedWebmType();\n    if (!mimeType) {\n      setStatus("This browser cannot create WebM recordings. Use a current desktop version of Chrome or Edge.");\n      return;\n    }\n    if (!navigator.mediaDevices) {
      setStatus("This browser does not provide media capture. Try the Skydive desktop app in a supported browser engine.");
      return;
    }
    setBusy(true);
    setStatus("Waiting for your capture permission...");
    try {
      const stream = source === "screen"
        ? await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: includeAudio })
        : await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: includeAudio });
      streamRef.current = stream;
      if (previewRef.current) {
        previewRef.current.srcObject = stream;
        await previewRef.current.play().catch(() => undefined);
      }
      const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onerror = () => setStatus("The browser reported a recording error. Try a shorter capture.");
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (blob.size) {
          const url = URL.createObjectURL(blob);
          setPreviewUrl(previous => { if (previous) URL.revokeObjectURL(previous); return url; });
          setStatus("Recording finished. Preview it, then save the WebM file.");
        } else {
          setStatus("No video data was captured. Check the selected source and try again.");
        }
        stream.getTracks().forEach(track => track.stop());
        if (previewRef.current) previewRef.current.srcObject = null;
        streamRef.current = null;
        setRecording(false);
      };
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      }, { once: true });
      recorderRef.current = recorder;
      setElapsed(0);
      recorder.start(1000);
      setRecording(true);
      setStatus("Recording is active. Stop it when you're finished.");
      const started = Date.now();
      const tick = window.setInterval(() => {
        if (recorder.state === "inactive") { window.clearInterval(tick); return; }
        setElapsed(Math.floor((Date.now() - started) / 1000));
      }, 500);
    } catch (error) {
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setStatus(error instanceof Error ? error.message : "Capture permission was cancelled or unavailable.");
    } finally {
      setBusy(false);
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  function downloadRecording() {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `skydive-recording-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`;
    a.click();
  }

  return <div className="workspace-page video-workspace">
    <div className="eyebrow">CAPTURE · USER CONTROLLED</div>
    <h1>Virtual filming <span>studio</span></h1>
    <p className="workspace-intro">Record a selected screen, app window, game, or camera. Capture starts only after you press Start and approve the browser's permission prompt. No hidden recording.</p>
    <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Capture setup</strong><small>Choose exactly what you want to record.</small></div><span className={recording ? "workspace-tag good" : "workspace-tag"}>{recording ? "RECORDING" : "READY"}</span></div>
      <div className="video-choice-row">
        <button className={source === "screen" ? "video-choice selected" : "video-choice"} onClick={() => setSource("screen")} disabled={recording}><MonitorUp size={17}/> Screen or game</button>
        <button className={source === "camera" ? "video-choice selected" : "video-choice"} onClick={() => setSource("camera")} disabled={recording}><Camera size={17}/> Camera</button>
      </div>
      <label className="video-check"><input type="checkbox" checked={includeAudio} onChange={e => setIncludeAudio(e.target.checked)} disabled={recording}/> Include available audio</label>
      <div className="video-preview-frame">
        <video ref={previewRef} autoPlay muted playsInline className="video-preview" />
        {!recording && <div className="video-placeholder"><Video size={30}/><span>Capture preview appears here</span></div>}
      </div>
      <div className="video-record-bar">
        <span className="video-status"><i className={recording ? "record-dot live" : "record-dot"}/>{recording ? `REC · ${formatTime(elapsed)}` : status}</span>
        {!recording
          ? <button className="screen-action primary" onClick={startRecording} disabled={busy}><Video size={16}/>{busy ? "Preparing..." : "Start recording"}</button>
          : <button className="screen-action stop" onClick={stopRecording}><Square size={14}/> Stop recording</button>}
      </div>
    </section>
    {previewUrl && <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Latest recording</strong><small>Review before saving.</small></div><span className="workspace-tag good">RECORDED</span></div>
      <video className="video-review" src={previewUrl} controls playsInline />
      <button className="screen-action primary" onClick={downloadRecording}><Download size={16}/> Save recording (.webm)</button>
    </section>}
    <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Capture notes</strong><small>What this first version supports</small></div></div>
      <div className="language-row"><span>Screen, app window, or game capture</span><strong>Supported where browser permits</strong></div>
      <div className="language-row"><span>Camera recording</span><strong>Permission required</strong></div>
      <div className="language-row"><span>Audio</span><strong>Optional, source-dependent</strong></div>
      <div className="language-row"><span>Output format</span><strong>WebM</strong></div>
      <p className="workspace-hint">Some browsers do not expose system audio. Use the source picker to select a tab/window/screen and enable audio there when offered. This studio records footage only; it does not control Roblox, ER:LC, or other games.</p>
    </section>
  </div>;
}

export function VideoEditor() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [selected, setSelected] = useState(0);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("Import one or more video files to begin editing.");
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [playhead, setPlayhead] = useState(0);
  const urlsRef = useRef<string[]>([]);
  const active = clips[selected];

  useEffect(() => () => { urlsRef.current.forEach(url => URL.revokeObjectURL(url)); }, []);

  async function addFiles(files: FileList | File[]) {
    const videoFiles = Array.from(files).filter(file => file.type.startsWith("video/"));
    if (!videoFiles.length) { setStatus("Choose supported video files."); return; }
    const added: Clip[] = [];
    for (const file of videoFiles) {
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      const probe = document.createElement("video");
      probe.preload = "metadata";
      probe.src = url;
      try {
        await new Promise<void>((resolve, reject) => {
          probe.onloadedmetadata = () => resolve();
          probe.onerror = () => reject(new Error("Could not read video metadata."));
        });
        if (Number.isFinite(probe.duration) && probe.duration > 0) {
          added.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, url, start: 0, end: probe.duration, duration: probe.duration });
        } else URL.revokeObjectURL(url);
      } catch { URL.revokeObjectURL(url); }
    }
    if (added.length) {
      setClips(previous => [...previous, ...added]);
      setSelected(clips.length);
      setStatus(`Imported ${added.length} video clip(s). Trim, split, and reorder your timeline.`);
    } else setStatus("None of those files could be opened as video.");
  }

  function updateClip(index: number, patch: Partial<Clip>) {
    setClips(previous => previous.map((clip, i) => {
      if (i !== index) return clip;
      const start = patch.start ?? clip.start;
      const end = patch.end ?? clip.end;
      try { return trimRange(clip, start, end); }
      catch { return clip; }
    }));
  }

  function splitAtPlayhead() {
    const clip = clips[selected];
    const point = playhead;
    if (!clip || point <= clip.start + 0.15 || point >= clip.end - 0.15) {
      setStatus("Move the playhead inside the selected clip before splitting.");
      return;
    }
    let pair: [Clip, Clip];
    try { pair = splitRange(clip, point, `${clip.id}-split-${Date.now()}`); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not split this clip."); return; }
    const [first, second] = pair;
    setClips(previous => previous.flatMap((item, i) => i === selected ? [first, second] : [item]));
    setSelected(selected + 1);
    setStatus("Clip split at the preview playhead.");
  }

  function removeClip(index: number) {
    const removed = clips[index];
    if (!removed) return;
    const next = clips.filter((_, i) => i !== index);
    setClips(next);
    setSelected(Math.max(0, Math.min(next.length - 1, index)));
    setStatus("Clip removed from the edit timeline.");
  }

  function moveClip(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= clips.length) return;
    const next = moveItem(clips, index, direction);
    setClips(next);
    setSelected(target);
  }

  async function exportTimeline() {
    if (!clips.length || exporting) return;
    const video = document.createElement("video");
    video.playsInline = true;
    video.preload = "auto";
    video.muted = false;
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    const context = canvas.getContext("2d");
    const mimeType = supportedWebmType();\n    if (!context || !("captureStream" in canvas) || !mimeType) {
      setStatus("Timeline export is not supported by this browser. Try a current desktop Chrome or Edge.");
      return;
    }
    let audioContext: AudioContext | undefined;
    let source: MediaElementAudioSourceNode | undefined;
    let raf = 0;
    let recorder: MediaRecorder | undefined;
    const chunks: Blob[] = [];
    setExporting(true);
    setProgress(0);
    setStatus("Preparing timeline export. It renders in real time, so keep this tab open.");
    try {
      audioContext = new AudioContext();
      source = audioContext.createMediaElementSource(video);
      const destination = audioContext.createMediaStreamDestination();
      source.connect(destination);
      await audioContext.resume();
      const videoStream = canvas.captureStream(30);
      const combined = new MediaStream([...videoStream.getVideoTracks(), ...destination.stream.getAudioTracks()]);
      const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      recorder = new MediaRecorder(combined, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const draw = () => {
        if (video.readyState >= 2) {
          context!.fillStyle = "#080d17";
          context!.fillRect(0, 0, canvas.width, canvas.height);
          const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
          const width = video.videoWidth * scale;
          const height = video.videoHeight * scale;
          context!.drawImage(video, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
          if (title.trim()) {
            context!.fillStyle = "rgba(5,10,20,.72)";
            context!.fillRect(0, canvas.height - 150, canvas.width, 150);
            context!.fillStyle = "#ffffff";
            context!.font = "bold 48px sans-serif";
            context!.fillText(title.slice(0, 70), 72, canvas.height - 75, canvas.width - 144);
          }
        }
        raf = requestAnimationFrame(draw);
      };
      draw();
      recorder.start(500);
      for (let index = 0; index < clips.length; index++) {
        const clip = clips[index];
        setProgress(Math.round(index / clips.length * 100));
        video.pause();
        const metadataReady = waitFor(video, "loadedmetadata");
        video.src = clip.url;
        await metadataReady;
        if (Math.abs(video.currentTime - clip.start) >= 0.05) {
          const seekReady = waitFor(video, "seeked");
          video.currentTime = clip.start;
          await seekReady;
        }
        await video.play();
        await new Promise<void>((resolve, reject) => {
          const check = () => {
            if (video.currentTime >= clip.end || video.ended) { video.pause(); resolve(); }
            else if (video.error) reject(new Error("A clip failed while exporting."));
            else window.setTimeout(check, 40);
          };
          check();
        });
      }
      recorder.stop();
      await new Promise<void>(resolve => { if (recorder!.state === "inactive") resolve(); else recorder!.onstop = () => resolve(); });
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      if (!blob.size) throw new Error("The exported video was empty.");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "skydive-edited-video.webm";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setProgress(100);
      setStatus("Timeline export complete. Your edited WebM download has started.");
    } catch (error) {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      setStatus(error instanceof Error ? error.message : "Timeline export failed.");
    } finally {
      cancelAnimationFrame(raf);
      video.pause();
      video.removeAttribute("src");
      video.load();
      source?.disconnect();
      await audioContext?.close().catch(() => undefined);
      setExporting(false);
    }
  }

  return <div className="workspace-page video-workspace">
    <div className="eyebrow">EDIT · MULTI-CLIP TIMELINE</div>
    <h1>Video <span>editor</span></h1>
    <p className="workspace-intro">Import footage, trim in/out points, split clips, reorder the timeline, add a title overlay, and export a rendered video. Export runs in real time in your browser.</p>
    <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Media library</strong><small>{clips.length} clip(s) in this edit</small></div><button className="screen-action primary" onClick={() => fileInput.current?.click()}><Upload size={15}/> Import videos</button><input ref={fileInput} type="file" accept="video/*" multiple hidden onChange={e => { if (e.target.files) void addFiles(e.target.files); e.currentTarget.value = ""; }}/></div>
      {clips.length === 0 ? <div className="video-empty"><Film size={30}/><strong>Your timeline is empty</strong><span>Import video files to start a project.</span></div> : <div className="video-editor-layout">
        <div className="video-player-column">
          <video ref={previewRef} key={active?.id} src={active?.url} className="video-review" controls playsInline onTimeUpdate={e => setPlayhead(e.currentTarget.currentTime)} onLoadedMetadata={e => { if (active) { e.currentTarget.currentTime = active.start; setPlayhead(active.start); } }}/>
          <div className="video-trim-grid">
            <label>In point (sec)<input type="number" min={0} max={active?.end ?? 0} step={0.1} value={active?.start ?? 0} onChange={e => active && updateClip(selected, { start: Math.max(0, Math.min(Number(e.target.value), active.end - 0.1)) })}/></label>
            <label>Out point (sec)<input type="number" min={(active?.start ?? 0) + 0.1} max={active?.duration ?? 0} step={0.1} value={active?.end ?? 0} onChange={e => active && updateClip(selected, { end: Math.min(active.duration, Math.max(active.start + 0.1, Number(e.target.value))) })}/></label>
          </div>
          <div className="video-actions">
            <button className="screen-action" onClick={splitAtPlayhead}><Scissors size={15}/> Split at playhead</button>
            <button className="screen-action stop" onClick={() => removeClip(selected)}><Trash2 size={15}/> Remove clip</button>
          </div>
        </div>
        <div className="video-timeline">
          <strong>Timeline · drag-free clip order</strong>
          {clips.map((clip, index) => <div key={clip.id} className={index === selected ? "timeline-clip active" : "timeline-clip"}>
            <button className="timeline-select" onClick={() => { setSelected(index); setPlayhead(clip.start); }}>{index + 1}. {clip.file.name}<small>{formatTime(clip.start)} – {formatTime(clip.end)} · {formatTime(clip.end - clip.start)}</small></button>
            <div className="timeline-move"><button onClick={() => moveClip(index, -1)} disabled={index === 0} aria-label="Move clip up">↑</button><button onClick={() => moveClip(index, 1)} disabled={index === clips.length - 1} aria-label="Move clip down">↓</button></div>
          </div>)}
          <label className="settings-label">Title overlay (optional)</label>
          <input className="settings-input" value={title} maxLength={70} onChange={e => setTitle(e.target.value)} placeholder="Add a title to the exported video"/>
          <button className="screen-action primary export-video" onClick={exportTimeline} disabled={exporting || !clips.length}><Clapperboard size={16}/>{exporting ? "Rendering timeline..." : "Export edited timeline"}</button>
          {exporting && <div className="video-progress"><span style={{ width: `${progress}%` }}/></div>}
          <p className="workspace-hint">{status}</p>
        </div>
      </div>}
    </section>
    <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Editing tools</strong><small>Included in this initial editor</small></div></div>
      <div className="language-row"><span>Import multiple video clips</span><strong>Ready</strong></div>
      <div className="language-row"><span>Trim in/out points</span><strong>Ready</strong></div>
      <div className="language-row"><span>Split and reorder clips</span><strong>Ready</strong></div>
      <div className="language-row"><span>Title overlay and WebM export</span><strong>Ready</strong></div>
      <div className="language-row"><span>Transitions, advanced effects, captions, multi-track audio mixing</span><strong>Not implemented yet</strong></div>
      <p className="workspace-hint">Export uses real-time browser rendering and may take as long as the edited footage. Keep this tab open until the download begins. Original source files are not modified.</p>
    </section>
  </div>;
}

export default function VideoStudio({ mode }: { mode: Mode }) {
  return mode === "record" ? <VideoRecorder /> : <VideoEditor />;
}
