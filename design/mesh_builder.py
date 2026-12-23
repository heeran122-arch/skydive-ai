"""Build simple editable 3D assets from JSON scene specifications.

Exports Wavefront OBJ + MTL, which can be opened in Blender and many CAD/DCC tools.
This is a deterministic geometry tool, not a learned text-to-3D model.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path
from typing import Any

Vec3 = tuple[float, float, float]


def _vec(value: Any, field: str) -> Vec3:
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError(f"{field} must be a three-number array")
    result = tuple(float(x) for x in value)
    if not all(math.isfinite(x) for x in result):
        raise ValueError(f"{field} must contain finite numbers")
    return result  # type: ignore[return-value]


def _vertices_faces(kind: str, size: Vec3, segments: int) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    x, y, z = size
    if any(v <= 0 for v in size):
        raise ValueError("primitive dimensions must be positive")
    if kind == "cube":
        v = [(-x/2,-y/2,-z/2),(x/2,-y/2,-z/2),(x/2,y/2,-z/2),(-x/2,y/2,-z/2),
             (-x/2,-y/2,z/2),(x/2,-y/2,z/2),(x/2,y/2,z/2),(-x/2,y/2,z/2)]
        f = [(1,4,3,2),(5,6,7,8),(1,2,6,5),(2,3,7,6),(3,4,8,7),(4,1,5,8)]
        return v, f
    if kind == "plane":
        return [(-x/2,-y/2,0),(x/2,-y/2,0),(x/2,y/2,0),(-x/2,y/2,0)], [(1,2,3,4)]
    if kind == "cylinder":
        if segments < 3 or segments > 256: raise ValueError("cylinder segments must be between 3 and 256")
        v=[]
        for zz in (-z/2,z/2):
            v.extend([(x/2*math.cos(2*math.pi*i/segments), y/2*math.sin(2*math.pi*i/segments), zz) for i in range(segments)])
        f=[tuple(range(segments,0,-1)),tuple(range(segments+1,2*segments+1))]
        for i in range(segments):
            a=i+1; b=(i+1)%segments+1
            f.append((a,b,b+segments,a+segments))
        return v,f
    if kind == "sphere":
        if segments < 6 or segments > 128: raise ValueError("sphere segments must be between 6 and 128")
        rings=max(3,segments//2); v=[]
        for j in range(rings+1):
            phi=math.pi*j/rings
            for i in range(segments):
                theta=2*math.pi*i/segments
                v.append((x/2*math.sin(phi)*math.cos(theta),y/2*math.sin(phi)*math.sin(theta),z/2*math.cos(phi)))
        f=[]
        for j in range(rings):
            for i in range(segments):
                a=j*segments+i+1; b=j*segments+(i+1)%segments+1
                c=(j+1)*segments+(i+1)%segments+1; d=(j+1)*segments+i+1
                f.append((a,b,c,d))
        return v,f
    raise ValueError(f"unsupported primitive: {kind}")


def build_scene(spec: dict[str, Any]) -> tuple[str, str]:
    if not isinstance(spec, dict) or not isinstance(spec.get("objects"), list):
        raise ValueError("scene must contain an objects array")
    materials=spec.get("materials", {})
    if not isinstance(materials, dict): raise ValueError("materials must be an object")
    obj=["# Skydive AI procedural design export","mtllib scene.mtl"]
    mtl=["# Skydive AI materials"]
    for name, color in materials.items():
        if not isinstance(name,str) or not name.replace("_","").isalnum(): raise ValueError("invalid material name")
        rgb=_vec(color,"material color")
        if any(c<0 or c>1 for c in rgb): raise ValueError("material colors must be in 0..1")
        mtl += [f"newmtl {name}",f"Kd {rgb[0]:.5f} {rgb[1]:.5f} {rgb[2]:.5f}","Ka 0.08 0.08 0.08","Ks 0.15 0.15 0.15","Ns 24",""]
    offset=0
    for index, item in enumerate(spec["objects"]):
        if not isinstance(item,dict): raise ValueError(f"object {index} must be an object")
        kind=item.get("type"); size=_vec(item.get("size",[1,1,1]),f"object {index} size")
        pos=_vec(item.get("position",[0,0,0]),f"object {index} position")
        rot=_vec(item.get("rotation",[0,0,0]),f"object {index} rotation")
        verts,faces=_vertices_faces(kind,size,int(item.get("segments",16)))
        rx,ry,rz=[math.radians(v) for v in rot]
        transformed=[]
        for vx,vy,vz in verts:
            # Euler rotations, X then Y then Z.
            vy,vz=vy*math.cos(rx)-vz*math.sin(rx),vy*math.sin(rx)+vz*math.cos(rx)
            vx,vz=vx*math.cos(ry)+vz*math.sin(ry),-vx*math.sin(ry)+vz*math.cos(ry)
            vx,vy=vx*math.cos(rz)-vy*math.sin(rz),vx*math.sin(rz)+vy*math.cos(rz)
            transformed.append((vx+pos[0],vy+pos[1],vz+pos[2]))
        object_name = "_".join(str(item.get("name", f"object_{index+1}")).split())
        if not object_name or any(ord(char) < 32 for char in object_name):
            raise ValueError("object name must be a non-empty single-line name")
        obj.append(f"o {object_name}")
        material=item.get("material")
        if material is not None:
            if material not in materials: raise ValueError(f"unknown material: {material}")
            obj.append(f"usemtl {material}")
        for v in transformed: obj.append("v "+" ".join(f"{n:.6f}" for n in v))
        for face in faces: obj.append("f "+" ".join(str(n+offset) for n in face))
        offset += len(transformed)
    return "\n".join(obj)+"\n", "\n".join(mtl)+"\n"


def main() -> None:
    parser=argparse.ArgumentParser(description="Export a Skydive JSON scene as OBJ/MTL")
    parser.add_argument("scene",type=Path); parser.add_argument("--output",type=Path,default=Path("exports/skydive_scene.obj"))
    args=parser.parse_args()
    spec=json.loads(args.scene.read_text(encoding="utf-8"))
    obj,mtl=build_scene(spec)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(obj,encoding="utf-8")
    args.output.with_suffix(".mtl").write_text(mtl,encoding="utf-8")
    print(f"Exported {args.output} and {args.output.with_suffix('.mtl')}")

if __name__ == "__main__": main()
