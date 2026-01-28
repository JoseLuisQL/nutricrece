"""Inference engine for ML models using ONNX Runtime."""

import time
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

# Try to import onnxruntime, fall back gracefully if not available
try:
    import onnxruntime as ort

    ONNX_AVAILABLE = True
except ImportError:
    ONNX_AVAILABLE = False
    ort = None


@dataclass
class InferenceResult:
    """Result of model inference."""

    predicted_label: str
    confidence: float
    all_predictions: list[dict]
    inference_time_ms: int


def preprocess_image(
    image_path: str,
    input_shape: dict,
    preprocessing: dict | None = None,
) -> np.ndarray:
    """Preprocess an image for model inference.

    Args:
        image_path: Path to the image file.
        input_shape: Dict with width, height, channels.
        preprocessing: Optional preprocessing config.

    Returns:
        Preprocessed image as numpy array in NCHW format.
    """
    # Load image
    image = Image.open(image_path)

    # Convert to RGB if needed
    if image.mode != "RGB":
        image = image.convert("RGB")

    # Resize
    width = input_shape.get("width", 224)
    height = input_shape.get("height", 224)
    image = image.resize((width, height), Image.Resampling.BILINEAR)

    # Convert to numpy array
    img_array = np.array(image, dtype=np.float32)

    # Normalize to [0, 1]
    img_array = img_array / 255.0

    # Apply preprocessing if specified
    if preprocessing:
        if preprocessing.get("normalize", True):
            mean = preprocessing.get("mean", [0.485, 0.456, 0.406])
            std = preprocessing.get("std", [0.229, 0.224, 0.225])

            if mean and std:
                mean = np.array(mean, dtype=np.float32)
                std = np.array(std, dtype=np.float32)
                img_array = (img_array - mean) / std

    # Transpose to NCHW format: (H, W, C) -> (1, C, H, W)
    img_array = img_array.transpose(2, 0, 1)
    img_array = np.expand_dims(img_array, axis=0)

    return img_array


def run_onnx_inference(
    model_path: str,
    image_path: str,
    input_shape: dict,
    labels: list[str],
    preprocessing: dict | None = None,
) -> InferenceResult:
    """Run inference using ONNX Runtime.

    Args:
        model_path: Path to the ONNX model file.
        image_path: Path to the input image.
        input_shape: Model input shape configuration.
        labels: List of class labels.
        preprocessing: Optional preprocessing configuration.

    Returns:
        InferenceResult with predictions.

    Raises:
        RuntimeError: If ONNX Runtime is not available.
        FileNotFoundError: If model or image file not found.
    """
    if not ONNX_AVAILABLE:
        raise RuntimeError(
            "ONNX Runtime is not installed. Please install with: pip install onnxruntime"
        )

    # Verify files exist
    if not Path(model_path).exists():
        raise FileNotFoundError(f"Model file not found: {model_path}")
    if not Path(image_path).exists():
        raise FileNotFoundError(f"Image file not found: {image_path}")

    # Load and preprocess image
    input_tensor = preprocess_image(image_path, input_shape, preprocessing)

    # Create ONNX Runtime session
    session = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])

    # Get input name
    input_name = session.get_inputs()[0].name

    # Run inference with timing
    start_time = time.perf_counter()
    outputs = session.run(None, {input_name: input_tensor})
    end_time = time.perf_counter()

    inference_time_ms = int((end_time - start_time) * 1000)

    # Process output (assuming classification with softmax output)
    output = outputs[0][0]  # First batch, first output

    # Apply softmax if not already applied
    if output.max() > 1.0 or output.min() < 0.0:
        exp_output = np.exp(output - np.max(output))
        output = exp_output / exp_output.sum()

    # Get predictions
    predictions = []
    for i, (label, prob) in enumerate(zip(labels, output)):
        predictions.append({
            "label": label,
            "confidence": float(prob * 100),
        })

    # Sort by confidence
    predictions.sort(key=lambda x: x["confidence"], reverse=True)

    # Get top prediction
    top_prediction = predictions[0]

    return InferenceResult(
        predicted_label=top_prediction["label"],
        confidence=top_prediction["confidence"],
        all_predictions=predictions,
        inference_time_ms=inference_time_ms,
    )


def run_inference(
    model_path: str,
    model_format: str,
    image_path: str,
    input_shape: dict,
    labels: list[str],
    preprocessing: dict | None = None,
) -> InferenceResult:
    """Run inference on an image using the specified model.

    Args:
        model_path: Path to the model file.
        model_format: Format of the model (onnx, tflite, etc).
        image_path: Path to the input image.
        input_shape: Model input shape configuration.
        labels: List of class labels.
        preprocessing: Optional preprocessing configuration.

    Returns:
        InferenceResult with predictions.

    Raises:
        ValueError: If model format is not supported.
    """
    if model_format == "onnx":
        return run_onnx_inference(
            model_path, image_path, input_shape, labels, preprocessing
        )
    elif model_format == "tflite":
        # TFLite support would require tensorflow-lite
        raise ValueError(
            "TFLite inference is not yet implemented. "
            "Please use ONNX format for server-side inference."
        )
    else:
        raise ValueError(
            f"Unsupported model format for server inference: {model_format}. "
            "Supported formats: onnx"
        )


def validate_model_file(model_path: str, model_format: str) -> dict:
    """Validate a model file and return its metadata.

    Args:
        model_path: Path to the model file.
        model_format: Expected model format.

    Returns:
        Dict with model metadata (input/output shapes, etc).

    Raises:
        ValueError: If model is invalid.
    """
    if not Path(model_path).exists():
        raise FileNotFoundError(f"Model file not found: {model_path}")

    if model_format == "onnx":
        if not ONNX_AVAILABLE:
            return {"validated": False, "reason": "ONNX Runtime not available"}

        try:
            session = ort.InferenceSession(
                model_path, providers=["CPUExecutionProvider"]
            )
            inputs = session.get_inputs()
            outputs = session.get_outputs()

            return {
                "validated": True,
                "inputs": [
                    {"name": inp.name, "shape": inp.shape, "type": inp.type}
                    for inp in inputs
                ],
                "outputs": [
                    {"name": out.name, "shape": out.shape, "type": out.type}
                    for out in outputs
                ],
            }
        except Exception as e:
            raise ValueError(f"Invalid ONNX model: {str(e)}")
    else:
        # For other formats, just check file exists
        return {"validated": True, "format": model_format}
