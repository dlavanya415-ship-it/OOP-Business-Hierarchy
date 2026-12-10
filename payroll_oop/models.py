"""Concrete OOP entity hierarchy for organization compensation."""

from __future__ import annotations

from typing import Any

from .contracts import (
    PayableEntity,
    validate_finite_number,
    validate_non_empty_text,
    validate_non_negative_int,
)
from .exceptions import PayrollValidationError, SerializationError


class Employee(PayableEntity):
    """Base employee paid a fixed monthly base salary."""

    ROLE_KEY = "base_employee"
    MAX_MONTHLY_SALARY = 250_000.0

    def __init__(
        self,
        entity_id: str,
        full_name: str,
        title: str,
        department: str,
        base_monthly_salary: float,
    ) -> None:
        super().__init__(entity_id, full_name, title, department)
        self.__base_monthly_salary = validate_finite_number(
            base_monthly_salary,
            "base_monthly_salary",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_SALARY,
            allow_zero=False,
        )

    @property
    def role_type(self) -> str:
        return self.ROLE_KEY

    @property
    def base_monthly_salary(self) -> float:
        return self.__base_monthly_salary

    @base_monthly_salary.setter
    def base_monthly_salary(self, value: float) -> None:
        self.__base_monthly_salary = validate_finite_number(
            value,
            "base_monthly_salary",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_SALARY,
            allow_zero=False,
        )

    def apply_base_raise(self, percent: float) -> float:
        """Increase base monthly salary by a validated percentage (0 to 100)."""
        validated_pct = validate_finite_number(
            percent, "percent", min_value=0.0, max_value=100.0, allow_zero=False
        )
        updated = round(self.__base_monthly_salary * (1.0 + validated_pct / 100.0), 2)
        self.base_monthly_salary = updated
        return self.__base_monthly_salary

    def calculate_monthly_pay(self) -> float:
        return round(self.__base_monthly_salary, 2)

    def compensation_breakdown(self) -> dict[str, float]:
        return {"base_salary": self.__base_monthly_salary}

    def describe(self) -> str:
        return (
            f"{self.full_name} ({self.title}) — Base Employee in {self.department}: "
            f"${self.calculate_monthly_pay():,.2f}/mo"
        )

    def to_dict(self) -> dict[str, Any]:
        data = super().to_dict()
        data["base_monthly_salary"] = self.__base_monthly_salary
        return data

    @classmethod
    def _from_dict_impl(cls, payload: dict[str, Any]) -> Employee:
        try:
            return cls(
                entity_id=payload["entity_id"],
                full_name=payload["full_name"],
                title=payload["title"],
                department=payload["department"],
                base_monthly_salary=payload["base_monthly_salary"],
            )
        except KeyError as exc:
            raise SerializationError(f"Missing required field {exc.args[0]!r} for Employee.") from exc


class SalariedEmployee(Employee):
    """Salaried full-time employee receiving a monthly performance bonus."""

    ROLE_KEY = "salaried_employee"
    MAX_MONTHLY_BONUS = 100_000.0

    def __init__(
        self,
        entity_id: str,
        full_name: str,
        title: str,
        department: str,
        base_monthly_salary: float,
        monthly_bonus: float = 0.0,
        pto_days: int = 15,
    ) -> None:
        super().__init__(entity_id, full_name, title, department, base_monthly_salary)
        self.__monthly_bonus = validate_finite_number(
            monthly_bonus,
            "monthly_bonus",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_BONUS,
            allow_zero=True,
        )
        self.__pto_days = validate_non_negative_int(
            pto_days, "pto_days", min_value=0, max_value=60
        )

    @property
    def role_type(self) -> str:
        return self.ROLE_KEY

    @property
    def monthly_bonus(self) -> float:
        return self.__monthly_bonus

    @monthly_bonus.setter
    def monthly_bonus(self, value: float) -> None:
        self.__monthly_bonus = validate_finite_number(
            value,
            "monthly_bonus",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_BONUS,
            allow_zero=True,
        )

    @property
    def pto_days(self) -> int:
        return self.__pto_days

    @pto_days.setter
    def pto_days(self, value: int) -> None:
        self.__pto_days = validate_non_negative_int(
            value, "pto_days", min_value=0, max_value=60
        )

    def calculate_monthly_pay(self) -> float:
        return round(super().calculate_monthly_pay() + self.__monthly_bonus, 2)

    def compensation_breakdown(self) -> dict[str, float]:
        breakdown = super().compensation_breakdown()
        breakdown["monthly_bonus"] = self.__monthly_bonus
        return breakdown

    def describe(self) -> str:
        return (
            f"{self.full_name} ({self.title}) — Salaried Employee in {self.department}: "
            f"${self.calculate_monthly_pay():,.2f}/mo "
            f"(Base ${self.base_monthly_salary:,.2f} + Bonus ${self.__monthly_bonus:,.2f})"
        )

    def to_dict(self) -> dict[str, Any]:
        data = super().to_dict()
        data["monthly_bonus"] = self.__monthly_bonus
        data["pto_days"] = self.__pto_days
        return data

    @classmethod
    def _from_dict_impl(cls, payload: dict[str, Any]) -> SalariedEmployee:
        try:
            return cls(
                entity_id=payload["entity_id"],
                full_name=payload["full_name"],
                title=payload["title"],
                department=payload["department"],
                base_monthly_salary=payload["base_monthly_salary"],
                monthly_bonus=payload.get("monthly_bonus", 0.0),
                pto_days=payload.get("pto_days", 15),
            )
        except KeyError as exc:
            raise SerializationError(
                f"Missing required field {exc.args[0]!r} for SalariedEmployee."
            ) from exc


