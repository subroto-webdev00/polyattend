import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth, errorResponse } from '@/lib/auth';
import { cacheDelPrefix, cacheKey } from '@/lib/cache';
export const dynamic = 'force-dynamic';

async function loadScopedSubject(id) {
  const subject = await prisma.subject.findUnique({ where: { id } });
  if (!subject) {
    return { error: NextResponse.json({ success: false, message: 'Subject not found' }, { status: 404 }) };
  }
  return { subject };
}

export async function PUT(request, { params }) {
  const auth = await requireAuth(request, ['admin']);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { error } = await loadScopedSubject(id);
    if (error) return error;
    const body = await request.json();
    const subject = await prisma.subject.update({ where: { id }, data: { name: body.name, code: body.code, teacherId: body.teacherId || null, isActive: body.isActive } });
    await cacheDelPrefix(cacheKey('subjects'));
    return NextResponse.json({ success: true, subject });
  } catch (error) { return errorResponse(error, 400); }
}

export async function DELETE(request, { params }) {
  const auth = await requireAuth(request, ['admin']);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const { error } = await loadScopedSubject(id);
    if (error) return error;
    // Soft delete: the Subject disappears from every list (GET defaults to
    // `isActive: true`), but Sessions and Attendances hold a required FK to
    // it — so the attendance history stays intact.
    await prisma.subject.update({ where: { id }, data: { isActive: false } });
    await cacheDelPrefix(cacheKey('subjects'));
    return NextResponse.json({ success: true, message: 'Subject deleted. Existing attendance history is kept.' });
  } catch (error) { return errorResponse(error, 400); }
}
