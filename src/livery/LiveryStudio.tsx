import { useEffect, useMemo, useRef, useState } from "react";

type Panel = { id: string; label: string; x: number; y: number; w: number; h: number; };
type Template = { id: string; label: string; panels: Panel[]; };
type Project = { schema: "skydive-livery"; version: 1; name: string; templateId: string; primaryColor: string; stripeColor: string; textColor: string; vehicleText: string; createdAt: string; updatedAt: string; };

const TEMPLATES: Template[] = [
  { id: "sedan-2048", label: "Sedan · 2048² starter atlas", panels: [
    { id: "left", label: "LEFT SIDE", x: 64, y: 64, w: 900, h: 330 },
    { id: "right", label: "RIGHT SIDE", x: 1084, y: 64, w: 900, h: 330 },
    { id: "hood", label: "HOOD", x: 64, y: 474, w: 430, h: 540 },
    { id: "roof", label: "ROOF", x: 559, y: 474, w: 430, h: 540 },
    { id: "trunk", label: "TRUNK", x: 1054, y: 474, w: 430, h: 540 },
    { id: "bumper-front", label: "FRONT BUMPER", x: 1549, y: 474, w: 435, h: 250 },
    { id: "bumper-rear", label: "REAR BUMPER", x: 1549, y: 764, w: 435, h: 250 },
    { id: "fenders", label: "FENDER STRIPS", x: 64, y: 1094, w: 900, h: 220 },
    { id: "lower", label: "LOWER TRIM", x: 1084, y: 1094, w: 900, h: 220 },
  ]},
  { id: "suv-2048", label: "SUV · 2048² starter atlas", panels: [
    { id: "left", label: "LEFT SIDE", x: 64, y: 64, w: 900, h: 390 },
    { id: "right", label: "RIGHT SIDE", x: 1084, y: 64, w: 900, h: 390 },
    { id: "hood", label: "HOOD", x: 64, y: 534, w: 430, h: 540 },
    { id: "roof", label: "ROOF", x: 559, y: 534, w: 430, h: 540 },
    { id: "trunk", label: "TAILGATE", x: 1054, y: 534, w: 430, h: 540 },
    { id: "bumper-front", label: "FRONT BUMPER", x: 1549, y: 534, w: 435, h: 250 },
    { id: "bumper-rear", label: "REAR BUMPER", x: 1549, y: 824, w: 435, h: 250 },
    { id: "fenders", label: "FENDER STRIPS", x: 64, y: 1154, w: 900, h: 220 },
    { id: "lower", label: "LOWER TRIM", x: 1084, y: 1154, w: 900, h: 220 },
  ]},
];