class Manager(SalariedEmployee):
    """Multi-level subclass adding leadership stipend and direct report oversight."""

    ROLE_KEY = "manager"
    MAX_LEADERSHIP_STIPEND = 75_000.0

    def __init__(
        self,
        entity_id: str,
        full_name: str,
        title: str,
        department: str,
        base_monthly_salary: float,
        monthly_bonus: float = 0.0,
        leadership_stipend: float = 0.0,
        direct_reports: int = 1,
        pto_days: int = 20,
    ) -> None:
        super().__init__(
            entity_id=entity_id,
            full_name=full_name,
            title=title,
            department=department,
            base_monthly_salary=base_monthly_salary,
            monthly_bonus=monthly_bonus,
            pto_days=pto_days,
        )
        self.__leadership_stipend = validate_finite_number(
            leadership_stipend,
            "leadership_stipend",
            min_value=0.0,
            max_value=self.MAX_LEADERSHIP_STIPEND,
            allow_zero=True,
        )
        self.__direct_reports = validate_non_negative_int(
            direct_reports, "direct_reports", min_value=0, max_value=250
        )

    @property
    def role_type(self) -> str:
        return self.ROLE_KEY

    @property
    def leadership_stipend(self) -> float:
        return self.__leadership_stipend

    @leadership_stipend.setter
    def leadership_stipend(self, value: float) -> None:
        self.__leadership_stipend = validate_finite_number(
            value,
            "leadership_stipend",
            min_value=0.0,
            max_value=self.MAX_LEADERSHIP_STIPEND,
            allow_zero=True,
        )

    @property
    def direct_reports(self) -> int:
        return self.__direct_reports

    @direct_reports.setter
    def direct_reports(self, value: int) -> None:
        self.__direct_reports = validate_non_negative_int(
            value, "direct_reports", min_value=0, max_value=250
        )

    def calculate_monthly_pay(self) -> float:
        return round(super().calculate_monthly_pay() + self.__leadership_stipend, 2)

    def compensation_breakdown(self) -> dict[str, float]:
        breakdown = super().compensation_breakdown()
        breakdown["leadership_stipend"] = self.__leadership_stipend
        return breakdown

    def describe(self) -> str:
        return (
            f"{self.full_name} ({self.title}) — Manager in {self.department} "
            f"({self.__direct_reports} reports): ${self.calculate_monthly_pay():,.2f}/mo "
            f"(Stipend ${self.__leadership_stipend:,.2f})"
        )

    def to_dict(self) -> dict[str, Any]:
        data = super().to_dict()
        data["leadership_stipend"] = self.__leadership_stipend
        data["direct_reports"] = self.__direct_reports
        return data

    @classmethod
    def _from_dict_impl(cls, payload: dict[str, Any]) -> Manager:
        try:
            return cls(
                entity_id=payload["entity_id"],
                full_name=payload["full_name"],
                title=payload["title"],
                department=payload["department"],
                base_monthly_salary=payload["base_monthly_salary"],
                monthly_bonus=payload.get("monthly_bonus", 0.0),
                leadership_stipend=payload.get("leadership_stipend", 0.0),
                direct_reports=payload.get("direct_reports", 1),
                pto_days=payload.get("pto_days", 20),
            )
        except KeyError as exc:
            raise SerializationError(f"Missing required field {exc.args[0]!r} for Manager.") from exc


