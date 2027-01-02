export function assertAdmin(user) {
  if (!user || user.role !== 'admin' || !user.isActive) {
    const error = new Error('Only an active Admin can use the AI Agent.');
    error.status = 403;
    throw error;
  }
}
