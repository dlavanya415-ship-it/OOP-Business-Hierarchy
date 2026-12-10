"""Organization & Department Compensation OOP Package."""

from .contracts import PayableEntity
from .exceptions import (
    DuplicateEntityError,
    EntityNotFoundError,
    PayrollError,
    PayrollValidationError,
    SerializationError,
)
from .models import Employee, IndependentContractor, Manager, SalariedEmployee
from .organization import Department, Organization
from .sample_data import create_sample_organization

__all__ = [
    "Department",
    "DuplicateEntityError",
    "Employee",
    "EntityNotFoundError",
    "IndependentContractor",
    "Manager",
    "Organization",
    "PayableEntity",
    "PayrollError",
    "PayrollValidationError",
    "SalariedEmployee",
    "SerializationError",
    "create_sample_organization",
]
