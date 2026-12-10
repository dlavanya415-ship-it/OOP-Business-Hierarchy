"""Department and Organization aggregates operating polymorphically over PayableEntity."""

from __future__ import annotations

import json
from typing import Any, Iterable

from .contracts import PayableEntity, validate_non_empty_text
from .exceptions import (
    DuplicateEntityError,
    EntityNotFoundError,
    PayrollValidationError,
    SerializationError,
)


class Department:
    """Encapsulated department ledger aggregating payable members polymorphically."""

    def __init__(
        self,
        name: str,
        cost_center: str,
        members: Iterable[PayableEntity] | None = None,
    ) -> None:
        self._name = validate_non_empty_text(name, "department_name", min_length=2)
        self._cost_center = validate_non_empty_text(cost_center, "cost_center", min_length=2)
        self.__members: dict[str, PayableEntity] = {}
        if members is not None:
            for member in members:
                self.add_member(member)

    @property
    def name(self) -> str:
        return self._name

    @property
    def cost_center(self) -> str:
        return self._cost_center

    @property
    def members(self) -> tuple[PayableEntity, ...]:
        """Return an immutable snapshot of department members."""
        return tuple(self.__members.values())

    def add_member(self, entity: PayableEntity) -> None:
        if not isinstance(entity, PayableEntity):
            raise PayrollValidationError("Member must implement PayableEntity.")
        if entity.entity_id in self.__members:
            raise DuplicateEntityError(
                f"Entity ID '{entity.entity_id}' already exists in {self._name}."
            )
        if entity.department != self._name:
            entity.department = self._name
        self.__members[entity.entity_id] = entity

    def remove_member(self, entity_id: str) -> PayableEntity:
        if entity_id not in self.__members:
            raise EntityNotFoundError(
                f"Entity ID '{entity_id}' was not found in {self._name}."
            )
        return self.__members.pop(entity_id)

    def get_member(self, entity_id: str) -> PayableEntity:
        if entity_id not in self.__members:
            raise EntityNotFoundError(
                f"Entity ID '{entity_id}' was not found in {self._name}."
            )
        return self.__members[entity_id]

    def headcount(self) -> int:
        return len(self.__members)

    def total_monthly_payroll(self) -> float:
        return round(sum(member.calculate_monthly_pay() for member in self.__members.values()), 2)

    def average_monthly_compensation(self) -> float:
        if not self.__members:
            return 0.0
        return round(self.total_monthly_payroll() / len(self.__members), 2)

    def filter_by_role(self, role_type: str) -> tuple[PayableEntity, ...]:
        cleaned = validate_non_empty_text(role_type, "role_type")
        return tuple(
            member for member in self.__members.values() if member.role_type == cleaned
        )

    def role_breakdown(self) -> dict[str, dict[str, float | int]]:
        summary: dict[str, dict[str, float | int]] = {}
        for member in self.__members.values():
            bucket = summary.setdefault(member.role_type, {"count": 0, "monthly_total": 0.0})
            bucket["count"] = int(bucket["count"]) + 1
            bucket["monthly_total"] = round(
                float(bucket["monthly_total"]) + member.calculate_monthly_pay(), 2
            )
        return summary

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self._name,
            "cost_center": self._cost_center,
            "headcount": self.headcount(),
            "total_monthly_payroll": self.total_monthly_payroll(),
            "role_breakdown": self.role_breakdown(),
            "members": [member.to_dict() for member in self.__members.values()],
        }

    def to_json(self, indent: int | None = 2) -> str:
        return json.dumps(self.to_dict(), indent=indent)

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> Department:
        if not isinstance(payload, dict):
            raise SerializationError("Department payload must be a dictionary.")
        try:
            name = payload["name"]
            cost_center = payload["cost_center"]
        except KeyError as exc:
            raise SerializationError(
                f"Missing required field {exc.args[0]!r} for Department."
            ) from exc

        raw_members = payload.get("members", [])
        if not isinstance(raw_members, list):
            raise SerializationError("Department 'members' must be a list.")

        members = [PayableEntity.from_dict(item) for item in raw_members]
        return cls(name=name, cost_center=cost_center, members=members)

    @classmethod
    def from_json(cls, raw_json: str) -> Department:
        if not isinstance(raw_json, str) or not raw_json.strip():
            raise SerializationError("JSON input must be a non-empty string.")
        try:
            parsed = json.loads(raw_json)
        except json.JSONDecodeError as exc:
            raise SerializationError(f"Invalid department JSON: {exc.msg}") from exc
        return cls.from_dict(parsed)


class Organization:
    """Top-level organization aggregate coordinating multiple departments."""

    def __init__(
        self,
        name: str,
        departments: Iterable[Department] | None = None,
    ) -> None:
        self._name = validate_non_empty_text(name, "organization_name", min_length=2)
        self.__departments: dict[str, Department] = {}
        if departments is not None:
            for dept in departments:
                self.add_department(dept)

    @property
    def name(self) -> str:
        return self._name

    @property
    def departments(self) -> tuple[Department, ...]:
        return tuple(self.__departments.values())

    def add_department(self, department: Department) -> None:
        if not isinstance(department, Department):
            raise PayrollValidationError("Department must be a Department instance.")
        if department.name in self.__departments:
            raise DuplicateEntityError(f"Department '{department.name}' already exists.")
        self.__departments[department.name] = department

    def get_department(self, name: str) -> Department:
        if name not in self.__departments:
            raise EntityNotFoundError(f"Department '{name}' was not found.")
        return self.__departments[name]

    def all_members(self) -> tuple[PayableEntity, ...]:
        members: list[PayableEntity] = []
        for dept in self.__departments.values():
            members.extend(dept.members)
        return tuple(members)

    def total_headcount(self) -> int:
        return sum(dept.headcount() for dept in self.__departments.values())

    def total_monthly_payroll(self) -> float:
        return round(sum(dept.total_monthly_payroll() for dept in self.__departments.values()), 2)

    def role_breakdown(self) -> dict[str, dict[str, float | int]]:
        summary: dict[str, dict[str, float | int]] = {}
        for member in self.all_members():
            bucket = summary.setdefault(member.role_type, {"count": 0, "monthly_total": 0.0})
            bucket["count"] = int(bucket["count"]) + 1
            bucket["monthly_total"] = round(
                float(bucket["monthly_total"]) + member.calculate_monthly_pay(), 2
            )
        return summary

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self._name,
            "total_headcount": self.total_headcount(),
            "total_monthly_payroll": self.total_monthly_payroll(),
            "role_breakdown": self.role_breakdown(),
            "departments": [dept.to_dict() for dept in self.__departments.values()],
        }

    def to_json(self, indent: int | None = 2) -> str:
        return json.dumps(self.to_dict(), indent=indent)

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> Organization:
        if not isinstance(payload, dict):
            raise SerializationError("Organization payload must be a dictionary.")
        if "name" not in payload:
            raise SerializationError("Missing required field 'name' for Organization.")

        raw_departments = payload.get("departments", [])
        if not isinstance(raw_departments, list):
            raise SerializationError("Organization 'departments' must be a list.")

        departments = [Department.from_dict(dept) for dept in raw_departments]
        return cls(name=payload["name"], departments=departments)

    @classmethod
    def from_json(cls, raw_json: str) -> Organization:
        if not isinstance(raw_json, str) or not raw_json.strip():
            raise SerializationError("JSON input must be a non-empty string.")
        try:
            parsed = json.loads(raw_json)
        except json.JSONDecodeError as exc:
            raise SerializationError(f"Invalid organization JSON: {exc.msg}") from exc
        return cls.from_dict(parsed)
