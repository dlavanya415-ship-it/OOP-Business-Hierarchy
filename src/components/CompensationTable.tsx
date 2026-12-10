import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  Employee,
  IndependentContractor,
  Manager,
  PayableEntity,
  ROLE_META,
  SalariedEmployee,
  formatCurrency,
} from '../domain/payroll';

interface CompensationViewProps {
  members: PayableEntity[];
  viewMode: 'table' | 'cards';
  onEdit: (member: PayableEntity) => void;
  onRemove: (member: PayableEntity) => void;
  onAddFirst: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

function getBreakdownSummary(member: PayableEntity): {
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  tertiaryLabel: string;
  tertiaryValue: string;
} {
  if (member instanceof Manager) {
    return {
      primaryLabel: 'Base Salary',
      primaryValue: formatCurrency(member.baseMonthlySalary),
      secondaryLabel: 'Bonus',
      secondaryValue: formatCurrency(member.monthlyBonus),
      tertiaryLabel: `Stipend (${member.directReports} reports)`,
      tertiaryValue: formatCurrency(member.leadershipStipend),
    };
  }
  if (member instanceof SalariedEmployee) {
    return {
      primaryLabel: 'Base Salary',
      primaryValue: formatCurrency(member.baseMonthlySalary),
      secondaryLabel: 'Bonus',
      secondaryValue: formatCurrency(member.monthlyBonus),
      tertiaryLabel: 'Annual PTO',
      tertiaryValue: `${member.ptoDays} days`,
    };
  }
  if (member instanceof Employee) {
    return {
      primaryLabel: 'Base Salary',
      primaryValue: formatCurrency(member.baseMonthlySalary),
      secondaryLabel: 'Bonus',
      secondaryValue: '—',
      tertiaryLabel: 'Stipend',
      tertiaryValue: '—',
    };
  }
  if (member instanceof IndependentContractor) {
    return {
      primaryLabel: 'Hourly Rate',
      primaryValue: `${formatCurrency(member.hourlyRate)}/hr`,
      secondaryLabel: 'Billed Hours',
      secondaryValue: `${member.hoursWorked} hrs`,
      tertiaryLabel: 'Vendor',
      tertiaryValue: member.agencyName,
    };
  }
  return {
    primaryLabel: 'Base',
    primaryValue: '—',
    secondaryLabel: 'Variable',
    secondaryValue: '—',
    tertiaryLabel: 'Notes',
    tertiaryValue: '—',
  };
}

export const CompensationView: React.FC<CompensationViewProps> = ({
  members,
  viewMode,
  onEdit,
  onRemove,
  onAddFirst,
  hasActiveFilters,
  onResetFilters,
}) => {
  if (members.length === 0) {
    return (
      <div className="border border-slate-200 bg-white rounded-lg px-6 py-14 text-center">
        <h3 className="text-base font-semibold text-slate-900">
          {hasActiveFilters ? 'No matching payroll members' : 'No members in this department'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          {hasActiveFilters
            ? 'Adjust your role filter or search query to inspect other members across the compensation ledger.'
            : 'Instantiate a Base Employee, Salaried Employee, Manager, or Independent Contractor to begin calculating monthly payroll.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddFirst}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Add First Member
            </button>
          )}
        </div>
      </div>
    );
  }

  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((member) => {
          const summary = getBreakdownSummary(member);
          const roleMeta = ROLE_META[member.roleType];
          return (
            <article
              key={member.entityId}
              className="border border-slate-200 bg-white rounded-lg p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 truncate">
                      <span className="font-mono">{member.entityId}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{member.department}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{roleMeta.label}</span>
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {member.fullName}
                    </h3>
                    <p className="text-sm text-slate-600 truncate">{member.title}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500">Monthly Pay</p>
                    <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
                      {formatCurrency(member.calculateMonthlyPay())}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">{summary.primaryLabel}</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 font-mono tabular-nums">
                      {summary.primaryValue}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{summary.secondaryLabel}</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 font-mono tabular-nums">
                      {summary.secondaryValue}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 truncate">{summary.tertiaryLabel}</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 font-mono tabular-nums truncate">
                      {summary.tertiaryValue}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 font-mono truncate" title={member.inheritancePath}>
                  {member.inheritancePath}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(member)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Adjust Compensation
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(member)}
                  aria-label={`Remove ${member.fullName}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
              <th className="py-3 px-4 whitespace-nowrap">Member</th>
              <th className="py-3 px-4 whitespace-nowrap">OOP Class</th>
              <th className="py-3 px-4 whitespace-nowrap">Department</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Base / Rate</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Bonus / Hours</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Stipend</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Monthly Pay</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {members.map((member) => {
              const roleMeta = ROLE_META[member.roleType];
              const isContractor = member instanceof IndependentContractor;
              const isEmployee = member instanceof Employee;
              const isSalaried = member instanceof SalariedEmployee;
              const isManager = member instanceof Manager;

              const baseOrRate = isEmployee
                ? formatCurrency(member.baseMonthlySalary)
                : isContractor
                  ? `${formatCurrency(member.hourlyRate)}/hr`
                  : '—';

              const bonusOrHours = isSalaried
                ? formatCurrency(member.monthlyBonus)
                : isContractor
                  ? `${member.hoursWorked} hrs`
                  : '—';

              const stipend = isManager ? formatCurrency(member.leadershipStipend) : '—';

              return (
                <tr
                  key={member.entityId}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 whitespace-nowrap">
                      {member.fullName}
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      <span className="font-mono">{member.entityId}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{member.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="text-slate-800 font-medium">{roleMeta.label}</div>
                    <div className="text-xs text-slate-500 font-mono">
                      {isManager
                        ? `${member.directReports} reports`
                        : isContractor
                          ? member.agencyName
                          : isSalaried
                            ? `${member.ptoDays}d PTO`
                            : 'Fixed base'}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {member.department}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {baseOrRate}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {bonusOrHours}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {stipend}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatCurrency(member.calculateMonthlyPay())}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(member)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
                      >
                        Adjust
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(member)}
                        aria-label={`Remove ${member.fullName}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
