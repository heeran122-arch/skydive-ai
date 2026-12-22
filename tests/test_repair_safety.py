import pytest

from tools.repair import changed_paths, validate_patch_paths, reject_symlink_components


def test_changed_paths_reads_unified_diff():
    patch = "--- a/model/a.py\n+++ b/model/a.py\n@@ -1 +1 @@\n-a\n+b\n"
    assert changed_paths(patch) == ["model/a.py"]


def test_rejects_parent_directory_traversal():
    with pytest.raises(ValueError):
        validate_patch_paths(["../../outside.txt"])


def test_rejects_ci_and_sandbox_protection_changes():
    with pytest.raises(ValueError):
        validate_patch_paths([".github/workflows/ci.yml"])
    with pytest.raises(ValueError):
        validate_patch_paths(["tools/repair.py"])


def test_rejects_file_deletions_and_renames():
    with pytest.raises(ValueError, match="deletions"):
        changed_paths("--- a/old.py\n+++ /dev/null\n")
    with pytest.raises(ValueError, match="renames"):
        changed_paths("--- a/old.py\n+++ b/new.py\n")


def test_rejects_environment_files_even_in_nested_directories():
    with pytest.raises(ValueError):
        validate_patch_paths(["config/.env.production"])


def test_rejects_symlinked_path_components(tmp_path):
    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "secret.txt").write_text("secret", encoding="utf-8")
    root = tmp_path / "project"
    root.mkdir()
    (root / "linked").symlink_to(outside, target_is_directory=True)
    with pytest.raises(ValueError, match="symbolic link"):
        reject_symlink_components(root, "linked/secret.txt")
