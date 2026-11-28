"""Image validation and preprocessing utilities for AgroCare AI service."""

import io
from typing import Tuple, Dict, Any
import numpy as np
from PIL import Image, ImageStat, UnidentifiedImageError

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}
TARGET_SIZE = (224, 224)
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MIN_IMAGE_DIMENSION = 32


class ImageValidationError(ValueError):
    """Raised when an uploaded image fails validation."""


def is_allowed_extension(filename: str) -> bool:
    if not filename or "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def validate_and_load_image(
    file_bytes: bytes,
    filename: str = "",
    mimetype: str = "",
    max_bytes: int = MAX_FILE_SIZE_BYTES,
) -> Image.Image:
    """Validate file size, format, and integrity, then return an RGB PIL Image."""
    if not file_bytes:
        raise ImageValidationError("Uploaded image file is empty.")

    if len(file_bytes) > max_bytes:
        max_mb = max_bytes / (1024 * 1024)
        raise ImageValidationError(f"Image exceeds maximum allowed size of {max_mb:.1f} MB.")

    if filename and not is_allowed_extension(filename):
        raise ImageValidationError("Unsupported file extension. Only JPG, JPEG, and PNG are allowed.")

    if mimetype and mimetype.lower() not in ALLOWED_MIME_TYPES:
        raise ImageValidationError("Unsupported MIME type. Only JPG, JPEG, and PNG images are allowed.")

    try:
        img = Image.open(io.BytesIO(file_bytes))
        img.verify()  # Verify structural integrity
        img = Image.open(io.BytesIO(file_bytes))
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError(f"Invalid or corrupted image file: {exc}") from exc

    if img.format not in ("JPEG", "PNG"):
        raise ImageValidationError("Image content must be valid JPEG or PNG format.")

    width, height = img.size
    if width < MIN_IMAGE_DIMENSION or height < MIN_IMAGE_DIMENSION:
        raise ImageValidationError(
            f"Image resolution ({width}x{height}) is too small. Please upload a clearer plant photo."
        )

    return img.convert("RGB")


def preprocess_for_mobilenetv2(image: Image.Image, scale_to_unit: bool = True) -> np.ndarray:
    """Resize PIL RGB image to 224x224 for MobileNetV2.

    When the loaded Keras model already embeds ``mobilenet_v2.preprocess_input``
    (as built by ``train.py``), pass ``scale_to_unit=False`` so pixels stay in
    ``[0, 255]`` and are not normalized twice.
    """
    resized = image.resize(TARGET_SIZE, Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32)
    if scale_to_unit:
        # Exact MobileNetV2 preprocessing: (x / 127.5) - 1.0
        arr = (arr / 127.5) - 1.0
    return np.expand_dims(arr, axis=0)


def assess_image_quality(image: Image.Image) -> Dict[str, Any]:
    """Compute lightweight image diagnostics (exposure and foliage color cues)."""
    small = image.resize((128, 128), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    stat = ImageStat.Stat(small)
    mean_brightness = float(sum(stat.mean) / 3.0)
    contrast_std = float(sum(stat.stddev) / 3.0)

    # Plant foliage typically contains green or yellow-brown chlorophyll/lesion hues
    foliage_mask = ((g >= r * 0.85) & (g >= b * 1.05)) | ((r > 90) & (g > 70) & (b < 110))
    foliage_ratio = float(np.mean(foliage_mask))

    warnings = []
    if mean_brightness < 35:
        warnings.append("Image appears very dark; capture in brighter natural daylight.")
    elif mean_brightness > 235:
        warnings.append("Image appears overexposed; avoid direct glare on the leaf.")
    if contrast_std < 18:
        warnings.append("Image has very low contrast or blur; focus closely on the leaf.")
    if foliage_ratio < 0.08:
        warnings.append("Very little green/plant foliage detected in frame.")

    return {
        "mean_brightness": round(mean_brightness, 2),
        "contrast_std": round(contrast_std, 2),
        "foliage_ratio": round(foliage_ratio, 3),
        "quality_warnings": warnings,
    }
