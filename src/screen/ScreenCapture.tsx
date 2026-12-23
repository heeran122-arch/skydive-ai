import { useEffect, useRef, useState } from "react";
import { Camera, MonitorUp, Square, ShieldCheck, ScanText, FileCode2, Download, AlertTriangle } from "lucide-react";
import { createWorker } from "tesseract.js";
import { invoke } from "@tauri-apps/api/core";

type Finding = { title: string; detail: string; severity: "error" | "warning" };

function findVisibleErrors(text: string): Finding[] {
  const patterns: Array<[RegExp, string, string]> = [
    [/\b(?:SyntaxError|IndentationError|TabError)\b[^\n]*/gi, "Syntax problem", "error"],
    [/\b(?:TypeError|ReferenceError|NameError|AttributeError)\b[^\n]*/gi, "Runtime or name error", "error"],
    [/\b(?:ModuleNotFoundError|ImportError|Cannot find module)\b[^\n]*/gi, "Missing module or import", "error"],
    [/\b(?:error TS\d+|TS\d+:)[^\n]*/gi, "TypeScript error", "error"],
    [/\b(?:FAIL|FAILED|Build failed|Compilation failed)\b[^\n]*/gi, "Failed build or test", "error"],
    [/\b(?:warning|deprecated)\b[^\n]*/gi, "Warning", "warning"]
  ];
  const found: Finding[] = [];
  for (const [pattern, title, severity] of patterns) {
    for (const match of text.matchAll(pattern)) {
      const line = (match[0] || "").trim().slice(0, 240);
      if (line && !found.some(item => item.detail === line)) found.push({ title, detail: line, severity: severity as Finding["severity"] });
    }
  }
  return found.slice(0, 20);
}

