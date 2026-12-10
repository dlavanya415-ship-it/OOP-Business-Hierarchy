"""Domain-specific exceptions for the organization payroll OOP model."""


class PayrollError(Exception):
    """Base exception for all payroll domain errors."""


class PayrollValidationError(PayrollError, ValueError):
    """Raised when an entity or department receives invalid input values."""


class SerializationError(PayrollError, ValueError):
    """Raised when JSON or dictionary serialization/deserialization fails."""


class DuplicateEntityError(PayrollError, ValueError):
    """Raised when attempting to register a duplicate entity or department."""


class EntityNotFoundError(PayrollError, LookupError):
    """Raised when an entity or department lookup fails."""
