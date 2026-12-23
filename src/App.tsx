import { useState } from "react";
import ScreenCapture from "./screen/ScreenCapture";
import InstallPrompt from "./pwa/InstallPrompt";
import {
  Activity, ArrowUp, Check, ChevronDown, CircleHelp,
  Eye, LockKeyhole, Paperclip, Pause, ShieldCheck,
  Sparkles, Square, X, BrainCircuit, Code2, Palette, Database, Cpu, Terminal, FileCode, FolderKanban
} from "lucide-react";

type Approval = {
  title: string;
  detail: string;
  target: string;
};

const demoApproval: Approval = {
  title: "Send a message",
  detail: "This is a simulated request. No message will be sent.",
  target: "Demo recipient · “Hey, just checking in!”"
};

export default function App() {
  const [message, setMessage] = useState("");
  const [page, setPage] = useState<"assistant" | "settings" | "training" | "design" | "coding" | "livery" | "screen">("assistant");
  const [approval, setApproval] = useState<Approval | null>(null);
  const [notice, setNotice] = useState("Skydive local model foundation is being prepared. No external AI provider is connected.");
  const [sending, setSending] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState("Python");
  const [codeDraft, setCodeDraft] = useState("def greet(name):\n    return f\"Hello, {name}!\"\n\nprint(greet(\"Skydive\"))");
  const [primaryColor, setPrimaryColor] = useState("#152b52");
  const [accentColor, setAccentColor] = useState("#e8edf5");
  const [vehicleText, setVehicleText] = useState("STATE PATROL");
  async function sendMessage() {
    const prompt = message.trim();
    if (!prompt || sending) return;
    setSending(true);
    setMessage("");
    setNotice("Skydive's from-scratch model is being built. Its weights are randomly initialized and it is not ready to answer yet. Train and evaluate the local model before enabling chat.");
    setSending(false);
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Sparkles size={19} /></div><span>skydive<span className="brand-ai"> AI</span></span></div>
        <button className="new-chat" onClick={() => { setApproval(null); setNotice("New demo session started."); }}>
          <span>＋</span> New session <kbd>⌘ K</kbd>
        </button>
        <div className="side-label">WORKSPACE</div>
        <button className={`side-item ${page === "assistant" ? "active" : ""}`} onClick={() => setPage("assistant")}><Activity size={16} /> Assistant</button>
        <button className={`side-item ${page === "training" ? "active" : ""}`} onClick={() => setPage("training")}><BrainCircuit size={16} /> Training</button>
        <button className={`side-item ${page === "design" ? "active" : ""}`} onClick={() => setPage("design")}><Palette size={16} /> Design studio</button>
        <button className={`side-item ${page === "screen" ? "active" : ""}`} onClick={() => setPage("screen")}><Eye size={16} /> Screen sharing</button>
        <button className={`side-item ${page === "settings" ? "active" : ""}`} onClick={() => setPage("settings")}><ShieldCheck size={16} /> Settings & safety</button>
        <div className="sidebar-bottom">
          <div className="connection"><span className="status-dot" /> Local preview</div>
          <div className="profile"><div className="avatar">S</div><div><strong>Skydive workspace</strong><small>Local preview</small></div><ChevronDown size={15} /></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="mode"><span className="mode-dot" /> {page === "training" ? "Training" : page === "design" ? "Design studio" : page === "coding" ? "Coding workspace" : page === "livery" ? "Livery lab" : page === "screen" ? "Screen sharing" : page === "settings" ? "Settings & safety" : "Assistant"} <ChevronDown size={14} /></div>
          <div className="top-actions"><InstallPrompt /><span className="demo-pill"><span /> MODEL OFFLINE</span><button className="icon-button" aria-label="Help" onClick={() => setNotice("Skydive is currently a UI prototype. It does not capture your screen or control your computer.")}><CircleHelp size={18} /></button></div>
        </header>

        <div className={`content ${page === "settings" ? "settings-content" : ""}`}>
          {page === "screen" ? <ScreenCapture /> : page === "settings" ? (
            <div className="settings-page">
              <div className="eyebrow">PREFERENCES</div>
              <h1>Settings <span>& safety</span></h1>
              <p className="settings-intro">Choose how Skydive connects to AI providers and protects your device.</p>
              <section className="settings-card">
                <div className="settings-card-head"><div><strong>Local AI model</strong><small>Built and trained by the Skydive project.</small></div><span className="settings-status">NOT TRAINED</span></div>
                <div className="permission-row"><Sparkles size={17} /><div><strong>Architecture</strong><small>Decoder-only Transformer with a byte-level tokenizer, initialized from random weights.</small></div></div>
                <div className="permission-row"><Activity size={17} /><div><strong>Training pipeline</strong><small>Local Python + PyTorch training. No hosted model API or pretrained weights.</small></div></div>
                <div className="permission-row"><LockKeyhole size={17} /><div><strong>Data control</strong><small>Training data must be reviewed, appropriately licensed, and stored locally.</small></div></div>
                <p className="settings-hint">This is a research prototype, not yet capable. It must be trained and evaluated before chat is enabled.</p>
              </section>
              <section className="settings-card"><div className="settings-card-head"><div><strong>Device permissions</strong><small>Skydive is read-only until you explicitly enable capabilities.</small></div><span className="settings-status">OFF</span></div><div className="permission-row"><Eye size={17} /><div><strong>Screen awareness</strong><small>User-triggered screen/window selection and manual screenshots. AI analysis is not connected yet.</small></div></div><div className="permission-row"><Pause size={17} /><div><strong>Computer control</strong><small>Disabled. No mouse or keyboard actions are available.</small></div></div><div className="permission-row"><ShieldCheck size={17} /><div><strong>Approval gate</strong><small>Prototype policy exists. Native enforcement is still required.</small></div></div></section>
              <button className="back-button" onClick={() => setPage("assistant")}>← Back to assistant</button>
            </div>
          ) : page === "training" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 1 · MODEL DEVELOPMENT</div>
              <h1>Training <span>workspace</span></h1>
              <p className="workspace-intro">The local model is still randomly initialized until you run training on your computer. Dataset splitting and held-out validation are now part of the pipeline.</p>
              <div className="metric-grid">
                <div className="metric-card"><Database size={18}/><strong>3,000</strong><small>Dataset rows</small></div>
                <div className="metric-card"><Code2 size={18}/><strong>3</strong><small>Languages</small></div>
                <div className="metric-card"><Cpu size={18}/><strong>Not started</strong><small>Training status</small></div>
              </div>
              <section className="workspace-card">
                <div className="workspace-card-head"><div><strong>Dataset validation</strong><small>Latest repository inspection</small></div><span className="workspace-tag good">STRUCTURE CHECKED</span></div>
                <div className="language-row"><span>Python</span><strong>1,000 examples</strong></div>
                <div className="language-row"><span>JavaScript</span><strong>1,000 examples</strong></div>
                <div className="language-row"><span>Java</span><strong>1,000 examples</strong></div>
                <div className="language-row"><span>Train / validation / test</span><strong>2,400 / 300 / 300</strong></div>
                <p className="workspace-hint">All 3,000 JSONL records parsed and include task, reference-solution, and test sections. The examples are parameterized starter exercises, not 3,000 independently authored programs.</p>
              </section>
              <section className="workspace-card">
                <div className="workspace-card-head"><div><strong>Run training on your computer</strong><small>After installing the dependencies from the laptop setup guide</small></div><span className="workspace-tag">LOCAL ONLY</span></div>
                <div className="command-line"><code>python -m model.prepare_dataset</code><button onClick={() => { navigator.clipboard?.writeText("python -m model.prepare_dataset"); setNotice("Dataset preparation command copied if clipboard access is available."); }}>Copy</button></div>
                <div className="command-line"><code>python -m pytest</code><button onClick={() => { navigator.clipboard?.writeText("python -m pytest"); setNotice("Test command copied if clipboard access is available."); }}>Copy</button></div>
                <div className="command-line"><code>python -m model.train --device auto</code><button onClick={() => { navigator.clipboard?.writeText("python -m model.train --device auto"); setNotice("Training command copied if clipboard access is available."); }}>Copy</button></div>
                <div className="language-row"><span>Checkpoint selection</span><strong>Best validation loss</strong></div>
                <div className="command-line"><code>python -m model.generate --prompt "def " --tokens 80</code><button onClick={() => { navigator.clipboard?.writeText('python -m model.generate --prompt "def " --tokens 80'); setNotice("Generation command copied if clipboard access is available."); }}>Copy</button></div>
                <p className="workspace-hint">A successful run will create a local checkpoint. Training loss alone does not prove coding ability; generated code must pass held-out tests.</p>
              </section>
            </div>
          ) : page === "coding" ? (
            <div className="workspace-page">
              <div className="eyebrow">BUILD · CODE WORKSPACE</div>
              <h1>Code <span>workspace</span></h1>
              <p className="workspace-intro">A focused place to draft code. The editor is interactive; execution and AI-generated fixes remain disabled until the local model and sandbox are connected.</p>
              <section className="editor-shell">
                <div className="editor-toolbar"><div className="editor-file"><FileCode size={15}/> main.{codeLanguage === "Python" ? "py" : codeLanguage === "JavaScript" ? "js" : "java"}</div><select value={codeLanguage} onChange={e => setCodeLanguage(e.target.value)}><option>Python</option><option>JavaScript</option><option>Java</option></select></div>
                <textarea className="code-editor" spellCheck={false} value={codeDraft} onChange={e => setCodeDraft(e.target.value)} aria-label="Code editor"/>
                <div className="editor-footer"><span><span className="status-dot"/> Draft stored in this session</span><button onClick={() => { navigator.clipboard?.writeText(codeDraft); setNotice("Code copied if clipboard access is available."); }}>Copy code</button></div>
              </section>
              <section className="workspace-card"><div className="workspace-card-head"><div><strong>Build & test status</strong><small>Execution is deliberately locked until sandbox integration is verified.</small></div><span className="workspace-tag">NOT CONNECTED</span></div><div className="language-row"><span>Editor</span><strong>Interactive</strong></div><div className="language-row"><span>Local model</span><strong>Not trained</strong></div><div className="language-row"><span>Docker sandbox</span><strong>Not connected to UI</strong></div><p className="workspace-hint">Never run generated code directly on your computer. The future Run action must use the isolated Docker runner and show you the results.</p></section>
            </div>
          ) : page === "livery" ? (
            <div className="workspace-page">
              <div className="eyebrow">CREATE · VEHICLE GRAPHICS</div>
              <h1>Livery <span>lab</span></h1>
              <p className="workspace-intro">Explore a basic patrol-vehicle color concept. This is a live visual mockup, not a finished UV-mapped vehicle texture or ER:LC-ready export.</p>
              <div className="livery-layout">
                <section className="livery-preview">
                  <div className="preview-topline"><span>VEHICLE CONCEPT</span><span>LIVE PREVIEW</span></div>
                  <svg viewBox="0 0 720 300" role="img" aria-label="Side view concept of a patrol sedan with editable colors">
                    <ellipse cx="360" cy="248" rx="290" ry="18" fill="#050914" opacity=".75"/>
                    <path d="M92 206 L115 160 Q130 137 185 127 L250 83 Q278 65 342 65 L475 65 Q514 68 548 112 L594 145 Q627 151 646 184 L652 215 L620 231 L104 231 Z" fill={primaryColor} stroke="#a9b9d9" strokeWidth="4"/>
                    <path d="M265 88 Q284 75 342 75 L390 75 L390 135 L210 135 Z M402 75 L471 75 Q500 78 528 119 L402 135 Z" fill="#9fb4d2" opacity=".8" stroke="#dce7f8" strokeWidth="3"/>
                    <path d="M112 177 L635 177 L646 208 L105 208 Z" fill={accentColor}/>
                    <path d="M113 184 L642 184" stroke={primaryColor} strokeWidth="8"/>
                    <rect x="320" y="51" width="92" height="13" rx="6" fill="#e7edf7"/><rect x="332" y="43" width="30" height="8" rx="3" fill="#e65a5a"/><rect x="370" y="43" width="30" height="8" rx="3" fill="#568cff"/>
                    <circle cx="218" cy="226" r="43" fill="#111827" stroke="#8996ad" strokeWidth="7"/><circle cx="218" cy="226" r="17" fill="#9aa7bc"/>
                    <circle cx="536" cy="226" r="43" fill="#111827" stroke="#8996ad" strokeWidth="7"/><circle cx="536" cy="226" r="17" fill="#9aa7bc"/>
                    <text x="365" y="173" textAnchor="middle" fill={accentColor} fontSize="23" fontWeight="800" letterSpacing="3">{vehicleText.toUpperCase().slice(0,18)}</text>
                    <text x="365" y="198" textAnchor="middle" fill={accentColor} fontSize="10" fontWeight="700" letterSpacing="4">EMERGENCY SERVICES</text>
                  </svg>
                  <div className="preview-caption">Generic sedan silhouette · concept only</div>
                </section>
                <section className="workspace-card livery-controls"><strong>Design controls</strong><label className="settings-label">Primary body color</label><input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)}/><label className="settings-label">Stripe color</label><input type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)}/><label className="settings-label">Door text</label><input className="settings-input" value={vehicleText} maxLength={18} onChange={e => setVehicleText(e.target.value)} placeholder="Agency name"/><button className="connect-button active-connect" onClick={() => { setPrimaryColor("#152b52"); setAccentColor("#e8edf5"); setVehicleText("STATE PATROL"); }}>Reset concept</button><p className="workspace-hint">Next production step: create accurate vehicle templates, UV layouts, decals, and export formats with rights-cleared assets.</p></section>
              </div>
            </div>
          ) : page === "design" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 2 · PRODUCT DESIGN</div>
              <h1>Design <span>studio</span></h1>
              <p className="workspace-intro">The first Skydive product map. Open a workspace to explore its current interface and see clearly which capabilities still need implementation.</p>
              <div className="design-hero"><div className="design-orb"><Sparkles size={28}/></div><div><span className="workspace-tag good">DESIGN SYSTEM</span><h2>One workspace.<br/><span>Many capabilities.</span></h2><p>Dark graphite surfaces, electric blue accents, clear status, and controls that stay understandable.</p></div></div>
              <div className="design-grid">
                <button className="design-tile" onClick={() => setPage("assistant")}><div className="design-tile-icon"><BrainCircuit size={20}/></div><strong>AI assistant</strong><small>Chat surface, model status, and conversation entry point.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("coding")}><div className="design-tile-icon"><Code2 size={20}/></div><strong>Coding workspace</strong><small>Interactive code editor and build/test status.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("livery")}><div className="design-tile-icon"><Palette size={20}/></div><strong>Livery design lab</strong><small>Editable vehicle concept colors and agency lettering.</small><span>OPEN WORKSPACE ↗</span></button>
                <div className="design-tile"><div className="design-tile-icon"><FolderKanban size={20}/></div><strong>Project center</strong><small>Project organization and saved files.</small><span>DESIGN SPEC READY · NOT BUILT</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Terminal size={20}/></div><strong>Build & test</strong><small>Sandbox runs, logs, regression results, and patch review.</small><span>DESIGN SPEC READY · NOT CONNECTED</span></div>
                <button className="design-tile" onClick={() => setPage("settings")}><div className="design-tile-icon"><ShieldCheck size={20}/></div><strong>Control center</strong><small>Permissions, approvals, privacy, and safety controls.</small><span>OPEN SETTINGS ↗</span></button>
              </div>
            </div>          ) : (
          <>
          <div className="welcome">
            <div className="welcome-icon"><Sparkles size={24} /></div>
            <div className="eyebrow">YOUR DESKTOP, WITH A COPILOT</div>
            <h1>What can I help you<br /><span>get done?</span></h1>
            <p>Skydive AI is being built to understand your screen and assist with tasks, while keeping you in control.</p>
          </div>

          <div className="capability-grid">
            <div className="capability"><Eye size={18} /><strong>Screen awareness</strong><span>Only when you allow it</span></div>
            <div className="capability"><LockKeyhole size={18} /><strong>Approval first</strong><span>You confirm important actions</span></div>
            <div className="capability"><Pause size={18} /><strong>Always in control</strong><span>Pause or stop at any time</span></div>
          </div>

          <div className="notice"><ShieldCheck size={17} /><span>{notice}</span></div>

          {approval && (
            <div className="approval-card">
              <div className="approval-heading"><div className="approval-icon"><ShieldCheck size={18} /></div><div><strong>Approval required</strong><small>Review this simulated action</small></div><span className="pending">PENDING</span></div>
              <h3>{approval.title}</h3><p>{approval.detail}</p><div className="approval-target">{approval.target}</div>
              <div className="approval-actions">
                <button className="deny" onClick={() => { setApproval(null); setNotice("Action denied. Nothing was sent."); }}><X size={15} /> Deny</button>
                <button className="approve" onClick={() => { setApproval(null); setNotice("Demo approval recorded only. No real action was performed."); }}><Check size={15} /> Approve demo</button>
              </div>
            </div>
          )}

          <div className="prompt-area">
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Ask Skydive anything..." rows={2} disabled={sending} />
            <div className="prompt-footer"><div className="prompt-tools"><button className="tool-button" aria-label="Attach file" onClick={() => setNotice("File attachments are not available in this prototype.")}><Paperclip size={17} /></button><span className="safe-label"><LockKeyhole size={12} /> Private by design</span></div><button className="send-button" aria-label="Send message" onClick={sendMessage} disabled={sending || !message.trim()}>{sending ? <span className="send-spinner" /> : <ArrowUp size={18} />}</button></div>
          </div>
          <div className="quick-actions">
            <button onClick={() => setPage("screen")}><Eye size={14} /> Understand my screen</button>
            <button onClick={() => setApproval(demoApproval)}><ShieldCheck size={14} /> Preview approval flow</button>
            <button onClick={() => setNotice("Emergency stop is reserved for the native desktop companion. No actions are running.")}><Square size={13} /> Emergency stop</button>
          </div>
          <div className="footer-note"><LockKeyhole size={12} /> No real computer actions are enabled in this preview.</div>
          </>
          )}
        </div>
      </section>
    </main>
  );
}
