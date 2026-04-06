"""
Overlay the AIS logo onto the top-left corner of an infographic image.

Usage:
    python overlay_logo.py <base_image> <logo_image> <output_image>

Example:
    python overlay_logo.py base.png logo.png final.png
"""

import sys
from PIL import Image


def overlay_logo(base_path, logo_path, output_path, padding=30, logo_scale=0.15):
    """
    Composites the logo onto the top-left corner of the base image
    using proper alpha compositing to preserve logo transparency.

    Args:
        base_path: Path to the base infographic PNG.
        logo_path: Path to the AIS logo PNG (with transparency).
        output_path: Where to save the final composited image.
        padding: Pixels of padding from the top-left corner.
        logo_scale: Logo width as a fraction of the base image width.
    """
    base = Image.open(base_path).convert("RGBA")
    logo = Image.open(logo_path).convert("RGBA")

    # Scale logo relative to base image width
    target_width = int(base.width * logo_scale)
    aspect = logo.height / logo.width
    target_height = int(target_width * aspect)
    logo_resized = logo.resize((target_width, target_height), Image.LANCZOS)

    # Create a transparent overlay the same size as the base
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    overlay.paste(logo_resized, (padding, padding))

    # Alpha composite for proper transparency blending
    result = Image.alpha_composite(base, overlay)

    # Save as PNG
    result.save(output_path, "PNG")
    print(f"Saved: {output_path}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Usage: python overlay_logo.py <base_image> <logo_image> <output_image>")
        sys.exit(1)

    overlay_logo(sys.argv[1], sys.argv[2], sys.argv[3])
