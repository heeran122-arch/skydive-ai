# Skydive AI Design Studio

Skydive's design track is being built as a set of real creation tools, not only a text curriculum.

## Current working foundation: procedural 3D export

The `design.mesh_builder` module turns a JSON scene specification into editable Wavefront OBJ geometry and a matching MTL material file. OBJ/MTL can be imported into Blender and many other 3D tools.

Supported primitives:
- Cubes and rectangular blocks
- Planes
- Cylinders
- UV-style spheres

Each object supports position, Euler rotation, dimensions, and a named material. The exporter validates dimensions, coordinates, material colors, and primitive types.

### Try the included phone blockout

```bash
python -m design.mesh_builder design/examples/modern_phone.json --output exports/modern_phone.obj
```

This creates:
- `exports/modern_phone.obj`
- `exports/modern_phone.mtl`

Import the OBJ into Blender to inspect and edit the mesh. The included phone is a simple blockout, not a production-ready phone model.

## Planned design systems

1. **3D modelling:** richer mesh operations, bevels, extrusions, topology tools, scene hierarchy, and Blender integration.
2. **Materials and textures:** UV mapping, texture painting, decals, PBR materials, and texture export.
3. **CAD and product design:** parametric dimensions, constraints, technical drawings, and neutral CAD exchange formats.
4. **Vehicle graphics:** vehicle-specific templates, livery layers, decals, and game-ready texture exports.
5. **2D graphics:** vector illustration, typography, layout, logos, posters, and SVG/PNG export.
6. **Architecture and environments:** rooms, buildings, streets, terrain, lighting, and scene assembly.
7. **Animation:** rigs, keyframes, cameras, and rendered previews.
8. **Visual generation:** a separately engineered image-generation capability and evaluation pipeline.

## Important capability boundary

This is a deterministic procedural geometry exporter. It is not a trained text-to-3D model, image generator, CAD solver, or renderer. The small from-scratch language model cannot yet understand arbitrary prompts and autonomously create production-quality designs. These are separate milestones and must be implemented and tested honestly.

## Tests

```bash
python -m pytest tests/test_mesh_builder.py
```

## Vehicle livery atlas and project files

The Livery Lab now includes two editable starter panel atlases: sedan and SUV, each laid out on a 2048 × 2048 canvas. The atlas separates left/right side panels, hood, roof, trunk/tailgate, front/rear bumpers, fender strips, and lower trim. Color and agency lettering controls update the atlas.

Exports:
- SVG atlas for scalable editing.
- PNG atlas rendered at 2048 × 2048.
- `.skydive-livery.json` project file containing template choice and editable design settings.

Project persistence:
- **Save project** stores projects in this browser's local storage.
- **Open project** imports a previously exported JSON project.
- **Export project** creates a portable backup.
- Saved projects are local to the browser profile/device. Clearing site data can erase browser-saved projects, so export backups.

### UV compatibility boundary

These are organized starter panel atlases, not OEM/game-specific UV maps. They do not yet contain validated island coordinates, seam placement, mirroring rules, mesh references, or ER:LC vehicle-specific dimensions. A texture can be exported, but it must be aligned and checked against the exact target vehicle mesh before use. The PNG is a flat color atlas, not a complete PBR material set or a guaranteed drop-in game asset.
