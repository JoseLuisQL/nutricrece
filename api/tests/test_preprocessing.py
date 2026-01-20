"""Tests for the image preprocessing module."""

from io import BytesIO

import numpy as np
import pytest
from PIL import Image

from app.ml.preprocessing import (
    DEFAULT_MODEL_HEIGHT,
    DEFAULT_MODEL_WIDTH,
    crop_roi,
    load_image_from_bytes,
    normalize_image,
    preprocess_for_model,
    resize_image,
)


def create_test_image(
    width: int = 100,
    height: int = 100,
    mode: str = "RGB",
    color: tuple = (128, 64, 32),
) -> Image.Image:
    """Create a test image with the specified dimensions and color."""
    return Image.new(mode, (width, height), color)


def image_to_bytes(image: Image.Image, format: str = "PNG") -> bytes:
    """Convert a PIL Image to bytes."""
    buffer = BytesIO()
    image.save(buffer, format=format)
    return buffer.getvalue()


class TestResizeImage:
    """Tests for resize_image function."""

    def test_resize_to_default_dimensions(self):
        """Test resizing to default model dimensions."""
        image = create_test_image(500, 400)
        resized = resize_image(image)

        assert resized.size == (DEFAULT_MODEL_WIDTH, DEFAULT_MODEL_HEIGHT)
        assert resized.size == (224, 224)

    def test_resize_to_custom_dimensions(self):
        """Test resizing to custom dimensions."""
        image = create_test_image(500, 400)
        resized = resize_image(image, target_size=(128, 256))

        assert resized.size == (128, 256)

    def test_resize_upscale(self):
        """Test resizing a small image to larger dimensions."""
        image = create_test_image(50, 50)
        resized = resize_image(image, target_size=(200, 200))

        assert resized.size == (200, 200)

    def test_resize_downscale(self):
        """Test resizing a large image to smaller dimensions."""
        image = create_test_image(1000, 800)
        resized = resize_image(image, target_size=(100, 100))

        assert resized.size == (100, 100)

    def test_resize_preserves_mode(self):
        """Test that resizing preserves the image mode."""
        image = create_test_image(100, 100, mode="RGB")
        resized = resize_image(image)

        assert resized.mode == "RGB"

    def test_resize_invalid_target_size_zero(self):
        """Test that zero dimensions raise ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="positive integers"):
            resize_image(image, target_size=(0, 100))

    def test_resize_invalid_target_size_negative(self):
        """Test that negative dimensions raise ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="positive integers"):
            resize_image(image, target_size=(100, -50))

    def test_resize_square_image(self):
        """Test resizing a square image."""
        image = create_test_image(300, 300)
        resized = resize_image(image, target_size=(150, 150))

        assert resized.size == (150, 150)


class TestCropRoi:
    """Tests for crop_roi function."""

    def test_crop_center_region(self):
        """Test cropping a center region."""
        image = create_test_image(200, 200)
        cropped = crop_roi(image, box=(50, 50, 150, 150))

        assert cropped.size == (100, 100)

    def test_crop_top_left_corner(self):
        """Test cropping from top-left corner."""
        image = create_test_image(200, 200)
        cropped = crop_roi(image, box=(0, 0, 100, 100))

        assert cropped.size == (100, 100)

    def test_crop_bottom_right_corner(self):
        """Test cropping from bottom-right corner."""
        image = create_test_image(200, 200)
        cropped = crop_roi(image, box=(100, 100, 200, 200))

        assert cropped.size == (100, 100)

    def test_crop_full_image(self):
        """Test cropping the entire image."""
        image = create_test_image(150, 100)
        cropped = crop_roi(image, box=(0, 0, 150, 100))

        assert cropped.size == (150, 100)

    def test_crop_non_square_region(self):
        """Test cropping a non-square region."""
        image = create_test_image(200, 200)
        cropped = crop_roi(image, box=(10, 20, 100, 180))

        assert cropped.size == (90, 160)

    def test_crop_negative_coordinates_raises(self):
        """Test that negative coordinates raise ValueError."""
        image = create_test_image(200, 200)

        with pytest.raises(ValueError, match="cannot be negative"):
            crop_roi(image, box=(-10, 0, 100, 100))

    def test_crop_invalid_dimensions_right_less_than_left(self):
        """Test that right <= left raises ValueError."""
        image = create_test_image(200, 200)

        with pytest.raises(ValueError, match="Invalid box dimensions"):
            crop_roi(image, box=(100, 50, 50, 150))

    def test_crop_invalid_dimensions_lower_less_than_upper(self):
        """Test that lower <= upper raises ValueError."""
        image = create_test_image(200, 200)

        with pytest.raises(ValueError, match="Invalid box dimensions"):
            crop_roi(image, box=(50, 150, 150, 100))

    def test_crop_exceeds_image_width(self):
        """Test that box exceeding image width raises ValueError."""
        image = create_test_image(200, 200)

        with pytest.raises(ValueError, match="exceed image dimensions"):
            crop_roi(image, box=(50, 50, 250, 150))

    def test_crop_exceeds_image_height(self):
        """Test that box exceeding image height raises ValueError."""
        image = create_test_image(200, 200)

        with pytest.raises(ValueError, match="exceed image dimensions"):
            crop_roi(image, box=(50, 50, 150, 250))


