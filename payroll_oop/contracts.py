"""Abstract base contracts and validation helpers for payable organization entities."""

from __future__ import annotations

from abc import ABC, abstractmethod
import json
import math
from typing import Any, ClassVar

from .exceptions import PayrollValidationError, SerializationError


def validate_non_empty_text(value: Any, field_name: str, min_length: int = 1) -> str:
    """Validate that a value is a non-empty string after trimming whitespace."""
    if not isinstance(value, str):
        raise PayrollValidationError(f"{field_name} must be a string.")
    cleaned = value.strip()
    if len(cleaned) < min_length:
        raise PayrollValidationError(
            f"{field_name} must be at least {min_length} non-whitespace character(s)."
        )
    return cleaned


def validate_finite_number(
    value: Any,
    field_name: str,
    *,
    min_value: float = 0.0,
    max_value: float | None = None,
    allow_zero: bool = True,
) -> float:
    """Validate finite numeric values while explicitly rejecting booleans, NaN, and Inf."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise PayrollValidationError(f"{field_name} must be a valid number.")
    numeric = float(value)
    if not math.isfinite(numeric):
        raise PayrollValidationError(f"{field_name} must be finite.")
    if allow_zero:
        if numeric < min_value:
            raise PayrollValidationError(
                f"{field_name} must be greater than or equal to {min_value}."
            )
    else:
        if numeric <= min_value:
            raise PayrollValidationError(f"{field_name} must be greater than {min_value}.")
    if max_value is not None and numeric > max_value:
        raise PayrollValidationError(f"{field_name} must not exceed {max_value}.")
    return round(numeric, 2)


def validate_non_negative_int(
    value: Any, field_name: str, *, min_value: int = 0, max_value: int | None = None
) -> int:
    """Validate integer fields while rejecting booleans and floats."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise PayrollValidationError(f"{field_name} must be an integer.")
    if value < min_value:
        raise PayrollValidationError(
            f"{field_name} must be greater than or equal to {min_value}."
        )
    if max_value is not None and value > max_value:
        raise PayrollValidationError(f"{field_name} must not exceed {max_value}.")
    return value


class PayableEntity(ABC):
    """Abstract base class defining the shared contract for all compensable members.

    All concrete subclasses must implement monthly pay calculation, structured
    compensation breakdown, polymorphic summary description, and dictionary
    serialization/deserialization.
    """

    ROLE_REGISTRY: ClassVar[dict[str, type[PayableEntity]]] = {}

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)
        role_key = getattr(cls, "ROLE_KEY", None)
        if isinstance(role_key, str) and role_key:
            PayableEntity.ROLE_REGISTRY[role_key] = cls

    def __init__(self, entity_id: str, full_name: str, title: str, department: str) -> None:
        self._entity_id = validate_non_empty_text(entity_id, "entity_id", min_length=2)
        self._full_name = validate_non_empty_text(full_name, "full_name", min_length=2)
        self._title = validate_non_empty_text(title, "title", min_length=2)
        self._department = validate_non_empty_text(department, "department", min_length=2)

    @property
    def entity_id(self) -> str:
        return self._entity_id

    @property
    def full_name(self) -> str:
        return self._full_name

    @full_name.setter
    def full_name(self, value: str) -> None:
        self._full_name = validate_non_empty_text(value, "full_name", min_length=2)

    @property
    def title(self) -> str:
        return self._title

    @title.setter
    def title(self, value: str) -> None:
        self._title = validate_non_empty_text(value, "title", min_length=2)

    @property
    def department(self) -> str:
        return self._department

    @department.setter
    def department(self, value: str) -> None:
        self._department = validate_non_empty_text(value, "department", min_length=2)

    @property
    @abstractmethod
    def role_type(self) -> str:
        """Canonical role identifier for this entity class."""

    @abstractmethod
    def calculate_monthly_pay(self) -> float:
        """Return total monthly compensation in USD."""

    @abstractmethod
    def compensation_breakdown(self) -> dict[str, float]:
        """Return itemized monthly compensation components."""

    @abstractmethod
    def describe(self) -> str:
        """Return a human-readable summary of role and compensation."""

    def to_dict(self) -> dict[str, Any]:
        """Serialize the entity into a JSON-compatible dictionary."""
        return {
            "entity_id": self._entity_id,
            "full_name": self._full_name,
            "title": self._title,
            "department": self._department,
            "role_type": self.role_type,
            "monthly_pay": self.calculate_monthly_pay(),
            "breakdown": self.compensation_breakdown(),
        }

    def to_json(self, indent: int | None = 2) -> str:
        """Serialize the entity into a formatted JSON string."""
        return json.dumps(self.to_dict(), indent=indent)

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> PayableEntity:
        """Polymorphically reconstruct a concrete PayableEntity from a dictionary."""
        if not isinstance(payload, dict):
            raise SerializationError("Entity payload must be a dictionary.")

        if cls is PayableEntity:
            role_type = payload.get("role_type")
            if not isinstance(role_type, str) or role_type not in cls.ROLE_REGISTRY:
                supported = ", ".join(sorted(cls.ROLE_REGISTRY))
                raise SerializationError(
                    f"Unsupported or missing role_type '{role_type}'. Expected one of: {supported}."
                )
            target_cls = cls.ROLE_REGISTRY[role_type]
            return target_cls._from_dict_impl(payload)

        expected_role = getattr(cls, "ROLE_KEY", None)
        provided_role = payload.get("role_type")
        if provided_role is not None and provided_role != expected_role:
            raise SerializationError(
                f"Role mismatch: expected '{expected_role}', got '{provided_role}'."
            )
        return cls._from_dict_impl(payload)

    @classmethod
    def from_json(cls, raw_json: str) -> PayableEntity:
        """Deserialize a PayableEntity instance from a JSON string."""
        if not isinstance(raw_json, str) or not raw_json.strip():
            raise SerializationError("JSON input must be a non-empty string.")
        try:
            parsed = json.loads(raw_json)
        except json.JSONDecodeError as exc:
            raise SerializationError(f"Invalid entity JSON: {exc.msg}") from exc
        return cls.from_dict(parsed)

    @classmethod
    @abstractmethod
    def _from_dict_impl(cls, payload: dict[str, Any]) -> PayableEntity:
        """Subclass-specific deserialization implementation."""

    def __repr__(self) -> str:
        return (
            f"{self.__class__.__name__}(entity_id={self._entity_id!r}, "
            f"full_name={self._full_name!r}, monthly_pay={self.calculate_monthly_pay():.2f})"
        )
