# Organization Payroll — OOP Business Hierarchy & Compensation Dashboard

A two-part implementation of an **Organization & Department Compensation** domain model featuring a Python Object-Oriented Programming (OOP) package with unit tests and JSON serialization, paired with an interactive React/TypeScript Compensation Dashboard.

---

## What This Model Demonstrates

### 1. Abstract Base Class Contract (`abc.ABC` & `@abstractmethod`)
- `PayableEntity` in `payroll_oop/contracts.py` defines the mandatory interface for every compensable member in the organization:
  - `role_type` (abstract property)
  - `calculate_monthly_pay()`
  - `compensation_breakdown()`
  - `describe()`
  - `to_dict()` / `to_json()` and polymorphic factory `from_dict()` / `from_json()`
- Attempting to instantiate `PayableEntity` directly raises `TypeError`.

### 2. Multi-Level & Hierarchical Inheritance
```text
PayableEntity (ABC)
├── Employee (base monthly salary)
│   └── SalariedEmployee (+ monthly bonus, PTO allowance)
│       └── Manager (+ leadership stipend, direct reports)
└── IndependentContractor (hourly rate × monthly hours, agency)
```
- `Manager` chains three levels of `super()` initialization, pay aggregation, compensation breakdown, and dictionary serialization.
- `IndependentContractor` is a sibling subclass sharing the `PayableEntity` contract while using hourly billing instead of salaried compensation.

### 3. Encapsulation & Domain Validation
- Core attributes (`__base_monthly_salary`, `__monthly_bonus`, `__leadership_stipend`, `__hourly_rate`, `__hours_worked`, `_entity_id`) are private/protected behind validated `@property` getters and setters.
- Domain guards reject non-finite numbers (`NaN`, `Inf`), booleans (`True`/`False`), negative/zero base rates, empty/short strings, and contractor monthly hours exceeding `744` (31 days × 24 hours).
- Invalid mutations raise explicit `PayrollValidationError` or `SerializationError` exceptions.

### 4. Polymorphism
- `Department` and `Organization` store heterogeneous collections of `PayableEntity` instances and compute totals, averages, role breakdowns, and descriptions uniformly via the shared interface—with zero `if/elif` type switching.
- `PayableEntity.from_dict()` / `from_json()` dynamically reconstructs the exact concrete subclass (`Employee`, `SalariedEmployee`, `Manager`, or `IndependentContractor`) based on `role_type`.

---

## Project Structure

```text
├── payroll_oop/
│   ├── __init__.py          # Public package exports
│   ├── contracts.py         # PayableEntity(ABC), validation helpers, polymorphic from_dict/from_json
│   ├── exceptions.py        # Domain-specific PayrollValidationError, SerializationError, etc.
│   ├── models.py            # Employee, SalariedEmployee, Manager, IndependentContractor
│   ├── organization.py      # Department & Organization polymorphic containers + serialization
│   └── sample_data.py       # Multi-department sample dataset (Northstar Systems Inc.)
├── tests/
│   └── test_payroll.py      # 17 unit tests (calculations, boundaries, polymorphism, serialization)
├── main.py                  # Python CLI payroll summary runner
├── src/
│   ├── domain/payroll.ts    # TypeScript OOP hierarchy mirroring payroll_oop
│   ├── components/          # SummaryStrip, CompensationTable, MemberModals, SerializationView
│   └── App.tsx              # Organization & Department Compensation Dashboard
└── README.md
```

---

## Running Locally

### 1. Run the Python CLI Demo
Requires Python 3.10+ (uses standard library only, no third-party Python packages required):

```bash
python3 main.py
```

### 2. Run the Python Unit Test Suite
Runs all 17 tests covering valid calculations, boundary/invalid inputs, encapsulation, polymorphic aggregation, and JSON round-trip serialization:

```bash
python3 -m unittest discover -s tests -v
```

### 3. Run the Compensation Dashboard Web UI
Requires Node.js 18+:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

---

## Pushing to GitHub

1. Create a new empty repository on GitHub (for example, `org-payroll-oop`).
2. Initialize Git locally, commit all files, and push to `main`:

```bash
git init
git add .
git commit -m "Implement OOP organization payroll model, unit tests, JSON serialization, and dashboard"
git branch -M main
git remote add origin https://github.com/<your-username>/org-payroll-oop.git
git push -u origin main
```