export default function ScreenCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("Screen sharing is off. Nothing is being captured.");
  const [ocrText, setOcrText] = useState("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionStatus, setVisionStatus] = useState("Checking local Ollama availability...");
  const [visionReady, setVisionReady] = useState(false);
  const [visionPrompt, setVisionPrompt] = useState("Explain what is on my screen. Look for coding errors, explain their likely cause, and suggest the smallest safe fix.");
  const [visionAnswer, setVisionAnswer] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileText, setFileText] = useState("");
  const [fileStatus, setFileStatus] = useState("Choose a code file to review and edit a local copy.");

  useEffect(() => {
    let mounted = true;
    invoke<{ ollamaRunning: boolean; modelReady: boolean; requiredModel: string; message: string }>("check_vision_status")
      .then(result => {
        if (!mounted) return;
        setVisionReady(result.modelReady);
        setVisionStatus(result.message);
      })
      .catch(error => {
        if (!mounted) return;
        setVisionReady(false);
        setVisionStatus(typeof error === "string" ? error : "Full AI vision requires the Skydive desktop app and a running local Ollama installation.");
      });
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus("Screen capture is unavailable in this desktop webview or browser.");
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
        setPreview("");
        setOcrText("");
        setFindings([]);
        setStatus("Screen sharing stopped.");
      }, { once: true });
      setActive(true);
      setStatus("Screen selected. Capture a screenshot to inspect visible text and errors.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Screen sharing was cancelled or unavailable.");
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
    setPreview(canvas.toDataURL("image/png"));
    setOcrText("");
    setFindings([]);
    setStatus("Screenshot captured locally. Run text and error detection when ready.");
  }

  async function inspectScreenshot() {
    if (!preview || analyzing) return;
    setAnalyzing(true);
    setStatus("Reading visible text locally with OCR. This may take a moment.");
    let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
    try {
      worker = await createWorker("eng");
      const result = await worker.recognize(preview);
      const text = result.data.text.trim();
      setOcrText(text);
      const detected = findVisibleErrors(text);
      setFindings(detected);
      setStatus(text ? `OCR finished. Read ${text.length} characters and found ${detected.length} possible issue(s).` : "OCR finished but could not read clear text.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "OCR could not inspect this screenshot.");
    } finally {
      await worker?.terminate();
      setAnalyzing(false);
    }
  }

  async function analyzeWithVision() {
    if (!preview || visionBusy) return;
    setVisionBusy(true);
    setVisionAnswer("");
    setStatus("Sending this screenshot to the local vision model on this computer...");
    try {
      const answer = await invoke<string>("analyze_screen", {
        imageBase64: preview,
        prompt: visionPrompt
      });
      setVisionAnswer(answer);
      setStatus("Local vision analysis finished. Review its observations before acting.");
    } catch (error) {
      setStatus(typeof error === "string" ? error : error instanceof Error ? error.message : "Local vision analysis failed.");
    } finally {
      setVisionBusy(false);
    }
  }

  function stopSharing() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setActive(false);
    setPreview("");
    setOcrText("");
    setFindings([]);
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("Screen sharing stopped. No screen capture is active.");
  }

  async function openCodeFile(file?: File) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setFileStatus("For safety, this editor accepts files up to 2 MB.");
      return;
    }
    try {
      setFileText(await file.text());
      setFileName(file.name);
      setFileStatus("File loaded into an editable local copy. Original file has not been changed.");
    } catch {
      setFileStatus("Could not read that file.");
    }
  }

  function downloadEditedFile() {
    if (!fileName) return;
    const blob = new Blob([fileText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
    setFileStatus("Edited copy exported. Review it before replacing your original file.");
  }

  return (
    <div className="workspace-page">
      <div className="eyebrow">SCREEN AWARENESS · USER CONTROLLED</div>
      <h1>Screen <span>understanding</span></h1>
      <p className="workspace-intro">Select a screen, capture a still, and run local OCR to read visible text and flag common error messages. No background monitoring.</p>
      <section className="workspace-card">
        <div className="workspace-card-head"><div><strong>Screen capture</strong><small>Choose what Skydive can inspect.</small></div><span className={active ? "workspace-tag good" : "workspace-tag"}>{active ? "SHARING ACTIVE" : "OFF"}</span></div>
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
        <div className="workspace-card-head"><div><strong>Latest screenshot</strong><small>Held locally in this session.</small></div><span className="workspace-tag good">CAPTURED</span></div>
        <img className="screen-preview" src={preview} alt="Screenshot captured from the selected screen"/>
        <button className="screen-action primary" disabled={analyzing} onClick={inspectScreenshot}><ScanText size={16}/>{analyzing ? "Reading screen..." : "Read text and find errors"}</button>
        <p className="workspace-hint">OCR reads visible text. Full visual analysis uses the local vision model configured below.</p>
        <div className="vision-panel">
          <strong>Full visual analysis</strong>
          <p className="workspace-hint">{visionStatus}</p>
          {!visionReady && <div className="workspace-hint">Setup: install Ollama from ollama.com, open it, then run <code>ollama pull qwen2.5vl:3b</code> in Terminal or PowerShell. Return here and reload this page. The model runs on this computer.</div>}
          <button className="screen-action" onClick={() => invoke("check_vision_status").then((result: any) => { setVisionReady(Boolean(result.modelReady)); setVisionStatus(result.message || "Vision status checked."); }).catch(error => setVisionStatus(typeof error === "string" ? error : "Could not reach local Ollama."))}>Check local vision setup</button>
          <textarea className="vision-prompt" value={visionPrompt} onChange={event => setVisionPrompt(event.target.value)} aria-label="Vision analysis instructions" rows={3}/>
          <button className="screen-action primary" disabled={visionBusy || !visionReady} onClick={analyzeWithVision}><ScanText size={16}/>{visionBusy ? "Analyzing screenshot..." : "Understand this screen with AI"}</button>
          {visionAnswer && <div className="vision-answer"><strong>Skydive vision analysis</strong><pre>{visionAnswer}</pre></div>}
        </div>

        {findings.length > 0 && <div className="screen-findings"><strong><AlertTriangle size={15}/> Possible issues detected</strong>{findings.map((item, index) => <div className="finding" key={index}><b>{item.title}</b><code>{item.detail}</code></div>)}</div>}
        {ocrText && <details className="ocr-details"><summary>Show all recognized text</summary><pre>{ocrText}</pre></details>}
      </section>}
      <section className="workspace-card">
        <div className="workspace-card-head"><div><strong>Code file editor</strong><small>Open a file, make edits, and export a reviewed copy.</small></div><span className="workspace-tag">LOCAL COPY</span></div>
        <label className="screen-action primary file-picker"><FileCode2 size={16}/> Choose code file<input type="file" accept=".py,.js,.jsx,.ts,.tsx,.java,.json,.html,.css,.rs,.go,.txt,.md" onChange={event => openCodeFile(event.target.files?.[0])}/></label>
        {fileName && <><div className="language-row"><span>Editing</span><strong>{fileName}</strong></div><textarea className="code-editor screen-file-editor" spellCheck={false} value={fileText} onChange={event => setFileText(event.target.value)} aria-label="Selected code file editor"/><button className="screen-action primary" onClick={downloadEditedFile}><Download size={16}/> Export edited copy</button></>}
        <p className="workspace-hint">{fileStatus} Direct in-place filesystem writes and automatic AI-generated patches are not enabled yet.</p>
      </section>
      <section className="workspace-card">
        <div className="workspace-card-head"><div><strong>Capability status</strong><small>Current implementation, without pretending unfinished parts work.</small></div></div>
        <div className="language-row"><span>Screen/window selection</span><strong>Implemented</strong></div>
        <div className="language-row"><span>Local OCR text recognition</span><strong>Implemented</strong></div>
        <div className="language-row"><span>Common error pattern detection</span><strong>Implemented</strong></div>
        <div className="language-row"><span>Full AI visual reasoning</span><strong>Local Ollama model integration added</strong></div>
        <div className="language-row"><span>Direct file writes / automatic fixes</span><strong>Not enabled</strong></div>
      </section>
    </div>
  );
}
