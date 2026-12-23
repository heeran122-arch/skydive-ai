import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";

type Mode = "signin" | "signup";
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export default function AccountPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"error" | "success">("error");

  const configured = Boolean(supabaseUrl && supabaseKey);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const error = hash.get("error_description") || hash.get("error");
    const accessToken = hash.get("access_token");
    if (error) {
      setNotice(decodeURIComponent(error.replace(/\+/g, " ")));
      setNoticeType("error");
      window.history.replaceState({}, "", window.location.pathname + "?account=1");
    } else if (accessToken) {
      sessionStorage.setItem("skydive-auth-access-token", accessToken);
      const refreshToken = hash.get("refresh_token");
      if (refreshToken) sessionStorage.setItem("skydive-auth-refresh-token", refreshToken);
      setNotice("You're signed in. You can return to Skydive.");
      setNoticeType("success");
      window.history.replaceState({}, "", window.location.pathname + "?account=1");
    }
  }, []);

  async function submitEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) {
      setNotice("Account services aren't connected yet. Add the Supabase project URL and public anon key to the Windows build configuration first.");
      setNoticeType("error");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const endpoint = mode === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
      const response = await fetch(supabaseUrl + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: supabaseKey },
        body: JSON.stringify(mode === "signup"
          ? { email: email.trim(), password, data: { full_name: name.trim() } }
          : { email: email.trim(), password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "Authentication failed.");
      if (data.access_token) {
        sessionStorage.setItem("skydive-auth-access-token", data.access_token);
        if (data.refresh_token) sessionStorage.setItem("skydive-auth-refresh-token", data.refresh_token);
        setNotice(mode === "signup" && !data.user?.confirmed_at
          ? "Account created. Check your email to confirm your address before signing in."
          : "You're signed in. Welcome to Skydive.");
      } else {
        setNotice("Account request received. Check your email for the next step.");
      }
      setNoticeType("success");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setNoticeType("error");
    } finally {
      setBusy(false);
    }
  }

  function oauth(provider: "google" | "apple") {
    if (!configured) {
      setNotice("Google and Apple sign-in need to be enabled in the Skydive Supabase project first. No sign-in request was sent.");
      setNoticeType("error");
      return;
    }
    const redirectTo = window.location.origin + window.location.pathname + "?account=1";
    const url = new URL(supabaseUrl + "/auth/v1/authorize");
    url.searchParams.set("provider", provider);
    url.searchParams.set("apikey", supabaseKey);
    url.searchParams.set("redirect_to", redirectTo);
    window.location.assign(url.toString());
  }

  return (
    <main className="account-shell">
      <header className="account-topbar">
        <a href="/" className="account-back"><ArrowLeft size={16}/> Back to Skydive</a>
        <div className="account-brand"><span><Sparkles size={16}/></span> SKYDIVE AI</div>
      </header>
      <section className="account-card">
        <div className="account-mark"><Sparkles size={24}/></div>
        <div className="account-eyebrow">YOUR WORKSPACE, YOUR CONTROL</div>
        <h1>{mode === "signin" ? "Welcome back." : "Create your account."}</h1>
        <p className="account-subtitle">{mode === "signin" ? "Sign in to continue to your Skydive workspace." : "Set up your Skydive account to get started."}</p>
        <div className="account-mode-switch" role="tablist" aria-label="Account action">
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "selected" : ""} onClick={() => { setMode("signin"); setNotice(""); }}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setNotice(""); }}>Create account</button>
        </div>
        <div className="account-socials">
          <button type="button" onClick={() => oauth("google")}><span className="google-g">G</span> Continue with Google</button>
          <button type="button" onClick={() => oauth("apple")}><span className="apple-mark">●</span> Continue with Apple</button>
        </div>
        <div className="account-divider"><span>or continue with email</span></div>
        <form className="account-form" onSubmit={submitEmail}>
          {mode === "signup" && <label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required maxLength={80}/></label>}
          <label>Email address<div className="account-input-wrap"><Mail size={16}/><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required/></div></label>
          <label>Password<div className="account-input-wrap"><LockKeyhole size={16}/><input type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"} minLength={8} required/><button className="account-eye" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>
          {mode === "signup" && <p className="account-terms">By creating an account, you agree to use Skydive responsibly and keep your sign-in details private.</p>}
          <button className="account-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        </form>
        {notice && <p className={"account-notice " + noticeType} role="status">{notice}</p>}
        <p className="account-privacy"><LockKeyhole size={13}/> Your password is sent only to the configured authentication service. Skydive AI features remain local.</p>
        {!configured && <p className="account-setup-note">Sign-in setup is not connected yet. Google, Apple, and email accounts become active after the authentication project and provider settings are configured.</p>}
      </section>
      <footer className="account-footer">SKYDIVE AI · PRIVATE BY DESIGN</footer>
    </main>
  );
}
