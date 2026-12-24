import { useState } from "react";
import ScreenCapture from "./screen/ScreenCapture";
import AssistantChat from "./assistant/AssistantChat";
import InstallPrompt from "./pwa/InstallPrompt";
import LiveryStudio from "./livery/LiveryStudio";
import VideoStudio from "./video/VideoStudio";
import VexaMark from "./components/VexaMark";
import {
  Activity, Check, ChevronDown, CircleHelp,
  Eye, LockKeyhole, Pause, ShieldCheck,
  Sparkles, X, BrainCircuit, Code2, Palette, Database, Cpu, Terminal, FileCode, FolderKanban, Film, Video
} from "lucide-react";

type Approval = {
  title: string;
  detail: string;
  target: string;
};


export default function App() {
  const [page, setPage] = useState<"assistant" | "settings" | "training" | "design" | "coding" | "livery" | "screen" | "filming" | "video">("assistant");
  const [approval, setApproval] = useState<Approval | null>(null);
  const [notice, setNotice] = useState("Vexa local model foundation is being prepared. No external AI provider is connected.");
  const [codeLanguage, setCodeLanguage] = useState("Python");
  const [codeDraft, setCodeDraft] = useState("def greet(name):\n    return f\"Hello, {name}!\"\n\nprint(greet(\"Vexa\"))");

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><VexaMark size={24} /></div><span>VEXA<span className="brand-ai"> AI</span></span></div>
        <button className="new-chat" onClick={() => { setApproval(null); setNotice("New demo session started."); }}>
          <span>＋</span> New session <kbd>⌘ K</kbd>
        </button>
        <div className="side-label">WORKSPACE</div>
        <button className={`side-item ${page === "assistant" ? "active" : ""}`} onClick={() => setPage("assistant")}><Activity size={16} /> Assistant</button>
        <button className={`side-item ${page === "training" ? "active" : ""}`} onClick={() => setPage("training")}><BrainCircuit size={16} /> Training</button>
        <button className={`side-item ${page === "design" ? "active" : ""}`} onClick={() => setPage("design")}><Palette size={16} /> Design studio</button>
        <button className={`side-item ${page === "livery" ? "active" : ""}`} onClick={() => setPage("livery")}><Palette size={16} /> Livery lab</button>
        <button className={`side-item ${page === "screen" ? "active" : ""}`} onClick={() => setPage("screen")}><Eye size={16} /> My screen</button>
        <button className={`side-item ${page === "filming" ? "active" : ""}`} onClick={() => setPage("filming")}><Video size={16} /> Filming studio</button>
        <button className={`side-item ${page === "video" ? "active" : ""}`} onClick={() => setPage("video")}><Film size={16} /> Video editor</button>
        <button className={`side-item ${page === "settings" ? "active" : ""}`} onClick={() => setPage("settings")}><ShieldCheck size={16} /> Settings & safety</button>
        <div className="sidebar-bottom">
          <details className="download-menu">
            <summary className="download-link">↓ Download Vexa AI</summary>
            <div className="download-options">
              <a href="https://github.com/heeran122-arch/skydive-ai/releases" target="_blank" rel="noreferrer">View Vexa AI installers and release notes</a>
              <span className="download-unavailable">New Vexa-branded Windows, macOS, and Linux packages are being built and will appear on the releases page after validation.</span>
            </div>
          </details>
          <div className="connection"><span className="status-dot" /> Local preview</div>
          <div className="profile"><div className="avatar">S</div><div><strong>Vexa workspace</strong><small>Local preview</small></div><ChevronDown size={15} /></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="mode"><span className="mode-dot" /> {page === "training" ? "Training" : page === "design" ? "Design studio" : page === "coding" ? "Coding workspace" : page === "livery" ? "Livery lab" : page === "screen" ? "My screen" : page === "filming" ? "Filming studio" : page === "video" ? "Video editor" : page === "settings" ? "Settings & safety" : "Assistant"} <ChevronDown size={14} /></div>
          <div className="top-actions"><InstallPrompt /><span className="demo-pill"><span /> LOCAL MODEL</span><button className="icon-button" aria-label="Help" onClick={() => setNotice("Share your screen in My screen to let local vision inspect it. Mouse and keyboard control are not enabled yet.")}><CircleHelp size={18} /></button></div>
        </header>

        <div className={`content ${page === "settings" ? "settings-content" : ""}`}>
          {page === "assistant" ? <AssistantChat /> : page === "screen" ? <ScreenCapture /> : page === "filming" ? <VideoStudio mode="record" /> : page === "video" ? <VideoStudio mode="edit" /> : page === "settings" ? (
            <div className="settings-page">
              <div className="eyebrow">PREFERENCES</div>
              <h1>Settings <span>& safety</span></h1>
              <p className="settings-intro">Choose how Vexa connects to AI providers and protects your device.</p>
              <section className="settings-card">
                <div className="settings-card-head"><div><strong>Local AI model</strong><small>Separate local Ollama model. Not trained by Vexa.</small></div><span className="settings-status">NOT TRAINED</span></div>
                <div className="permission-row"><Sparkles size={17} /><div><strong>Architecture</strong><small>Vexa research model: decoder-only Transformer with a byte-level tokenizer, initialized from random weights.</small></div></div>
                <div className="permission-row"><Activity size={17} /><div><strong>Training pipeline</strong><small>Experimental local Python + PyTorch training pipeline. No trained checkpoint is currently shipped.</small></div></div>
                <div className="permission-row"><LockKeyhole size={17} /><div><strong>Data control</strong><small>Training data must be reviewed, appropriately licensed, and stored locally.</small></div></div>
                <p className="settings-hint">This is a research prototype, not yet capable. It must be trained and evaluated before chat is enabled.</p>
              </section>
              <section className="settings-card"><div className="settings-card-head"><div><strong>Device permissions</strong><small>Vexa is read-only until you explicitly enable capabilities.</small></div><span className="settings-status">OFF</span></div><div className="permission-row"><Eye size={17} /><div><strong>Screen awareness</strong><small>User-triggered screen/window selection and manual screenshots. Local Ollama vision analysis is available in the Tauri desktop build when Ollama and the vision model are installed.</small></div></div><div className="permission-row"><Pause size={17} /><div><strong>Computer control</strong><small>Disabled. No mouse or keyboard actions are available.</small></div></div><div className="permission-row"><ShieldCheck size={17} /><div><strong>Approval gate</strong><small>Prototype policy exists. Native enforcement is still required.</small></div></div></section>
              <button className="back-button" onClick={() => setPage("assistant")}>← Back to assistant</button>
            </div>
          ) : page === "training" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 1 · MODEL DEVELOPMENT</div>
              <h1>Training <span>workspace</span></h1>
              <p className="workspace-intro">The local model is still randomly initialized until you run training on your computer. Dataset splitting and held-out validation are now part of the pipeline.</p>
              <div className="metric-grid">
                <div className="metric-card"><Database size={18}/><strong>4,500</strong><small>Dataset rows</small></div>
                <div className="metric-card"><Code2 size={18}/><strong>3</strong><small>Languages</small></div>
                <div className="metric-card"><Cpu size={18}/><strong>Not started</strong><small>Training status</small></div>
              </div>
              <section className="workspace-card">
                <div className="workspace-card-head"><div><strong>Dataset validation</strong><small>Latest repository inspection</small></div><span className="workspace-tag good">STRUCTURE CHECKED</span></div>
                <div className="language-row"><span>Python</span><strong>1,500 examples</strong></div>
                <div className="language-row"><span>JavaScript</span><strong>1,500 examples</strong></div>
                <div className="language-row"><span>Java</span><strong>1,500 examples</strong></div>
                <div className="language-row"><span>Train / validation / test</span><strong>3,900 / 300 / 300</strong></div>
                <p className="workspace-hint">All 4,500 generated JSONL records parsed and include task, reference-solution, and test sections. The examples are parameterized starter exercises, not 3,000 independently authored programs.</p>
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
            <LiveryStudio />
          ) : page === "design" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 2 · PRODUCT DESIGN</div>
              <h1>Design <span>studio</span></h1>
              <p className="workspace-intro">The first Vexa product map. Open a workspace to explore its current interface and see clearly which capabilities still need implementation.</p>
              <div className="design-hero"><div className="design-orb"><Sparkles size={28}/></div><div><span className="workspace-tag good">DESIGN SYSTEM</span><h2>One workspace.<br/><span>Many capabilities.</span></h2><p>Dark graphite surfaces, electric blue accents, clear status, and controls that stay understandable.</p></div></div>
              <div className="design-grid">
                <button className="design-tile" onClick={() => setPage("assistant")}><div className="design-tile-icon"><BrainCircuit size={20}/></div><strong>AI assistant</strong><small>Chat surface, model status, and conversation entry point.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("coding")}><div className="design-tile-icon"><Code2 size={20}/></div><strong>Coding workspace</strong><small>Interactive code editor and build/test status.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("livery")}><div className="design-tile-icon"><Palette size={20}/></div><strong>Livery design lab</strong><small>Editable vehicle concept colors and agency lettering.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("filming")}><div className="design-tile-icon"><Video size={20}/></div><strong>Virtual filming studio</strong><small>Capture a screen, game, or camera with permission.</small><span>OPEN WORKSPACE ↗</span></button>
                <button className="design-tile" onClick={() => setPage("video")}><div className="design-tile-icon"><Film size={20}/></div><strong>Video editing studio</strong><small>Trim, split, reorder clips, add titles, and export.</small><span>OPEN WORKSPACE ↗</span></button>
                <div className="design-tile"><div className="design-tile-icon"><FolderKanban size={20}/></div><strong>Project center</strong><small>Project organization and saved files.</small><span>DESIGN SPEC READY · NOT BUILT</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Terminal size={20}/></div><strong>Build & test</strong><small>Sandbox runs, logs, regression results, and patch review.</small><span>DESIGN SPEC READY · NOT CONNECTED</span></div>
                <button className="design-tile" onClick={() => setPage("settings")}><div className="design-tile-icon"><ShieldCheck size={20}/></div><strong>Control center</strong><small>Permissions, approvals, privacy, and safety controls.</small><span>OPEN SETTINGS ↗</span></button>
              </div>
            </div>          ) : (
          <>
          <div className="welcome">
            <div className="welcome-icon"><VexaMark size={30} /></div>
            <div className="eyebrow">YOUR DESKTOP, WITH A COPILOT</div>
            <h1>What can I help you<br /><span>get done?</span></h1>
            <p>Vexa AI is being built to understand your screen and assist with tasks, while keeping you in control.</p>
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

          <section className="voice-home-card">
            <div className="voice-home-orb"><Sparkles size={27}/></div>
            <h2>Talk. Show. Get it done.</h2>
            <p>Connect your screen and tell Vexa what you need. No typing commands and no pasting clips.</p>
            <button className="voice-home-button" onClick={() => setPage("screen")}><Eye size={17}/> Start voice session <span>↗</span></button>
            <small>Microphone and screen access are only used after you turn them on.</small>
          </section>
          <div className="quick-actions">
            <button onClick={() => setPage("screen")}><Eye size={14} /> My screen</button>
            <button onClick={() => setPage("filming")}><Video size={14} /> Record video</button>
            <button onClick={() => setPage("video")}><Film size={14} /> Edit video</button>
          </div>
          <div className="footer-note"><LockKeyhole size={12} /> Voice and screen understanding are available in the desktop workflow. Computer control is not connected yet.</div>
          </>
          )}
        </div>
        <nav className="mobile-nav" aria-label="Main navigation">
          <button className={page === "assistant" ? "active" : ""} onClick={() => setPage("assistant")}><Activity size={19}/><span>Home</span></button>
          <button className={page === "screen" ? "active" : ""} onClick={() => setPage("screen")}><Eye size={19}/><span>Screen</span></button>
          <button className={page === "video" || page === "filming" ? "active" : ""} onClick={() => setPage("video")}><Film size={19}/><span>Studio</span></button>
          <button className={page === "settings" ? "active" : ""} onClick={() => setPage("settings")}><ShieldCheck size={19}/><span>Settings</span></button>
        </nav>
      </section>
    </main>
  );
}
