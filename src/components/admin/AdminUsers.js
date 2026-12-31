'use client';
import React, { useState, useEffect, useMemo } from 'react';
import api from '@/utils/api';
import Icon from '@/components/common/Icon';
import toast from 'react-hot-toast';
import Modal from '@/components/common/Modal';
import { useAuth } from '@/context/AuthContext';
import { formatDepartment, formatShift } from '@/lib/display';
import { StatCard, CardGlyph } from '@/components/common/DashboardKit';

// ─── Role config ────────────────────────────────────────────────
const ROLE_META = {
  admin: { label: 'Admin', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)', dot: '#2563eb' },
  departmentAdmin: { label: 'Department Admin', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.14)', dot: '#0284c7' },
  teacher: { label: 'Teacher', color: '#047857', bg: 'rgba(5, 150, 105, 0.14)', dot: '#047857' },
  student: { label: 'Student', color: '#b45309', bg: 'rgba(180, 83, 9, 0.14)', dot: '#b45309' },
};

function initials(name) {
  return (name || '').trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
}

function subInfo(u) {
  const dept = formatDepartment(u.departmentId, u.departmentCode) || null;
  const shift = formatShift(u.shift) ? `${formatShift(u.shift)} Shift` : null;
  if (u.role === 'student') {
    const parts = [
      dept && `${dept}`,
      u.semester && `Sem ${u.semester}`,
      u.section && `Group ${u.section}`,
      shift,
    ].filter(Boolean);
    return parts.join(' · ');
  }
  if (u.role === 'teacher') {
    const parts = [u.subjectId?.name || null, dept, shift].filter(Boolean);
    return parts.join(' · ');
  }
  return [dept, shift].filter(Boolean).join(' · ');
}

