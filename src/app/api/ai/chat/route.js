import { NextResponse } from 'next/server';
import { requireAuth, errorResponse } from '@/lib/auth';
import { runCentralAgent } from '@/lib/ai/orchestrator';

export const dynamic = 'force-dynamic';

function validateHistory(history) {
  if (history == null) return [];
  if (!Array.isArray(history) || history.length > 10) return null;

  const normalized = [];
  for (const item of history) {
    if (
      !item ||
      !['user', 'assistant'].includes(item.role) ||
      typeof item.content !== 'string' ||
      !item.content.trim() ||
      item.content.length > 1500
    ) return null;

    normalized.push({ role: item.role, content: item.content.trim() });
  }
  return normalized;
}

export async function POST(request) {
  const auth = await requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const history = validateHistory(body?.history);

    if (!message || message.length > 2000) {
      return NextResponse.json(
        { success: false, message: 'Message is required and must be under 2000 characters.' },
        { status: 400 }
      );
    }
    if (!history) {
      return NextResponse.json(
        { success: false, message: 'Conversation history is invalid or too long.' },
        { status: 400 }
      );
    }

    const reply = await runCentralAgent({ message, history, user: auth.user });
    return NextResponse.json({ success: true, reply });
  } catch (error) {
    if (error?.code === 'AI_NOT_CONFIGURED') {
      return NextResponse.json(
        { success: false, message: 'AI Agent এখনো configure করা হয়নি। Server environment-এ GEMINI_API_KEY যোগ করতে হবে।' },
        { status: 503 }
      );
    }
    if (error?.status === 429) {
      return NextResponse.json(
        { success: false, message: 'Gemini API rate limit reached. কিছুক্ষণ পরে আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }
    console.error('[AI CHAT ERROR]', error);
    return errorResponse(error, error?.status || 500);
  }
}
