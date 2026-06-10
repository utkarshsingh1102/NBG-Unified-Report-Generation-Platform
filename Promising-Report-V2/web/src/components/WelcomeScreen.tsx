'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ProjectSummary } from '@/lib/projects';
import type { Game, ReportState, ScrapeResult, TemplateKind } from '@/lib/types';
import { paginateForTemplate } from '@/lib/initial-data';
import { withBasePath } from '@/lib/base-path';

type Progress = {
  totalSlides: number;
  builtSlides: number;
  currentCategory: string;
};

export function WelcomeScreen() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [template, setTemplate] = useState<TemplateKind | null>(null);
  const [showMarketUC, setShowMarketUC] = useState(false);
  const [newName, setNewName] = useState('');
  const [docx, setDocx] = useState<File | null>(null);
  const [pastedContent, setPastedContent] = useState('');
  const [seedSample, setSeedSample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [checking, setChecking] = useState(false);
  const [review, setReview] = useState<
    { text: string; reason?: string; stillInvalid?: boolean } | null
  >(null);

  function resetNewForm() {
    setTemplate(null);
    setNewName('');
    setDocx(null);
    setPastedContent('');
    setSeedSample(false);
    setError(null);
    setChecking(false);
    setReview(null);
  }

  function handleTemplatePick(t: TemplateKind) {
    setTemplate(t);
  }

  async function load() {
    try {
      const res = await fetch(withBasePath('/api/projects'), { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setProjects(data.projects);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed to load');
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Paste path only: check the content against the chosen format. If it doesn't
  // match, ask the server to auto-reformat it and open a review panel so the
  // user can confirm/edit before anything is created. .docx (canonical export)
  // and the empty/seed paths skip straight to doCreate.
  async function handleCreate(force = false) {
    setError(null);
    if (!template) {
      setError('Pick a template first.');
      return;
    }
    const content = pastedContent.trim();
    if (docx || !content) {
      // Nothing to reformat (docx is canonical; empty is empty) — just create.
      void doCreate();
      return;
    }

    setChecking(true);
    try {
      const res = await fetch(withBasePath('/api/format-content'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, template, force }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.valid) {
        // Only happens when not forcing — content already matches the format.
        void doCreate(content);
        return;
      }
      if (!data.converted) {
        setError(
          data.error ||
            'Content is not in the required format. Reformat it (or set OPENAI_API_KEY to auto-format) and try again.',
        );
        return;
      }
      setReview({ text: data.converted, reason: data.reason, stillInvalid: !!data.stillInvalid });
    } catch {
      // If the pre-check itself fails, don't block creation — use the original
      // (unless the user explicitly asked to reformat).
      if (force) {
        setError('Reformat failed — could not reach the format service. Try again.');
      } else {
        void doCreate(content);
      }
    } finally {
      setChecking(false);
    }
  }

  async function doCreate(contentOverride?: string) {
    setError(null);
    if (!template) {
      setError('Pick a template first.');
      return;
    }
    const trimmedName = newName.trim() || docx?.name?.replace(/\.docx$/i, '') || 'Untitled Report';

    try {
      // Step 1: create the project (server-side docx parse if attached).
      let project: { id: string; name: string; state: ReportState } | null = null;
      if (docx) {
        const fd = new FormData();
        fd.append('name', trimmedName);
        fd.append('template', template);
        fd.append('docx', docx);
        const res = await fetch(withBasePath('/api/projects'), { method: 'POST', body: fd });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        project = (await res.json()).project;
      } else {
        const content = (contentOverride ?? pastedContent).trim();
        const res = await fetch(withBasePath('/api/projects'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            seedSample: content ? false : seedSample,
            template,
            content: content || undefined,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        project = (await res.json()).project;
      }
      if (!project) throw new Error('no project returned');

      // Step 2: run AppMagic scraping with per-slide progress, unless the
      // project has no games.
      if (project.state.games.length === 0) {
        router.push(`/projects/${project.id}`);
        return;
      }

      await runBuildWithProgress(project.id, project.state, setProgress);
      router.push(`/projects/${project.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed to create');
      setProgress(null);
    }
  }

  async function deleteProject(id: string) {
    if (!confirm('Delete this project and all its assets? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      const res = await fetch(withBasePath(`/api/projects/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setProjects((p) => (p ? p.filter((x) => x.id !== id) : p));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed to delete');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Promising Report Studio</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Two-game report generator · AppMagic auto-fetch · Asset library
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showNewForm) resetNewForm();
            setShowNewForm((v) => !v);
          }}
          className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold uppercase tracking-wider text-xs px-4 py-2.5 rounded-md"
        >
          {showNewForm ? 'Cancel' : '+ New project'}
        </button>
      </header>

      {showNewForm ? (
        <div className="border-b border-neutral-200 bg-neutral-50 px-8 py-5 flex flex-col gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 mb-2">
              {template ? 'Template' : 'Pick a template'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <TemplateCard
                value="promising"
                current={template}
                onPick={handleTemplatePick}
                title="Promising Report"
                desc="Spotlight rising games — icon, screenshot, publisher, version history."
              />
              <TemplateCard
                value="failure"
                current={template}
                onPick={handleTemplatePick}
                title="Failure Report"
                desc="Same layout, curated around games that under-performed."
              />
              <TemplateCard
                value="market"
                current={template}
                onPick={handleTemplatePick}
                title="Overall Market Report"
                desc="Premium trend deck with IAP revenue + download charts and pill stats."
              />
            </div>
          </div>

          {template ? (
            <div className="flex flex-col gap-3 pt-2 border-t border-neutral-200">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] uppercase tracking-wider text-neutral-500">
                  Project name{' '}
                  <span className="text-neutral-500">(optional — taken from filename if blank)</span>
                </span>
                <input
                  autoFocus
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Weekly Release Digest — April 2026"
                  className="bg-white border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] uppercase tracking-wider text-neutral-500">
                  Upload .docx with categorized games
                </span>
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocx(f);
                    if (f && !newName.trim()) setNewName(f.name.replace(/\.docx$/i, ''));
                  }}
                  className="text-sm file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:bg-neutral-100 file:text-neutral-700 file:text-xs file:font-bold file:uppercase file:tracking-wider hover:file:bg-neutral-200"
                />
                <span className="text-[11px] text-neutral-500 mt-1">
                  Expected format: <code className="text-neutral-600">CATEGORY 1: NAME</code> headers followed by
                  <code className="text-neutral-600"> 1) Game title</code> blocks with Publisher / Inspirations /
                  Description / AppMagic Link / Update History.
                </span>
              </label>

              {!docx ? (
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] uppercase tracking-wider text-neutral-500">
                    Or paste content{' '}
                    <span className="text-neutral-500">(same format as the .docx grammar)</span>
                  </span>
                  <textarea
                    value={pastedContent}
                    onChange={(e) => setPastedContent(e.target.value)}
                    placeholder={
                      template === 'market'
                        ? 'PART 1: PUZZLE GAME TRENDS\n\nTrend 1: ...\n<game title>\n<description>\n<appmagic url>\nIAPs: Jan $125k → Feb $230k → Mar $460k\nDownloads: Jan 181k → Feb 200k → Mar 250k\nGrowth Rate: 100% revenue increase'
                        : 'CATEGORY 1: NAME\n\n1) Game title\nPublisher: ...\nInspirations: A + B + C\nDescription: ...\nAppMagic Link: https://...\nUpdate History:\nVersion 1.0.0 - Jan 06, 2026: note'
                    }
                    rows={6}
                    className="bg-white border border-neutral-300 rounded-md px-3 py-2 text-xs font-mono text-neutral-900 focus:outline-none focus:border-amber-400 resize-y"
                  />
                  <span className="text-[11px] text-neutral-500 mt-1">
                    Used when no .docx is attached. Leave blank to skip.
                  </span>
                </label>
              ) : null}

              {!docx && !pastedContent.trim() ? (
                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={seedSample}
                    onChange={(e) => setSeedSample(e.target.checked)}
                    className="accent-amber-400"
                  />
                  No file? Seed with the 3-game sample (Z Blast, Star2 Random Defense, Rush Kingdoms)
                </label>
              ) : null}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCreate()}
                  disabled={checking}
                  className="bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-neutral-950 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
                >
                  {checking ? 'Checking format…' : 'Create'}
                </button>
                {!docx && pastedContent.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleCreate(true)}
                    disabled={checking}
                    className="bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-neutral-950 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
                    title="Run the auto-formatter on this content even if it already looks valid"
                  >
                    Reformat anyway
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setTemplate(null)}
                  className="bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
                >
                  Change template
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div className="px-8 py-3 bg-red-50 border-b border-red-200 text-sm text-red-700">{error}</div>
      ) : null}

      <main className="flex-1 px-8 py-6 overflow-y-auto">
        {projects === null ? (
          <p className="text-sm text-neutral-500">Loading…</p>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-24 text-center gap-3 text-neutral-600">
            <div className="text-5xl">📋</div>
            <p className="text-base">No projects yet.</p>
            <p className="text-sm">
              Click <strong>+ New project</strong> to upload a <code>.docx</code> or start blank.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                busy={deletingId === p.id}
                onOpen={() => router.push(`/projects/${p.id}`)}
                onDelete={() => deleteProject(p.id)}
              />
            ))}
          </div>
        )}
      </main>

      {progress ? <ProgressOverlay progress={progress} /> : null}
      {(checking || review) && !progress ? (
        <FormatCheckModal
          checking={checking}
          review={review}
          template={template}
          onChange={(text) => setReview((r) => (r ? { ...r, text } : r))}
          onCancel={() => {
            setReview(null);
            setChecking(false);
          }}
          onContinue={() => {
            if (!review) return;
            const t = review.text;
            setReview(null);
            void doCreate(t);
          }}
        />
      ) : null}
      {showMarketUC ? <UnderConstructionModal onClose={() => setShowMarketUC(false)} /> : null}
    </div>
  );
}

