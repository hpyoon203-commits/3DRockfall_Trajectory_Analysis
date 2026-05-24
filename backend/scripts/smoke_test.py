from __future__ import annotations

import json
import sys
from pathlib import Path

# Run from backend/scripts or backend root.
SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))

import serve_ui


def main() -> None:
    result = serve_ui.health_payload(port=None)
    assert result["ok"] is True
    assert "numpy" in result["packages"]
    project = serve_ui.init_project_structure("Smoke_Test_Project")
    assert project["ok"] is True
    print(json.dumps({"health": result, "project": project}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
