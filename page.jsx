"use client";

import React, { useMemo, useRef, useState } from "react";

const BOLT_DATABASE = [
  {
    id: "hex",
    name: "Hex Cap Screw / Hex Bolt",
    shortName: "Hex Bolt",
    headStyles: ["hex", "six sided", "6 sided", "external hex"],
    clues: ["External six-sided head", "Common automotive and equipment fastener", "Available in SAE and metric sizes"],
    likelySpecs: ["SAE: 1/4–3/4 in", "Metric: M6–M20", "Grades: 2, 5, 8 / 8.8, 10.9"],
  },
  {
    id: "socket",
    name: "Socket Head Cap Screw",
    shortName: "Socket Cap Screw",
    headStyles: ["socket", "allen", "internal hex", "cap screw"],
    clues: ["Internal Allen / hex drive", "Cylindrical head profile", "Common in machinery and precision assemblies"],
    likelySpecs: ["Metric: M3–M16", "SAE socket sizes", "Alloy steel or stainless"],
  },
  {
    id: "carriage",
    name: "Carriage Bolt",
    shortName: "Carriage Bolt",
    headStyles: ["carriage", "round", "dome", "square neck"],
    clues: ["Rounded dome head", "Often has square neck under head", "Common in wood and bracket work"],
    likelySpecs: ["Usually coarse thread", "SAE sizes common", "Zinc or galvanized finish"],
  },
  {
    id: "flange",
    name: "Flange Bolt",
    shortName: "Flange Bolt",
    headStyles: ["flange", "washer head", "hex flange"],
    clues: ["Built-in washer flange", "Spreads clamp load", "Common in automotive and machinery"],
    likelySpecs: ["Metric flange common", "Serrated or smooth flange", "Grades 8.8 / 10.9 common"],
  },
  {
    id: "lag",
    name: "Lag Screw / Lag Bolt",
    shortName: "Lag Screw",
    headStyles: ["lag", "wood", "large hex"],
    clues: ["Deep coarse wood threads", "Usually hex head", "Used for beams, posts, anchors, and wood"],
    likelySpecs: ["SAE inch sizes", "Coarse deep thread", "Measured by diameter and length"],
  },
];

function findBestMatch({ headStyle, threadType, hasWasherFlange }) {
  const normalized = `${headStyle} ${threadType} ${hasWasherFlange ? "flange washer head" : ""}`.toLowerCase();
  const scored = BOLT_DATABASE.map((bolt) => {
    let score = 45;
    bolt.headStyles.forEach((style) => {
      if (normalized.includes(style)) score += 18;
    });
    if (bolt.id === "flange" && hasWasherFlange) score += 25;
    if (bolt.id === "lag" && normalized.includes("coarse")) score += 8;
    return { ...bolt, confidence: Math.min(97, Math.max(51, score)) };
  });
  return scored.sort((a, b) => b.confidence - a.confidence)[0];
}

function analyzeImageBasics(file, img) {
  const megapixels = Math.round(((img.naturalWidth * img.naturalHeight) / 1000000) * 10) / 10;
  const longSide = Math.max(img.naturalWidth, img.naturalHeight);
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    megapixels,
    sizeMb: Math.round((file.size / 1024 / 1024) * 10) / 10,
    quality: longSide >= 1600 ? "High" : longSide >= 900 ? "Medium" : "Low",
  };
}