function FormatCheckModal({
  checking,
  review,
  template,
  onChange,
  onCancel,
  onContinue,
}: {
  checking: boolean;
  review: { text: string; reason?: string; stillInvalid?: boolean } | null;
  template: TemplateKind | null;
  onChange: (text: string) => void;
  onCancel: () => void;
  onContinue: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur flex items-center justify-center p-6"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-2xl bg-neutral-50 border border-neutral-200 rounded-xl flex flex-col gap-3 p-5 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {!review ? (
          // Format check in progress.
          <div className="flex flex-col items-center justify-center gap-3 py-10">
            <div className="h-8 w-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
            <p className="text-sm font-bold uppercase tracking-wider text-neutral-700">
              Checking format…
            </p>
            <p className="text-xs text-neutral-500">
              Validating your content against the required {template} format.
            </p>
          </div>
        ) : (
          // Reformatted content review.
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider">Review reformatted content</h2>
              <button
                type="button"
                onClick={onCancel}
                className="text-xs text-neutral-500 hover:text-neutral-900"
              >
                ✕
              </button>
            </div>
            <div className="text-[11px] uppercase tracking-wider text-amber-700 font-bold">
              Content reformatted to the required {template} format
            </div>
            <p className="text-xs text-neutral-700">
              Your content wasn’t in the required format
              {review.reason ? ` (${review.reason})` : ''}. We reformatted it below — review/edit,
              then continue. Nothing has been created yet.
            </p>
            {review.stillInvalid ? (
              <p className="text-xs text-red-600">
                Heads up: the reformatted text still doesn’t fully match the expected structure — you
                may need to tweak it before it parses cleanly.
              </p>
            ) : null}
            <textarea
              value={review.text}
              onChange={(e) => onChange(e.target.value)}
              rows={16}
              className="bg-white border border-neutral-300 rounded-md px-3 py-2 text-xs font-mono text-neutral-900 focus:outline-none focus:border-amber-400 resize-y overflow-y-auto flex-1 min-h-[200px]"
            />
            <div className="flex justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={onCancel}
                className="bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
              >
                Use this &amp; continue
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TemplateCard({
  value,
  current,
  onPick,
  title,
  desc,
  badge,
}: {
  value: TemplateKind;
  current: TemplateKind | null;
  onPick: (v: TemplateKind) => void;
  title: string;
  desc: string;
  badge?: string;
}) {
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onPick(value)}
      className={`text-left border rounded-lg p-3 transition-colors ${
        active
          ? 'border-amber-400 bg-neutral-50 shadow-[0_0_0_2px_rgba(251,191,36,.35)]'
          : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-sm font-black tracking-tight">{title}</span>
        {badge ? (
          <span className="text-[9px] font-bold uppercase tracking-wider bg-neutral-100 text-neutral-700 px-1.5 py-0.5 rounded">
            {badge}
          </span>
        ) : null}
      </div>
      <p className="text-[11px] text-neutral-500 leading-snug">{desc}</p>
    </button>
  );
}

function UnderConstructionModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-neutral-50 border border-neutral-200 rounded-xl p-6 flex flex-col items-center text-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-4xl">🚧</div>
        <h2 className="text-lg font-black">Under construction</h2>
        <p className="text-sm text-neutral-500">
          The <strong>Overall Market Report</strong>{' '}template isn&apos;t available yet. Check back soon
          — for now pick a <em>Promising</em> or <em>Failure</em> report.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold uppercase tracking-wider text-xs px-4 py-2 rounded-md"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function ProjectCard({
  project,
  busy,
  onOpen,
  onDelete,
}: {
  project: ProjectSummary;
  busy: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group border border-neutral-200 hover:border-amber-400 rounded-lg bg-neutral-50 overflow-hidden transition-colors">
      <button type="button" onClick={onOpen} className="w-full text-left p-4">
        <h3 className="font-bold text-base leading-tight line-clamp-2">{project.name}</h3>
        <dl className="mt-3 text-xs text-neutral-500 flex flex-wrap gap-x-4 gap-y-1">
          <div>
            <dt className="inline text-neutral-500">Games · </dt>
            <dd className="inline">{project.game_count}</dd>
          </div>
          <div>
            <dt className="inline text-neutral-500">Assets · </dt>
            <dd className="inline">{project.asset_count}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[11px] text-neutral-500">
          Updated {new Date(project.updated_at).toLocaleString()}
        </p>
      </button>
      <div className="border-t border-neutral-200 flex">
        <button
          type="button"
          onClick={onOpen}
          className="flex-1 py-2 text-xs font-bold uppercase tracking-wider text-amber-600 hover:bg-amber-400 hover:text-neutral-950"
        >
          Open
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="flex-1 py-2 text-xs font-bold uppercase tracking-wider text-red-600 hover:bg-red-500 hover:text-white disabled:opacity-50"
        >
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  );
}

function ProgressOverlay({ progress }: { progress: Progress }) {
  const pct = progress.totalSlides === 0 ? 0 : Math.round((progress.builtSlides / progress.totalSlides) * 100);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur flex items-center justify-center p-8">
      <div className="w-full max-w-xl bg-neutral-50 border border-neutral-200 rounded-xl p-8 flex flex-col gap-4">
        <h2 className="text-xs font-bold uppercase tracking-widest text-amber-600">
          Building your report
        </h2>
        <div className="text-xl font-black leading-tight">
          Category:{' '}
          <span className="text-amber-600">{progress.currentCategory || '—'}</span>
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs text-neutral-500">
            <span>
              Creating slide {progress.builtSlides} of {progress.totalSlides}
            </span>
            <span>{pct}%</span>
          </div>
          <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <p className="text-[11px] text-neutral-500">
          Fetching AppMagic data — icons, screenshots, release dates, and inspiration artwork.
          Hang tight; this runs once per project.
        </p>
      </div>
    </div>
  );
}

// ---------- Build orchestration ----------

async function runBuildWithProgress(
  projectId: string,
  state: ReportState,
  setProgress: (p: Progress | null) => void,
) {
  let games = state.games;
  const slides = paginateForTemplate(state.template, games);
  const total = slides.length;

  // Pass 1: emit title slides + each pair, fetching AppMagic data per game
  // as we hit its slide. `built` counts slides already "rendered".
  let built = 0;

  const firstSlide = slides[0];
  const firstCat =
    firstSlide?.kind === 'title'
      ? firstSlide.categoryName
      : firstSlide?.kind === 'games'
        ? firstSlide.categoryName ?? 'Games'
        : firstSlide?.kind === 'market'
          ? firstSlide.trend?.name ?? firstSlide.games[0]?.categoryName ?? 'Trend'
          : 'Games';
  setProgress({ totalSlides: total, builtSlides: 0, currentCategory: firstCat });

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (s.kind === 'title') {
      setProgress({ totalSlides: total, builtSlides: built + 1, currentCategory: s.categoryName });
      built += 1;
      await sleep(200);
      continue;
    }
    if (s.kind === 'market-title') {
      setProgress({ totalSlides: total, builtSlides: built + 1, currentCategory: s.title });
      built += 1;
      await sleep(200);
      continue;
    }
    // 'games' or 'market' — both have a `.games` array.
    const currentLabel =
      s.kind === 'market'
        ? s.trend?.name ?? s.games[0]?.categoryName ?? 'Trend'
        : s.categoryName ?? 'Games';
    setProgress({ totalSlides: total, builtSlides: built, currentCategory: currentLabel });

    for (const g of s.games) {
      // Only scrape for the game's own icon + screenshot. Inspirations are
      // filled exclusively from the inspiration_icons library + manual
      // uploads to avoid auto-assigning wrong icons.
      const needs = g.appMagicLink && (!g.iconSrc || !g.screenshotSrc);
      if (needs) {
        const data = await scrapeOne(g.appMagicLink);
        if (data) {
          games = games.map((gx) =>
            gx.id === g.id
              ? {
                  ...gx,
                  iconSrc: gx.iconSrc ?? data.icon ?? undefined,
                  screenshotSrc: gx.screenshotSrc ?? data.screenshots[0] ?? undefined,
                  releaseDate: data.releaseDate ?? gx.releaseDate,
                }
              : gx,
          );
        }
      }
    }
    built += 1;
    setProgress({ totalSlides: total, builtSlides: built, currentCategory: currentLabel });
  }

  // Inspirations are filled exclusively from the inspiration_icons library
  // (server-side at project load) plus manual uploads. No cross-game name
  // fuzzy-reuse here — it was producing wrong matches.

  // Persist.
  await fetch(withBasePath(`/api/projects/${projectId}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: { ...state, games } }),
  });
}

async function scrapeOne(url: string): Promise<ScrapeResult | null> {
  try {
    const res = await fetch(withBasePath('/api/scrape'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ScrapeResult;
  } catch {
    return null;
  }
}

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}
