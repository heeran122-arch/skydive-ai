import pytest
from design.mesh_builder import build_scene


def test_exports_multiple_objects_and_materials():
    obj, mtl = build_scene({"materials":{"blue":[0.1,0.2,0.8]},"objects":[
        {"name":"body","type":"cube","size":[2,1,1],"material":"blue"},
        {"name":"wheel","type":"cylinder","size":[0.5,0.5,0.2],"position":[1,0,0],"material":"blue","segments":12}
    ]})
    assert "mtllib scene.mtl" in obj
    assert obj.count("\no ") == 2
    assert "usemtl blue" in obj
    assert "newmtl blue" in mtl
    assert obj.count("\nv ") > 10


def test_rejects_unknown_primitive_and_bad_material():
    with pytest.raises(ValueError):
        build_scene({"objects":[{"type":"magic","size":[1,1,1]}]})
    with pytest.raises(ValueError):
        build_scene({"materials":{"blue":[0,0,1]},"objects":[{"type":"cube","material":"red"}]})


def test_rejects_non_finite_and_invalid_dimensions():
    with pytest.raises(ValueError):
        build_scene({"objects":[{"type":"cube","size":[1,0,1]}]})
    with pytest.raises(ValueError):
        build_scene({"objects":[{"type":"cube","position":[float('nan'),0,0]}]})
