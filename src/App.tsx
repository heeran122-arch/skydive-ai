import { useState } from "react";
import {
  Activity, ArrowUp, Check, ChevronDown, CircleHelp,
  Eye, LockKeyhole, Monitor, Paperclip, Pause, ShieldCheck,
  Sparkles, Square, X, BrainCircuit, Code2, Palette, Database, Cpu, Terminal, Layers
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
  const [page, setPage] = useState<"assistant" | "settings" | "training" | "design">("assistant");
  const [approval, setApproval] = useState<Approval | null>(null);
  const [notice, setNotice] = useState("Skydive local model foundation is being prepared. No external AI provider is connected.");
  const [sending, setSending] = useState(false);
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
        <button className="side-item" onClick={() => setPage("training")}><BrainCircuit size={16} /> Training</button>
        <button className="side-item" onClick={() => setPage("design")}><Palette size={16} /> Design studio</button>
        <button className={`side-item ${page === "settings" ? "active" : ""}`} onClick={() => setPage("settings")}><ShieldCheck size={16} /> Settings & safety</button>
        <div className="sidebar-bottom">
          <div className="connection"><span className="status-dot" /> Prototype ready</div>
          <div className="profile"><div className="avatar">S</div><div><strong>Skydive workspace</strong><small>Local preview</small></div><ChevronDown size={15} /></div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="mode"><span className="mode-dot" /> Assistant <ChevronDown size={14} /></div>
          <div className="top-actions"><span className="demo-pill"><span /> LOCAL MODEL</span><button className="icon-button" aria-label="Help" onClick={() => setNotice("Skydive is currently a UI prototype. It does not capture your screen or control your computer.")}><CircleHelp size={18} /></button></div>
        </header>

        <div className={`content ${page === "settings" ? "settings-content" : ""}`}>
          {page === "settings" ? (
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
              <section className="settings-card"><div className="settings-card-head"><div><strong>Device permissions</strong><small>Skydive is read-only until you explicitly enable capabilities.</small></div><span className="settings-status">OFF</span></div><div className="permission-row"><Eye size={17} /><div><strong>Screen awareness</strong><small>Not implemented yet. No screen capture is active.</small></div></div><div className="permission-row"><Pause size={17} /><div><strong>Computer control</strong><small>Disabled. No mouse or keyboard actions are available.</small></div></div><div className="permission-row"><ShieldCheck size={17} /><div><strong>Approval gate</strong><small>Prototype policy exists. Native enforcement is still required.</small></div></div></section>
              <button className="back-button" onClick={() => setPage("assistant")}>← Back to assistant</button>
            </div>
          ) : page === "training" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 1 · MODEL DEVELOPMENT</div>
              <h1>Training <span>workspace</span></h1>
              <p className="workspace-intro">The local model is still randomly initialized. Dataset structure has been checked, but training has not been run yet.</p>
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
                <p className="workspace-hint">All 3,000 JSONL records parsed and include task, reference-solution, and test sections. The examples are parameterized starter exercises, not 3,000 independently authored programs.</p>
              </section>
              <section className="workspace-card">
                <div className="workspace-card-head"><div><strong>Run training on your computer</strong><small>After installing the dependencies from the laptop setup guide</small></div><span className="workspace-tag">LOCAL ONLY</span></div>
                <div className="command-line"><code>python -m pytest</code><button onClick={() => { navigator.clipboard?.writeText("python -m pytest"); setNotice("Test command copied if clipboard access is available."); }}>Copy</button></div>
                <div className="command-line"><code>python -m model.train --device auto</code><button onClick={() => { navigator.clipboard?.writeText("python -m model.train --device auto"); setNotice("Training command copied if clipboard access is available."); }}>Copy</button></div>
                <div className="command-line"><code>python -m model.generate --prompt "def " --tokens 80</code><button onClick={() => { navigator.clipboard?.writeText('python -m model.generate --prompt "def " --tokens 80'); setNotice("Generation command copied if clipboard access is available."); }}>Copy</button></div>
                <p className="workspace-hint">A successful run will create a local checkpoint. Training loss alone does not prove coding ability; generated code must pass held-out tests.</p>
              </section>
            </div>
          ) : page === "design" ? (
            <div className="workspace-page">
              <div className="eyebrow">PHASE 2 · PRODUCT DESIGN</div>
              <h1>Design <span>studio</span></h1>
              <p className="workspace-intro">The visual system for Skydive AI. These are the first product areas we're designing, before wiring them to real model capabilities.</p>
              <div className="design-hero"><div className="design-orb"><Sparkles size={28}/></div><div><span className="workspace-tag good">VISUAL DIRECTION</span><h2>One workspace.<br/><span>Many capabilities.</span></h2><p>Dark graphite surfaces, electric blue accents, clear status, and controls that stay understandable.</p></div></div>
              <div className="design-grid">
                <div className="design-tile"><div className="design-tile-icon"><BrainCircuit size={20}/></div><strong>AI assistant</strong><small>Chat, conversation history, model status, and saved work.</small><span>PLANNED</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Code2 size={20}/></div><strong>Coding workspace</strong><small>Editor, file tree, terminal, tests, and repair review.</small><span>PLANNED</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Palette size={20}/></div><strong>Design studio</strong><small>Livery concepts, graphics, assets, and export controls.</small><span>PLANNED</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Layers size={20}/></div><strong>Project center</strong><small>Organize apps, Discord bots, websites, and code projects.</small><span>PLANNED</span></div>
                <div className="design-tile"><div className="design-tile-icon"><Terminal size={20}/></div><strong>Build & test</strong><small>Sandbox runs, logs, regression results, and patch approvals.</small><span>PLANNED</span></div>
                <div className="design-tile"><div className="design-tile-icon"><ShieldCheck size={20}/></div><strong>Control center</strong><small>Permissions, approvals, privacy, and emergency stop.</small><span>PLANNED</span></div>
              </div>
            </div>
          ) : (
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
            <button onClick={() => setNotice("Screen sharing is not connected. This prototype does not access your screen.")}><Eye size={14} /> Understand my screen</button>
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
