"""Image preprocessing utilities for ML model input preparation."""

from io import BytesIO

import numpy as np
from PIL import Image

# Default model input dimensions
DEFAULT_MODEL_WIDTH = 224
DEFAULT_MODEL_HEIGHT = 224


def resize_image(
    image: Image.Image,
    target_size: tuple[int, int] = (DEFAULT_MODEL_WIDTH, DEFAULT_MODEL_HEIGHT),
    resample: int = Image.Resampling.LANCZOS,
) -> Image.Image:
    """Resize an image to the target dimensions for model input.

    This function resizes the input image to the specified target dimensions,
    which are typically the input dimensions expected by the ML model.
    LANCZOS resampling is used by default for high-quality downsampling.

    Args:
        image: PIL Image to resize.
        target_size: Target (width, height) tuple. Defaults to (224, 224).
        resample: Resampling filter. Defaults to LANCZOS.

    Returns:
        Resized PIL Image.

    Raises:
        ValueError: If target_size dimensions are not positive integers.
    """
    if target_size[0] <= 0 or target_size[1] <= 0:
        raise ValueError("Target size dimensions must be positive integers")

    return image.resize(target_size, resample=resample)


def crop_roi(
    image: Image.Image,
    box: tuple[int, int, int, int],
) -> Image.Image:
    """Extract a region of interest (ROI) from an image.

    This function crops the image to the specified rectangular region.
    The box coordinates are (left, upper, right, lower) in pixels.

    Args:
        image: PIL Image to crop.
        box: Tuple of (left, upper, right, lower) pixel coordinates.

    Returns:
        Cropped PIL Image containing only the ROI.

    Raises:
        ValueError: If box coordinates are invalid.
    """
    left, upper, right, lower = box
    width, height = image.size

    # Validate box coordinates
    if left < 0 or upper < 0:
        raise ValueError("Box coordinates cannot be negative")
    if right <= left or lower <= upper:
        raise ValueError(
            "Invalid box dimensions: right must be > left, lower must be > upper"
        )
    if right > width or lower > height:
        raise ValueError(
            f"Box coordinates exceed image dimensions ({width}x{height})"
        )

    return image.crop(box)


def normalize_image(
    image: Image.Image,
    mean: tuple[float, float, float] = (0.485, 0.456, 0.406),
    std: tuple[float, float, float] = (0.229, 0.224, 0.225),
) -> np.ndarray:
    """Normalize image pixel values for model input.

    This function converts the image to a numpy array, scales pixel values
    to [0, 1] range, and then applies channel-wise normalization using
    the provided mean and standard deviation values.

    The default mean and std values are from ImageNet, which is commonly
    used for transfer learning with pretrained models.

    Args:
        image: PIL Image to normalize (must be RGB).
        mean: Per-channel mean values for normalization.
            Defaults to ImageNet mean (0.485, 0.456, 0.406).
        std: Per-channel standard deviation values for normalization.
            Defaults to ImageNet std (0.229, 0.224, 0.225).

    Returns:
        Normalized numpy array with shape (height, width, 3) and float32 dtype.

    Raises:
        ValueError: If image is not in RGB mode or normalization parameters are invalid.
    """
    if image.mode != "RGB":
        raise ValueError(f"Image must be in RGB mode, got {image.mode}")

    if len(mean) != 3 or len(std) != 3:
        raise ValueError("Mean and std must have exactly 3 values (one per channel)")

    if any(s <= 0 for s in std):
        raise ValueError("Standard deviation values must be positive")

    # Convert to numpy array and scale to [0, 1]
    img_array = np.array(image, dtype=np.float32) / 255.0

    # Apply channel-wise normalization
    mean_arr = np.array(mean, dtype=np.float32)
    std_arr = np.array(std, dtype=np.float32)

    normalized = (img_array - mean_arr) / std_arr

    return normalized


def load_image_from_bytes(data: bytes) -> Image.Image:
    """Load a PIL Image from bytes data.

    Args:
        data: Raw image bytes.

    Returns:
        PIL Image in RGB mode.

    Raises:
        ValueError: If the data cannot be decoded as an image.
    """
    try:
        image = Image.open(BytesIO(data))
        # Convert to RGB if needed (handles PNG with alpha, grayscale, etc.)
        if image.mode != "RGB":
            image = image.convert("RGB")
        return image
    except Exception as e:
        raise ValueError(f"Failed to load image from bytes: {e}") from e


def preprocess_for_model(
    image: Image.Image,
    target_size: tuple[int, int] = (DEFAULT_MODEL_WIDTH, DEFAULT_MODEL_HEIGHT),
    mean: tuple[float, float, float] = (0.485, 0.456, 0.406),
    std: tuple[float, float, float] = (0.229, 0.224, 0.225),
) -> np.ndarray:
    """Complete preprocessing pipeline for model input.

    This function applies the full preprocessing pipeline:
    1. Resize to target dimensions
    2. Normalize pixel values

    Args:
        image: PIL Image to preprocess.
        target_size: Target (width, height) for resizing. Defaults to (224, 224).
        mean: Per-channel mean for normalization. Defaults to ImageNet mean.
        std: Per-channel std for normalization. Defaults to ImageNet std.

    Returns:
        Preprocessed numpy array ready for model input.
    """
    # Ensure RGB mode
    if image.mode != "RGB":
        image = image.convert("RGB")

    # Resize to target dimensions
    resized = resize_image(image, target_size)

    # Normalize for model
    normalized = normalize_image(resized, mean, std)

    return normalized
