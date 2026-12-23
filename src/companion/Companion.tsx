import { useState } from "react";
import { ArrowLeft, Link2, LockKeyhole, MessageCircle, Send, Smartphone, Wifi, WifiOff } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; text: string };

export default function Companion() {
  const [host, setHost] = useState("");
  const [token, setToken] = useState("");
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [model, setModel] = useState("Not connected");
  const [status, setStatus] = useState("Connect to your Windows Skydive app on the same trusted network.");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  function normalizedHost() {
    const value = host.trim().replace(/\/$/, "");
    if (!value) throw new Error("Enter the HTTPS address shown in Skydive on Windows.");
    const url = new URL(value);
    if (url.protocol !== "https:") throw new Error("For your safety, the companion only connects over HTTPS.");
    return url.origin;
  }

  async function connect() {
    setConnecting(true);
    setConnected(false);
    try {
      const base = normalizedHost();
      if (!token.trim()) throw new Error("Enter the pairing token from the Windows app.");
      const response = await fetch(base + "/api/companion/status", {
        headers: { Authorization: "Bearer " + token.trim() }
      });
      if (!response.ok) throw new Error(response.status === 401 ? "Pairing token was rejected. Check it in the Windows app." : "Windows companion returned an error (" + response.status + ").");
      const data = await response.json();
      setModel(typeof data.model === "string" ? data.model : "Local model");
      setConnected(true);
      setStatus("Secure connection established. Your messages go to the paired Windows computer.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not connect to the Windows app.");
    } finally {
      setConnecting(false);
    }
  }

  async function send() {
    const text = draft.trim();
    if (!text || !connected || sending) return;
    setDraft("");
    setMessages(previous => [...previous, { role: "user", text }]);
    setSending(true);
    try {
      const response = await fetch(normalizedHost() + "/api/companion/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.trim() },
        body: JSON.stringify({ message: text })
      });
      if (!response.ok) throw new Error("Windows AI request failed (" + response.status + ").");
      const data = await response.json();
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Windows app returned an empty reply.");
      setMessages(previous => [...previous, { role: "assistant", text: data.reply }]);
    } catch (error) {
      setMessages(previous => [...previous, { role: "assistant", text: error instanceof Error ? error.message : "Could not reach the Windows AI." }]);
    } finally {
      setSending(false);
    }
  }

  function disconnect() {
    setConnected(false);
    setToken("");
    setMessages([]);
    setModel("Not connected");
    setStatus("Disconnected. The pairing token was cleared from this page.");
  }

  return (
    <main className="companion-shell">
      <header className="companion-header">
        <a href="./" className="companion-back"><ArrowLeft size={17}/> Skydive</a>
        <span className="companion-brand"><span className="companion-brand-dot"/> SKYDIVE COMPANION</span>
        <span className={connected ? "companion-state online" : "companion-state"}>{connected ? <Wifi size={14}/> : <WifiOff size={14}/>} {connected ? "CONNECTED" : "OFFLINE"}</span>
      </header>
      <section className="companion-main">
        <div className="companion-hero">
          <div className="companion-icon"><Smartphone size={25}/></div>
          <div className="eyebrow">PHONE + DESKTOP</div>
          <h1>Your AI, <span>where you are.</span></h1>
          <p>Connect to Skydive running on your Windows computer. AI processing stays on that computer.</p>
        </div>
        {!connected ? (
          <section className="companion-card">
            <div className="companion-card-title"><Link2 size={18}/><div><strong>Pair your device</strong><small>Get the address and one-time pairing token from Skydive on Windows.</small></div></div>
            <label htmlFor="companion-host">Windows HTTPS address</label>
            <input id="companion-host" value={host} onChange={event => setHost(event.target.value)} placeholder="https://192.168.1.20:47831" autoCapitalize="none" autoCorrect="off" />
            <label htmlFor="companion-token">Pairing token</label>
            <input id="companion-token" value={token} onChange={event => setToken(event.target.value)} placeholder="Paste the token from Windows" type="password" autoCapitalize="none" autoCorrect="off" />
            <button className="companion-connect" onClick={connect} disabled={connecting}>{connecting ? "Connecting…" : "Connect securely"}</button>
            <p className="companion-status"><LockKeyhole size={14}/>{status}</p>
            <p className="companion-security">Only pair on a network you trust. Never share your pairing token. This page does not store it after you disconnect.</p>
          </section>
        ) : (
          <section className="companion-chat-card">
            <div className="companion-connected-head"><div><strong><span className="companion-live-dot"/> Windows computer connected</strong><small>{model}</small></div><button onClick={disconnect}>Disconnect</button></div>
            <div className="companion-messages">
              {messages.length === 0 && <div className="companion-empty"><MessageCircle size={25}/><strong>Ready when you are</strong><span>Send a message to your local Skydive AI.</span></div>}
              {messages.map((message, index) => <div className={"companion-message " + message.role} key={index}><small>{message.role === "user" ? "YOU" : "SKYDIVE"}</small><p>{message.text}</p></div>)}
              {sending && <div className="companion-thinking">Skydive is thinking…</div>}
            </div>
            <div className="companion-composer"><textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Message your local AI…" rows={2}/><button onClick={() => void send()} disabled={!draft.trim() || sending} aria-label="Send message"><Send size={17}/></button></div>
            <p className="companion-status"><LockKeyhole size={14}/>{status}</p>
          </section>
        )}
        <div className="companion-footnote"><Wifi size={14}/> Your Windows computer must be on and Skydive must be running. Screen sharing from this phone is not part of this first companion interface.</div>
      </section>
    </main>
  );
}
