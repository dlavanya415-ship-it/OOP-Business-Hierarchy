"""Comprehensive unit tests for the Organization Payroll OOP model and serialization."""

import json
import math
import unittest

from payroll_oop import (
    Department,
    DuplicateEntityError,
    Employee,
    EntityNotFoundError,
    IndependentContractor,
    Manager,
    Organization,
    PayableEntity,
    PayrollValidationError,
    SalariedEmployee,
    SerializationError,
    create_sample_organization,
)


class TestContractAndHierarchy(unittest.TestCase):
    """Verify ABC contract enforcement and multi-level inheritance relationships."""

    def test_cannot_instantiate_abstract_payable_entity(self) -> None:
        with self.assertRaises(TypeError):
            PayableEntity("ID-01", "Abstract User", "None", "Engineering")  # type: ignore[abstract]

    def test_multilevel_inheritance_chain(self) -> None:
        mgr = Manager(
            entity_id="MGR-01",
            full_name="Elena Rostova",
            title="VP Engineering",
            department="Platform",
            base_monthly_salary=14000.0,
            monthly_bonus=2000.0,
            leadership_stipend=1500.0,
            direct_reports=10,
        )
        self.assertIsInstance(mgr, Manager)
        self.assertIsInstance(mgr, SalariedEmployee)
        self.assertIsInstance(mgr, Employee)
        self.assertIsInstance(mgr, PayableEntity)

    def test_contractor_is_sibling_of_employee(self) -> None:
        contractor = IndependentContractor(
            entity_id="CTR-01",
            full_name="Devon Brooks",
            title="Security Auditor",
            department="Platform",
            hourly_rate=120.0,
            hours_worked=80.0,
        )
        self.assertIsInstance(contractor, PayableEntity)
        self.assertNotIsInstance(contractor, Employee)


class TestCompensationCalculations(unittest.TestCase):
    """Verify valid compensation calculations and mutation methods."""

    def test_base_employee_pay_and_raise(self) -> None:
        emp = Employee("EMP-01", "Priya Nair", "Junior Engineer", "Platform", 6000.0)
        self.assertEqual(emp.calculate_monthly_pay(), 6000.0)
        self.assertEqual(emp.compensation_breakdown(), {"base_salary": 6000.0})

        new_salary = emp.apply_base_raise(10.0)
        self.assertEqual(new_salary, 6600.0)
        self.assertEqual(emp.calculate_monthly_pay(), 6600.0)

    def test_salaried_employee_pay_includes_bonus(self) -> None:
        salaried = SalariedEmployee(
            "EMP-02",
            "Marcus Vance",
            "Staff Architect",
            "Platform",
            base_monthly_salary=10000.0,
            monthly_bonus=1500.0,
            pto_days=20,
        )
        self.assertEqual(salaried.calculate_monthly_pay(), 11500.0)
        self.assertEqual(
            salaried.compensation_breakdown(),
            {"base_salary": 10000.0, "monthly_bonus": 1500.0},
        )

    def test_manager_pay_aggregates_all_three_layers(self) -> None:
        mgr = Manager(
            "EMP-03",
            "Hannah Lindqvist",
            "Design Director",
            "Design",
            base_monthly_salary=12000.0,
            monthly_bonus=1500.0,
            leadership_stipend=1250.0,
            direct_reports=7,
        )
        self.assertEqual(mgr.calculate_monthly_pay(), 14750.0)
        self.assertEqual(
            mgr.compensation_breakdown(),
            {
                "base_salary": 12000.0,
                "monthly_bonus": 1500.0,
                "leadership_stipend": 1250.0,
            },
        )

    def test_contractor_hourly_billing_and_zero_hours_boundary(self) -> None:
        contractor = IndependentContractor(
            "CTR-02",
            "Camille Laurent",
            "Design Systems Specialist",
            "Design",
            hourly_rate=115.5,
            hours_worked=0.0,
        )
        self.assertEqual(contractor.calculate_monthly_pay(), 0.0)
        contractor.log_additional_hours(40.0)
        self.assertEqual(contractor.calculate_monthly_pay(), 4620.0)


class TestEncapsulationAndValidation(unittest.TestCase):
    """Verify encapsulation boundaries and invalid/edge-case input rejection."""

    def test_private_attributes_cannot_be_directly_read_under_public_name(self) -> None:
        emp = Employee("EMP-10", "Priya Nair", "Engineer", "Platform", 5000.0)
        self.assertFalse(hasattr(emp, "__base_monthly_salary"))
        with self.assertRaises(AttributeError):
            _ = emp.role_type = "manager"  # type: ignore[misc]

    def test_rejects_empty_or_whitespace_strings(self) -> None:
        with self.assertRaises(PayrollValidationError):
            Employee("  ", "Valid Name", "Engineer", "Platform", 5000.0)
        with self.assertRaises(PayrollValidationError):
            Employee("EMP-11", "A", "Engineer", "Platform", 5000.0)

    def test_rejects_zero_negative_nan_inf_and_bool_salaries(self) -> None:
        for invalid in (0, 0.0, -500.0, True, False, math.nan, math.inf, "5000"):
            with self.subTest(invalid=invalid):
                with self.assertRaises(PayrollValidationError):
                    Employee("EMP-12", "Valid Name", "Engineer", "Platform", invalid)  # type: ignore[arg-type]

    def test_rejects_negative_bonus_and_stipend(self) -> None:
        salaried = SalariedEmployee("EMP-13", "Marcus Vance", "Architect", "Platform", 9000.0, 500.0)
        with self.assertRaises(PayrollValidationError):
            salaried.monthly_bonus = -1.0

        mgr = Manager("EMP-14", "Elena Rostova", "VP", "Platform", 12000.0, 1000.0, 1000.0)
        with self.assertRaises(PayrollValidationError):
            mgr.leadership_stipend = -50.0
        with self.assertRaises(PayrollValidationError):
            mgr.direct_reports = True  # type: ignore[assignment]

    def test_contractor_hours_boundary_enforcement(self) -> None:
        contractor = IndependentContractor("CTR-10", "Devon Brooks", "Auditor", "Sec", 100.0, 744.0)
        self.assertEqual(contractor.calculate_monthly_pay(), 74400.0)
        with self.assertRaises(PayrollValidationError):
            contractor.log_additional_hours(0.5)
        with self.assertRaises(PayrollValidationError):
            contractor.hours_worked = 745.0


