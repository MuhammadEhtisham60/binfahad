#!/usr/bin/env python
import os
import subprocess
import sys
from pathlib import Path


def main():
    # If invoked with global Python while backend/.venv exists, automatically delegate to the venv Python
    # so `python manage.py runserver` works even without manually activating .venv.
    base_dir = Path(__file__).resolve().parent
    venv_python = base_dir / ".venv" / ("Scripts" if os.name == "nt" else "bin") / ("python.exe" if os.name == "nt" else "python")
    if venv_python.exists() and Path(sys.executable).resolve() != venv_python.resolve() and not os.environ.get("FA_VENV_REEXEC"):
        env = os.environ.copy()
        env["FA_VENV_REEXEC"] = "1"
        sys.exit(subprocess.call([str(venv_python), *sys.argv], env=env))

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
