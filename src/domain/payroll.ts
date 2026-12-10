export type RoleType = 'base_employee' | 'salaried_employee' | 'manager' | 'contractor';

export class PayrollValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PayrollValidationError';
  }
}

export class SerializationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SerializationError';
  }
}

export class DuplicateEntityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateEntityError';
  }
}

export function validateNonEmptyText(value: unknown, fieldName: string, minLength = 2): string {
  if (typeof value !== 'string') {
    throw new PayrollValidationError(`${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLength) {
    throw new PayrollValidationError(
      `${fieldName} must be at least ${minLength} non-whitespace character(s).`
    );
  }
  return trimmed;
}

export function validateFiniteNumber(
  value: unknown,
  fieldName: string,
  options: { minValue?: number; maxValue?: number; allowZero?: boolean } = {}
): number {
  const { minValue = 0, maxValue, allowZero = true } = options;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PayrollValidationError(`${fieldName} must be a valid finite number.`);
  }
  if (allowZero) {
    if (value < minValue) {
      throw new PayrollValidationError(`${fieldName} must be at least ${minValue}.`);
    }
  } else if (value <= minValue) {
    throw new PayrollValidationError(`${fieldName} must be greater than ${minValue}.`);
  }
  if (maxValue !== undefined && value > maxValue) {
    throw new PayrollValidationError(`${fieldName} must not exceed ${maxValue}.`);
  }
  return Math.round(value * 100) / 100;
}

export function validateIntRange(
  value: unknown,
  fieldName: string,
  minValue = 0,
  maxValue?: number
): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new PayrollValidationError(`${fieldName} must be a whole integer.`);
  }
  if (value < minValue) {
    throw new PayrollValidationError(`${fieldName} must be at least ${minValue}.`);
  }
  if (maxValue !== undefined && value > maxValue) {
    throw new PayrollValidationError(`${fieldName} must not exceed ${maxValue}.`);
  }
  return value;
}

export interface EntityDict {
  entity_id: string;
  full_name: string;
  title: string;
  department: string;
  role_type: RoleType;
  monthly_pay: number;
  breakdown: Record<string, number>;
  base_monthly_salary?: number;
  monthly_bonus?: number;
  pto_days?: number;
  leadership_stipend?: number;
  direct_reports?: number;
  hourly_rate?: number;
  hours_worked?: number;
  agency_name?: string;
}

export interface RoleSummaryBucket {
  count: number;
  monthly_total: number;
}

export interface DepartmentDict {
  name: string;
  cost_center: string;
  headcount: number;
  total_monthly_payroll: number;
  role_breakdown: Partial<Record<RoleType, RoleSummaryBucket>>;
  members: EntityDict[];
}

export interface OrganizationDict {
  name: string;
  total_headcount: number;
  total_monthly_payroll: number;
  role_breakdown: Partial<Record<RoleType, RoleSummaryBucket>>;
  departments: DepartmentDict[];
}

/**
 * Abstract base contract mirroring Python's PayableEntity(ABC).
 */
export abstract class PayableEntity {
  readonly #entityId: string;
  #fullName: string;
  #title: string;
  #department: string;

  constructor(entityId: string, fullName: string, title: string, department: string) {
    this.#entityId = validateNonEmptyText(entityId, 'Entity ID', 2);
    this.#fullName = validateNonEmptyText(fullName, 'Full Name', 2);
    this.#title = validateNonEmptyText(title, 'Title', 2);
    this.#department = validateNonEmptyText(department, 'Department', 2);
  }

  get entityId(): string {
    return this.#entityId;
  }

  get fullName(): string {
    return this.#fullName;
  }

  set fullName(value: string) {
    this.#fullName = validateNonEmptyText(value, 'Full Name', 2);
  }

  get title(): string {
    return this.#title;
  }

  set title(value: string) {
    this.#title = validateNonEmptyText(value, 'Title', 2);
  }

  get department(): string {
    return this.#department;
  }

  set department(value: string) {
    this.#department = validateNonEmptyText(value, 'Department', 2);
  }

  abstract get roleType(): RoleType;
  abstract get roleLabel(): string;
  abstract get inheritancePath(): string;
  abstract calculateMonthlyPay(): number;
  abstract compensationBreakdown(): Record<string, number>;
  abstract describe(): string;

  toDict(): EntityDict {
    return {
      entity_id: this.#entityId,
      full_name: this.#fullName,
      title: this.#title,
      department: this.#department,
      role_type: this.roleType,
      monthly_pay: this.calculateMonthlyPay(),
      breakdown: this.compensationBreakdown(),
    };
  }

  toJSON(indent = 2): string {
    return JSON.stringify(this.toDict(), null, indent);
  }

  static fromDict(payload: unknown): PayableEntity {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new SerializationError('Entity payload must be a JSON object.');
    }
    const data = payload as Record<string, unknown>;
    const role = data.role_type;

    switch (role) {
      case 'base_employee':
        return Employee.fromDict(data);
      case 'salaried_employee':
        return SalariedEmployee.fromDict(data);
      case 'manager':
        return Manager.fromDict(data);
      case 'contractor':
        return IndependentContractor.fromDict(data);
      default:
        throw new SerializationError(
          `Unsupported or missing role_type "${String(role)}". Expected base_employee, salaried_employee, manager, or contractor.`
        );
    }
  }
}

export class Employee extends PayableEntity {
  static readonly MAX_MONTHLY_SALARY = 250_000;
  #baseMonthlySalary: number;

  constructor(
    entityId: string,
    fullName: string,
    title: string,
    department: string,
    baseMonthlySalary: number
  ) {
    super(entityId, fullName, title, department);
    this.#baseMonthlySalary = validateFiniteNumber(baseMonthlySalary, 'Base Monthly Salary', {
      minValue: 0,
      maxValue: Employee.MAX_MONTHLY_SALARY,
      allowZero: false,
    });
  }

  get roleType(): RoleType {
    return 'base_employee';
  }

  get roleLabel(): string {
    return 'Base Employee';
  }

  get inheritancePath(): string {
    return 'PayableEntity -> Employee';
  }

  get baseMonthlySalary(): number {
    return this.#baseMonthlySalary;
  }

  set baseMonthlySalary(value: number) {
    this.#baseMonthlySalary = validateFiniteNumber(value, 'Base Monthly Salary', {
      minValue: 0,
      maxValue: Employee.MAX_MONTHLY_SALARY,
      allowZero: false,
    });
  }

  applyBaseRaise(percent: number): number {
    const validPct = validateFiniteNumber(percent, 'Raise Percent', {
      minValue: 0,
      maxValue: 100,
      allowZero: false,
    });
    const updated = Math.round(this.#baseMonthlySalary * (1 + validPct / 100) * 100) / 100;
    this.baseMonthlySalary = updated;
    return this.#baseMonthlySalary;
  }

  calculateMonthlyPay(): number {
    return Math.round(this.#baseMonthlySalary * 100) / 100;
  }

  compensationBreakdown(): Record<string, number> {
    return { base_salary: this.#baseMonthlySalary };
  }

  describe(): string {
    return `${this.fullName} (${this.title}) — Base Employee in ${this.department}: $${this.calculateMonthlyPay().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo`;
  }

  override toDict(): EntityDict {
    return {
      ...super.toDict(),
      base_monthly_salary: this.#baseMonthlySalary,
    };
  }

  static override fromDict(data: Record<string, unknown>): Employee {
    if (data.base_monthly_salary === undefined) {
      throw new SerializationError("Missing required field 'base_monthly_salary' for Employee.");
    }
    return new Employee(
      data.entity_id as string,
      data.full_name as string,
      data.title as string,
      data.department as string,
      data.base_monthly_salary as number
    );
  }
}

export class SalariedEmployee extends Employee {
  static readonly MAX_MONTHLY_BONUS = 100_000;
  #monthlyBonus: number;
  #ptoDays: number;

  constructor(
    entityId: string,
    fullName: string,
    title: string,
    department: string,
    baseMonthlySalary: number,
    monthlyBonus = 0,
    ptoDays = 15
  ) {
    super(entityId, fullName, title, department, baseMonthlySalary);
    this.#monthlyBonus = validateFiniteNumber(monthlyBonus, 'Monthly Bonus', {
      minValue: 0,
      maxValue: SalariedEmployee.MAX_MONTHLY_BONUS,
      allowZero: true,
    });
    this.#ptoDays = validateIntRange(ptoDays, 'PTO Days', 0, 60);
  }

  override get roleType(): RoleType {
    return 'salaried_employee';
  }

  override get roleLabel(): string {
    return 'Salaried Employee';
  }

  override get inheritancePath(): string {
    return 'PayableEntity -> Employee -> SalariedEmployee';
  }

  get monthlyBonus(): number {
    return this.#monthlyBonus;
  }

  set monthlyBonus(value: number) {
    this.#monthlyBonus = validateFiniteNumber(value, 'Monthly Bonus', {
      minValue: 0,
      maxValue: SalariedEmployee.MAX_MONTHLY_BONUS,
      allowZero: true,
    });
  }

  get ptoDays(): number {
    return this.#ptoDays;
  }

  set ptoDays(value: number) {
    this.#ptoDays = validateIntRange(value, 'PTO Days', 0, 60);
  }

  override calculateMonthlyPay(): number {
    return Math.round((super.calculateMonthlyPay() + this.#monthlyBonus) * 100) / 100;
  }

  override compensationBreakdown(): Record<string, number> {
    return {
      ...super.compensationBreakdown(),
      monthly_bonus: this.#monthlyBonus,
    };
  }

  override describe(): string {
    return `${this.fullName} (${this.title}) — Salaried Employee in ${this.department}: $${this.calculateMonthlyPay().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo (Base $${this.baseMonthlySalary.toLocaleString('en-US')} + Bonus $${this.#monthlyBonus.toLocaleString('en-US')})`;
  }

  override toDict(): EntityDict {
    return {
      ...super.toDict(),
      monthly_bonus: this.#monthlyBonus,
      pto_days: this.#ptoDays,
    };
  }

  static override fromDict(data: Record<string, unknown>): SalariedEmployee {
    if (data.base_monthly_salary === undefined) {
      throw new SerializationError(
        "Missing required field 'base_monthly_salary' for SalariedEmployee."
      );
    }
    return new SalariedEmployee(
      data.entity_id as string,
      data.full_name as string,
      data.title as string,
      data.department as string,
      data.base_monthly_salary as number,
      (data.monthly_bonus as number | undefined) ?? 0,
      (data.pto_days as number | undefined) ?? 15
    );
  }
}

export class Manager extends SalariedEmployee {
  static readonly MAX_LEADERSHIP_STIPEND = 75_000;
  #leadershipStipend: number;
  #directReports: number;

  constructor(
    entityId: string,
    fullName: string,
    title: string,
    department: string,
    baseMonthlySalary: number,
    monthlyBonus = 0,
    leadershipStipend = 0,
    directReports = 1,
    ptoDays = 20
  ) {
    super(entityId, fullName, title, department, baseMonthlySalary, monthlyBonus, ptoDays);
    this.#leadershipStipend = validateFiniteNumber(leadershipStipend, 'Leadership Stipend', {
      minValue: 0,
      maxValue: Manager.MAX_LEADERSHIP_STIPEND,
      allowZero: true,
    });
    this.#directReports = validateIntRange(directReports, 'Direct Reports', 0, 250);
  }

  override get roleType(): RoleType {
    return 'manager';
  }

  override get roleLabel(): string {
    return 'Manager';
  }

  override get inheritancePath(): string {
    return 'PayableEntity -> Employee -> SalariedEmployee -> Manager';
  }

  get leadershipStipend(): number {
    return this.#leadershipStipend;
  }

  set leadershipStipend(value: number) {
    this.#leadershipStipend = validateFiniteNumber(value, 'Leadership Stipend', {
      minValue: 0,
      maxValue: Manager.MAX_LEADERSHIP_STIPEND,
      allowZero: true,
    });
  }

  get directReports(): number {
    return this.#directReports;
  }

  set directReports(value: number) {
    this.#directReports = validateIntRange(value, 'Direct Reports', 0, 250);
  }

  override calculateMonthlyPay(): number {
    return Math.round((super.calculateMonthlyPay() + this.#leadershipStipend) * 100) / 100;
  }

  override compensationBreakdown(): Record<string, number> {
    return {
      ...super.compensationBreakdown(),
      leadership_stipend: this.#leadershipStipend,
    };
  }

  override describe(): string {
    return `${this.fullName} (${this.title}) — Manager in ${this.department} (${this.#directReports} reports): $${this.calculateMonthlyPay().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo (Stipend $${this.#leadershipStipend.toLocaleString('en-US')})`;
  }

  override toDict(): EntityDict {
    return {
      ...super.toDict(),
      leadership_stipend: this.#leadershipStipend,
      direct_reports: this.#directReports,
    };
  }

  static override fromDict(data: Record<string, unknown>): Manager {
    if (data.base_monthly_salary === undefined) {
      throw new SerializationError("Missing required field 'base_monthly_salary' for Manager.");
    }
    return new Manager(
      data.entity_id as string,
      data.full_name as string,
      data.title as string,
      data.department as string,
      data.base_monthly_salary as number,
      (data.monthly_bonus as number | undefined) ?? 0,
      (data.leadership_stipend as number | undefined) ?? 0,
      (data.direct_reports as number | undefined) ?? 1,
      (data.pto_days as number | undefined) ?? 20
    );
  }
}

export class IndependentContractor extends PayableEntity {
  static readonly MAX_HOURLY_RATE = 2_500;
  static readonly MAX_MONTHLY_HOURS = 744;

  #hourlyRate: number;
  #hoursWorked: number;
  #agencyName: string;

  constructor(
    entityId: string,
    fullName: string,
    title: string,
    department: string,
    hourlyRate: number,
    hoursWorked: number,
    agencyName = 'Independent'
  ) {
    super(entityId, fullName, title, department);
    this.#hourlyRate = validateFiniteNumber(hourlyRate, 'Hourly Rate', {
      minValue: 0,
      maxValue: IndependentContractor.MAX_HOURLY_RATE,
      allowZero: false,
    });
    this.#hoursWorked = validateFiniteNumber(hoursWorked, 'Hours Worked', {
      minValue: 0,
      maxValue: IndependentContractor.MAX_MONTHLY_HOURS,
      allowZero: true,
    });
    this.#agencyName = validateNonEmptyText(agencyName, 'Agency Name', 2);
  }

  get roleType(): RoleType {
    return 'contractor';
  }

  get roleLabel(): string {
    return 'Independent Contractor';
  }

  get inheritancePath(): string {
    return 'PayableEntity -> IndependentContractor';
  }

  get hourlyRate(): number {
    return this.#hourlyRate;
  }

  set hourlyRate(value: number) {
    this.#hourlyRate = validateFiniteNumber(value, 'Hourly Rate', {
      minValue: 0,
      maxValue: IndependentContractor.MAX_HOURLY_RATE,
      allowZero: false,
    });
  }

  get hoursWorked(): number {
    return this.#hoursWorked;
  }

  set hoursWorked(value: number) {
    this.#hoursWorked = validateFiniteNumber(value, 'Hours Worked', {
      minValue: 0,
      maxValue: IndependentContractor.MAX_MONTHLY_HOURS,
      allowZero: true,
    });
  }

  get agencyName(): string {
    return this.#agencyName;
  }

  set agencyName(value: string) {
    this.#agencyName = validateNonEmptyText(value, 'Agency Name', 2);
  }

  calculateMonthlyPay(): number {
    return Math.round(this.#hourlyRate * this.#hoursWorked * 100) / 100;
  }

  compensationBreakdown(): Record<string, number> {
    return {
      hourly_billing: this.calculateMonthlyPay(),
      hourly_rate: this.#hourlyRate,
      hours_worked: this.#hoursWorked,
    };
  }

  describe(): string {
    return `${this.fullName} (${this.title}) — Contractor [${this.#agencyName}] in ${this.department}: $${this.calculateMonthlyPay().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo (${this.#hoursWorked} hrs @ $${this.#hourlyRate.toLocaleString('en-US')}/hr)`;
  }

  override toDict(): EntityDict {
    return {
      ...super.toDict(),
      hourly_rate: this.#hourlyRate,
      hours_worked: this.#hoursWorked,
      agency_name: this.#agencyName,
    };
  }

  static override fromDict(data: Record<string, unknown>): IndependentContractor {
    if (data.hourly_rate === undefined || data.hours_worked === undefined) {
      throw new SerializationError(
        "Missing required fields 'hourly_rate' or 'hours_worked' for IndependentContractor."
      );
    }
    return new IndependentContractor(
      data.entity_id as string,
      data.full_name as string,
      data.title as string,
      data.department as string,
      data.hourly_rate as number,
      data.hours_worked as number,
      (data.agency_name as string | undefined) ?? 'Independent'
    );
  }
}