class TestPolymorphismAndDepartmentLedger(unittest.TestCase):
    """Verify uniform polymorphic aggregation across mixed PayableEntity types."""

    def test_polymorphic_department_calculations(self) -> None:
        dept = Department("Engineering", "CC-100")
        dept.add_member(Employee("E1", "Alice Chen", "SWE I", "Engineering", 5000.0))
        dept.add_member(SalariedEmployee("E2", "Bob Lee", "SWE II", "Engineering", 7000.0, 1000.0))
        dept.add_member(Manager("E3", "Cara Diaz", "EM", "Engineering", 10000.0, 1500.0, 1000.0, 4))
        dept.add_member(IndependentContractor("C1", "Dan Fox", "QA", "Engineering", 100.0, 50.0))

        self.assertEqual(dept.headcount(), 4)
        self.assertEqual(dept.total_monthly_payroll(), 30500.0)
        self.assertEqual(dept.average_monthly_compensation(), 7625.0)
        self.assertEqual(len(dept.filter_by_role("contractor")), 1)

        breakdown = dept.role_breakdown()
        self.assertEqual(breakdown["manager"]["monthly_total"], 12500.0)
        self.assertEqual(breakdown["contractor"]["monthly_total"], 5000.0)

        for member in dept.members:
            self.assertIsInstance(member.describe(), str)
            self.assertGreater(len(member.describe()), 10)

    def test_duplicate_and_missing_member_errors(self) -> None:
        dept = Department("Finance", "CC-300")
        emp = Employee("F1", "Sofia Mendoza", "Specialist", "Finance", 5800.0)
        dept.add_member(emp)
        with self.assertRaises(DuplicateEntityError):
            dept.add_member(emp)
        with self.assertRaises(EntityNotFoundError):
            dept.get_member("UNKNOWN")
        removed = dept.remove_member("F1")
        self.assertEqual(removed.entity_id, "F1")
        self.assertEqual(dept.headcount(), 0)


class TestSerializationAndDeserialization(unittest.TestCase):
    """Verify dict and JSON round-trip serialization and malformed input handling."""

    def test_entity_round_trip_json_polymorphic_factory(self) -> None:
        entities: list[PayableEntity] = [
            Employee("E-1", "Priya Nair", "Junior Engineer", "Platform", 6400.0),
            SalariedEmployee("E-2", "Marcus Vance", "Staff Architect", "Platform", 11800.0, 1400.0, 20),
            Manager("E-3", "Elena Rostova", "VP Platform", "Platform", 14500.0, 2200.0, 1800.0, 14, 24),
            IndependentContractor("C-1", "Devon Brooks", "Auditor", "Platform", 135.0, 110.0, "Aegis SecOps"),
        ]
        for entity in entities:
            raw_json = entity.to_json()
            reconstructed = PayableEntity.from_json(raw_json)
            self.assertIs(type(reconstructed), type(entity))
            self.assertEqual(reconstructed.to_dict(), entity.to_dict())
            self.assertEqual(reconstructed.calculate_monthly_pay(), entity.calculate_monthly_pay())

    def test_full_organization_json_round_trip(self) -> None:
        org = create_sample_organization()
        raw_json = org.to_json()
        restored = Organization.from_json(raw_json)

        self.assertEqual(restored.name, org.name)
        self.assertEqual(restored.total_headcount(), org.total_headcount())
        self.assertEqual(restored.total_monthly_payroll(), org.total_monthly_payroll())
        self.assertEqual(json.loads(restored.to_json()), json.loads(raw_json))

    def test_invalid_serialization_payloads_raise_serialization_error(self) -> None:
        with self.assertRaises(SerializationError):
            PayableEntity.from_json("{invalid json")
        with self.assertRaises(SerializationError):
            PayableEntity.from_dict({"role_type": "executive_unicorn"})
        with self.assertRaises(SerializationError):
            Manager.from_dict({"role_type": "contractor", "entity_id": "X1"})
        with self.assertRaises(SerializationError):
            Employee.from_dict(
                {
                    "role_type": "base_employee",
                    "entity_id": "E-9",
                    "full_name": "Missing Salary",
                    "title": "Dev",
                    "department": "Platform",
                }
            )
        with self.assertRaises(SerializationError):
            Organization.from_json("")


if __name__ == "__main__":
    unittest.main()
