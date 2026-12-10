import React, { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Plus, RotateCcw, Search } from 'lucide-react';
import { CompensationView } from './components/CompensationTable';
import { AddMemberModal, AdjustCompensationModal } from './components/MemberModals';
import { SerializationView } from './components/SerializationView';
import { SummaryStrip } from './components/SummaryStrip';
import {
  Department,
  DuplicateEntityError,
  Organization,
  PayableEntity,
  RoleType,
  createSampleOrganization,
  formatCurrency,
} from './domain/payroll';

const STORAGE_KEY = 'orgpay_oop_ledger_v1';

function loadInitialOrganization(): Organization {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return Organization.fromJSON(saved);
    }
  } catch {
    // Fall back to canonical sample dataset if stored JSON is corrupted
  }
  return createSampleOrganization();
}

type WorkspaceSection = 'ledger' | 'oop';

export default function App() {
  const [organization, setOrganization] = useState<Organization>(() => loadInitialOrganization());
  const [version, setVersion] = useState(0);
  const [selectedDeptName, setSelectedDeptName] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<RoleType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('ledger');

  const [editingMember, setEditingMember] = useState<PayableEntity | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const persistOrganization = (org: Organization) => {
    try {
      localStorage.setItem(STORAGE_KEY, org.toJSON(0));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  };

  useEffect(() => {
    persistOrganization(organization);
  }, [organization, version]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedDepartment: Department | null = useMemo(() => {
    if (selectedDeptName === 'ALL') return null;
    return organization.getDepartment(selectedDeptName) ?? null;
  }, [organization, selectedDeptName, version]);

  const scopedMembers: PayableEntity[] = useMemo(() => {
    const base = selectedDepartment
      ? selectedDepartment.members
      : organization.allMembers();

    const query = searchQuery.trim().toLowerCase();
    return base.filter((member) => {
      if (roleFilter !== 'ALL' && member.roleType !== roleFilter) {
        return false;
      }
      if (!query) return true;
      return (
        member.fullName.toLowerCase().includes(query) ||
        member.entityId.toLowerCase().includes(query) ||
        member.title.toLowerCase().includes(query) ||
        member.department.toLowerCase().includes(query)
      );
    });
  }, [organization, selectedDepartment, roleFilter, searchQuery, version]);

  const handleSaveAdjustment = () => {
    setVersion((v) => v + 1);
    setEditingMember(null);
    setNotice('Compensation updated via validated setter methods.');
  };

  const handleAddMember = (deptName: string, entity: PayableEntity) => {
    if (organization.hasEntityId(entity.entityId)) {
      throw new DuplicateEntityError(
        `Entity ID "${entity.entityId}" already exists in ${organization.name}.`
      );
    }
    const targetDept = organization.getDepartment(deptName);
    if (!targetDept) {
      throw new Error(`Department "${deptName}" was not found.`);
    }
    targetDept.addMember(entity);
    setVersion((v) => v + 1);
    setNotice(`Added ${entity.fullName} (${entity.roleLabel}) to ${deptName}.`);
  };

  const handleRemoveMember = (member: PayableEntity) => {
    const dept = organization.getDepartment(member.department);
    if (!dept) return;
    dept.removeMember(member.entityId);
    setVersion((v) => v + 1);
    setNotice(`Removed ${member.fullName} (${member.entityId}) from ${dept.name}.`);
  };

  const handleReplaceOrganization = (nextOrg: Organization) => {
    setOrganization(nextOrg);
    setSelectedDeptName('ALL');
    setRoleFilter('ALL');
    setSearchQuery('');
    setVersion((v) => v + 1);
  };

  const handleResetDefault = () => {
    const fresh = createSampleOrganization();
    handleReplaceOrganization(fresh);
    setNotice('Restored default Northstar Systems Inc. compensation ledger.');
  };

  const hasActiveFilters = roleFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Workspace Sidebar (260px on desktop) */}
      <aside className="w-full lg:w-[260px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveSection('ledger');
                setSelectedDeptName('ALL');
              }}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap block"
            >
              OrgPay Ledger
            </a>
          </div>

          <nav aria-label="Workspace Sections" className="space-y-1">
            <p className="px-2.5 text-xs font-medium text-slate-400 mb-1.5">Workspace</p>
            <button
              type="button"
              onClick={() => setActiveSection('ledger')}
              className={`w-full text-left px-2.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeSection === 'ledger'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Compensation Ledger
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('oop')}
              className={`w-full text-left px-2.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeSection === 'oop'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              OOP &amp; Serialization
            </button>
          </nav>

          <div>
            <p className="px-2.5 text-xs font-medium text-slate-400 mb-1.5">Departments</p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedDeptName('ALL');
                  setActiveSection('ledger');
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors ${
                  selectedDeptName === 'ALL' && activeSection === 'ledger'
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">All Departments</span>
                <span className="font-mono tabular-nums text-slate-500 shrink-0">
                  {organization.totalHeadcount()}
                </span>
              </button>

              {organization.departments.map((dept) => {
                const isSelected =
                  selectedDeptName === dept.name && activeSection === 'ledger';
                return (
                  <button
                    key={dept.name}
                    type="button"
                    onClick={() => {
                      setSelectedDeptName(dept.name);
                      setActiveSection('ledger');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors ${
                      isSelected
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate">{dept.name}</span>
                    <span className="font-mono tabular-nums text-slate-500 shrink-0">
                      {formatCurrency(dept.totalMonthlyPayroll())}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="hidden lg:block p-5 border-t border-slate-200">
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Sample Organization
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="font-semibold text-slate-900 truncate">{organization.name}</span>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="text-slate-600 truncate">
              {activeSection === 'oop'
                ? 'OOP Hierarchy & JSON Serialization'
                : selectedDepartment
                  ? selectedDepartment.name
                  : 'All Departments'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection(activeSection === 'oop' ? 'ledger' : 'oop')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {activeSection === 'oop' ? 'Back to Ledger' : 'Inspect JSON'}
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Member
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1280px] w-full mx-auto space-y-6">
          {notice && (
            <div
              role="status"
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md flex items-center justify-between gap-4"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-slate-500 hover:text-slate-900 whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === 'ledger' ? (
            <>
              <SummaryStrip
                organization={organization}
                selectedDepartment={selectedDepartment}
              />

              {/* Filter & View Controls Toolbar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div
                  className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md overflow-x-auto"
                  role="tablist"
                  aria-label="Filter by OOP role"
                >
                  {(
                    [
                      ['ALL', 'All Roles'],
                      ['manager', 'Managers'],
                      ['salaried_employee', 'Salaried'],
                      ['base_employee', 'Base Employees'],
                      ['contractor', 'Contractors'],
                    ] as [RoleType | 'ALL', string][]
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={roleFilter === value}
                      onClick={() => setRoleFilter(value)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        roleFilter === value
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1 md:w-64">
                    <Search
                      className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, ID, or title..."
                      aria-label="Search payroll members"
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      aria-label="Table view"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        viewMode === 'table'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" aria-hidden="true" />
                      Table
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      aria-label="Cards view"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        viewMode === 'cards'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      Cards
                    </button>
                  </div>
                </div>
              </div>

              <CompensationView
                members={scopedMembers}
                viewMode={viewMode}
                onEdit={(member) => setEditingMember(member)}
                onRemove={handleRemoveMember}
                onAddFirst={() => setIsAddModalOpen(true)}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={() => {
                  setRoleFilter('ALL');
                  setSearchQuery('');
                }}
              />
            </>
          ) : (
            <SerializationView
              organization={organization}
              onReplaceOrganization={handleReplaceOrganization}
              onResetDefault={handleResetDefault}
            />
          )}
        </main>
      </div>

      <AdjustCompensationModal
        member={editingMember}
        onClose={() => setEditingMember(null)}
        onSave={handleSaveAdjustment}
      />

      <AddMemberModal
        isOpen={isAddModalOpen}
        departments={organization.departments}
        defaultDepartment={
          selectedDepartment?.name ?? organization.departments[0]?.name ?? ''
        }
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddMember}
      />
    </div>
  );
}
