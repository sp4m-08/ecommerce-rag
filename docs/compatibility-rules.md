# Compatibility rules

The engine in `packages/py/compat` is deterministic and does not import Flask, SQLAlchemy, or an LLM.

- `logic_level_mismatch`: 5V-only modules on 3.3V boards are errors; 3.3V modules on 5V boards are warnings.
- `voltage_mismatch`: the board rail must fall inside the module's verified operating range.
- `interface_unavailable`: every required module interface must exist on the board.
- `i2c_address_conflict`: duplicate addresses on one bus are warnings with a multiplexer/address fix.
- `current_budget`: module maximum current must stay within the configured board budget.
- `i2c_pullups`: modules that require pull-ups produce an informational reminder.

