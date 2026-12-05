from dataclasses import dataclass, field
from typing import Literal

Severity = Literal["error", "warning", "info"]


@dataclass(frozen=True)
class Board:
    id: str
    logic_level: float
    supply_voltage: float
    interfaces: frozenset[str]
    i2c_addresses: frozenset[int] = frozenset()
    current_budget_ma: float = 0


@dataclass(frozen=True)
class Module:
    id: str
    logic_level: Literal["3.3V", "5V", "both"]
    voltage_min: float
    voltage_max: float
    interfaces: frozenset[str]
    i2c_address: int | None = None
    current_max_ma: float = 0
    needs_level_shifter_hint: bool = False
    needs_pullups: bool = False


@dataclass(frozen=True)
class CompatibilityIssue:
    severity: Severity
    rule_id: str
    message: str
    affected_items: tuple[str, ...]
    suggested_fix: str | None = None


@dataclass(frozen=True)
class CompatibilityReport:
    issues: tuple[CompatibilityIssue, ...] = field(default_factory=tuple)

    @property
    def ok(self) -> bool:
        return not any(issue.severity == "error" for issue in self.issues)


def check_compatibility(board: Board, modules: list[Module]) -> CompatibilityReport:
    issues: list[CompatibilityIssue] = []
    used_addresses: dict[int, str] = {}
    total_current = 0.0

    for module in modules:
        total_current += module.current_max_ma
        if module.logic_level == "5V" and board.logic_level < 5:
            issues.append(
                CompatibilityIssue(
                    "error",
                    "logic_level_mismatch",
                    f"{module.id} uses 5V logic but {board.id} is {board.logic_level:g}V-only.",
                    (board.id, module.id),
                    "Add a bidirectional level shifter.",
                )
            )
        if module.logic_level == "3.3V" and board.logic_level > 3.3:
            issues.append(
                CompatibilityIssue(
                    "warning",
                    "logic_level_mismatch",
                    f"{module.id} uses 3.3V logic on a {board.logic_level:g}V board.",
                    (board.id, module.id),
                    "Confirm input thresholds or add a level shifter.",
                )
            )
        if not (module.voltage_min <= board.supply_voltage <= module.voltage_max):
            issues.append(
                CompatibilityIssue(
                    "error",
                    "voltage_mismatch",
                    f"{module.id} accepts {module.voltage_min:g}-{module.voltage_max:g}V, "
                    f"not the {board.supply_voltage:g}V rail.",
                    (board.id, module.id),
                    "Add a regulator with a verified output range.",
                )
            )
        missing = module.interfaces - board.interfaces
        if missing:
            issues.append(
                CompatibilityIssue(
                    "error",
                    "interface_unavailable",
                    f"{module.id} needs {', '.join(sorted(missing))}, unavailable on {board.id}.",
                    (board.id, module.id),
                    "Choose another board or module.",
                )
            )
        if module.i2c_address is not None:
            previous = used_addresses.get(module.i2c_address)
            if previous:
                issues.append(
                    CompatibilityIssue(
                        "warning",
                        "i2c_address_conflict",
                        f"{previous} and {module.id} share I2C address 0x{module.i2c_address:02X}.",
                        (previous, module.id),
                        "Change one address or add an I2C multiplexer.",
                    )
                )
            used_addresses[module.i2c_address] = module.id
        if module.needs_pullups and "I2C" in module.interfaces:
            issues.append(
                CompatibilityIssue(
                    "info",
                    "i2c_pullups",
                    f"{module.id} needs verified I2C pull-ups.",
                    (module.id,),
                    "Add pull-ups if the breakout does not provide them.",
                )
            )

    if board.current_budget_ma and total_current > board.current_budget_ma:
        issues.append(
            CompatibilityIssue(
                "error",
                "current_budget",
                f"The modules need {total_current:g}mA, above the "
                f"{board.current_budget_ma:g}mA board budget.",
                (board.id, *(module.id for module in modules)),
                "Use a separately rated regulator or reduce the load.",
            )
        )
    return CompatibilityReport(tuple(issues))
