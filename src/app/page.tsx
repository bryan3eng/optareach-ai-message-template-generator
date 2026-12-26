"use client";

import { FormEvent, useMemo, useState } from "react";

type ApiError = { category?: string; message?: string; upstreamBody?: string };
type ApiResult = { data?: unknown; error?: ApiError };

async function readResult(response: Response): Promise<ApiResult> {
  try {
    return (await response.json()) as ApiResult;
  } catch {
    return { error: { category: "upstream", message: "The application received an unreadable response." } };
  }
}

export default function Home() {
  const [platform, setPlatform] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [objective, setObjective] = useState("");
  const [tone, setTone] = useState("");
  const [contextNotes, setContextNotes] = useState("");
  const [campaigns, setCampaigns] = useState<unknown[] | null>(null);
  const [selectedIndex, setSelectedIndex] = useState("");
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [generationLoading, setGenerationLoading] = useState(false);
  const [campaignError, setCampaignError] = useState<ApiError | null>(null);
  const [generationError, setGenerationError] = useState<ApiError | null>(null);
  const [output, setOutput] = useState<unknown>(null);
  const [copyMessage, setCopyMessage] = useState("");

  const selectedCampaign = useMemo(() => {
    if (selectedIndex === "" || !campaigns) return null;
    const index = Number(selectedIndex);
    return Number.isInteger(index) ? campaigns[index] ?? null : null;
  }, [campaigns, selectedIndex]);

  async function loadCampaigns() {
    setCampaignLoading(true);
    setCampaignError(null);
    setCampaigns(null);
    setSelectedIndex("");
    if (!platform.trim()) {
      setCampaignError({ category: "validation", message: "Enter a platform value before loading campaigns." });
      setCampaignLoading(false);
      return;
    }
    try {
      const response = await fetch(`/api/campaigns?platform=${encodeURIComponent(platform.trim())}`);
      const result = await readResult(response);
      if (!response.ok) throw result.error ?? { category: "upstream", message: `Request failed (HTTP ${response.status}).` };
      if (!Array.isArray(result.data)) throw { category: "upstream", message: "Campaign response did not contain the documented data array." };
      setCampaigns(result.data);
    } catch (error) {
      setCampaignError(asError(error));
    } finally {
      setCampaignLoading(false);
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGenerationLoading(true);
    setGenerationError(null);
    setOutput(null);
    setCopyMessage("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: platform.trim(),
          campaignId: campaignId.trim(),
          ...(objective.trim() ? { objective: objective.trim() } : {}),
          ...(tone.trim() ? { tone: tone.trim() } : {}),
          ...(contextNotes.trim() ? { contextNotes: contextNotes.trim() } : {}),
        }),
      });
      const result = await readResult(response);
      if (!response.ok) throw result.error ?? { category: "upstream", message: `Request failed (HTTP ${response.status}).` };
      if (!Object.prototype.hasOwnProperty.call(result, "data")) throw { category: "upstream", message: "The successful response did not include the documented data envelope." };
      setOutput(result.data);
    } catch (error) {
      setGenerationError(asError(error));
    } finally {
      setGenerationLoading(false);
    }
  }

  async function copyOutput() {
    if (output === null) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(output, null, 2));
      setCopyMessage("Copied generated response.");
    } catch {
      setCopyMessage("Clipboard access was unavailable. Select and copy the output manually.");
    }
  }

  const canGenerate = Boolean(platform.trim() && campaignId.trim()) && !generationLoading;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="https://optareach.com" target="_blank" rel="noreferrer">OptaReach<span> / API DEMO</span></a>
        <a className="docs-link" href="https://docs.optareach.com/api-reference/campaigns/list-campaigns" target="_blank" rel="noreferrer">API reference ↗</a>
      </header>

      <section className="hero">
        <p className="eyebrow">CAMPAIGNS · MESSAGE TEMPLATE</p>
        <h1>Give your next campaign<br /><em>a thoughtful first draft.</em></h1>
        <p className="intro">Pass a campaign and optional prompt context to the documented OptaReach template generator. Inspect the response before you use it—this demo never sends a message or changes a campaign.</p>
      </section>

      <section className="workspace" aria-label="Message template generator">
        <div className="form-panel">
          <div className="section-title"><span className="step">01</span><div><h2>Campaign context</h2><p>Connect your request to the campaign you want to work with.</p></div></div>
          <div className="field">
            <label htmlFor="platform">Platform</label>
            <input id="platform" value={platform} onChange={(event) => setPlatform(event.target.value)} placeholder="Platform identifier" autoComplete="off" />
            <small>Enter a platform identifier available in your OptaReach workspace. The public reference does not enumerate platform identifiers.</small>
          </div>
          <div className="catalog-head"><div><label htmlFor="campaign-record">Campaign records</label><small>Load records to inspect the response for your workspace.</small></div><button className="button button-light" type="button" onClick={loadCampaigns} disabled={campaignLoading}>{campaignLoading ? "Loading…" : "Load campaigns"}</button></div>
          {campaignError && <ErrorNotice error={campaignError} />}
          {campaigns !== null && campaigns.length === 0 && <p className="state-note">No campaigns were returned for this platform.</p>}
          {campaigns !== null && campaigns.length > 0 && <div className="field"><label htmlFor="campaign-record">Inspect a campaign record</label><select id="campaign-record" value={selectedIndex} onChange={(event) => setSelectedIndex(event.target.value)}><option value="">Choose a record</option>{campaigns.map((_, index) => <option key={index} value={index}>Campaign record {index + 1}</option>)}</select></div>}
          {selectedCampaign !== null && <pre className="json-card">{formatJson(selectedCampaign)}</pre>}

          <form onSubmit={generate}>
            <div className="field campaign-id-field">
              <label htmlFor="campaign-id">Campaign ID <span className="required">Required</span></label>
              <input id="campaign-id" value={campaignId} onChange={(event) => setCampaignId(event.target.value)} placeholder="Paste the campaign ID" autoComplete="off" required />
              <small>Campaign object properties are not specified in the supplied API schema. Copy the correct ID from your record or workspace rather than relying on guessed response fields.</small>
            </div>
            <div className="section-title prompt-title"><span className="step">02</span><div><h2>Prompt inputs</h2><p>Optional context supported by the generation request.</p></div></div>
            <div className="field"><label htmlFor="objective">Objective <span className="optional">Optional</span></label><input id="objective" value={objective} onChange={(event) => setObjective(event.target.value)} placeholder="What should the message achieve?" /></div>
            <div className="field"><label htmlFor="tone">Tone <span className="optional">Optional</span></label><input id="tone" value={tone} onChange={(event) => setTone(event.target.value)} placeholder="e.g. Warm and direct" /></div>
            <div className="field"><label htmlFor="context">Context notes <span className="optional">Optional</span></label><textarea id="context" rows={4} value={contextNotes} onChange={(event) => setContextNotes(event.target.value)} placeholder="Add relevant context or constraints" /></div>
            {generationError && <ErrorNotice error={generationError} />}
            <button className="button button-primary generate-button" type="submit" disabled={!canGenerate}>{generationLoading ? <><span className="spinner" /> Generating…</> : output !== null ? "Regenerate template ↗" : "Generate template ↗"}</button>
            <p className="footnote">Generation is an explicit user action. This demo does not auto-send or save generated content.</p>
          </form>
        </div>

        <aside className="output-panel" aria-live="polite">
          <div className="output-heading"><div><p className="eyebrow">GENERATOR RESPONSE</p><h2>Your draft</h2></div>{output !== null && <button type="button" className="copy-button" onClick={copyOutput}>Copy output</button>}</div>
          {generationLoading ? <div className="output-state"><span className="spinner dark" /><p>Requesting a template from OptaReach…</p></div> : output === null ? <div className="output-state empty"><div className="empty-icon">✳</div><h3>Nothing generated yet</h3><p>Choose your platform, enter a campaign ID, then generate a template. The returned data will appear here without being reshaped.</p></div> : <><p className="output-caption">Raw <code>data</code> value returned by the generation endpoint</p><pre className="output-json">{formatJson(output)}</pre>{copyMessage && <p className="copy-status">{copyMessage}</p>}</>}
          <div className="privacy-note"><span aria-hidden="true">◈</span><p><strong>Server-side API key</strong><br />Your workspace key stays on the server and is never sent to the browser.</p></div>
        </aside>
      </section>
      <footer><span>Built with the OptaReach API</span><span>Template generation only · No messages sent</span></footer>
    </main>
  );
}

function asError(error: unknown): ApiError {
  if (error && typeof error === "object") return error as ApiError;
  return { category: "upstream", message: "An unexpected error occurred." };
}

function ErrorNotice({ error }: { error: ApiError }) {
  const category = error.category ?? "upstream";
  return <div className="error-box" role="alert"><strong>{categoryLabel(category)}</strong><p>{error.message ?? "The request could not be completed."}</p>{error.upstreamBody && <details><summary>Upstream response body</summary><pre>{error.upstreamBody}</pre></details>}</div>;
}

function categoryLabel(category: string) {
  const labels: Record<string, string> = { permission: "Permission or authentication", not_found: "Not found", validation: "Check the request", rate_limit: "Rate limit", configuration: "Server configuration", request: "Request error", upstream: "API unavailable" };
  return labels[category] ?? "Request failed";
}

function formatJson(value: unknown) {
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}
