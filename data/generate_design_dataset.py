"""Generate a small, clearly labeled design curriculum for Skydive AI.

This is synthetic practice data for learning design briefs and visual reasoning,
not a source of real-world design expertise or a trained model checkpoint.
"""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "design_curriculum.jsonl"

DOMAINS = {
    "vehicle_livery": [
        ("highway patrol sedan", "Create a readable highway-patrol livery for a modern sedan."),
        ("city police SUV", "Create a city-police SUV livery with clear door markings."),
        ("fire response", "Create a fire-response vehicle graphic with high-visibility accents."),
        ("medical response", "Create a medical-response vehicle graphic with calm, legible markings."),
        ("roadside service", "Create a roadside-assistance van livery with strong side-panel branding."),
    ],
    "brand_identity": [
        ("technology brand", "Develop a technology brand identity with a compact symbol and wordmark."),
        ("coffee shop", "Develop a friendly coffee-shop identity suitable for cups and signage."),
        ("sports club", "Develop a bold sports-club identity that remains readable at small sizes."),
        ("community group", "Develop a welcoming community identity with a simple repeatable mark."),
        ("transport company", "Develop a dependable transport-company identity for vehicles and uniforms."),
    ],
    "poster": [
        ("community event", "Design a clear event poster with a strong title and date hierarchy."),
        ("sports event", "Design an energetic sports-event poster with a clear focal point."),
        ("product launch", "Design a modern product-launch poster with restrained visual hierarchy."),
        ("public information", "Design an accessible public-information poster with concise sections."),
        ("music event", "Design a music-event poster with expressive typography and readable details."),
    ],
    "interface": [
        ("dashboard", "Design a dashboard with clear navigation, status, and useful data grouping."),
        ("mobile app", "Design a mobile app screen with one primary action and simple navigation."),
        ("creative tool", "Design a creative-tool interface with a canvas, layers, and properties panel."),
        ("settings", "Design a settings screen with understandable controls and privacy indicators."),
        ("project manager", "Design a project workspace with files, progress, and collaboration status."),
    ],
    "logo": [
        ("minimal symbol", "Create a simple symbol that remains recognizable at small sizes."),
        ("monogram", "Create a balanced monogram using consistent geometry and spacing."),
        ("mascot mark", "Create a distinctive mascot mark with a clean silhouette."),
        ("lettermark", "Create a typographic lettermark with deliberate spacing and weight."),
        ("emblem", "Create an emblem with a clear outer shape and readable center."),
    ],
    "illustration": [
        ("city scene", "Create a layered city illustration with a clear foreground and background."),
        ("vehicle concept", "Create a clean vehicle concept illustration with consistent proportions."),
        ("map graphic", "Create a simplified map graphic with a clear legend and route hierarchy."),
        ("character sheet", "Create a consistent character sheet with repeatable visual traits."),
        ("infographic", "Create an infographic that turns a small set of facts into a clear visual story."),
    ],
}

PALETTES = [
    ("navy, ice blue, white", "Use navy as the base, ice blue for emphasis, and white for contrast."),
    ("charcoal, silver, electric blue", "Use charcoal and silver as neutrals with electric blue accents."),
    ("forest green, cream, black", "Use forest green as the anchor, cream for open space, and black for text."),
    ("royal blue, gold, white", "Use royal blue as the main color, gold sparingly, and white for clarity."),
    ("black, warm grey, orange", "Use black and warm grey as the foundation with controlled orange accents."),
]

PRINCIPLES = [
    "Establish one dominant focal point and a clear reading order.",
    "Use consistent spacing, alignment, and a limited type scale.",
    "Maintain strong contrast and check legibility at small sizes.",
    "Keep decorative elements secondary to the main message.",
    "Make the design scalable and avoid relying on color alone to convey meaning.",
    "Use a restrained palette and repeat visual motifs consistently.",
]

def generate_records() -> list[dict]:
    rows = []
    for domain, briefs in DOMAINS.items():
        for index, (subject, brief) in enumerate(briefs):
            for variant, (palette_name, palette_rule) in enumerate(PALETTES):
                principle = PRINCIPLES[(index + variant) % len(PRINCIPLES)]
                text = (
                    f"[DESIGN DOMAIN: {domain}]\n"
                    f"[BRIEF]\n{brief}\n"
                    f"[SUBJECT]\n{subject}\n"
                    f"[PALETTE]\n{palette_name}. {palette_rule}\n"
                    f"[DESIGN RULE]\n{principle}\n"
                    "[DELIVERABLE]\n"
                    "Return a design specification with: concept, layout, hierarchy, "
                    "palette roles, typography direction, accessibility checks, and "
                    "an export checklist. Do not invent brand facts or claim a visual "
                    "render exists when only a specification is supplied.\n"
                    "[END DESIGN EXAMPLE]"
                )
                rows.append({
                    "text": text,
                    "domain": domain,
                    "subject": subject,
                    "variant": variant + 1,
                    "synthetic_template": True,
                })
    return rows

def main() -> None:
    rows = generate_records()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows), encoding="utf-8")
    print(f"Wrote {len(rows)} synthetic design examples to {OUT}")

if __name__ == "__main__":
    main()
