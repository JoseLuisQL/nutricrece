"""Storage utilities for ML model files."""

import hashlib
import os
import uuid
from pathlib import Path

import aiofiles
from fastapi import UploadFile

from ..models.ml_model import MODEL_FORMAT_EXTENSIONS, ModelFormat

# Base directory for storing ML model files
ML_MODELS_DIR = Path("./storage/ml-models")


async def ensure_storage_dir() -> None:
    """Ensure the ML models storage directory exists."""
    ML_MODELS_DIR.mkdir(parents=True, exist_ok=True)


def get_valid_extensions(model_format: str) -> list[str]:
    """Get valid file extensions for a model format.

    Args:
        model_format: The model format string.

    Returns:
        List of valid extensions for the format.
    """
    try:
        format_enum = ModelFormat(model_format)
        return MODEL_FORMAT_EXTENSIONS.get(format_enum, [])
    except ValueError:
        return []


def validate_file_extension(filename: str, model_format: str) -> bool:
    """Validate that the file has a valid extension for the format.

    Args:
        filename: The uploaded file name.
        model_format: The expected model format.

    Returns:
        True if the extension is valid, False otherwise.
    """
    if not filename:
        return False

    ext = os.path.splitext(filename)[1].lower()
    valid_extensions = get_valid_extensions(model_format)

    return ext in valid_extensions


async def calculate_file_hash(file_data: bytes) -> str:
    """Calculate SHA256 hash of file data.

    Args:
        file_data: The file content as bytes.

    Returns:
        SHA256 hash as hex string.
    """
    return hashlib.sha256(file_data).hexdigest()


async def save_model_file(
    file: UploadFile,
    model_format: str,
) -> tuple[str, int, str]:
    """Save an uploaded model file to storage.

    Args:
        file: The uploaded file.
        model_format: The model format for extension validation.

    Returns:
        Tuple of (file_path, file_size, file_hash).

    Raises:
        ValueError: If the file extension is invalid or file is empty.
    """
    await ensure_storage_dir()

    # Validate extension
    if not validate_file_extension(file.filename or "", model_format):
        valid_exts = get_valid_extensions(model_format)
        raise ValueError(
            f"Invalid file extension for format {model_format}. "
            f"Valid extensions: {', '.join(valid_exts)}"
        )

    # Read file content
    file_data = await file.read()
    file_size = len(file_data)

    if file_size == 0:
        raise ValueError("Model file is empty")

    # Max file size: 500MB
    max_size = 500 * 1024 * 1024
    if file_size > max_size:
        raise ValueError(f"Model file exceeds maximum size of 500MB")

    # Calculate hash
    file_hash = await calculate_file_hash(file_data)

    # Generate unique filename
    ext = os.path.splitext(file.filename or "")[1].lower()
    unique_id = uuid.uuid4().hex[:12]
    filename = f"model_{unique_id}{ext}"
    file_path = ML_MODELS_DIR / filename

    # Save file
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(file_data)

    return str(file_path), file_size, file_hash


async def save_test_image(
    file: UploadFile,
    model_id: uuid.UUID,
) -> str:
    """Save a test image for model testing.

    Args:
        file: The uploaded image file.
        model_id: The model ID for organizing test images.

    Returns:
        Path to the saved image.

    Raises:
        ValueError: If the file is not a valid image or is empty.
    """
    await ensure_storage_dir()

    # Validate content type
    valid_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if file.content_type not in valid_types:
        raise ValueError(f"Invalid image type. Allowed: {', '.join(valid_types)}")

    # Read file content
    file_data = await file.read()
    file_size = len(file_data)

    if file_size == 0:
        raise ValueError("Image file is empty")

    # Max image size: 10MB
    max_size = 10 * 1024 * 1024
    if file_size > max_size:
        raise ValueError("Image file exceeds maximum size of 10MB")

    # Create test images directory
    test_images_dir = ML_MODELS_DIR / "test-images" / str(model_id)
    test_images_dir.mkdir(parents=True, exist_ok=True)

    # Generate unique filename
    ext = os.path.splitext(file.filename or ".jpg")[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".jpg"

    unique_id = uuid.uuid4().hex[:12]
    filename = f"test_{unique_id}{ext}"
    file_path = test_images_dir / filename

    # Save file
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(file_data)

    return str(file_path)


async def delete_model_file(file_path: str) -> bool:
    """Delete a model file from storage.

    Args:
        file_path: Path to the model file.

    Returns:
        True if deleted, False if file didn't exist.
    """
    try:
        path = Path(file_path)
        if path.exists():
            path.unlink()
            return True
        return False
    except Exception:
        return False


def get_model_download_path(file_path: str) -> Path:
    """Get the full path to a model file for download.

    Args:
        file_path: The stored file path.

    Returns:
        Full path to the model file.
    """
    return Path(file_path)
