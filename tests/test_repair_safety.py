import pytest
from tools.repair import changed_paths, validate_patch_paths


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
