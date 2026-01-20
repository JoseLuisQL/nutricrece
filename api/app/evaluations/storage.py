"""Image storage utilities for evaluation images."""

import os
import uuid
from datetime import UTC, datetime
from pathlib import Path

# Default storage directory
DEFAULT_STORAGE_DIR = "./uploads/evaluations"


def get_storage_directory() -> str:
    """Get the storage directory path, creating it if necessary.

    Returns:
        Path to the storage directory.
    """
    storage_dir = os.environ.get("IMAGE_STORAGE_DIR", DEFAULT_STORAGE_DIR)
    Path(storage_dir).mkdir(parents=True, exist_ok=True)
    return storage_dir


def generate_image_filename(child_id: uuid.UUID, extension: str = "jpg") -> str:
    """Generate a unique filename for an evaluation image.

    Args:
        child_id: The UUID of the child.
        extension: File extension (default: jpg).

    Returns:
        Unique filename with pattern: {child_id}_{timestamp}_{uuid}.{extension}
    """
    timestamp = datetime.now(UTC).strftime("%Y%m%d_%H%M%S")
    unique_id = uuid.uuid4().hex[:8]
    return f"{child_id}_{timestamp}_{unique_id}.{extension}"


async def save_image_to_storage(
    image_data: bytes,
    child_id: uuid.UUID,
    extension: str = "jpg",
) -> str:
    """Save an image to local storage.

    Args:
        image_data: Raw image bytes.
        child_id: The UUID of the child.
        extension: File extension (default: jpg).

    Returns:
        Relative path to the saved image.
    """
    storage_dir = get_storage_directory()
    filename = generate_image_filename(child_id, extension)
    filepath = os.path.join(storage_dir, filename)

    # Write image file
    with open(filepath, "wb") as f:
        f.write(image_data)

    # Return relative path from storage directory
    return f"evaluations/{filename}"