class IndependentContractor(PayableEntity):
    """External contractor compensated via validated hourly billing."""

    ROLE_KEY = "contractor"
    MAX_HOURLY_RATE = 2_500.0
    MAX_MONTHLY_HOURS = 744.0  # 31 days * 24 hours

    def __init__(
        self,
        entity_id: str,
        full_name: str,
        title: str,
        department: str,
        hourly_rate: float,
        hours_worked: float,
        agency_name: str = "Independent",
    ) -> None:
        super().__init__(entity_id, full_name, title, department)
        self.__hourly_rate = validate_finite_number(
            hourly_rate,
            "hourly_rate",
            min_value=0.0,
            max_value=self.MAX_HOURLY_RATE,
            allow_zero=False,
        )
        self.__hours_worked = validate_finite_number(
            hours_worked,
            "hours_worked",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_HOURS,
            allow_zero=True,
        )
        self.__agency_name = validate_non_empty_text(agency_name, "agency_name", min_length=2)

    @property
    def role_type(self) -> str:
        return self.ROLE_KEY

    @property
    def hourly_rate(self) -> float:
        return self.__hourly_rate

    @hourly_rate.setter
    def hourly_rate(self, value: float) -> None:
        self.__hourly_rate = validate_finite_number(
            value,
            "hourly_rate",
            min_value=0.0,
            max_value=self.MAX_HOURLY_RATE,
            allow_zero=False,
        )

    @property
    def hours_worked(self) -> float:
        return self.__hours_worked

    @hours_worked.setter
    def hours_worked(self, value: float) -> None:
        self.__hours_worked = validate_finite_number(
            value,
            "hours_worked",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_HOURS,
            allow_zero=True,
        )

    @property
    def agency_name(self) -> str:
        return self.__agency_name

    @agency_name.setter
    def agency_name(self, value: str) -> None:
        self.__agency_name = validate_non_empty_text(value, "agency_name", min_length=2)

    def log_additional_hours(self, extra_hours: float) -> float:
        """Add validated billable hours without exceeding monthly calendar limits."""
        added = validate_finite_number(
            extra_hours,
            "extra_hours",
            min_value=0.0,
            max_value=self.MAX_MONTHLY_HOURS,
            allow_zero=False,
        )
        new_total = round(self.__hours_worked + added, 2)
        if new_total > self.MAX_MONTHLY_HOURS:
            raise PayrollValidationError(
                f"Total monthly hours ({new_total}) cannot exceed {self.MAX_MONTHLY_HOURS}."
            )
        self.__hours_worked = new_total
        return self.__hours_worked

    def calculate_monthly_pay(self) -> float:
        return round(self.__hourly_rate * self.__hours_worked, 2)

    def compensation_breakdown(self) -> dict[str, float]:
        return {
            "hourly_billing": self.calculate_monthly_pay(),
            "hourly_rate": self.__hourly_rate,
            "hours_worked": self.__hours_worked,
        }

    def describe(self) -> str:
        return (
            f"{self.full_name} ({self.title}) — Contractor [{self.__agency_name}] in "
            f"{self.department}: ${self.calculate_monthly_pay():,.2f}/mo "
            f"({self.__hours_worked:g} hrs @ ${self.__hourly_rate:,.2f}/hr)"
        )

    def to_dict(self) -> dict[str, Any]:
        data = super().to_dict()
        data["hourly_rate"] = self.__hourly_rate
        data["hours_worked"] = self.__hours_worked
        data["agency_name"] = self.__agency_name
        return data

    @classmethod
    def _from_dict_impl(cls, payload: dict[str, Any]) -> IndependentContractor:
        try:
            return cls(
                entity_id=payload["entity_id"],
                full_name=payload["full_name"],
                title=payload["title"],
                department=payload["department"],
                hourly_rate=payload["hourly_rate"],
                hours_worked=payload["hours_worked"],
                agency_name=payload.get("agency_name", "Independent"),
            )
        except KeyError as exc:
            raise SerializationError(
                f"Missing required field {exc.args[0]!r} for IndependentContractor."
            ) from exc