export class Department {
  readonly #name: string;
  readonly #costCenter: string;
  readonly #members = new Map<string, PayableEntity>();

  constructor(name: string, costCenter: string, members: PayableEntity[] = []) {
    this.#name = validateNonEmptyText(name, 'Department Name', 2);
    this.#costCenter = validateNonEmptyText(costCenter, 'Cost Center', 2);
    for (const member of members) {
      this.addMember(member);
    }
  }

  get name(): string {
    return this.#name;
  }

  get costCenter(): string {
    return this.#costCenter;
  }

  get members(): PayableEntity[] {
    return Array.from(this.#members.values());
  }

  addMember(entity: PayableEntity): void {
    if (this.#members.has(entity.entityId)) {
      throw new DuplicateEntityError(
        `Entity ID "${entity.entityId}" already exists in ${this.#name}.`
      );
    }
    if (entity.department !== this.#name) {
      entity.department = this.#name;
    }
    this.#members.set(entity.entityId, entity);
  }

  removeMember(entityId: string): boolean {
    return this.#members.delete(entityId);
  }

  getMember(entityId: string): PayableEntity | undefined {
    return this.#members.get(entityId);
  }

  headcount(): number {
    return this.#members.size;
  }

  totalMonthlyPayroll(): number {
    let total = 0;
    for (const member of this.#members.values()) {
      total += member.calculateMonthlyPay();
    }
    return Math.round(total * 100) / 100;
  }

  roleBreakdown(): Partial<Record<RoleType, RoleSummaryBucket>> {
    const summary: Partial<Record<RoleType, RoleSummaryBucket>> = {};
    for (const member of this.#members.values()) {
      const existing = summary[member.roleType] ?? { count: 0, monthly_total: 0 };
      summary[member.roleType] = {
        count: existing.count + 1,
        monthly_total: Math.round((existing.monthly_total + member.calculateMonthlyPay()) * 100) / 100,
      };
    }
    return summary;
  }

  toDict(): DepartmentDict {
    return {
      name: this.#name,
      cost_center: this.#costCenter,
      headcount: this.headcount(),
      total_monthly_payroll: this.totalMonthlyPayroll(),
      role_breakdown: this.roleBreakdown(),
      members: this.members.map((m) => m.toDict()),
    };
  }

  static fromDict(payload: unknown): Department {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new SerializationError('Department payload must be a JSON object.');
    }
    const data = payload as Record<string, unknown>;
    if (typeof data.name !== 'string' || typeof data.cost_center !== 'string') {
      throw new SerializationError("Department requires 'name' and 'cost_center' fields.");
    }
    const rawMembers = data.members ?? [];
    if (!Array.isArray(rawMembers)) {
      throw new SerializationError("Department 'members' must be an array.");
    }
    const members = rawMembers.map((item) => PayableEntity.fromDict(item));
    return new Department(data.name, data.cost_center, members);
  }
}

