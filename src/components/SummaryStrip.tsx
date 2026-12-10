import React from 'react';
import {
  Department,
  Organization,
  ROLE_META,
  RoleSummaryBucket,
  RoleType,
  formatCurrency,
} from '../domain/payroll';

interface SummaryStripProps {
  organization: Organization;
  selectedDepartment: Department | null;
}

const ROLE_ORDER: RoleType[] = ['manager', 'salaried_employee', 'base_employee', 'contractor'];

export const SummaryStrip: React.FC<SummaryStripProps> = ({
  organization,
  selectedDepartment,
}) => {
  const totalPayroll = selectedDepartment
    ? selectedDepartment.totalMonthlyPayroll()
    : organization.totalMonthlyPayroll();
  const headcount = selectedDepartment
    ? selectedDepartment.headcount()
    : organization.totalHeadcount();
  const averagePay = headcount > 0 ? Math.round((totalPayroll / headcount) * 100) / 100 : 0;
  const breakdown: Partial<Record<RoleType, RoleSummaryBucket>> = selectedDepartment
    ? selectedDepartment.roleBreakdown()
    : organization.roleBreakdown();

  const scopeLabel = selectedDepartment
    ? `${selectedDepartment.name} · ${selectedDepartment.costCenter}`
    : `${organization.departments.length} departments active`;

  return (
    <section
      aria-label="Compensation Summary"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-slate-200 bg-white rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">Total Monthly Payroll</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
          {formatCurrency(totalPayroll)}
        </p>
        <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
          {formatCurrency(totalPayroll * 12)}/yr annualized
        </p>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">Active Headcount</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
          {headcount}
        </p>
        <p className="mt-1.5 text-xs text-slate-500 truncate">{scopeLabel}</p>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">Mean Monthly Comp</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
          {formatCurrency(averagePay)}
        </p>
        <p className="mt-1.5 text-xs text-slate-500">Polymorphic sum / headcount</p>
      </div>

      <div className="p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs font-medium text-slate-500">Role Breakdown</p>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {headcount} total
          </span>
        </div>

        <div
          className="mt-3 h-2 w-full rounded-sm bg-slate-100 overflow-hidden flex"
          role="img"
          aria-label="Payroll share by role"
        >
          {totalPayroll > 0 &&
            ROLE_ORDER.map((role) => {
              const bucket = breakdown[role];
              if (!bucket || bucket.monthly_total <= 0) return null;
              const widthPct = (bucket.monthly_total / totalPayroll) * 100;
              return (
                <div
                  key={role}
                  style={{ width: `${widthPct}%` }}
                  className={`${ROLE_META[role].accentBarClass} transition-all duration-200`}
                  title={`${ROLE_META[role].label}: ${formatCurrency(bucket.monthly_total)}`}
                />
              );
            })}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          {ROLE_ORDER.map((role, index) => {
            const count = breakdown[role]?.count ?? 0;
            return (
              <React.Fragment key={role}>
                {index > 0 && (
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                )}
                <span className="whitespace-nowrap tabular-nums">
                  {ROLE_META[role].shortLabel}: <strong className="font-semibold text-slate-900">{count}</strong>
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
};