// ─── UserCard ───────────────────────────────────────────────────
function UserCard({ user, onToggle, onDelete, isSelf }) {
  const meta = ROLE_META[user.role] || { label: user.role, color: '#64748b', bg: 'var(--bg3)', dot: '#64748b' };
  const info = subInfo(user);
  const [hov, setHov] = useState(false);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: 'var(--bg)',
        borderTop: `1px solid ${hov ? meta.color + '55' : 'var(--border)'}`,
        borderRight: `1px solid ${hov ? meta.color + '55' : 'var(--border)'}`,
        borderBottom: `1px solid ${hov ? meta.color + '55' : 'var(--border)'}`,
        borderLeft: `3px solid ${meta.color}`,
        borderRadius: 0,
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transition: 'all 0.18s ease',
        boxShadow: hov
          ? `0 6px 24px ${meta.color}18, 0 2px 8px rgba(0,0,0,0.25)`
          : 'var(--shadow)',
        transform: hov ? 'translateY(-2px)' : 'none',
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Avatar */}
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          background: `linear-gradient(135deg, ${meta.color}, ${meta.color}cc)`,
          color: '#fff', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 14, fontWeight: 800,
          letterSpacing: '0.02em',
          boxShadow: `0 3px 10px ${meta.color}40`,
        }}>
          {initials(user.name)}
        </div>

        {/* Name / email */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontWeight: 700, fontSize: 13.5, color: 'var(--txt)',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {user.name}
            {isSelf && (
              <span style={{
                marginLeft: 6, fontSize: 9, fontWeight: 700,
                background: 'rgba(37, 99, 235, 0.18)', color: '#2563eb',
                padding: '1px 6px', borderRadius: 20, letterSpacing: '0.04em',
              }}>
                YOU
              </span>
            )}
          </div>
          <div style={{
            fontSize: 11.5, color: 'var(--txt2)', marginTop: 1,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {user.email}
          </div>
        </div>

        {/* Active dot */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <span style={{
            width: 9, height: 9, borderRadius: '50%',
            background: user.isActive ? '#047857' : '#dc2626',
            boxShadow: user.isActive ? '0 0 0 3px rgba(5, 150, 105, 0.18)' : '0 0 0 3px rgba(220, 38, 38, 0.18)',
            display: 'block',
          }} />
        </div>
      </div>

      {/* Chips row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
        {/* Role badge */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          background: meta.bg, color: meta.color,
          fontSize: 10, fontWeight: 700, padding: '2px 9px', borderRadius: 20,
          border: `1px solid ${meta.color}30`,
          letterSpacing: '0.02em',
        }}>
          {meta.label}
        </span>

        {/* Info chips */}
        {info && info.split(' · ').map((chunk, i) => (
          <span key={i} style={{
            display: 'inline-flex', alignItems: 'center',
            background: 'var(--bg3)', color: 'var(--txt2)',
            fontSize: 10.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
          }}>
            {chunk}
          </span>
        ))}

        {user.studentId && (
          <span style={{
            background: 'var(--bg3)', color: 'var(--txt2)',
            fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
            fontFamily: 'monospace',
          }}>
            #{user.studentId}
          </span>
        )}
      </div>

      {/* Action row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
        <span style={{
          fontSize: 10.5, fontWeight: 600,
          color: user.isActive ? '#047857' : '#dc2626',
        }}>
          {user.isActive ? '● Active' : '○ Inactive'}
        </span>

        <button
          onClick={() => onToggle(user)}
          disabled={isSelf}
          title={isSelf ? "Cannot change your own status" : (user.isActive ? 'Deactivate' : 'Activate')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            border: 'none', borderRadius: 8, cursor: isSelf ? 'not-allowed' : 'pointer',
            padding: '5px 12px', fontSize: 11, fontWeight: 700,
            fontFamily: 'inherit', transition: 'all 0.15s',
            opacity: isSelf ? 0.4 : 1,
            background: user.isActive ? 'rgba(220, 38, 38, 0.16)' : 'rgba(5, 150, 105, 0.16)',
            color: user.isActive ? '#dc2626' : '#047857',
          }}
        >
          <Icon name={user.isActive ? 'x' : 'check'} size={11} />
          {user.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </div>
      {!isSelf && (
        <button
          onClick={() => onDelete(user)}
          style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            border: '1px solid rgba(220, 38, 38, 0.35)', borderRadius: 8, cursor: 'pointer',
            padding: '5px 12px', fontSize: 11, fontWeight: 700,
            fontFamily: 'inherit', transition: 'all 0.15s',
            background: 'transparent', color: '#dc2626', width: '100%', marginTop: 4,
          }}
        >
          <Icon name="trash" size={11} /> Delete
        </button>
      )}
    </div>
  );
}

// ─── Table Row ──────────────────────────────────────────────────
function TableRow({ user, rowNum, onToggle, onDelete, isSelf }) {
  const meta = ROLE_META[user.role] || { label: user.role, color: '#64748b', bg: 'var(--bg3)' };
  return (
    <tr style={{ transition: 'background 0.12s' }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
      onMouseLeave={e => e.currentTarget.style.background = ''}
    >
      <td style={{ color: 'var(--txt3)', fontSize: 12, width: 40, paddingLeft: 16 }}>{rowNum}</td>
      <td style={{ paddingLeft: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: `linear-gradient(135deg, ${meta.color}, ${meta.color}bb)`,
            color: '#fff', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 12, fontWeight: 800,
            boxShadow: `0 2px 6px ${meta.color}35`,
          }}>
            {initials(user.name)}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--txt)' }}>
              {user.name}
              {isSelf && (
                <span style={{ marginLeft: 6, fontSize: 9, fontWeight: 700, background: 'rgba(37, 99, 235, 0.18)', color: '#2563eb', padding: '1px 5px', borderRadius: 20 }}>YOU</span>
              )}
            </div>
            {user.studentId && (
              <div style={{ fontSize: 10.5, fontFamily: 'monospace', color: 'var(--txt3)' }}>#{user.studentId}</div>
            )}
          </div>
        </div>
      </td>
      <td style={{ fontSize: 12, color: 'var(--txt2)' }}>{user.email}</td>
      <td>
        <span style={{
          display: 'inline-flex', alignItems: 'center',
          background: meta.bg, color: meta.color,
          fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
          border: `1px solid ${meta.color}25`,
        }}>
          {meta.label}
        </span>
      </td>
      <td style={{ fontSize: 12, color: 'var(--txt2)' }}>
        {user.role === 'student'
          ? `${formatDepartment(user.departmentId, user.departmentCode) || '—'} · Sem ${user.semester || '?'} · Grp ${user.section || '?'}`
          : formatDepartment(user.departmentId, user.departmentCode) || '—'}
      </td>
      <td>
        {user.shift
          ? <span style={{ fontSize: 11, fontWeight: 600, color: '#7c3aed', background: 'rgba(167, 139, 250, 0.16)', padding: '2px 9px', borderRadius: 20 }}>
            {formatShift(user.shift)}
          </span>
          : <span style={{ color: 'var(--txt3)' }}>—</span>}
      </td>
      <td>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 11, fontWeight: 700,
          color: user.isActive ? '#047857' : '#dc2626',
          background: user.isActive ? 'rgba(5, 150, 105, 0.16)' : 'rgba(220, 38, 38, 0.16)',
          padding: '3px 10px', borderRadius: 20,
        }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
          {user.isActive ? 'Active' : 'Inactive'}
        </span>
      </td>
      <td>
        <button
          onClick={() => onToggle(user)}
          disabled={isSelf}
          title={isSelf ? 'Cannot change your own status' : (user.isActive ? 'Deactivate' : 'Activate')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            border: 'none', borderRadius: 8, cursor: isSelf ? 'not-allowed' : 'pointer',
            padding: '5px 10px', fontSize: 11, fontWeight: 700,
            fontFamily: 'inherit', transition: 'all 0.15s', opacity: isSelf ? 0.4 : 1,
            background: user.isActive ? 'rgba(220, 38, 38, 0.16)' : 'rgba(5, 150, 105, 0.16)',
            color: user.isActive ? '#dc2626' : '#047857',
          }}
        >
          <Icon name={user.isActive ? 'x' : 'check'} size={11} />
          {user.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </td>
      <td>
        {!isSelf && (
          <button
            onClick={() => onDelete(user)}
            title="Delete permanently"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              border: '1px solid rgba(220, 38, 38, 0.35)', borderRadius: 8, cursor: 'pointer',
              padding: '5px 10px', fontSize: 11, fontWeight: 700,
              fontFamily: 'inherit', transition: 'all 0.15s',
              background: 'transparent', color: '#dc2626',
            }}
          >
            <Icon name="trash" size={11} />
          </button>
        )}
      </td>
    </tr>
  );
}

// ─── Main Component ─────────────────────────────────────────────
export default function AdminUsers({
  roleFilters = ['all', 'teacher', 'allAdmins'],
  title = 'Users Management',
  subtitle = 'Manage all system users',
}) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  // Multi-filter row next to the search bar. /api/users already accepts all
  // four as query params, so these are pure UI state sent on every load.
  const [departments, setDepartments] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fDepartment, setFDepartment] = useState('');
  const [fShift, setFShift] = useState('');
  const [fSemester, setFSemester] = useState('');
  const [fGroup, setFGroup] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [roleCounts, setRoleCounts] = useState({});
  const allAdminsCount = (roleCounts.admin || 0) + (roleCounts.departmentAdmin || 0);
  const activeFilterCount = [fDepartment, fShift, fSemester, fGroup].filter(Boolean).length;
  const [countLoading, setCountLoading] = useState(true);
  const PAGE_SIZE = 50;
  const LOAD_MORE_SIZE = 100;

  const groupedUsers = useMemo(() => {
    // The All Admins view is already a role-specific list. Keep all three
    // admin roles together instead of placing a malformed admin with a
    // section into a student "Group" heading.
    if (roleFilter === 'allAdmins') {
      return users.length ? [{ label: 'Admins', items: users }] : [];
    }

    const withSection = {};
    const noSection = [];
    users.forEach(u => {
      if (u.role === 'student' && u.section) {
        if (!withSection[u.section]) withSection[u.section] = [];
        withSection[u.section].push(u);
      } else {
        noSection.push(u);
      }
    });
    const groups = Object.keys(withSection).sort().map(key => ({
      label: `Group ${key}`, items: withSection[key],
    }));
    if (noSection.length) groups.push({ label: 'Teachers & Admins', items: noSection });
    return groups;
  }, [users, roleFilter]);

  const load = (pageToLoad = page, append = false) => {
    if (roleFilter === 'all') return; // summary view — no list needed
    const isBrowse = roleFilter === 'browse';
    if (append) setLoadingMore(true);
    else setLoading(true);
    const params = { page: pageToLoad, limit: isBrowse ? LOAD_MORE_SIZE : PAGE_SIZE };
    if (!isBrowse) params.role = roleFilter; // 'browse' = no role filter
    if (search) params.search = search;
    if (fDepartment) params.departmentId = fDepartment;
    if (fShift) params.shift = fShift;
    if (fSemester) params.semester = fSemester;
    if (fGroup) params.section = fGroup;
    api.get('/users', { params }).then(r => {
      const nextUsers = r.data.users || [];
      setUsers(prev => {
        if (!append) return nextUsers;
        const seen = new Set(prev.map(u => u._id));
        return [...prev, ...nextUsers.filter(u => !seen.has(u._id))];
      });
      setTotal(r.data.total ?? nextUsers.length);
      setTotalPages(r.data.totalPages || 1);
      setPage(r.data.page || pageToLoad);
    }).finally(() => {
      if (append) setLoadingMore(false);
      else setLoading(false);
    });
  };

  useEffect(() => {
    setUsers([]);
    if (roleFilter !== 'all') load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  // Any dropdown change re-runs the query from page 1 (stale page numbers
  // would otherwise show an empty page after the result set shrinks).
  useEffect(() => {
    if (roleFilter !== 'all') load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fDepartment, fShift, fSemester, fGroup]);

  // Department dropdown options (cached server-side; cheap to fetch).
  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data.departments || [])).catch(() => setDepartments([]));
  }, []);

  // Fetch per-role counts + grand total once on mount
  useEffect(() => {
    setCountLoading(true);
    const roles = ['student', 'teacher', 'admin', 'departmentAdmin'];
    Promise.all([
      // grand total
      api.get('/users', { params: { limit: 1 } })
        .then(res => ({ role: '_total', count: res.data.total ?? 0 }))
        .catch(() => ({ role: '_total', count: 0 })),
      // per role
      ...roles.map(r =>
        api.get('/users', { params: { role: r, limit: 1 } })
          .then(res => ({ role: r, count: res.data.total ?? 0 }))
          .catch(() => ({ role: r, count: 0 }))
      ),
    ]).then(results => {
      const counts = {};
      results.forEach(({ role, count }) => { counts[role] = count; });
      setRoleCounts(counts);
      setTotal(counts._total || 0);
    }).finally(() => setCountLoading(false));
  }, []);

  const handleSearch = (e) => { e.preventDefault(); load(1); };
  const goToPage = (p) => { if (p >= 1 && p <= totalPages && p !== page) load(p); };

  const toggleActive = async (user) => {
    if (currentUser && user._id === currentUser._id) {
      toast.error('You cannot change your own account status');
      return;
    }
    try {
      await api.put(`/users/${user._id}`, { isActive: !user.isActive });
      toast.success(user.isActive ? 'User deactivated' : 'User activated');
      load(1);
    } catch { toast.error('Something went wrong'); }
  };

  const openDeleteConfirm = (user) => {
    setDeleteTarget(user);
    setConfirmText('');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (confirmText.trim() !== (deleteTarget.name || '').trim()) {
      toast.error('Name does not match — type the exact name');
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`, { data: { confirmName: confirmText.trim() } });
      toast.success(`${deleteTarget.name} has been deleted`);
      setDeleteTarget(null);
      load(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const FILTER_LABELS = { all: 'All Users', browse: 'Browse', teacher: 'Teachers', admin: 'Admins', allAdmins: 'Admin' };

  // ── Summary cards shown when roleFilter === 'all' ──
  const SummaryView = () => {
    const cards = [
      { role: 'student',         label: 'Students',          icon: 'users',     accent: 'amber' },
      { role: 'teacher',         label: 'Teachers',          icon: 'school',    accent: 'emerald' },
      { role: 'admin',           label: 'Super Admins',      icon: 'shield',    accent: 'blue' },
      { role: 'departmentAdmin', label: 'Department Admins', icon: 'clipboard', accent: 'purple' },
    ];
    return (
      <div>
        {/* Total banner */}
        <div style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, #3b82f6 55%, #6366f1 100%)',
          borderRadius: 16, padding: '22px 26px', marginBottom: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          boxShadow: '0 4px 20px rgba(37,99,235,0.28)',
        }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.75)', marginBottom: 4 }}>
              Total Registered Users
            </div>
            <div style={{ fontSize: 38, fontWeight: 900, color: '#fff', lineHeight: 1 }}>
              {countLoading ? '—' : roleCounts._total ?? total}
            </div>
          </div>
          <div style={{ opacity: 0.35 }}><Icon name="users" size={56} /></div>
        </div>

        {/* Role counts. A fixed 4-column grid on desktop so the four cards
            stretch across the full width — the previous `auto-fill`
            definition left the entire right-hand side of a wide monitor
            empty, because only four cards exist to fill it. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {cards.map(({ role, label, icon, accent }, i) => (
            <StatCard
              key={role}
              index={i}
              icon={icon}
              label={label}
              value={countLoading ? '…' : String(roleCounts[role] ?? 0)}
              accent={accent}
              illustration={<CardGlyph name={icon} />}
            />
          ))}
        </div>

        {/* Browse CTA */}
        <div style={{
          background: 'var(--bg)', border: '1px dashed var(--border2)', borderRadius: 14,
          padding: '20px 24px', textAlign: 'center', boxShadow: 'var(--shadow)',
        }}>
          <div style={{ fontSize: 13, color: 'var(--txt2)', marginBottom: 12 }}>
            Open the Browse tab to see each individual user profile.
          </div>
          <button
            onClick={() => setRoleFilter('browse')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'var(--primary)', color: '#fff',
              border: 'none', borderRadius: 10, padding: '10px 24px',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 3px 12px rgba(37,99,235,0.32)',
              fontFamily: 'inherit',
            }}
          >
            Browse All Users →
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="page">
      <style>{`
        @media (min-width: 768px) { #desktop-tbl { display: block !important; } #mobile-cards { display: none !important; } }
        .pu-filter-btn { border: 1.5px solid var(--border); cursor: pointer; font-family: inherit; transition: all 0.18s; }
        .pu-filter-btn:hover { border-color: var(--primary); opacity: 0.9; }
        .pu-filter-btn.active-tab { border-color: var(--primary) !important; }
        thead th { background: var(--bg3); color: var(--txt2); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 10px 12px; border-bottom: 1px solid var(--border); white-space: nowrap; }
        tbody td { padding: 11px 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        tbody tr:last-child td { border-bottom: none; }
        .group-hdr { background: var(--bg3); font-size: 11px; font-weight: 700; color: var(--txt2); padding: 8px 16px !important; letter-spacing: 0.05em; text-transform: uppercase; }
      `}</style>

      {/* ── Page header ── */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ fontSize: 22, fontWeight: 800, color: 'var(--txt)' }}>{title}</h2>
          <p className="page-sub" style={{ color: 'var(--txt2)', fontSize: 13, marginTop: 2 }}>{subtitle}</p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'var(--bg3)', color: 'var(--txt)',
          padding: '8px 16px', borderRadius: 24,
          fontSize: 13, fontWeight: 700,
        }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#047857', display: 'inline-block' }} />
          {total} Total Users
        </div>
      </div>

      {/* ── Filter + Search bar ── */}
      <div style={{
        background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 14,
        padding: '10px 12px', marginBottom: 18,
        display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center',
        boxShadow: 'var(--shadow)',
      }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', flex: 1 }}>
          {roleFilters.map(r => {
            const isActive = roleFilter === r;
            const countMap = { all: roleCounts._total, browse: null, teacher: roleCounts.teacher, allAdmins: allAdminsCount };
            const count = countMap[r] ?? null;
            const roleColor = { all: '#047857', browse: '#7c3aed', teacher: '#047857', admin: '#2563eb', allAdmins: '#2563eb' }[r] || '#64748b';
            return (
              <button
                key={r}
                className="pu-filter-btn"
                onClick={() => setRoleFilter(r)}
                style={{
                  padding: '6px 14px', borderRadius: 24, fontSize: 12, fontWeight: 700,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: isActive ? 'var(--primary)' : 'var(--bg3)',
                  color: isActive ? '#fff' : 'var(--txt2)',
                  boxShadow: isActive ? '0 2px 10px rgba(22,163,74,0.3)' : 'none',
                  transform: isActive ? 'scale(1.03)' : 'scale(1)',
                  borderColor: isActive ? 'var(--primary)' : undefined,
                }}
              >
                {FILTER_LABELS[r] || r}
                {count != null && (
                  <span style={{
                    fontSize: 10, fontWeight: 800, lineHeight: 1,
                    padding: '2px 6px', borderRadius: 20,
                    background: isActive ? 'rgba(255,255,255,0.25)' : `${roleColor}22`,
                    color: isActive ? '#fff' : roleColor,
                  }}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {roleFilter !== 'all' && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Filter toggle: reveals the 4 dropdowns below the bar */}
          <button
            type="button"
            className="pu-filter-btn"
            onClick={() => setFiltersOpen(o => !o)}
            style={{
              padding: '7px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700,
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: filtersOpen || activeFilterCount ? 'var(--primary)' : 'var(--bg3)',
              color: filtersOpen || activeFilterCount ? '#fff' : 'var(--txt2)',
              borderColor: filtersOpen || activeFilterCount ? 'var(--primary)' : undefined,
            }}
            title="Filter users by Department, Shift and Semester"
          >
            <Icon name="filter" size={13} />
            Filter
            {activeFilterCount > 0 && (
              <span style={{
                fontSize: 10, fontWeight: 800, lineHeight: 1, padding: '2px 6px',
                borderRadius: 20, background: filtersOpen ? 'rgba(255,255,255,0.25)' : 'var(--primary)',
                color: '#fff',
              }}>
                {activeFilterCount}
              </span>
            )}
          </button>

          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8 }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--txt3)', pointerEvents: 'none' }}>
                <Icon name="search" size={14} />
              </span>
              <input
                className="form-input"
                style={{ paddingLeft: 34, width: 190, fontSize: 13, borderRadius: 10 }}
                placeholder="Search name or ID…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-secondary btn-sm" style={{ borderRadius: 10 }}>
              <Icon name="search" size={14} />
            </button>
          </form>
        </div>}
      </div>

      {/* ── Group filter: students by Group A / B ── */}
      {roleFilter !== 'all' && roleFilter !== 'allAdmins' && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--txt3)', marginRight: 2 }}>Group</span>
          {[
            { key: '', label: 'All Groups' },
            { key: 'A', label: 'Group A' },
            { key: 'B', label: 'Group B' },
          ].map(g => {
            const active = fGroup === g.key;
            return (
              <button
                key={g.key || 'all'}
                type="button"
                onClick={() => setFGroup(g.key)}
                aria-pressed={active}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 999, cursor: 'pointer',
                  fontFamily: 'inherit', fontSize: 12, fontWeight: 700,
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border2)'}`,
                  background: active ? 'var(--primary)' : 'var(--bg)',
                  color: active ? '#fff' : 'var(--txt2)',
                  transition: 'all .18s ease',
                }}
              >
                {g.key && (
                  <span style={{
                    width: 16, height: 16, borderRadius: 5, display: 'grid', placeItems: 'center',
                    fontSize: 10, fontWeight: 800,
                    background: active ? 'rgba(255,255,255,.22)' : 'var(--primary-light)',
                    color: active ? '#fff' : 'var(--primary)',
                  }}>
                    {g.key}
                  </span>
                )}
                {g.label}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Multi-filter row: Department / Shift / Semester ── */}
      {roleFilter !== 'all' && (filtersOpen || activeFilterCount > 0) && (
        <div style={{
          background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 14,
          padding: '12px 14px', marginBottom: 18,
          display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end',
          boxShadow: 'var(--shadow)',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department</label>
            <select
              className="form-input"
              style={{ width: 190, fontSize: 13, borderRadius: 10 }}
              value={fDepartment}
              onChange={e => setFDepartment(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{formatDepartment(d)}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shift</label>
            <select
              className="form-input"
              style={{ width: 140, fontSize: 13, borderRadius: 10 }}
              value={fShift}
              onChange={e => setFShift(e.target.value)}
            >
              <option value="">All Shifts</option>
              <option value="first">Morning</option>
              <option value="second">Day</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Semester</label>
            <select
              className="form-input"
              style={{ width: 140, fontSize: 13, borderRadius: 10 }}
              value={fSemester}
              onChange={e => setFSemester(e.target.value)}
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              style={{ borderRadius: 10, fontSize: 12 }}
              onClick={() => { setFDepartment(''); setFShift(''); setFSemester(''); setFGroup(''); }}
            >
              <Icon name="x" size={12} /> Clear filters
            </button>
          )}

          <span style={{ fontSize: 12, color: 'var(--txt3)', marginLeft: 'auto' }}>
            {loading ? 'Filtering…' : `${total} user${total === 1 ? '' : 's'} match`}
          </span>
        </div>
      )}

      {/* ── Content ── */}
      {roleFilter === 'all' ? <SummaryView /> : loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : users.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>👤</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--txt)', marginBottom: 4 }}>No users found</div>
          <div style={{ color: 'var(--txt3)', fontSize: 13 }}>Try adjusting your filters or search query</div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div id="desktop-tbl" style={{ display: 'none', background: 'var(--bg)', borderRadius: 14, border: '1px solid var(--border)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>#</th><th>Name</th><th>Email</th><th>Role</th>
                  <th>Department</th><th>Shift</th><th>Status</th><th>Action</th><th>Delete</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  let rowNum = 0;
                  return groupedUsers.map(group => (
                    <React.Fragment key={group.label}>
                      <tr>
                        <td colSpan={9} className="group-hdr">{group.label}</td>
                      </tr>
                      {group.items.map(u => {
                        rowNum++;
                        return (
                          <TableRow
                            key={u._id}
                            user={u}
                            rowNum={rowNum}
                            onToggle={toggleActive}
                            onDelete={openDeleteConfirm}
                            isSelf={currentUser && u._id === currentUser._id}
                          />
                        );
                      })}
                    </React.Fragment>
                  ));
                })()}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div id="mobile-cards">
            {groupedUsers.map(group => (
              <div key={group.label} style={{ marginBottom: 20 }}>
                <div style={{
                  fontSize: 11, fontWeight: 800, color: 'var(--txt2)',
                  background: 'var(--bg3)', padding: '6px 12px',
                  borderRadius: 8, marginBottom: 10,
                  letterSpacing: '0.06em', textTransform: 'uppercase',
                }}>
                  {group.label}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
                  {group.items.map(u => (
                    <UserCard
                      key={u._id}
                      user={u}
                      onToggle={toggleActive}
                      onDelete={openDeleteConfirm}
                      isSelf={currentUser && u._id === currentUser._id}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Load More (Browse All Users) ── */}
      {roleFilter === 'browse' && !loading && users.length > 0 && users.length < total && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 18 }}>
          <button
            className="btn-secondary btn-sm"
            style={{ borderRadius: 10, padding: '9px 22px' }}
            disabled={loadingMore}
            onClick={() => load(page + 1, true)}
          >
            {loadingMore ? 'Loading...' : 'Load More'}
          </button>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt3)' }}>
            Showing {users.length} of {total} users
          </span>
        </div>
      )}

      {/* ── Pagination ── */}
      {roleFilter !== 'all' && roleFilter !== 'browse' && !loading && users.length > 0 && totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 18 }}>
          <button
            className="btn-secondary btn-sm"
            style={{ borderRadius: 10 }}
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            <Icon name="chevronLeft" size={14} /> Prev
          </button>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt2)' }}>
            Page {page} of {totalPages}
          </span>
          <button
            className="btn-secondary btn-sm"
            style={{ borderRadius: 10 }}
            disabled={page >= totalPages}
            onClick={() => goToPage(page + 1)}
          >
            Next <Icon name="chevronRight" size={14} />
          </button>
        </div>
      )}

      {/* Delete confirmation — irreversible, so require typing the exact name */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <div className="modal-title" style={{ color: 'var(--danger)' }}>Permanently Delete User</div>
        <p style={{ fontSize: 13, color: 'var(--txt2)', marginBottom: 4 }}>
          This action <strong>cannot be undone</strong>. Deleting <strong>{deleteTarget?.name}</strong> will also remove related attendance, sessions, invites, and account history. To confirm, type their name exactly below:
        </p>
        <div className="form-group">
          <input
            className="form-input"
            placeholder={deleteTarget?.name || ''}
            value={confirmText}
            onChange={e => setConfirmText(e.target.value)}
            autoFocus
          />
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
          <button
            className="btn-primary"
            style={{ background: 'var(--danger)' }}
            onClick={handleDelete}
            disabled={deleting || confirmText.trim() !== (deleteTarget?.name || '').trim()}
          >
            {deleting ? <><div className="spinner spinner-sm" /> Deleting...</> : 'Permanently Delete'}
          </button>
        </div>
      </Modal>
    </div>
  );
}