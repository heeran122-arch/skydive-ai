import { FormEvent, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Bot, Send, Sparkles, Wifi, WifiOff } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string };
type ChatStatus = { ollamaRunning: boolean; modelReady: boolean; model: string; message: string };

export default function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Checking local AI…");
  const [ready, setReady] = useState(false);
  const [modelName, setModelName] = useState("qwen2.5:3b");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    invoke<ChatStatus>("check_chat_status")
      .then(result => {
        if (!mounted) return;
        setReady(result.modelReady);
        setModelName(result.model);
        setStatus(result.message);
      })
      .catch(() => {
        if (!mounted) return;
        setReady(false);
        setStatus("Local chat is available in the Vexa desktop app when Ollama is installed and running.");
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    if (!ready) {
      setStatus("Your local model is not ready yet. Install and start Ollama, then install the model shown below.");
      return;
    }
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    try {
      const reply = await invoke<string>("chat_local", { messages: next });
      setMessages([...next, { role: "assistant", content: reply }]);
      setStatus("Connected to your local model. Your chat stays on this computer.");
    } catch (error) {
      setMessages(next);
      setStatus(typeof error === "string" ? error : error instanceof Error ? error.message : "The local model request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-page assistant-chat-page">
      <div className="eyebrow">VEXA AI · LOCAL ASSISTANT</div>
      <div className="assistant-chat-heading">
        <div><h1>Your AI <span>workspace.</span></h1><p className="workspace-intro">Chat with a model running on your own computer. No cloud AI account is required for this local connection.</p></div>
        <span className={ready ? "workspace-tag good" : "workspace-tag"}>{ready ? <><Wifi size={13}/> MODEL READY</> : <><WifiOff size={13}/> MODEL OFFLINE</>}</span>
      </div>
      <section className="assistant-chat-card">
        <div className="assistant-chat-toolbar"><span><Bot size={17}/> Local conversation</span><small>{modelName}</small></div>
        <div className="assistant-chat-messages" aria-live="polite">
          {messages.length === 0 && <div className="assistant-chat-empty"><span><Sparkles size={24}/></span><strong>Start a conversation</strong><p>Ask a question, brainstorm an idea, or get help understanding code.</p></div>}
          {messages.map((message, index) => <div className={`assistant-chat-message ${message.role}`} key={index}><b>{message.role === "user" ? "You" : "Vexa"}</b><p>{message.content}</p></div>)}
          {busy && <div className="assistant-chat-message assistant"><b>Vexa</b><p className="chat-thinking">Thinking…</p></div>}
          <div ref={endRef}/>
        </div>
        <form className="assistant-chat-form" onSubmit={sendMessage}>
          <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(event as unknown as FormEvent); } }} placeholder="Message Vexa…" rows={2} aria-label="Message Vexa" disabled={busy}/>
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send message"><Send size={17}/></button>
        </form>
        <div className="assistant-chat-status">{status}</div>
      </section>
      {!ready && <section className="workspace-card assistant-setup-card"><strong>One-time local setup</strong><p>Install Ollama on your computer, start it, then run this command in its terminal:</p><code>ollama pull qwen2.5:3b</code><small>This downloads a separate open-weight chat model. It is not Vexa's from-scratch research model and is not proof that Vexa has been trained.</small></section>}
      <p className="screen-capability-note">This first chat connection runs only inside the native Vexa desktop app. The GitHub Pages website cannot reach a private model running on your computer.</p>
    </div>
  );
}