export class Organization {
  readonly #name: string;
  readonly #departments = new Map<string, Department>();

  constructor(name: string, departments: Department[] = []) {
    this.#name = validateNonEmptyText(name, 'Organization Name', 2);
    for (const dept of departments) {
      this.addDepartment(dept);
    }
  }

  get name(): string {
    return this.#name;
  }

  get departments(): Department[] {
    return Array.from(this.#departments.values());
  }

  addDepartment(dept: Department): void {
    if (this.#departments.has(dept.name)) {
      throw new DuplicateEntityError(`Department "${dept.name}" already exists.`);
    }
    this.#departments.set(dept.name, dept);
  }

  getDepartment(name: string): Department | undefined {
    return this.#departments.get(name);
  }

  allMembers(): PayableEntity[] {
    return this.departments.flatMap((dept) => dept.members);
  }

  hasEntityId(entityId: string): boolean {
    return this.allMembers().some((m) => m.entityId === entityId);
  }

  totalHeadcount(): number {
    return this.departments.reduce((sum, dept) => sum + dept.headcount(), 0);
  }

  totalMonthlyPayroll(): number {
    const total = this.departments.reduce((sum, dept) => sum + dept.totalMonthlyPayroll(), 0);
    return Math.round(total * 100) / 100;
  }

  roleBreakdown(): Partial<Record<RoleType, RoleSummaryBucket>> {
    const summary: Partial<Record<RoleType, RoleSummaryBucket>> = {};
    for (const member of this.allMembers()) {
      const existing = summary[member.roleType] ?? { count: 0, monthly_total: 0 };
      summary[member.roleType] = {
        count: existing.count + 1,
        monthly_total: Math.round((existing.monthly_total + member.calculateMonthlyPay()) * 100) / 100,
      };
    }
    return summary;
  }

  toDict(): OrganizationDict {
    return {
      name: this.#name,
      total_headcount: this.totalHeadcount(),
      total_monthly_payroll: this.totalMonthlyPayroll(),
      role_breakdown: this.roleBreakdown(),
      departments: this.departments.map((d) => d.toDict()),
    };
  }

  toJSON(indent = 2): string {
    return JSON.stringify(this.toDict(), null, indent);
  }

  static fromDict(payload: unknown): Organization {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new SerializationError('Organization payload must be a JSON object.');
    }
    const data = payload as Record<string, unknown>;
    if (typeof data.name !== 'string') {
      throw new SerializationError("Organization requires a string 'name' field.");
    }
    const rawDepts = data.departments ?? [];
    if (!Array.isArray(rawDepts)) {
      throw new SerializationError("Organization 'departments' must be an array.");
    }
    const departments = rawDepts.map((dept) => Department.fromDict(dept));
    return new Organization(data.name, departments);
  }

