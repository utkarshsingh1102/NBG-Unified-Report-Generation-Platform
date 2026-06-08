import { NextRequest } from 'next/server';
import {
  getSetting,
  setOpenAiKey,
  clearOpenAiKey,
  maskKey,
  OPENAI_KEY_NAME,
} from '@/lib/settings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET  → { configured, masked?, source }   (never returns the full key)
 * POST { key } → save the OpenAI key (stored in app_meta)
 * DELETE → clear the stored key (falls back to env if present)
 */
export async function GET() {
  const stored = getSetting(OPENAI_KEY_NAME);
  if (stored && stored.trim()) {
    return Response.json({ configured: true, masked: maskKey(stored), source: 'stored' });
  }
  const env = process.env.OPENAI_API_KEY;
  if (env && env.trim()) {
    return Response.json({ configured: true, masked: maskKey(env), source: 'env' });
  }
  return Response.json({ configured: false });
}

export async function POST(request: NextRequest) {
  let body: { key?: string } = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid JSON body' }, { status: 400 });
  }
  const key = (body.key ?? '').trim();
  if (!key) {
    return Response.json({ error: 'key is required' }, { status: 400 });
  }
  if (!key.startsWith('sk-')) {
    return Response.json({ error: 'that does not look like an OpenAI key (expected sk-…)' }, { status: 400 });
  }
  setOpenAiKey(key);
  return Response.json({ configured: true, masked: maskKey(key), source: 'stored' });
}

export async function DELETE() {
  clearOpenAiKey();
  const env = process.env.OPENAI_API_KEY;
  return Response.json({
    configured: !!(env && env.trim()),
    masked: env && env.trim() ? maskKey(env) : undefined,
    source: env && env.trim() ? 'env' : undefined,
  });
}
