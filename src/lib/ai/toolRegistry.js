import prisma from '@/lib/db';
import { assertAdmin } from './permissions';

export const agentToolDeclarations = [
  {
    name: 'getStudentCount',
    description: 'Returns total student accounts and active/inactive counts.',
    parameters: { type: 'OBJECT', properties: {}, required: [] },
  },
  {
    name: 'getTeacherCount',
    description: 'Returns total teacher accounts and active/inactive counts.',
    parameters: { type: 'OBJECT', properties: {}, required: [] },
  },
  {
    name: 'getDepartmentCount',
    description: 'Returns total departments and active/inactive counts.',
    parameters: { type: 'OBJECT', properties: {}, required: [] },
  },
  {
    name: 'getStudentInfo',
    description: 'Find a student by exact roll number and return basic academic information only.',
    parameters: {
      type: 'OBJECT',
      properties: {
        studentRoll: { type: 'STRING', description: 'Exact student roll number.' },
      },
      required: ['studentRoll'],
    },
  },
];

async function getStudentCount() {
  const [total, active, inactive] = await Promise.all([
    prisma.user.count({ where: { role: 'student' } }),
    prisma.user.count({ where: { role: 'student', isActive: true } }),
    prisma.user.count({ where: { role: 'student', isActive: false } }),
  ]);
  return { total, active, inactive };
}

async function getTeacherCount() {
  const [total, active, inactive] = await Promise.all([
    prisma.user.count({ where: { role: 'teacher' } }),
    prisma.user.count({ where: { role: 'teacher', isActive: true } }),
    prisma.user.count({ where: { role: 'teacher', isActive: false } }),
  ]);
  return { total, active, inactive };
}

async function getDepartmentCount() {
  const [total, active] = await Promise.all([
    prisma.department.count(),
    prisma.department.count({ where: { isActive: true } }),
  ]);
  return { total, active, inactive: total - active };
}

async function getStudentInfo(args) {
  const studentRoll = typeof args?.studentRoll === 'string' ? args.studentRoll.trim() : '';
  if (!studentRoll || studentRoll.length > 30) {
    return { found: false, message: 'A valid student roll number is required.' };
  }

  const student = await prisma.user.findUnique({
    where: { studentId: studentRoll },
    select: {
      name: true,
      studentId: true,
      semester: true,
      shift: true,
      section: true,
      isActive: true,
      role: true,
      department: { select: { name: true, code: true } },
    },
  });

  if (!student || student.role !== 'student') {
    return { found: false, studentRoll, message: 'No student account was found for this roll number.' };
  }

  return {
    found: true,
    name: student.name,
    roll: student.studentId,
    semester: student.semester,
    shift: student.shift,
    section: student.section,
    department: student.department?.name || null,
    departmentCode: student.department?.code || null,
    active: student.isActive,
  };
}

const handlers = {
  getStudentCount,
  getTeacherCount,
  getDepartmentCount,
  getStudentInfo,
};

export async function executeAgentTool(name, args, user) {
  assertAdmin(user);
  const handler = handlers[name];
  if (!handler) return { error: 'This tool is not available to the Agent.' };

  try {
    return await handler(args || {});
  } catch (error) {
    console.error('[AI TOOL ERROR]', name, error);
    return { error: 'The requested PolyAttend data could not be retrieved.' };
  }
}