  static fromJSON(rawJson: string): Organization {
    if (!rawJson.trim()) {
      throw new SerializationError('JSON payload cannot be empty.');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
      throw new SerializationError(`Invalid JSON: ${msg}`);
    }
    return Organization.fromDict(parsed);
  }
}

export function createSampleOrganization(): Organization {
  const engineering = new Department('Platform Engineering', 'CC-100', [
    new Manager(
      'EMP-101',
      'Elena Rostova',
      'VP of Platform Engineering',
      'Platform Engineering',
      14500,
      2200,
      1800,
      14,
      24
    ),
    new SalariedEmployee(
      'EMP-102',
      'Marcus Vance',
      'Staff Systems Architect',
      'Platform Engineering',
      11800,
      1400,
      20
    ),
    new Employee(
      'EMP-103',
      'Priya Nair',
      'Junior Backend Engineer',
      'Platform Engineering',
      6400
    ),
    new IndependentContractor(
      'CTR-104',
      'Devon Brooks',
      'Cloud Security Auditor',
      'Platform Engineering',
      135,
      110,
      'Aegis SecOps LLC'
    ),
  ]);

  const productDesign = new Department('Product & Design', 'CC-200', [
    new Manager(
      'EMP-201',
      'Hannah Lindqvist',
      'Director of Product Design',
      'Product & Design',
      12200,
      1500,
      1250,
      7,
      22
    ),
    new SalariedEmployee(
      'EMP-202',
      'Tomasz Kowalski',
      'Senior Product Designer',
      'Product & Design',
      8900,
      850,
      18
    ),
    new IndependentContractor(
      'CTR-203',
      'Camille Laurent',
      'Design Systems Specialist',
      'Product & Design',
      115,
      88,
      'Atelier Laurent'
    ),
  ]);

  const financeOps = new Department('Finance & Operations', 'CC-300', [
    new Manager(
      'EMP-301',
      'David Okafor',
      'Controller',
      'Finance & Operations',
      11400,
      1100,
      1100,
      5,
      20
    ),
    new Employee(
      'EMP-302',
      'Sofia Mendoza',
      'Payroll Specialist',
      'Finance & Operations',
      5800
    ),
    new SalariedEmployee(
      'EMP-303',
      'Kenji Takahashi',
      'FP&A Lead',
      'Finance & Operations',
      8200,
      700,
      18
    ),
  ]);

  return new Organization('Northstar Systems Inc.', [engineering, productDesign, financeOps]);
}

export const ROLE_META: Record<
  RoleType,
  { label: string; shortLabel: string; accentBarClass: string; colorHex: string }
> = {
  manager: {
    label: 'Manager',
    shortLabel: 'Managers',
    accentBarClass: 'bg-slate-900',
    colorHex: '#0f172a',
  },
  salaried_employee: {
    label: 'Salaried Employee',
    shortLabel: 'Salaried',
    accentBarClass: 'bg-blue-600',
    colorHex: '#2563eb',
  },
  base_employee: {
    label: 'Base Employee',
    shortLabel: 'Base',
    accentBarClass: 'bg-emerald-600',
    colorHex: '#059669',
  },
  contractor: {
    label: 'Independent Contractor',
    shortLabel: 'Contractors',
    accentBarClass: 'bg-amber-600',
    colorHex: '#d97706',
  },
};

export function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
