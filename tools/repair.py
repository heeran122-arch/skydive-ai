"""Apply a proposed unified diff in a temporary copy, test it, then copy it back.

This is an automated repair runner: a developer supplies the patch. It never
generates its own patch, executes code on the host, or commits/pushes.
"""
from __future__ import annotations
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path, PurePosixPath

from tools.sandbox import run_sandbox

FORBIDDEN_PREFIXES = (".github/", ".git/", "src-tauri/capabilities/", "tools/sandbox.py", "tools/repair.py")
FORBIDDEN_NAMES = {".env", ".env.local", ".env.production", "id_rsa", "id_ed25519"}


def _header_path(line: str, prefix: str) -> str:
    value = line[len(prefix):].split("\t", 1)[0].strip()
    if value.startswith('"') or value.endswith('"'):
        raise ValueError("Quoted patch paths are not supported by the safe repair runner.")
    return value


def changed_paths(patch: str) -> list[str]:
    """Return added/modified paths from git diff sections; reject deletes and renames."""
    sections = patch.splitlines()
    starts = [i for i, line in enumerate(sections) if line.startswith("diff --git ")]
    if not starts:
        raise ValueError("Patch must use git diff format with explicit file sections.")

    paths: list[str] = []
    for section_index, start in enumerate(starts):
        stop = starts[section_index + 1] if section_index + 1 < len(starts) else len(sections)
        section = sections[start + 1:stop]
        header_index = next((i for i, line in enumerate(section) if line.startswith("--- ")), None)
        if header_index is None or header_index + 1 >= len(section) or not section[header_index + 1].startswith("+++ "):
            raise ValueError("Patch has an incomplete or unsupported file header.")
        old_path = _header_path(section[header_index], "--- ")
        new_path = _header_path(section[header_index + 1], "+++ ")
        if new_path == "/dev/null":
            raise ValueError("Automatic repair does not apply file deletions.")
        if old_path != "/dev/null" and old_path.removeprefix("a/") != new_path.removeprefix("b/"):
            raise ValueError("Automatic repair does not apply file renames.")
        if not new_path.startswith("b/"):
            raise ValueError("Patch destination must use a b/ repository-relative path.")
        paths.append(new_path[2:])

    if not paths:
        raise ValueError("Patch contains no supported file additions or modifications.")
    if len(paths) != len(set(paths)):
        raise ValueError("Patch contains duplicate destination paths.")
    return paths

def validate_patch_paths(paths: list[str]) -> None:
    if not paths:
        raise ValueError("Patch contains no file changes.")
    for name in paths:
        if "\\" in name or "\x00" in name:
            raise ValueError(f"Unsafe patch path: {name}")
        path = PurePosixPath(name)
        if path.is_absolute() or not path.parts or any(part in ("", ".", "..") for part in path.parts):
            raise ValueError(f"Unsafe patch path: {name}")
        if any(part in FORBIDDEN_NAMES or part.startswith(".env.") for part in path.parts):
            raise ValueError(f"Protected path cannot be auto-modified: {name}")
        if name.startswith(FORBIDDEN_PREFIXES):
            raise ValueError(f"Protected path cannot be auto-modified: {name}")


def _ignore_repair_files(_directory: str, names: list[str]) -> set[str]:
    """Keep credentials and bulky local state out of the untrusted test workspace."""
    exact = {
        ".git", ".venv", "__pycache__", ".pytest_cache", "node_modules",
        "checkpoints", ".ssh", ".aws", ".azure", ".gnupg", ".npmrc",
        ".pypirc", "id_rsa", "id_ed25519", "credentials", "credentials.json",
    }
    return {
        name for name in names
        if name in exact or name == ".env" or name.startswith(".env.")
        or name.endswith((".pem", ".key"))
    }


def reject_symlink_components(root: Path, relative: str) -> None:
    current = root
    for part in PurePosixPath(relative).parts:
        current = current / part
        if current.is_symlink():
            raise ValueError(f"Refusing to modify a path containing a symbolic link: {relative}")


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
    for name in paths:
        reject_symlink_components(root, name)

    with tempfile.TemporaryDirectory(prefix="skydive-repair-") as temp:
        temp_root = Path(temp)
        work = temp_root / "workspace"
        shutil.copytree(root, work, symlinks=True, ignore=_ignore_repair_files)
        work.chmod(0o777)
        for entry in work.rglob("*"):
            if not entry.is_symlink():
                entry.chmod(0o777 if entry.is_dir() else 0o666)
        for name in paths:
            reject_symlink_components(work, name)

        patch_in_work = temp_root / "repair.patch"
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

        for name in paths:
            reject_symlink_components(work, name)
            reject_symlink_components(root, name)
            source = work / name
            destination = root / name
            if not source.exists() or not source.is_file():
                raise SystemExit(f"Refusing missing or non-file repair output: {name}")
            resolved_source = source.resolve()
            resolved_destination = destination.resolve(strict=False)
            if not resolved_source.is_relative_to(work) or not resolved_destination.is_relative_to(root):
                raise SystemExit(f"Refusing path outside the project root: {name}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, destination)
        print(json.dumps({"accepted": True, "changed_paths": paths, "reports": reports}, indent=2))


if __name__ == "__main__":
    main()
