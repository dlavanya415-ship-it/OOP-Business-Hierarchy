"""Sample organization dataset and CLI demonstration entrypoint."""

from .models import Employee, IndependentContractor, Manager, SalariedEmployee
from .organization import Department, Organization


def create_sample_organization() -> Organization:
    """Build a realistic multi-department organization demonstrating all OOP roles."""
    engineering = Department(
        name="Platform Engineering",
        cost_center="CC-100",
        members=[
            Manager(
                entity_id="EMP-101",
                full_name="Elena Rostova",
                title="VP of Platform Engineering",
                department="Platform Engineering",
                base_monthly_salary=14500.0,
                monthly_bonus=2200.0,
                leadership_stipend=1800.0,
                direct_reports=14,
                pto_days=24,
            ),
            SalariedEmployee(
                entity_id="EMP-102",
                full_name="Marcus Vance",
                title="Staff Systems Architect",
                department="Platform Engineering",
                base_monthly_salary=11800.0,
                monthly_bonus=1400.0,
                pto_days=20,
            ),
            Employee(
                entity_id="EMP-103",
                full_name="Priya Nair",
                title="Junior Backend Engineer",
                department="Platform Engineering",
                base_monthly_salary=6400.0,
            ),
            IndependentContractor(
                entity_id="CTR-104",
                full_name="Devon Brooks",
                title="Cloud Security Auditor",
                department="Platform Engineering",
                hourly_rate=135.0,
                hours_worked=110.0,
                agency_name="Aegis SecOps LLC",
            ),
        ],
    )

    product_design = Department(
        name="Product & Design",
        cost_center="CC-200",
        members=[
            Manager(
                entity_id="EMP-201",
                full_name="Hannah Lindqvist",
                title="Director of Product Design",
                department="Product & Design",
                base_monthly_salary=12200.0,
                monthly_bonus=1500.0,
                leadership_stipend=1250.0,
                direct_reports=7,
                pto_days=22,
            ),
            SalariedEmployee(
                entity_id="EMP-202",
                full_name="Tomasz Kowalski",
                title="Senior Product Designer",
                department="Product & Design",
                base_monthly_salary=8900.0,
                monthly_bonus=850.0,
                pto_days=18,
            ),
            IndependentContractor(
                entity_id="CTR-203",
                full_name="Camille Laurent",
                title="Design Systems Specialist",
                department="Product & Design",
                hourly_rate=115.0,
                hours_worked=88.0,
                agency_name="Atelier Laurent",
            ),
        ],
    )

    finance_ops = Department(
        name="Finance & Operations",
        cost_center="CC-300",
        members=[
            Manager(
                entity_id="EMP-301",
                full_name="David Okafor",
                title="Controller",
                department="Finance & Operations",
                base_monthly_salary=11400.0,
                monthly_bonus=1100.0,
                leadership_stipend=1100.0,
                direct_reports=5,
                pto_days=20,
            ),
            Employee(
                entity_id="EMP-302",
                full_name="Sofia Mendoza",
                title="Payroll Specialist",
                department="Finance & Operations",
                base_monthly_salary=5800.0,
            ),
            SalariedEmployee(
                entity_id="EMP-303",
                full_name="Kenji Takahashi",
                title="FP&A Lead",
                department="Finance & Operations",
                base_monthly_salary=8200.0,
                monthly_bonus=700.0,
                pto_days=18,
            ),
        ],
    )

    return Organization(
        name="Northstar Systems Inc.",
        departments=[engineering, product_design, finance_ops],
    )
