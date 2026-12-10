import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, Download, RotateCcw } from 'lucide-react';
import { Organization } from '../domain/payroll';

interface SerializationViewProps {
  organization: Organization;
  onReplaceOrganization: (org: Organization) => void;
  onResetDefault: () => void;
}

const INVALID_BOUNDARY_SAMPLE = JSON.stringify(
  {
    name: 'Boundary Validation Test Org',
    departments: [
      {
        name: 'Engineering',
        cost_center: 'CC-999',
        members: [
          {
            entity_id: 'CTR-BAD',
            full_name: 'Test Contractor',
            title: 'Auditor',
            department: 'Engineering',
            role_type: 'contractor',
            hourly_rate: 120,
            hours_worked: 900,
          },
        ],
      },
    ],
  },
  null,
  2
);

const UNKNOWN_ROLE_SAMPLE = JSON.stringify(
  {
    name: 'Polymorphic Factory Error Test',
    departments: [
      {
        name: 'Executive',
        cost_center: 'CC-000',
        members: [
          {
            entity_id: 'EMP-404',
            full_name: 'Unknown Subclass',
            title: 'Advisor',
            department: 'Executive',
            role_type: 'board_advisor',
          },
        ],
      },
    ],
  },
  null,
  2
);

export const SerializationView: React.FC<SerializationViewProps> = ({
  organization,
  onReplaceOrganization,
  onResetDefault,
}) => {
  const [jsonInput, setJsonInput] = useState(() => organization.toJSON(2));
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setJsonInput(organization.toJSON(2));
  }, [organization]);

  const handleDeserialize = () => {
    try {
      const restored = Organization.fromJSON(jsonInput);
      onReplaceOrganization(restored);
      setFeedback({
        type: 'success',
        message: `Deserialized "${restored.name}" (${restored.totalHeadcount()} members across ${restored.departments.length} departments).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? `${err.name}: ${err.message}`
            : 'Deserialization failed.',
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonInput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([organization.toJSON(2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'organization_payroll.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 lg:grid-cols-4 border border-slate-200 bg-white rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">01. Abstract Contract</p>
          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 font-mono">
            PayableEntity(ABC)
          </h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Enforces <span className="font-mono">calculate_monthly_pay()</span>,{' '}
            <span className="font-mono">compensation_breakdown()</span>,{' '}
            <span className="font-mono">describe()</span>, and round-trip serialization on every member.
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">02. Multi-Level Inheritance</p>
          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 font-mono">
            Manager → Salaried → Employee
          </h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Three-tier employee specialization chaining <span className="font-mono">super()</span> pay, plus sibling{' '}
            <span className="font-mono">IndependentContractor</span> hourly billing.
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">03. Encapsulation</p>
          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 font-mono">
            Private State + Setters
          </h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Salary, bonus, stipend, and hour attributes are private and validated against finite, non-boolean, and calendar bounds.
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">04. Polymorphism</p>
          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 font-mono">
            Uniform Ledger & Factory
          </h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            <span className="font-mono">Department</span> sums totals without role branching;{' '}
            <span className="font-mono">from_dict()</span> dispatches dynamically by <span className="font-mono">role_type</span>.
          </p>
        </div>
      </section>

      <section className="border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              JSON Serialization & Polymorphic Deserialization
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Schema-compatible with Python <span className="font-mono">Organization.to_json()</span> and{' '}
              <span className="font-mono">Organization.from_json()</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Sample
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">
              Edit payload below or load a boundary test case to verify deserialization checks:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setJsonInput(organization.toJSON(2));
                  setFeedback(null);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Load Live State
              </button>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(INVALID_BOUNDARY_SAMPLE);
                  setFeedback(null);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Test Hours &gt; 744
              </button>
              <button
                type="button"
                onClick={() => {
                  setJsonInput(UNKNOWN_ROLE_SAMPLE);
                  setFeedback(null);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap"
              >
                Test Unknown Role
              </button>
            </div>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            spellCheck={false}
            aria-label="Organization JSON payload"
            className="w-full h-80 p-4 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
          />

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 p-3 rounded-md border text-xs ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              CLI test suite command: <span className="font-mono text-slate-700">python3 -m unittest discover -s tests -v</span>
            </p>
            <button
              type="button"
              onClick={handleDeserialize}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Deserialize &amp; Apply JSON
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
