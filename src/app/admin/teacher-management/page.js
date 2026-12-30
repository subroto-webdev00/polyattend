import TeacherManagement from '@/components/departmentAdmin/TeacherManagement';

// Teacher Management in the Admin Panel. An Admin picks a Department (and
// optionally a Shift); the API scopes the list to that Department.
export default function Page() {
  return <TeacherManagement />;
}
