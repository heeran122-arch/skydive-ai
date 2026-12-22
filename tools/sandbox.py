"""Run project checks inside a locked-down, network-isolated Docker container."""
from __future__ import annotations
import argparse
import shutil
import subprocess
from pathlib import Path

IMAGE = "skydive-ai-sandbox:local"


def docker_available() -> bool:
    return shutil.which("docker") is not None


def run_sandbox(workspace: Path, command: list[str], timeout: int = 180) -> dict[str, object]:
    """Execute a command only in Docker; never fall back to host execution."""
    if not docker_available():
        return {"ok": False, "status": "blocked", "reason": "Docker is not installed or not on PATH."}
    probe = subprocess.run(
        ["docker", "image", "inspect", IMAGE],
        capture_output=True, text=True, timeout=15,
    )
    if probe.returncode:
        return {
            "ok": False, "status": "blocked",
            "reason": f"Sandbox image {IMAGE} is not built. Build it with: docker build -f Dockerfile.sandbox -t {IMAGE} .",
        }
    workspace = workspace.resolve()
    args = [
        "docker", "run", "--rm",
        "--network", "none",
        "--read-only",
        "--tmpfs", "/tmp:rw,noexec,nosuid,size=256m",
        "--memory", "2g", "--memory-swap", "2g",
        "--cpus", "2", "--pids-limit", "128",
        "--security-opt", "no-new-privileges",
        "--cap-drop", "ALL",
        "--user", "65534:65534",
        "--env", "HOME=/tmp",
        "--env", "PYTHONPYCACHEPREFIX=/tmp/pycache",
        "--env", "PYTEST_ADDOPTS=-p no:cacheprovider",
        "--volume", f"{workspace}:/workspace:ro",
        "--workdir", "/workspace",
        IMAGE,
        *command,
    ]
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired as exc:
        return {
            "ok": False, "status": "timeout",
            "reason": f"Sandbox exceeded {timeout}s.",
            "stdout": exc.stdout or "", "stderr": exc.stderr or "",
        }
    return {
        "ok": result.returncode == 0,
        "status": "passed" if result.returncode == 0 else "failed",
        "returncode": result.returncode,
        "stdout": result.stdout[-12000:],
        "stderr": result.stderr[-12000:],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Run a command in Skydive's isolated Docker sandbox.")
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--timeout", type=int, default=180)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command and args.command[0] == "--" else args.command
    if not command:
        parser.error("Provide a command after --.")
    report = run_sandbox(args.workspace, command, args.timeout)
    print(report)
    raise SystemExit(0 if report["ok"] else 2)


if __name__ == "__main__":
    main()
