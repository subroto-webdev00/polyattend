import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth, errorResponse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/departmentAdmin/students/summary
// One light response for the Department Admin dashboard instead of eight
// per-Semester roster calls (one per Semester) just to read two numbers: the
// recent validation entries and the total pending count. Same roster rule as
// /api/departmentAdmin/students (registered OR active), same scope (the
// caller's own Department and Shift).
function toEntry(u) {
  return {
    _id: u.id,
    id: u.id,
    name: u.name || '',
    roll: u.studentId,
    studentId: u.studentId,
    email: u.email,
    mobile: u.mobile,
    section: u.section,
    semester: u.semester,
    used: u.registered !== false,
    usedByUserId: u.registered !== false ? { name: u.name } : null,
    createdAt: u.createdAt,
  };
}

export async function GET(request) {
  const auth = await requireAuth(request, ['departmentAdmin']);
  if (auth.error) return auth.error;
  try {
    const departmentId = auth.user.departmentId;
    if (!departmentId) {
      return NextResponse.json({ success: true, recent: [], pending: 0 });
    }

    const baseWhere = { role: 'student', departmentId, shift: auth.user.shift };
    const rosterWhere = { ...baseWhere, OR: [{ registered: true }, { isActive: true }] };

    const [recentRows, pending] = await Promise.all([
      prisma.user.findMany({
        where: rosterWhere,
        select: {
          id: true, name: true, email: true, studentId: true, mobile: true,
          section: true, semester: true, registered: true, isActive: true, createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      // `!used` in the UI means registered === false; combined with the roster
      // rule above (registered OR active) that is simply a pending invite that
      // is not cancelled.
      prisma.user.count({ where: { ...baseWhere, registered: false, isActive: true } }),
    ]);

    return NextResponse.json({
      success: true,
      recent: recentRows.map(toEntry),
      pending,
    });
  } catch (error) { return errorResponse(error); }
}