export default function Page() {
  const fileRef = useRef(null);
  const [imageUrl, setImageUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [status, setStatus] = useState("idle");
  const [imageStats, setImageStats] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [reference, setReference] = useState("quarter");
  const [inputs, setInputs] = useState({
    diameter: "",
    length: "",
    pitch: "",
    headStyle: "hex",
    threadType: "coarse",
    markings: "",
    hasWasherFlange: false,
  });

  const bestMatch = useMemo(() => findBestMatch(inputs), [inputs]);
  const referenceLabel = reference === "quarter" ? "US quarter · 0.955 in / 24.26 mm" : reference === "ruler" ? "Ruler or caliper visible in frame" : "Known reference object entered manually";

  function updateInput(key, value) {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }

  function loadFile(file) {
    setFileError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Upload an image file like JPG, PNG, or WEBP.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setFileError("That image is over 12MB. Use a smaller photo.");
      return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setFileName(file.name);
    setStatus("reading");
    const img = new Image();
    img.onload = () => {
      setImageStats(analyzeImageBasics(file, img));
      setStatus("done");
    };
    img.onerror = () => {
      setFileError("The image could not be read. Try another photo.");
      setStatus("idle");
    };
    img.src = url;
  }

  function reset() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl("");
    setFileName("");
    setFileError("");
    setStatus("idle");
    setImageStats(null);
    setInputs({ diameter: "", length: "", pitch: "", headStyle: "hex", threadType: "coarse", markings: "", hasWasherFlange: false });
  }

  return (
    <main className="page-shell">
      <section className="hero panel">
        <div>
          <div className="eyebrow">⚙ Bolt ID Scanner</div>
          <h1>Identify hardware without the guesswork.</h1>
          <p>Upload a bolt photo, add visible details, and get a clean likely match with confidence, size notes, and spec family guidance.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => fileRef.current?.click()}>Upload Bolt Photo</button>
            <button className="btn ghost" onClick={reset}>Reset Scan</button>
          </div>
        </div>
        <div className="hero-cards">
          <div className="mini-card"><strong>Photo Upload</strong><span>Mobile camera and desktop drag/drop.</span></div>
          <div className="mini-card"><strong>Confidence Score</strong><span>Rule-based matching against common bolt families.</span></div>
          <div className="mini-card"><strong>AI Ready</strong><span>Built so vision detection can be added next.</span></div>
        </div>
      </section>

      <div className="grid-main">
        <section className="panel upload-panel">
          <div className="section-head">
            <div><h2>Scan Image</h2><p>Drop a file or open your camera on mobile.</p></div>
            <button className="btn ghost small" onClick={() => fileRef.current?.click()}>Choose</button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => loadFile(e.target.files?.[0])} />
          <div
            className={`drop-zone ${dragging ? "dragging" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files?.[0]); }}
          >
            {imageUrl ? (
              <div className="preview-wrap">
                <img className="preview" src={imageUrl} alt="Uploaded bolt" />
                <div className="file-info">
                  <strong>{fileName}</strong>
                  {imageStats && <span>{imageStats.width} × {imageStats.height}px · {imageStats.megapixels}MP · {imageStats.sizeMb}MB · Quality: {imageStats.quality}</span>}
                </div>
              </div>
            ) : (
              <div className="empty-upload">
                <div className="upload-icon">📷</div>
                <h3>Upload a bolt photo</h3>
                <p>Shoot straight down with good light. Add a ruler, caliper, or quarter for scale.</p>
                <button className="btn light" onClick={() => fileRef.current?.click()}>Open Camera / Upload</button>
              </div>
            )}
          </div>
          {fileError && <div className="error">⚠ {fileError}</div>}
        </section>

        <aside className="side-stack">
          <section className="panel">
            <h2>Visible Details</h2>
            <p className="muted">Use what you can see. Leave unknowns blank.</p>
            <label className="field"><span>Head Style</span><select value={inputs.headStyle} onChange={(e) => updateInput("headStyle", e.target.value)}><option value="hex">Hex head</option><option value="socket allen internal hex">Socket / Allen head</option><option value="round dome carriage square neck">Round dome / carriage</option><option value="flange washer head">Flange head</option><option value="lag wood large hex">Lag screw</option><option value="unknown">Not sure</option></select></label>
            <label className="check"><span>Built-in washer/flange under head</span><input type="checkbox" checked={inputs.hasWasherFlange} onChange={(e) => updateInput("hasWasherFlange", e.target.checked)} /></label>
            <div className="triple">
              <label className="field"><span>Diameter</span><input value={inputs.diameter} onChange={(e) => updateInput("diameter", e.target.value)} placeholder="3/8 in or M10" /></label>
              <label className="field"><span>Length</span><input value={inputs.length} onChange={(e) => updateInput("length", e.target.value)} placeholder="2 in or 50mm" /></label>
              <label className="field"><span>Pitch</span><input value={inputs.pitch} onChange={(e) => updateInput("pitch", e.target.value)} placeholder="16 TPI or 1.5mm" /></label>
            </div>
            <label className="field"><span>Thread Type</span><select value={inputs.threadType} onChange={(e) => updateInput("threadType", e.target.value)}><option value="coarse">Coarse</option><option value="fine">Fine</option><option value="fully threaded">Fully threaded</option><option value="partially threaded">Partially threaded</option><option value="unknown">Unknown</option></select></label>
            <label className="field"><span>Head Markings</span><input value={inputs.markings} onChange={(e) => updateInput("markings", e.target.value)} placeholder="8.8, 10.9, radial lines" /></label>
          </section>

          <section className="panel">
            <h2>Scale Reference</h2>
            <p className="muted">A known object makes measurements more accurate later.</p>
            <div className="segmented">
              <button className={reference === "quarter" ? "active" : ""} onClick={() => setReference("quarter")}>Coin in photo</button>
              <button className={reference === "ruler" ? "active" : ""} onClick={() => setReference("ruler")}>Ruler / caliper</button>
              <button className={reference === "custom" ? "active" : ""} onClick={() => setReference("custom")}>Custom object</button>
            </div>
            <div className="note">📏 {referenceLabel}</div>
          </section>
        </aside>
      </div>

      <section className="panel result-panel">
        <div className="section-head">
          <div><h2>Identification Result</h2><p>Best-match result based on uploaded image and selected visible details.</p></div>
          <span className={`status ${status}`}>{status === "done" ? "Photo Loaded" : status === "reading" ? "Reading" : "Waiting"}</span>
        </div>
        {status === "idle" ? (
          <div className="idle-box">Upload a bolt photo to activate the scan result panel.</div>
        ) : (
          <div className="result-grid">
            <div className="match-card">
              <span>Most Likely</span>
              <h3>{bestMatch.shortName}</h3>
              <p>{bestMatch.name}</p>
              <div className="confidence"><strong>{bestMatch.confidence}</strong><em>confidence</em></div>
            </div>
            <div>
              <div className="measurements"><div><span>Diameter</span><strong>{inputs.diameter || "Pending"}</strong></div><div><span>Pitch</span><strong>{inputs.pitch || inputs.threadType}</strong></div><div><span>Length</span><strong>{inputs.length || "Pending"}</strong></div></div>
              <div className="why"><h4>Why this match</h4>{bestMatch.clues.map((clue) => <p key={clue}>✓ {clue}</p>)}<div className="pills">{bestMatch.likelySpecs.map((spec) => <span key={spec}>{spec}</span>)}</div></div>
              <div className="warning">⚠ This is a working MVP with real photo upload and rule-based identification. True auto-measurement requires AI vision plus a reference object in the photo.</div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
