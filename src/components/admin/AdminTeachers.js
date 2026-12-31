'use client';
import React, { useState, useEffect } from 'react';
import api from '@/utils/api';
import Icon from '@/components/common/Icon';
import toast from 'react-hot-toast';
import PersonCard, { PersonCardGrid } from '@/components/common/PersonCard';
import Modal from '@/components/common/Modal';
import ConfirmDeleteModal from '@/components/common/ConfirmDeleteModal';
import { formatDepartment, formatShift } from '@/lib/display';

const GROUPS = ['A', 'B', 'C', 'D'];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const SHIFTS = [
  { value: 'first', label: 'Morning' },
  { value: 'second', label: 'Day' },
];

// The API exposes `id`, some older shapes expose `_id` — accept both.
const getRecordId = record => record?.id || record?._id;

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [resendingId, setResendingId] = useState(null);
  // Holds the code that was just copied, so its button can tick instead of
  // flipping back immediately.
  const [copiedCode, setCopiedCode] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [unassignTarget, setUnassignTarget] = useState(null);
  const [unassigningId, setUnassigningId] = useState(null);
  const [deptSubjects, setDeptSubjects] = useState([]);
  const [subjectLookupLoading, setSubjectLookupLoading] = useState(false);

  // Create-Teacher form. Subject / Semester / Group are deliberately absent —
  // those describe a Subject, not a person, and are collected in the
  // "Assign Subject" step. Shift IS asked here: a teacher belongs to one
  // shift for the whole of their teaching, and asking it up front means every
  // Subject they are later given is automatically in their own shift. Left
  // blank it used to stay null and silently inherit whatever the first
  // assigned Subject happened to be, which is how subjects ended up filed
  // against the wrong shift.
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', departmentId: '', shift: '' });

  const [assignForm, setAssignForm] = useState({ subjectCode: '', semester: null, section: '', shift: '' });

  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data.departments || [])).catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    const query = deptFilter ? `?departmentId=${encodeURIComponent(deptFilter)}` : '';
    api.get(`/admin/teachers${query}`)
      .then(r => { setTeachers(r.data.teachers || []); setPendingInvites(r.data.pendingInvites || []); })
      .catch(() => toast.error('Could not load Teachers'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [deptFilter]);

  const set = f => e => setForm(p => ({ ...p, [f]: e.target.value }));
  const setAssign = f => e => setAssignForm(p => ({ ...p, [f]: e.target.value }));

  const openCreate = () => {
    setForm({ name: '', email: '', departmentId: deptFilter || '', shift: '' });
    setShowCreate(true);
  };

  const handleCreate = async () => {
    if (!form.name.trim()) return toast.error('Enter Name for the new Teacher');
    if (!form.email.trim()) return toast.error('Enter Email');
    if (!form.departmentId) return toast.error('Select a Department');
    if (!form.shift) return toast.error('Select a Shift');

    setSaving(true);
    try {
      const res = await api.post('/admin/teachers', form);
      toast.success(res.data.message || 'Teacher invite sent');
      setShowCreate(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const openAssign = (teacher) => {
    setAssignTarget(teacher);
    // A Teacher only picks a shift here if they don't have one yet —
    // otherwise their existing shift is reused and not asked again.
    setAssignForm({ subjectCode: '', semester: null, section: '', shift: teacher?.shift || '' });
    setDeptSubjects([]);
    const deptId = getRecordId(teacher?.departmentId) || teacher?.departmentId;
    if (!deptId) return;
    setSubjectLookupLoading(true);
    api.get('/subjects', { params: { departmentId: deptId } })
      .then(r => setDeptSubjects(r.data.subjects || []))
      .catch(() => setDeptSubjects([]))
      .finally(() => setSubjectLookupLoading(false));
  };

  const matchedSubject = deptSubjects.find(
    s => (s.code || '').trim().toUpperCase() === (assignForm.subjectCode || '').trim().toUpperCase()
  );

  const handleAssign = async () => {
    if (!assignForm.subjectCode.trim()) return toast.error('Enter Subject Code');
    if (subjectLookupLoading) return toast.error('Loading Subjects, please wait');
    if (!matchedSubject) return toast.error('No Subject found with this Code in this Department. Create it in Subjects first.');
    if (!assignForm.semester) return toast.error('Select a Semester');
    if (!assignForm.section) return toast.error('Select a Group');
    if (!assignTarget?.shift && !assignForm.shift) return toast.error('Select a Shift');

    setSaving(true);
    try {
      const res = await api.post('/admin/teachers/assign-subject', {
        teacherId: getRecordId(assignTarget),
        subjectName: matchedSubject.name,
        subjectCode: matchedSubject.code,
        semester: assignForm.semester,
        section: assignForm.section,
        shift: assignForm.shift || assignTarget?.shift || '',
      });
      toast.success(res.data.message || 'Subject assigned');
      setAssignTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleUnassign = async (subject) => {
    if (!unassignTarget) return;
    const subjectKey = getRecordId(subject);
    setUnassigningId(subjectKey);
    try {
      const res = await api.delete('/admin/teachers/assign-subject', {
        data: { teacherId: getRecordId(unassignTarget), subjectId: subjectKey },
      });
      toast.success(res.data.message || 'Subject unassigned');
      const remaining = (unassignTarget.subjects || []).filter(s => getRecordId(s) !== subjectKey);
      setUnassignTarget(remaining.length ? { ...unassignTarget, subjects: remaining } : null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setUnassigningId(null);
    }
  };

  const toggleActive = async (teacher) => {
    try {
      await api.put(`/users/${getRecordId(teacher)}`, { isActive: !teacher.isActive });
      toast.success(teacher.isActive ? 'Deactivated' : 'Activated');
      load();
    } catch { toast.error('Error'); }
  };

  // Clipboard API needs a secure context; on plain http://localhost some
  // browsers reject it, so fall back to a hidden textarea + execCommand rather
  // than leaving the Admin with no way to copy the code.
  const copyInviteCode = async (code) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedCode(code);
      toast.success('Code copied');
      setTimeout(() => setCopiedCode(prev => (prev === code ? null : prev)), 1800);
    } catch {
      toast.error('Could not copy — select the code and copy manually');
    }
  };

  const cancelInvite = async (invite) => {
    if (!window.confirm(`Cancel invite for ${invite.name}? This email's code will stop working.`)) return;
    const inviteId = getRecordId(invite);
    setCancellingId(inviteId);
    try {
      await api.delete(`/admin/teachers/${inviteId}`);
      toast.success('Invite cancelled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setCancellingId(null);
    }
  };

  const resendInvite = async (invite) => {
    const inviteId = getRecordId(invite);
    setResendingId(inviteId);
    try {
      const response = await api.post(`/admin/teachers/${inviteId}`);
      toast.success(response.data.message || 'Invite email sent again');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend invite');
    } finally {
      setResendingId(null);
    }
  };

  const filtered = teachers.filter(t =>
    !search
    || (t.name || '').toLowerCase().includes(search.toLowerCase())
    || (t.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title">Teacher Management</h2>
          <p className="page-sub">Create a Teacher in any Department, then assign them the Subjects they teach</p>
        </div>
        <button className="btn-primary" style={{ width: 'auto', padding: '9px 18px' }} onClick={openCreate}>
          <Icon name="plus" size={16} /> Create Teacher
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
          <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--txt3)' }}>
            <Icon name="search" size={14} />
          </span>
          <input
            className="form-input" style={{ paddingLeft: 34, fontSize: 13 }}
            placeholder="Search by name or Email" value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select" style={{ maxWidth: 240 }} value={deptFilter}
          onChange={e => setDeptFilter(e.target.value)}
          aria-label="Filter by Department"
        >
          <option value="">All Departments</option>
          {departments.map(d => (
            <option key={d.id || d._id} value={d.id || d._id}>{d.name}{d.code ? ` (${d.code})` : ''}</option>
          ))}
        </select>
      </div>

      {pendingInvites.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 8 }}>Pending Invite ({pendingInvites.length})</div>
          <PersonCardGrid>
            {pendingInvites.map(inv => (
              <div key={getRecordId(inv)} style={{
                background: 'var(--bg)', border: '1px dashed var(--border2)',
                borderRadius: 'var(--radius-lg)', padding: '12px 14px',
                display: 'flex', flexDirection: 'column', gap: 6,
              }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{inv.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--txt2)', wordBreak: 'break-all' }}>{inv.email}</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <span className="tag tag-amber" style={{ fontSize: 10 }}>Registration Pending</span>
                  {formatDepartment(inv.departmentId, inv.departmentCode) && (
                    <span className="sa-chip">{formatDepartment(inv.departmentId, inv.departmentCode)}</span>
                  )}
                  {inv.shift ? (
                    <span className="sa-chip">{formatShift(inv.shift)} Shift</span>
                  ) : (
                    <span className="sa-chip" style={{ opacity: 0.6 }}>No Shift</span>
                  )}
                </div>

                {/* The registration code. Shown because the invite e-mail may
                    not reach a teacher who has not set up their address yet,
                    and a Super Admin has to be able to read the code out over
                    the phone. It is styled distinctly from the chips above so
                    it can never be mistaken for a department id again. */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'var(--bg3)', borderRadius: 8, padding: '7px 9px',
                }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 9.5, color: 'var(--txt3)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>
                      Registration Code
                    </div>
                    <div style={{
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      fontSize: 14, fontWeight: 700, letterSpacing: 1.5,
                      color: 'var(--primary)', wordBreak: 'break-all',
                    }}>
                      {inv.code || '—'}
                    </div>
                  </div>
                  {inv.code && (
                    <button
                      onClick={() => copyInviteCode(inv.code)}
                      title="Copy code"
                      style={{
                        flexShrink: 0, display: 'grid', placeItems: 'center',
                        width: 32, height: 32, borderRadius: 0, cursor: 'pointer',
                        border: '1px solid var(--border2)', background: 'var(--bg)', color: 'var(--txt2)', fontFamily: 'inherit',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.color = 'var(--primary)'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
                      onMouseLeave={e => { e.currentTarget.style.color = 'var(--txt2)'; e.currentTarget.style.borderColor = 'var(--border2)'; }}
                    >
                      <Icon name={copiedCode === inv.code ? 'check' : 'copy'} size={14} />
                    </button>
                  )}
                </div>

                <div style={{ fontSize: 10.5, color: 'var(--txt3)', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>
                    {inv.shift
                      ? 'Subjects are assigned after they register.'
                      : 'Assign a Subject to set their Shift.'}
                  </span>
                  {inv.codeExpire && (
                    <span style={{ flexShrink: 0 }}>Expires {new Date(inv.codeExpire).toLocaleDateString('en-GB')}</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <button
                    onClick={() => resendInvite(inv)}
                    disabled={resendingId === getRecordId(inv) || cancellingId === getRecordId(inv)}
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      padding: '9px 8px', borderRadius: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.01em',
                      border: '1px solid var(--primary)', background: 'var(--primary)', color: '#fff',
                      cursor: resendingId === getRecordId(inv) ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                      opacity: resendingId === getRecordId(inv) ? 0.6 : 1,
                      transition: 'filter 0.15s, box-shadow 0.15s',
                    }}
                    onMouseEnter={e => { if (resendingId !== getRecordId(inv) && cancellingId !== getRecordId(inv)) { e.currentTarget.style.filter = 'brightness(1.08)'; e.currentTarget.style.boxShadow = '0 3px 10px rgba(0,0,0,0.22)'; } }}
                    onMouseLeave={e => { e.currentTarget.style.filter = ''; e.currentTarget.style.boxShadow = ''; }}
                  >
                    <Icon name="mail" size={13} /> {resendingId === getRecordId(inv) ? 'Sending...' : 'Resend'}
                  </button>
                  <button
                    onClick={() => cancelInvite(inv)}
                    disabled={cancellingId === getRecordId(inv) || resendingId === getRecordId(inv)}
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      padding: '9px 8px', borderRadius: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.01em',
                      border: '1px solid var(--border2)', background: 'var(--bg)', color: 'var(--txt2)',
                      cursor: cancellingId === getRecordId(inv) ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                      opacity: cancellingId === getRecordId(inv) ? 0.6 : 1,
                      transition: 'background 0.15s, color 0.15s, border-color 0.15s',
                    }}
                    onMouseEnter={e => { if (cancellingId !== getRecordId(inv) && resendingId !== getRecordId(inv)) { e.currentTarget.style.background = 'var(--danger-light)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.35)'; e.currentTarget.style.color = '#dc2626'; } }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg)'; e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.color = 'var(--txt2)'; }}
                  >
                    <Icon name="x" size={13} /> {cancellingId === getRecordId(inv) ? 'Cancelling...' : 'Cancel'}
                  </button>
                </div>
              </div>
            ))}
          </PersonCardGrid>
        </div>
      )}

      <div className="section-title" style={{ marginBottom: 8 }}>Active Teachers ({filtered.length})</div>
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon"><Icon name="school" size={24} /></div>
            <p>No Teachers yet</p>
          </div>
        </div>
      ) : (
        <PersonCardGrid>
          {filtered.map(t => (
            <PersonCard
              key={getRecordId(t)}
              person={t}
              squareActions
              actions={[
                { label: 'Assign Subject', icon: 'book', variant: 'primary', onClick: () => openAssign(t) },
                ...(t.subjects?.length ? [{ label: 'Unassign Subject', variant: 'danger', onClick: () => setUnassignTarget(t) }] : []),
                { label: t.isActive ? 'Deactivate' : 'Activate', variant: t.isActive ? 'danger' : undefined, onClick: () => toggleActive(t) },
                { label: 'Delete', variant: 'danger', onClick: () => setDeleteTarget(t) },
              ]}
            />
          ))}
        </PersonCardGrid>
      )}

      {/* CREATE TEACHER — no Subject / Semester / Group on this form. */}
      {/* UNASSIGN SUBJECT — pick which assigned Subject to detach. The Subject
          itself stays in the Department; only the Teacher link is cleared. */}
      <Modal open={!!unassignTarget} onClose={() => setUnassignTarget(null)}>
        <div className="modal-title">Unassign Subject from {unassignTarget?.name}</div>

        <div style={{ fontSize: 12, color: 'var(--txt2)', marginBottom: 12 }}>
          Choose a Subject to remove from this Teacher. You can assign it to a Teacher again later.
        </div>

        <div style={{ display: 'grid', gap: 6, marginBottom: 14 }}>
          {(unassignTarget?.subjects || []).map(s => {
            const key = getRecordId(s);
            const busy = unassigningId === key;
            return (
              <div
                key={key}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: 10, padding: '9px 11px', borderRadius: 0,
                  background: 'var(--bg3)', border: '1px solid var(--border2)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--txt)' }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--txt2)', marginTop: 2 }}>
                    {s.code}{s.semester ? ` • Sem ${s.semester}` : ''}{s.section ? ` • Grp ${s.section}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUnassign(s)}
                  style={{
                    flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '7px 12px', borderRadius: 0, cursor: busy ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit', fontSize: 11.5, fontWeight: 700,
                    background: 'var(--danger-light)', color: '#dc2626',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                  }}
                >
                  {busy ? <><div className="spinner spinner-sm" /> Unassigning...</> : 'Unassign'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setUnassignTarget(null)}>Close</button>
        </div>
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)}>
        <div className="modal-title">Create Teacher</div>

        <div className="form-group">
          <label className="form-label">Email *</label>
          <input className="form-input" type="email" placeholder="email@example.com" value={form.email} onChange={set('email')} />
        </div>

        <div className="form-group">
          <label className="form-label">Teacher Name *</label>
          <input className="form-input" placeholder="Full Name" value={form.name} onChange={set('name')} />
        </div>

        <div className="form-group">
          <label className="form-label">Department Name *</label>
          <select className="form-select" value={form.departmentId} onChange={set('departmentId')}>
            <option value="">— Select Department —</option>
            {departments.map(d => (
              <option key={d.id || d._id} value={d.id || d._id}>{d.name}{d.code ? ` (${d.code})` : ''}</option>
            ))}
          </select>
          {departments.length === 0 && (
            <span style={{ fontSize: 11.5, color: 'var(--txt3)', marginTop: 4, display: 'block' }}>
              No departments yet — create one from the Departments page first.
            </span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Shift *</label>
          <select className="form-select" value={form.shift} onChange={set('shift')}>
            <option value="">— Select Shift —</option>
            {SHIFTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <span style={{ fontSize: 11.5, color: 'var(--txt3)', marginTop: 4, display: 'block' }}>
            Every Subject assigned to this Teacher will be in this Shift.
          </span>
        </div>

        <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 4, marginBottom: 4 }}>
          Submitting sends a Registration Code to this email (valid for 1 month).
          Subjects are assigned after the Teacher registers.
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={saving}>
            {saving ? <><div className="spinner spinner-sm" /> Sending...</> : 'Send Invite'}
          </button>
        </div>
      </Modal>

      {/* ASSIGN SUBJECT — a Subject belongs to one Semester and one Group, so
          these are asked here and only here. */}
      <Modal open={!!assignTarget} onClose={() => setAssignTarget(null)}>
        <div className="modal-title">Assign Subject to {assignTarget?.name}</div>

        <div style={{
          fontSize: 12, color: 'var(--txt2)', background: 'var(--bg3)',
          padding: '8px 10px', borderRadius: 8, marginBottom: 14,
        }}>
          {formatDepartment(assignTarget?.departmentId, assignTarget?.departmentCode)}
          {assignTarget?.shift ? ` • ${formatShift(assignTarget.shift)} Shift` : ''}
        </div>

        {/* A Teacher invited without a shift needs one before any Subject can
            be filed, so it is asked here — but only then. Once they have one
            it is reused and this disappears. */}
        {!assignTarget?.shift && (
          <div className="form-group">
            <label className="form-label">Shift *</label>
            <select className="form-select" value={assignForm.shift} onChange={setAssign('shift')}>
              <option value="">— Select Shift —</option>
              {SHIFTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Subject Code *</label>
          <input
            className="form-input"
            placeholder="e.g. CST-301"
            value={assignForm.subjectCode}
            onChange={setAssign('subjectCode')}
            list="assign-subject-codes"
            autoComplete="off"
          />
          <datalist id="assign-subject-codes">
            {deptSubjects.map(s => <option key={getRecordId(s)} value={s.code}>{s.name}</option>)}
          </datalist>
          <span style={{ fontSize: 11.5, color: 'var(--txt3)', marginTop: 4, display: 'block' }}>
            Subject Name will be filled automatically from this Code.
          </span>
          {subjectLookupLoading && (
            <span style={{ fontSize: 11.5, color: 'var(--txt3)', marginTop: 4, display: 'block' }}>Loading Subjects...</span>
          )}
          {!subjectLookupLoading && assignForm.subjectCode.trim() && !matchedSubject && (
            <span style={{ fontSize: 11.5, color: 'var(--danger)', marginTop: 4, display: 'block' }}>
              No Subject found with this Code in this Department.
            </span>
          )}
          {matchedSubject && (
            <div style={{
              marginTop: 6, fontSize: 12.5, fontWeight: 700,
              color: 'var(--primary)', background: 'var(--primary-light)',
              padding: '7px 10px', borderRadius: 8,
            }}>
              {matchedSubject.name}
              {matchedSubject.semester ? ` • Sem ${matchedSubject.semester} • Grp ${matchedSubject.section}` : ''}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Semester *</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {SEMESTERS.map(sem => (
              <button
                key={sem} type="button"
                onClick={() => setAssignForm(p => ({ ...p, semester: sem }))}
                style={{
                  padding: '10px 0', borderRadius: 10, textAlign: 'center',
                  border: assignForm.semester === sem ? '2px solid var(--primary)' : '2px solid var(--border2)',
                  background: assignForm.semester === sem ? 'var(--primary-light)' : 'var(--bg)',
                  color: assignForm.semester === sem ? 'var(--primary)' : 'var(--txt)',
                  cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700,
                }}
              >
                {sem}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Group *</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {GROUPS.map(g => (
              <button
                key={g} type="button"
                onClick={() => setAssignForm(p => ({ ...p, section: g }))}
                style={{
                  padding: '10px 0', borderRadius: 10, textAlign: 'center',
                  border: assignForm.section === g ? '2px solid var(--primary)' : '2px solid var(--border2)',
                  background: assignForm.section === g ? 'var(--primary-light)' : 'var(--bg)',
                  color: assignForm.section === g ? 'var(--primary)' : 'var(--txt)',
                  cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700,
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'var(--txt3)', marginTop: 4, marginBottom: 4 }}>
          Only one Teacher can be assigned to a Subject.
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setAssignTarget(null)}>Cancel</button>
          <button className="btn-primary" onClick={handleAssign} disabled={saving}>
            {saving ? <><div className="spinner spinner-sm" /> Saving...</> : 'Assign Subject'}
          </button>
        </div>
      </Modal>

      <ConfirmDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async (confirmName) => {
          await api.delete(`/users/${getRecordId(deleteTarget)}`, { data: { confirmName } });
          toast.success(`${deleteTarget.name} has been deleted`);
          load();
        }}
      />
    </div>
  );
}
