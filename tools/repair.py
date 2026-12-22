"""Apply a proposed unified diff in a temporary copy, test it, then copy it back.

This is an automated repair *runner*: a model or developer supplies the patch.
It never generates its own patch, executes code on the host, or commits/pushes.
"""
from __future__ import annotations
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from tools.sandbox import run_sandbox

FORBIDDEN_PREFIXES = (
    ".github/", ".git/", "src-tauri/capabilities/",
    "tools/sandbox.py", "tools/repair.py",
)
FORBIDDEN_NAMES = {".env", ".env.local", "id_rsa", "id_ed25519"}


def changed_paths(patch: str) -> list[str]:
    paths = []
    for line in patch.splitlines():
        if line.startswith("+++ b/"):
            path = line[6:].strip()
            if path != "/dev/null":
                paths.append(path)
    return paths


def validate_patch_paths(paths: list[str]) -> None:
    if not paths:
        raise ValueError("Patch contains no file changes.")
    for name in paths:
        path = Path(name)
        if path.is_absolute() or ".." in path.parts:
            raise ValueError(f"Unsafe patch path: {name}")
        if name in FORBIDDEN_NAMES or any(name.startswith(prefix) or name == prefix for prefix in FORBIDDEN_PREFIXES):
            raise ValueError(f"Protected path cannot be auto-modified: {name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Test and apply a proposed Skydive code repair.")
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--patch", type=Path, required=True, help="Unified diff produced for review.")
    parser.add_argument("--timeout", type=int, default=240)
    args = parser.parse_args()
    root = args.root.resolve()
    patch_file = args.patch.resolve()
    patch = patch_file.read_text(encoding="utf-8")
    paths = changed_paths(patch)
    validate_patch_paths(paths)

    with tempfile.TemporaryDirectory(prefix="skydive-repair-") as temp:
        Path(temp).chmod(0o755)
        work = Path(temp) / "workspace"
        shutil.copytree(root, work, ignore=shutil.ignore_patterns(".git", ".venv", "__pycache__", ".pytest_cache", "node_modules", "checkpoints"))
        work.chmod(0o777)
        for entry in work.rglob("*"):
            if not entry.is_symlink():
                entry.chmod(0o777 if entry.is_dir() else 0o666)
        patch_in_work = Path(temp) / "repair.patch"
        patch_in_work.write_text(patch, encoding="utf-8")
        check = subprocess.run(["git", "apply", "--check", str(patch_in_work)], cwd=work, capture_output=True, text=True)
        if check.returncode:
            raise SystemExit("Patch does not apply cleanly:\n" + check.stderr)
        applied = subprocess.run(["git", "apply", str(patch_in_work)], cwd=work, capture_output=True, text=True)
        if applied.returncode:
            raise SystemExit("Patch application failed:\n" + applied.stderr)

        commands = [
            ["python", "-m", "compileall", "-q", "model", "tests", "tools"],
            ["python", "-m", "pytest", "-q"],
        ]
        reports = []
        for command in commands:
            report = run_sandbox(work, command, args.timeout)
            reports.append({"command": command, **report})
            if not report["ok"]:
                print(json.dumps({"accepted": False, "reports": reports}, indent=2))
                raise SystemExit(2)

        # Copy only patch-touched files back after all checks pass.
        for name in paths:
            source = (work / name).resolve()
            destination = (root / name).resolve()
            if root not in destination.parents or source.is_symlink() or destination.is_symlink():
                raise SystemExit(f"Refusing unsafe or linked path: {name}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            if source.exists():
                shutil.copy2(source, destination)
            elif destination.exists():
                destination.unlink()
        print(json.dumps({"accepted": True, "changed_paths": paths, "reports": reports}, indent=2))


if __name__ == "__main__":
    main()
