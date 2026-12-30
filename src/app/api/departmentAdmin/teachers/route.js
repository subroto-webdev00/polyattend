import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAuth, errorResponse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET /api/departmentAdmin/teachers
// Teacher Management list.
//
// A Department Admin sees their own Department (and Shift); an Admin must pass
// `departmentId` (and optionally `shift`) because they can work across every
// Department from the Admin Panel.
export async function GET(request) {
  const auth = await requireAuth(request, ['admin', 'departmentAdmin']);
  if (auth.error) return auth.error;
  try {
    const isAdmin = auth.user.role === 'admin';
    const { searchParams } = new URL(request.url);

    let departmentId = auth.user.departmentId;
    let shift = auth.user.shift;

    if (isAdmin) {
      departmentId = searchParams.get('departmentId') || null;
      shift = searchParams.get('shift') || null;
      if (!departmentId) {
        // The Admin panel asks for a Department first; nothing to list before that.
        return NextResponse.json({ success: true, teachers: [], needsDepartment: true });
      }
    }

    if (!departmentId) {
      return NextResponse.json({
        success: true,
        teachers: [],
        noDepartment: true,
        message: 'Your account has no Department, so there are no Teachers to show.',
      });
    }

    const where = { role: 'teacher', departmentId };
    // A Teacher who has no shift yet stays visible so they can still be given a
    // Subject; they adopt the shift of that first Subject.
    if (shift) where.OR = [{ shift }, { shift: null }];

    const teacherRows = await prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, role: true, mobile: true,
        departmentId: true, departmentCode: true, shift: true,
        semester: true, semesters: true, section: true, subjectId: true,
        isActive: true,
        department: { select: { id: true, name: true, code: true } },
        taughtSubjects: {
          // Deleted Subjects are soft-deleted (`isActive: false`) so their
          // attendance history survives — but they must not keep showing up
          // on the Teacher's card afterwards.
          where: { isActive: true },
          select: { id: true, name: true, code: true, semester: true, section: true, shift: true, isActive: true },
        },
      },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });

    // `_id` and `subjects` are the shapes the shared PersonCard consumes.
    const teachers = teacherRows.map(teacher => ({
      ...teacher,
      _id: teacher.id,
      subjects: teacher.taughtSubjects.map(subject => ({ ...subject, _id: subject.id })),
      departmentId: teacher.department
        ? { ...teacher.department, _id: teacher.department.id }
        : teacher.departmentId,
    }));

    return NextResponse.json({ success: true, teachers });
  } catch (error) { return errorResponse(error); }
}
