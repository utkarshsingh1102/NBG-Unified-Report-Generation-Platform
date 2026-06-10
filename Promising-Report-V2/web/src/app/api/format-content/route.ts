import { NextRequest } from 'next/server';
import { validateFormat } from '@/lib/format-check';
import { convertToFormat } from '@/lib/format-converter';
import type { TemplateKind } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function coerceTemplate(raw: unknown): TemplateKind {
  if (raw === 'promising' || raw === 'failure' || raw === 'market') return raw;
  return 'promising';
}

/**
 * Checks whether pasted content already matches the chosen report format.
 *   - valid   → { valid: true }
 *   - invalid → auto-convert via the LLM, re-validate, and return the
 *               reformatted text for the client to preview/confirm:
 *               { valid: false, converted: string, stillInvalid?: boolean }
 *   - invalid + no key → { valid: false, converted: null, error }
 *
 * This never persists anything; the client sends the confirmed text on to the
 * normal /api/projects or /api/parse-content flow.
 */
export async function POST(request: NextRequest) {
  let body: { content?: string; template?: string; force?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid JSON body' }, { status: 400 });
  }

  const content = (body.content ?? '').trim();
  if (!content) {
    return Response.json({ error: 'content is required' }, { status: 400 });
  }
  const template = coerceTemplate(body.template);
  // `force` = "Reformat anyway": run the LLM conversion even when the content
  // already passes validation, so the user can clean up an in-format-but-messy
  // paste on demand.
  const force = body.force === true;

  const check = validateFormat(content, template);
  if (check.valid && !force) {
    return Response.json({ valid: true });
  }

  const result = await convertToFormat(content, template);
  if ('error' in result) {
    return Response.json(
      { valid: false, converted: null, reason: check.reason, error: result.error },
      { status: 200 },
    );
  }

  const recheck = validateFormat(result.text, template);
  return Response.json({
    valid: false,
    converted: result.text,
    // When forced on already-valid content there's no failure reason — say so.
    reason: check.valid ? 'forced reformat' : check.reason,
    stillInvalid: !recheck.valid,
    forced: force,
  });
}
