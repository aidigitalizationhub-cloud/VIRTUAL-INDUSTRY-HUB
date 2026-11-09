import { motion } from 'motion/react';
import { Copy, Download, Eye, Search, ShieldCheck, Users, X } from 'lucide-react';
import { User, Project, UserRole } from '../../types';

type AssignableRole = UserRole | 'TTO/IP';

interface AdminUsersSectionProps {
  profiles: User[];
  projects: Project[];
  searchQuery: string;
  roleFilter: string;
  filteredProfiles: User[];
  assignableRoles: readonly AssignableRole[];
  inspectingUser: User | null;
  onSearchChange: (value: string) => void;
  onRoleFilterChange: (value: string) => void;
  onCopyEmails: () => void;
  onExportUserCsv: () => void;
  onInspectUser: (profile: User) => void;
  onCloseInspection: () => void;
  onRoleChange: (userId: string, newRole: AssignableRole) => void;
  onInspectionRoleChange: (userId: string, newRole: AssignableRole) => void;
}

export const AdminUsersSection = ({
  profiles, projects, searchQuery, roleFilter, filteredProfiles, assignableRoles,
  inspectingUser, onSearchChange, onRoleFilterChange, onCopyEmails, onExportUserCsv,
  onInspectUser, onCloseInspection, onRoleChange, onInspectionRoleChange,
}: AdminUsersSectionProps) => (
  <motion.div key="users" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 text-left">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[
        ['Total Users', profiles.length],
        ['Researchers', profiles.filter((p) => p.role === UserRole.Researcher).length],
        ['Super Admins', profiles.filter((p) => p.role === UserRole.SuperAdmin).length],
        ['Projects', projects.length],
      ].map(([label, count]) => <div key={String(label)} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><div className="mb-2 flex justify-between text-xs font-bold text-gray-400"><span>{label}</span><Users size={15} /></div><strong className="text-2xl text-ug-navy">{count}</strong></div>)}
    </div>
    <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:w-80"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search users" className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-xs outline-none" />{searchQuery && <button onClick={() => onSearchChange('')} className="absolute right-2 top-1/2 -translate-y-1/2"><X size={13} /></button>}</div>
        <div className="flex gap-2"><button onClick={onCopyEmails} className="rounded-xl border px-3 py-2 text-xs font-bold"><Copy size={13} className="mr-1 inline" />Copy</button><button onClick={onExportUserCsv} className="rounded-xl bg-ug-navy px-3 py-2 text-xs font-bold text-white"><Download size={13} className="mr-1 inline" />Export</button></div>
      </div>
      <div className="flex flex-wrap gap-2">{['all', ...assignableRoles].map((role) => <button key={role} onClick={() => onRoleFilterChange(role)} className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${roleFilter === role ? 'border-ug-navy bg-ug-navy text-white' : 'border-gray-200 text-gray-500'}`}>{role}</button>)}</div>
      <div className="divide-y divide-gray-100">{filteredProfiles.map((profile) => <div key={profile.id} className="flex flex-col gap-3 py-3 md:flex-row md:items-center md:justify-between"><div><p className="font-bold text-ug-navy">{profile.name || 'Anonymous User'}</p><p className="text-xs text-gray-400">{profile.email}</p></div><div className="flex items-center gap-2"><span className="rounded-lg bg-gray-50 px-2 py-1 text-xs font-bold">{profile.role}</span><button onClick={() => onInspectUser(profile)} className="rounded-lg border p-2" title="Inspect user"><Eye size={14} /></button><select value={profile.role} onChange={(e) => onRoleChange(profile.id, e.target.value as AssignableRole)} className="rounded-lg border p-1 text-xs">{assignableRoles.map((role) => <option key={role} value={role}>{role}</option>)}</select></div></div>)}{filteredProfiles.length === 0 && <p className="py-8 text-center text-xs text-gray-400">No matching users.</p>}</div>
    </div>
    {inspectingUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6"><div className="flex items-center justify-between"><div><h3 className="font-bold text-ug-navy">{inspectingUser.name || 'User'}</h3><p className="text-xs text-gray-400">{inspectingUser.email}</p></div><button onClick={onCloseInspection}><X /></button></div><div className="mt-5 flex items-center gap-2"><ShieldCheck size={16} className="text-ug-teal" /><select value={inspectingUser.role} onChange={(e) => onInspectionRoleChange(inspectingUser.id, e.target.value as AssignableRole)} className="rounded-lg border p-2 text-sm">{assignableRoles.map((role) => <option key={role} value={role}>{role}</option>)}</select></div></div></div>}
  </motion.div>
);