class TestNormalizeImage:
    """Tests for normalize_image function."""

    def test_normalize_returns_numpy_array(self):
        """Test that normalize_image returns a numpy array."""
        image = create_test_image(100, 100)
        normalized = normalize_image(image)

        assert isinstance(normalized, np.ndarray)

    def test_normalize_array_shape(self):
        """Test that normalized array has correct shape."""
        image = create_test_image(100, 80)
        normalized = normalize_image(image)

        assert normalized.shape == (80, 100, 3)

    def test_normalize_dtype_float32(self):
        """Test that normalized array has float32 dtype."""
        image = create_test_image()
        normalized = normalize_image(image)

        assert normalized.dtype == np.float32

    def test_normalize_with_default_imagenet_values(self):
        """Test normalization with default ImageNet mean/std."""
        # Create a solid color image
        image = create_test_image(10, 10, color=(128, 128, 128))
        normalized = normalize_image(image)

        # For 128/255 ≈ 0.502, normalized = (0.502 - mean) / std
        # Mean ≈ [0.485, 0.456, 0.406], Std ≈ [0.229, 0.224, 0.225]
        expected_r = (128 / 255.0 - 0.485) / 0.229
        expected_g = (128 / 255.0 - 0.456) / 0.224
        expected_b = (128 / 255.0 - 0.406) / 0.225

        np.testing.assert_almost_equal(normalized[0, 0, 0], expected_r, decimal=4)
        np.testing.assert_almost_equal(normalized[0, 0, 1], expected_g, decimal=4)
        np.testing.assert_almost_equal(normalized[0, 0, 2], expected_b, decimal=4)

    def test_normalize_with_custom_mean_std(self):
        """Test normalization with custom mean and std."""
        image = create_test_image(10, 10, color=(255, 255, 255))
        normalized = normalize_image(image, mean=(0.5, 0.5, 0.5), std=(0.5, 0.5, 0.5))

        # For 255/255 = 1.0, normalized = (1.0 - 0.5) / 0.5 = 1.0
        expected = 1.0
        np.testing.assert_almost_equal(normalized[0, 0, 0], expected, decimal=4)

    def test_normalize_non_rgb_raises(self):
        """Test that non-RGB images raise ValueError."""
        image = Image.new("L", (100, 100), 128)  # Grayscale with single int color

        with pytest.raises(ValueError, match="must be in RGB mode"):
            normalize_image(image)

    def test_normalize_invalid_mean_length(self):
        """Test that mean with wrong length raises ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="exactly 3 values"):
            normalize_image(image, mean=(0.5, 0.5))

    def test_normalize_invalid_std_length(self):
        """Test that std with wrong length raises ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="exactly 3 values"):
            normalize_image(image, std=(0.5,))

    def test_normalize_zero_std_raises(self):
        """Test that zero std raises ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="must be positive"):
            normalize_image(image, std=(0.0, 0.5, 0.5))

    def test_normalize_negative_std_raises(self):
        """Test that negative std raises ValueError."""
        image = create_test_image()

        with pytest.raises(ValueError, match="must be positive"):
            normalize_image(image, std=(0.5, -0.5, 0.5))


class TestLoadImageFromBytes:
    """Tests for load_image_from_bytes function."""

    def test_load_png_image(self):
        """Test loading a PNG image from bytes."""
        original = create_test_image(100, 80)
        data = image_to_bytes(original, format="PNG")

        loaded = load_image_from_bytes(data)

        assert loaded.size == (100, 80)
        assert loaded.mode == "RGB"

    def test_load_jpeg_image(self):
        """Test loading a JPEG image from bytes."""
        original = create_test_image(100, 80)
        data = image_to_bytes(original, format="JPEG")

        loaded = load_image_from_bytes(data)

        assert loaded.size == (100, 80)
        assert loaded.mode == "RGB"

    def test_load_converts_rgba_to_rgb(self):
        """Test that RGBA images are converted to RGB."""
        original = create_test_image(100, 80, mode="RGBA", color=(128, 64, 32, 255))
        data = image_to_bytes(original, format="PNG")

        loaded = load_image_from_bytes(data)

        assert loaded.mode == "RGB"

    def test_load_converts_grayscale_to_rgb(self):
        """Test that grayscale images are converted to RGB."""
        original = Image.new("L", (100, 80), 128)
        data = image_to_bytes(original, format="PNG")

        loaded = load_image_from_bytes(data)

        assert loaded.mode == "RGB"

    def test_load_invalid_bytes_raises(self):
        """Test that invalid bytes raise ValueError."""
        invalid_data = b"not an image"

        with pytest.raises(ValueError, match="Failed to load image"):
            load_image_from_bytes(invalid_data)

    def test_load_empty_bytes_raises(self):
        """Test that empty bytes raise ValueError."""
        with pytest.raises(ValueError, match="Failed to load image"):
            load_image_from_bytes(b"")


class TestPreprocessForModel:
    """Tests for preprocess_for_model function."""

    def test_full_pipeline_default_params(self):
        """Test the complete preprocessing pipeline with defaults."""
        image = create_test_image(500, 400)
        result = preprocess_for_model(image)

        assert isinstance(result, np.ndarray)
        assert result.shape == (224, 224, 3)
        assert result.dtype == np.float32

    def test_full_pipeline_custom_size(self):
        """Test preprocessing with custom target size."""
        image = create_test_image(500, 400)
        result = preprocess_for_model(image, target_size=(128, 128))

        assert result.shape == (128, 128, 3)

    def test_full_pipeline_custom_normalization(self):
        """Test preprocessing with custom normalization."""
        image = create_test_image(100, 100, color=(255, 255, 255))
        result = preprocess_for_model(
            image,
            target_size=(10, 10),
            mean=(0.5, 0.5, 0.5),
            std=(0.5, 0.5, 0.5),
        )

        # All pixels should be 1.0 after normalization
        expected = 1.0
        np.testing.assert_almost_equal(result[0, 0, 0], expected, decimal=4)

    def test_full_pipeline_converts_non_rgb(self):
        """Test that non-RGB images are converted before processing."""
        image = create_test_image(100, 100, mode="RGBA", color=(128, 64, 32, 255))
        result = preprocess_for_model(image)

        assert result.shape == (224, 224, 3)

    def test_full_pipeline_grayscale_conversion(self):
        """Test preprocessing grayscale images."""
        image = Image.new("L", (100, 100), 128)
        result = preprocess_for_model(image)

        assert result.shape == (224, 224, 3)


class TestConstants:
    """Tests for module constants."""

    def test_default_model_width(self):
        """Test default model width constant."""
        assert DEFAULT_MODEL_WIDTH == 224

    def test_default_model_height(self):
        """Test default model height constant."""
        assert DEFAULT_MODEL_HEIGHT == 224
