from flask import Blueprint, jsonify, request
from pydantic import BaseModel, Field, ValidationError

from packages.py.compat import Board, Module, check_compatibility

compatibility = Blueprint("compatibility", __name__)


class BoardInput(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    logic_level: float = Field(gt=0, le=12)
    supply_voltage: float = Field(gt=0, le=24)
    interfaces: set[str] = set()
    current_budget_ma: float = Field(default=0, ge=0)


class ModuleInput(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    logic_level: str
    voltage_min: float = Field(gt=0, le=24)
    voltage_max: float = Field(gt=0, le=24)
    interfaces: set[str] = set()
    i2c_address: int | None = Field(default=None, ge=0, le=127)
    current_max_ma: float = Field(default=0, ge=0)
    needs_pullups: bool = False


class CompatibilityInput(BaseModel):
    board: BoardInput
    modules: list[ModuleInput] = Field(max_length=100)


@compatibility.post("/api/v1/compatibility/check")
def check():
    try:
        payload = CompatibilityInput.model_validate(request.get_json(silent=True))
    except ValidationError as error:
        return jsonify(
            {
                "error": {
                    "code": "validation_error",
                    "message": "Invalid compatibility input.",
                    "details": error.errors(),
                }
            }
        ), 422

    board = Board(
        payload.board.id,
        payload.board.logic_level,
        payload.board.supply_voltage,
        frozenset(payload.board.interfaces),
        current_budget_ma=payload.board.current_budget_ma,
    )
    modules = [
        Module(
            item.id,
            item.logic_level,
            item.voltage_min,
            item.voltage_max,
            frozenset(item.interfaces),
            item.i2c_address,
            item.current_max_ma,
            needs_pullups=item.needs_pullups,
        )
        for item in payload.modules
    ]
    report = check_compatibility(board, modules)
    return jsonify({"ok": report.ok, "issues": [issue.__dict__ for issue in report.issues]})
