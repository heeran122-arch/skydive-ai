# Design capability development

Skydive's design track begins with six domains: vehicle liveries, brand identity,
posters, interfaces, logos, and illustrations. The generator creates 150 structured
practice briefs with palette roles and design constraints.

## Generate the starter curriculum

```bash
python data/generate_design_dataset.py
```

This writes `data/design_curriculum.jsonl`. Every row is marked
`synthetic_template: true`. These are repeated practice patterns, not 150
independently authored professional designs and not a complete training corpus.

## Prepare and train the design-language baseline

After generating the curriculum, create domain-held-out splits:

```bash
python -m model.prepare_design_dataset
python -m model.train --data data/design_splits/train.jsonl --validation-data data/design_splits/validation.jsonl --output checkpoints/skydive-design.pt --metrics checkpoints/design_metrics.json --steps 200 --device auto
```

The test split is deliberately not passed to training. Use it for later evaluation.
This trains next-token prediction on design briefs and specifications only. It does
not train image generation or prove that the model can create polished visual work.
The default tiny model and 150 synthetic examples are only a pipeline experiment.

## What this does and does not mean

- It creates structured examples that can later be used to train and evaluate
  design-brief understanding.
- It does not train model weights, create a checkpoint, or make the current model
  capable of designing.
- The current byte-level Transformer has no image encoder, image decoder, or
  graphics renderer. Text training alone cannot make it generate image files.
- The existing Livery Lab is an editable SVG concept preview. It is not a
  production ER:LC UV template or a finished game-ready texture.

## Next engineering milestones

1. Add a domain-aware train/validation/test splitter for design records.
2. Add a design evaluation set with held-out subjects and measurable criteria.
3. Train a design-language checkpoint and compare it against a baseline.
4. Connect the design assistant to a deterministic SVG renderer for editable
   vector output, then add image-generation capability as a separate subsystem.
5. Add real vehicle UV templates and export validation before claiming ER:LC
   livery production support.

Never treat lower next-token loss as proof that a design is attractive, legible,
accessible, or technically exportable. Evaluate the actual rendered artifact.
