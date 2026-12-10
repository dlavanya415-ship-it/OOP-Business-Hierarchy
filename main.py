"""CLI entry point to inspect polymorphic payroll calculations and JSON export."""

from payroll_oop import create_sample_organization


def main() -> None:
    org = create_sample_organization()
    print(f"Organization: {org.name}")
    print(f"Total Headcount: {org.total_headcount()}")
    print(f"Total Monthly Payroll: ${org.total_monthly_payroll():,.2f}\n")

    for dept in org.departments:
        print(f"=== {dept.name} ({dept.cost_center}) — ${dept.total_monthly_payroll():,.2f}/mo ===")
        for member in dept.members:
            print(f"  - {member.describe()}")
        print()


if __name__ == "__main__":
    main()
