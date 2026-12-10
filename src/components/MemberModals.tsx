import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  Department,
  Employee,
  IndependentContractor,
  Manager,
  PayableEntity,
  PayrollValidationError,
  RoleType,
  SalariedEmployee,
  formatCurrency,
} from '../domain/payroll';

interface AdjustModalProps {
  member: PayableEntity | null;
  onClose: () => void;
  onSave: () => void;
}

export const AdjustCompensationModal: React.FC<AdjustModalProps> = ({
  member,
  onClose,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [baseSalary, setBaseSalary] = useState('');
  const [bonus, setBonus] = useState('');
  const [ptoDays, setPtoDays] = useState('');
  const [stipend, setStipend] = useState('');
  const [directReports, setDirectReports] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [raisePct, setRaisePct] = useState('5');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!member) return;
    setError(null);
    setFullName(member.fullName);
    setTitle(member.title);
    if (member instanceof Employee) {
      setBaseSalary(String(member.baseMonthlySalary));
    }
    if (member instanceof SalariedEmployee) {
      setBonus(String(member.monthlyBonus));
      setPtoDays(String(member.ptoDays));
    }
    if (member instanceof Manager) {
      setStipend(String(member.leadershipStipend));
      setDirectReports(String(member.directReports));
    }
    if (member instanceof IndependentContractor) {
      setHourlyRate(String(member.hourlyRate));
      setHoursWorked(String(member.hoursWorked));
      setAgencyName(member.agencyName);
    }
  }, [member]);

  if (!member) return null;

  const isEmployee = member instanceof Employee;
  const isSalaried = member instanceof SalariedEmployee;
  const isManager = member instanceof Manager;
  const isContractor = member instanceof IndependentContractor;

  const parseNum = (raw: string, label: string): number => {
    if (raw.trim() === '') {
      throw new PayrollValidationError(`${label} is required.`);
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      throw new PayrollValidationError(`${label} must be a valid finite number.`);
    }
    return parsed;
  };

  const handleApplyQuickRaise = () => {
    if (!(member instanceof Employee)) return;
    try {
      setError(null);
      const pct = parseNum(raisePct, 'Raise percentage');
      if (pct <= 0 || pct > 100) {
        throw new PayrollValidationError('Raise percentage must be between 0 and 100.');
      }
      const current = parseNum(baseSalary, 'Base Monthly Salary');
      const next = Math.round(current * (1 + pct / 100) * 100) / 100;
      setBaseSalary(String(next));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid raise percentage.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);

      // Snapshot previous state so invalid field mutations roll back cleanly.
      const prevName = member.fullName;
      const prevTitle = member.title;

      try {
        member.fullName = fullName;
        member.title = title;

        if (member instanceof Employee) {
          member.baseMonthlySalary = parseNum(baseSalary, 'Base Monthly Salary');
        }
        if (member instanceof SalariedEmployee) {
          member.monthlyBonus = parseNum(bonus, 'Monthly Bonus');
          member.ptoDays = parseNum(ptoDays, 'PTO Days');
        }
        if (member instanceof Manager) {
          member.leadershipStipend = parseNum(stipend, 'Leadership Stipend');
          member.directReports = parseNum(directReports, 'Direct Reports');
        }
        if (member instanceof IndependentContractor) {
          member.hourlyRate = parseNum(hourlyRate, 'Hourly Rate');
          member.hoursWorked = parseNum(hoursWorked, 'Hours Worked');
          member.agencyName = agencyName;
        }
      } catch (innerErr) {
        member.fullName = prevName;
        member.title = prevTitle;
        throw innerErr;
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed.');
    }
  };

  const previewPay = (() => {
    try {
      if (isManager) {
        return (
          (Number(baseSalary) || 0) + (Number(bonus) || 0) + (Number(stipend) || 0)
        );
      }
      if (isSalaried) {
        return (Number(baseSalary) || 0) + (Number(bonus) || 0);
      }
      if (isEmployee) {
        return Number(baseSalary) || 0;
      }
      if (isContractor) {
        return (Number(hourlyRate) || 0) * (Number(hoursWorked) || 0);
      }
      return 0;
    } catch {
      return 0;
    }
  })();

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjust-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="adjust-modal-title" className="text-base font-semibold text-slate-900">
              Adjust Compensation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              <span className="font-mono">{member.entityId}</span>
              <span aria-hidden="true"> · </span>
              <span>{member.roleLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{member.department}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {isEmployee && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Base Monthly Salary (USD)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    value={raisePct}
                    onChange={(e) => setRaisePct(e.target.value)}
                    aria-label="Raise percentage"
                    className="w-16 px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={handleApplyQuickRaise}
                    className="px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
                  >
                    Apply % Raise
                  </button>
                </div>
              </div>
              <input
                type="number"
                step="0.01"
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          )}

          {isSalaried && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monthly Bonus (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={bonus}
                  onChange={(e) => setBonus(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Annual PTO Days (0–60)
                </label>
                <input
                  type="number"
                  step="1"
                  value={ptoDays}
                  onChange={(e) => setPtoDays(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          )}

          {isManager && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Leadership Stipend (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={stipend}
                  onChange={(e) => setStipend(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Direct Reports (0–250)
                </label>
                <input
                  type="number"
                  step="1"
                  value={directReports}
                  onChange={(e) => setDirectReports(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          )}

          {isContractor && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Hourly Rate (USD/hr)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Hours (0–744)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={hoursWorked}
                    onChange={(e) => setHoursWorked(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contracting Agency / Entity
                </label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">Projected Monthly Pay</p>
              <p className="text-base font-semibold text-slate-900 font-mono tabular-nums">
                {formatCurrency(Math.max(0, previewPay))}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddMemberModalProps {
  isOpen: boolean;
  departments: Department[];
  defaultDepartment: string;
  onClose: () => void;
  onAdd: (departmentName: string, entity: PayableEntity) => void;
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  isOpen,
  departments,
  defaultDepartment,
  onClose,
  onAdd,
}) => {
  const [roleType, setRoleType] = useState<RoleType>('salaried_employee');
  const [departmentName, setDepartmentName] = useState(defaultDepartment);
  const [entityId, setEntityId] = useState('');
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [baseSalary, setBaseSalary] = useState('7500');
  const [bonus, setBonus] = useState('750');
  const [stipend, setStipend] = useState('1000');
  const [directReports, setDirectReports] = useState('4');
  const [ptoDays, setPtoDays] = useState('18');
  const [hourlyRate, setHourlyRate] = useState('125');
  const [hoursWorked, setHoursWorked] = useState('80');
  const [agencyName, setAgencyName] = useState('Independent');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDepartmentName(defaultDepartment || departments[0]?.name || '');
      setEntityId(`EMP-${Math.floor(400 + Math.random() * 500)}`);
      setFullName('');
      setTitle('');
      setError(null);
    }
  }, [isOpen, defaultDepartment, departments]);

  if (!isOpen) return null;

  const parseNum = (raw: string, label: string): number => {
    if (raw.trim() === '') {
      throw new PayrollValidationError(`${label} is required.`);
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      throw new PayrollValidationError(`${label} must be a valid finite number.`);
    }
    return parsed;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      let created: PayableEntity;

      if (roleType === 'base_employee') {
        created = new Employee(
          entityId,
          fullName,
          title,
          departmentName,
          parseNum(baseSalary, 'Base Monthly Salary')
        );
      } else if (roleType === 'salaried_employee') {
        created = new SalariedEmployee(
          entityId,
          fullName,
          title,
          departmentName,
          parseNum(baseSalary, 'Base Monthly Salary'),
          parseNum(bonus, 'Monthly Bonus'),
          parseNum(ptoDays, 'PTO Days')
        );
      } else if (roleType === 'manager') {
        created = new Manager(
          entityId,
          fullName,
          title,
          departmentName,
          parseNum(baseSalary, 'Base Monthly Salary'),
          parseNum(bonus, 'Monthly Bonus'),
          parseNum(stipend, 'Leadership Stipend'),
          parseNum(directReports, 'Direct Reports'),
          parseNum(ptoDays, 'PTO Days')
        );
      } else {
        created = new IndependentContractor(
          entityId,
          fullName,
          title,
          departmentName,
          parseNum(hourlyRate, 'Hourly Rate'),
          parseNum(hoursWorked, 'Hours Worked'),
          agencyName
        );
      }

      onAdd(departmentName, created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to instantiate entity.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-member-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="add-member-title" className="text-base font-semibold text-slate-900">
              Add Payable Member
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Instantiate a validated PayableEntity subclass
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              OOP Subclass
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-md">
              {(
                [
                  ['base_employee', 'Employee'],
                  ['salaried_employee', 'Salaried'],
                  ['manager', 'Manager'],
                  ['contractor', 'Contractor'],
                ] as [RoleType, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRoleType(value)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    roleType === value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Entity ID
              </label>
              <input
                type="text"
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
                placeholder="EMP-401"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department
              </label>
              <select
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {departments.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Alvarez"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Systems Engineer"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {roleType !== 'contractor' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Base Monthly Salary (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {(roleType === 'salaried_employee' || roleType === 'manager') && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Bonus (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={bonus}
                    onChange={(e) => setBonus(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              )}

              {roleType === 'manager' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Leadership Stipend (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={stipend}
                      onChange={(e) => setStipend(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Direct Reports
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={directReports}
                      onChange={(e) => setDirectReports(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </>
              )}

              {(roleType === 'salaried_employee' || roleType === 'manager') && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Annual PTO Days
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={ptoDays}
                    onChange={(e) => setPtoDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hourly Rate (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hours (0–744)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agency
                </label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Instantiate Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
