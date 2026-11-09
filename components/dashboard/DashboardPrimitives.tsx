import React from 'react';
import type { LucideIcon } from 'lucide-react';

export const StatCard: React.FC<{ label: string; value: string | number; trend?: string; icon: LucideIcon }> = ({ label, value, trend, icon: Icon }) => (
  <div className="relative flex min-h-[96px] min-w-0 flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0 break-words text-xs font-medium leading-relaxed text-slate-600">{label}</span>
      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 sm:flex">
        <Icon size={13} className="md:h-4 md:w-4" />
      </span>
    </div>
    <div className="flex items-baseline justify-between gap-2">
      <h3 className="text-2xl font-semibold tracking-tight text-ug-navy sm:text-3xl">{value}</h3>
      {trend && <span className="rounded-full bg-teal-50 px-2 py-1 text-[11px] font-semibold text-ug-teal">{trend}</span>}
    </div>
  </div>
);

export const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mb-6">
    <h2 className="type-section-title flex items-center gap-2 text-ug-navy"><span className="h-5 w-1 rounded-full bg-ug-teal" /> {title}</h2>
     {subtitle && <p className="type-body ml-3 mt-1.5 max-w-2xl text-slate-500">{subtitle}</p>}
  </div>
);
