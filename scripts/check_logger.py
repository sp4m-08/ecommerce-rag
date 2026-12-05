from pathlib import Path

logger = Path("LOGGER.md")
if not logger.exists():
    raise SystemExit("LOGGER.md is required")
text = logger.read_text(encoding="utf-8")
if text.count("## [LOG-") == 0:
    raise SystemExit("LOGGER.md needs at least one log entry")
if not text.endswith("\n"):
    raise SystemExit("LOGGER.md must end with a newline")