const STORAGE_KEY = "skydive.livery.projects.v1";
const uid = () => `livery-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function LiveryStudio() {
  const [name, setName] = useState("Untitled patrol livery");
  const [templateId, setTemplateId] = useState("sedan-2048");
  const [primaryColor, setPrimaryColor] = useState("#152b52");
  const [stripeColor, setStripeColor] = useState("#e8edf5");
  const [textColor, setTextColor] = useState("#152b52");
  const [vehicleText, setVehicleText] = useState("STATE PATROL");
  const [saved, setSaved] = useState(false);
  const [projectList, setProjectList] = useState<Project[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const template = TEMPLATES.find(t => t.id === templateId) ?? TEMPLATES[0];

  const project: Project = useMemo(() => ({
    schema: "skydive-livery", version: 1, name, templateId, primaryColor, stripeColor, textColor, vehicleText,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  }), [name, templateId, primaryColor, stripeColor, textColor, vehicleText]);

  const svg = useMemo(() => {
    const panels = template.panels.map(p => {
      const stripeH = Math.max(18, p.h * 0.18);
      const isSide = p.id === "left" || p.id === "right";
      const isTrim = p.id === "fenders" || p.id === "lower";
      const label = p.label.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `<g><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="18" fill="${primaryColor}" stroke="#64748b" stroke-width="5"/><path d="M ${p.x+10} ${p.y+p.h*0.62} H ${p.x+p.w-10} V ${p.y+p.h*0.62+stripeH} H ${p.x+10} Z" fill="${stripeColor}"/>${isSide ? `<text x="${p.x+p.w/2}" y="${p.y+p.h*0.48}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${Math.min(74,p.h*0.19)}" font-weight="800" letter-spacing="5" fill="${textColor}">${vehicleText.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]||c)).slice(0,22)}</text>` : ""}${isTrim ? "" : `<text x="${p.x+p.w/2}" y="${p.y+p.h-22}" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" fill="#ffffff" opacity=".85">${label}</text>`}</g>`;
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><rect width="2048" height="2048" fill="#f1f5f9"/><g>${panels}</g></svg>`;
  }, [template, primaryColor, stripeColor, textColor, vehicleText]);

  useEffect(() => {
    try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) setProjectList(JSON.parse(raw) as Project[]); } catch { setProjectList([]); }
  }, []);

  function saveProject() {
    try {
      const current = [...projectList.filter(p => p.name !== name), project];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      setProjectList(current); setSaved(true);
    } catch { setSaved(false); }
  }
  function openProject(p: Project) {
    setName(p.name); setTemplateId(p.templateId); setPrimaryColor(p.primaryColor);
    setStripeColor(p.stripeColor); setTextColor(p.textColor); setVehicleText(p.vehicleText); setSaved(true);
  }
  function download(filename: string, type: string, data: string) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  }
  function exportPng() {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob); const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = 2048; canvas.height = 2048;
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); return; }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(png => { if (png) { const pngUrl = URL.createObjectURL(png); const a = document.createElement("a"); a.href = pngUrl; a.download = `${name.replace(/[^a-z0-9-_]+/gi,"-").toLowerCase()}-2048.png`; a.click(); URL.revokeObjectURL(pngUrl); } URL.revokeObjectURL(url); }, "image/png");
    };
    img.onerror = () => URL.revokeObjectURL(url); img.src = url;
  }
  function exportProject() { download(`${name.replace(/[^a-z0-9-_]+/gi,"-").toLowerCase()}.skydive-livery.json`, "application/json", JSON.stringify(project, null, 2)); }
  function importProject(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = JSON.parse(String(reader.result)) as Project;
        if (p.schema !== "skydive-livery" || p.version !== 1 || !TEMPLATES.some(t => t.id === p.templateId) || !/^#[0-9a-f]{6}$/i.test(p.primaryColor) || !/^#[0-9a-f]{6}$/i.test(p.stripeColor) || !/^#[0-9a-f]{6}$/i.test(p.textColor) || typeof p.vehicleText !== "string" || typeof p.name !== "string") throw new Error("Invalid project");
        openProject(p); setSaved(true);
      } catch { window.alert("That file is not a valid Skydive livery project."); }
    };
    reader.readAsText(file);
  }

  return <div className="workspace-page livery-studio">
    <div className="eyebrow">CREATE · VEHICLE TEXTURES</div>
    <h1>Livery <span>lab</span></h1>
    <p className="workspace-intro">Build a reusable flat texture atlas, save editable project files, and export a 2048 × 2048 PNG or SVG. These are starter panel layouts, not verified UV maps for a specific game vehicle. Match panel placement to your target mesh before importing.</p>
    <div className="livery-projectbar">
      <input className="settings-input" aria-label="Project name" value={name} onChange={e => { setName(e.target.value); setSaved(false); }} />
      <button className="connect-button active-connect" onClick={saveProject}>Save project</button>
      <button className="connect-button active-connect" onClick={exportProject}>Export project</button>
      <button className="connect-button active-connect" onClick={() => fileRef.current?.click()}>Open project</button>
      <input ref={fileRef} type="file" accept=".json,.skydive-livery.json,application/json" hidden onChange={e => importProject(e.target.files?.[0])}/>
    </div>
    <div className="livery-layout">
      <section className="livery-preview atlas-preview">
        <div className="preview-topline"><span>UV PANEL ATLAS · 2048 × 2048</span><span>{template.label}</span></div>
        <div className="atlas-svg" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="screen-actions">
          <button className="screen-action primary" onClick={() => download("skydive-vehicle-atlas.svg","image/svg+xml",svg)}>Export SVG</button>
          <button className="screen-action primary" onClick={exportPng}>Export PNG · 2048²</button>
        </div>
        <div className="preview-caption">Panel atlas preview · confirm the UV island layout against your vehicle mesh</div>
      </section>
      <section className="workspace-card livery-controls">
        <strong>Project settings</strong>
        <label className="settings-label">Vehicle template</label>
        <select className="settings-input" value={templateId} onChange={e => { setTemplateId(e.target.value); setSaved(false); }}>{TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        <label className="settings-label">Body color</label><input type="color" value={primaryColor} onChange={e => {setPrimaryColor(e.target.value);setSaved(false);}}/>
        <label className="settings-label">Stripe color</label><input type="color" value={stripeColor} onChange={e => {setStripeColor(e.target.value);setSaved(false);}}/>
        <label className="settings-label">Text color</label><input type="color" value={textColor} onChange={e => {setTextColor(e.target.value);setSaved(false);}}/>
        <label className="settings-label">Agency lettering</label><input className="settings-input" value={vehicleText} maxLength={22} onChange={e => {setVehicleText(e.target.value);setSaved(false);}}/>
        <span className="workspace-tag">{saved ? "SAVED" : "UNSAVED CHANGES"}</span>
        <p className="workspace-hint">Saved projects stay in this browser on this device. Export the project JSON for a portable backup. Exported PNG is a flat atlas image, not a 3D model or guaranteed game-ready texture.</p>
      </section>
    </div>
    <section className="workspace-card">
      <div className="workspace-card-head"><div><strong>Saved projects</strong><small>Stored locally in this browser</small></div><span className="workspace-tag">{projectList.length} SAVED</span></div>
      {projectList.length ? projectList.map((p,i) => <div className="language-row" key={p.name + i}><span>{p.name}</span><button className="text-button" onClick={() => openProject(p)}>Open</button></div>) : <p className="workspace-hint">No saved projects yet. Save this livery to add it here.</p>}
    </section>
  </div>;
}
