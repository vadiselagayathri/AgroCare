"""
Inference module for AgroCare.
Loads the trained Keras model once and performs genuine image classification
with confidence thresholding, uncertainty detection, and missing-model reporting.
"""

import json
import os
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple
import numpy as np

from preprocessing import (
    validate_and_load_image,
    preprocess_for_mobilenetv2,
    assess_image_quality,
    ImageValidationError,
)


BASE_DIR = Path(__file__).resolve().parent
DEFAULT_MODEL_PATH = Path(os.getenv("MODEL_PATH", str(BASE_DIR / "model" / "agrocare_mobilenetv2.keras")))
DEFAULT_LABELS_PATH = Path(os.getenv("CLASS_LABELS_PATH", str(BASE_DIR / "class_labels.json")))
MIN_CONFIDENCE_THRESHOLD = float(os.getenv("MIN_CONFIDENCE_THRESHOLD", "0.65"))
MIN_TOP_MARGIN = float(os.getenv("MIN_TOP_MARGIN", "0.12"))
UNSUPPORTED_CONFIDENCE_FLOOR = float(os.getenv("UNSUPPORTED_CONFIDENCE_FLOOR", "0.35"))

DISCLAIMER = (
    "Preliminary AI screening only. PlantVillage-trained models can be affected by "
    "field lighting, background clutter, and unseen crop varieties. Please confirm "
    "with a local agricultural officer or Krishi Vigyan Kendra (KVK) before treatment."
)


def parse_plantvillage_label(raw_label: str) -> Tuple[str, str]:
    """Convert 'Tomato___Early_blight' into ('Tomato', 'Tomato Early Blight')."""
    if "___" in raw_label:
        crop_part, disease_part = raw_label.split("___", 1)
    else:
        crop_part, disease_part = "Unknown", raw_label

    crop_clean = crop_part.replace("_", " ").replace(",", "").strip()
    disease_words = disease_part.replace("_", " ").strip()
    if crop_clean.lower() == "pepper bell":
        crop_clean = "Pepper (Bell)"
    elif crop_clean.lower() == "corn (maize)":
        crop_clean = "Corn (Maize)"

    return crop_clean, f"{crop_clean} {disease_words}".strip()


class AgroCareModelService:
    """Singleton service holding the trained CNN model in memory."""

    def __init__(
        self,
        model_path: Path = DEFAULT_MODEL_PATH,
        labels_path: Path = DEFAULT_LABELS_PATH,
    ) -> None:
        self.model_path = Path(model_path)
        self.labels_path = Path(labels_path)
        self.model = None
        self.class_labels: List[str] = []
        self.model_loaded = False
        self.has_builtin_preprocessing = False
        self.load_error: Optional[str] = None
        self._load_artifacts()

    def _detect_builtin_preprocessing(self, model) -> bool:
        """Detect whether the saved Keras model already includes MobileNetV2 scaling."""
        ops = getattr(model, "operations", None) or getattr(model, "layers", [])
        op_names = {getattr(op, "name", "").lower() for op in ops}
        return any(
            name.startswith(("true_divide", "rescaling", "mobilenetv2_preprocess"))
            for name in op_names
        )

    def _load_artifacts(self) -> None:
        if not self.model_path.exists():
            self.model_loaded = False
            self.load_error = (
                f"Trained model file not found at '{self.model_path}'. "
                "Train the MobileNetV2 model with ai-model/train.py using the PlantVillage dataset "
                "and place the saved .keras model at the configured MODEL_PATH."
            )
            return

        if not self.labels_path.exists():
            self.model_loaded = False
            self.load_error = f"Class labels file not found at '{self.labels_path}'."
            return

        try:
            labels_data = json.loads(self.labels_path.read_text(encoding="utf-8"))
            self.class_labels = labels_data.get("classes", [])
            if not self.class_labels:
                self.model_loaded = False
                self.load_error = "class_labels.json contains no class entries."
                return

            import tensorflow as tf  # Lazy import so missing TF still reports clean status
            self.model = tf.keras.models.load_model(self.model_path)
            self.has_builtin_preprocessing = self._detect_builtin_preprocessing(self.model)
            # Warm up TensorFlow CPU graph once at startup so the first user upload is instant
            dummy = np.zeros((1, 224, 224, 3), dtype=np.float32)
            self.model.predict(dummy, verbose=0)
            self.model_loaded = True
            self.load_error = None
        except Exception as exc:
            self.model = None
            self.model_loaded = False
            self.load_error = f"Failed to load trained TensorFlow model: {exc}"

    def health_status(self) -> Dict[str, Any]:
        return {
            "service": "AgroCare AI Prediction Service",
            "model_loaded": self.model_loaded,
            "model_path": str(self.model_path),
            "num_classes": len(self.class_labels),
            "min_confidence_threshold": MIN_CONFIDENCE_THRESHOLD,
            "error": self.load_error,
        }

    def predict_image(
        self,
        file_bytes: bytes,
        filename: str = "",
        mimetype: str = "",
    ) -> Dict[str, Any]:
        # Validate image bytes before checking model or running inference
        image = validate_and_load_image(file_bytes, filename=filename, mimetype=mimetype)
        quality_info = assess_image_quality(image)

        if not self.model_loaded or self.model is None:
            return {
                "status": "MODEL_NOT_CONFIGURED",
                "predicted_class": None,
                "crop_name": None,
                "disease_name": None,
                "confidence_score": None,
                "supported_crop": False,
                "top_predictions": [],
                "image_quality": quality_info,
                "message": self.load_error
                or "AI model is not trained or loaded. Follow README instructions to train with train.py.",
                "disclaimer": DISCLAIMER,
            }

        batch = preprocess_for_mobilenetv2(
            image,
            scale_to_unit=not self.has_builtin_preprocessing,
        )
        raw_preds = self.model.predict(batch, verbose=0)[0]
        probs = np.asarray(raw_preds, dtype=np.float64)

        # Ensure probabilities sum to 1 if loaded model didn't end in softmax or has float drift
        prob_sum = float(np.sum(probs))
        if prob_sum > 0:
            probs = probs / prob_sum

        sorted_indices = np.argsort(probs)[::-1]
        top_k = []
        for idx in sorted_indices[:3]:
            label = self.class_labels[int(idx)]
            crop_name, disease_name = parse_plantvillage_label(label)
            top_k.append(
                {
                    "class_label": label,
                    "crop_name": crop_name,
                    "disease_name": disease_name,
                    "confidence_score": round(float(probs[int(idx)]), 4),
                }
            )

        top1 = top_k[0]
        top1_conf = top1["confidence_score"]
        top2_conf = top_k[1]["confidence_score"] if len(top_k) > 1 else 0.0
        margin = top1_conf - top2_conf

        # Out-of-distribution / unsupported crop or non-plant image check
        if top1_conf < UNSUPPORTED_CONFIDENCE_FLOOR or (
            quality_info["foliage_ratio"] < 0.05 and top1_conf < 0.80
        ):
            return {
                "status": "UNSUPPORTED",
                "predicted_class": top1["class_label"],
                "crop_name": top1["crop_name"],
                "disease_name": top1["disease_name"],
                "confidence_score": top1_conf,
                "supported_crop": False,
                "top_predictions": top_k,
                "image_quality": quality_info,
                "message": (
                    "The uploaded image could not be reliably matched to a supported crop leaf. "
                    "Please upload a clear, close-up photograph of a supported crop leaf (Tomato, Potato, Pepper, Corn, Rice, or Apple)."
                ),
                "disclaimer": DISCLAIMER,
            }

        # Uncertain result state when confidence or top-2 margin is below threshold
        if top1_conf < MIN_CONFIDENCE_THRESHOLD or margin < MIN_TOP_MARGIN:
            return {
                "status": "UNCERTAIN",
                "predicted_class": top1["class_label"],
                "crop_name": top1["crop_name"],
                "disease_name": top1["disease_name"],
                "confidence_score": top1_conf,
                "supported_crop": True,
                "top_predictions": top_k,
                "image_quality": quality_info,
                "message": (
                    f"Prediction confidence ({top1_conf * 100:.1f}%) is below the {MIN_CONFIDENCE_THRESHOLD * 100:.0f}% "
                    "reliability threshold or too close to another condition. Try retaking a sharp leaf photo in daylight "
                    "or use the Manual Symptom Checker."
                ),
                "disclaimer": DISCLAIMER,
            }

        return {
            "status": "PREDICTED",
            "predicted_class": top1["class_label"],
            "crop_name": top1["crop_name"],
            "disease_name": top1["disease_name"],
            "confidence_score": top1_conf,
            "supported_crop": True,
            "top_predictions": top_k,
            "image_quality": quality_info,
            "message": "Preliminary classification completed.",
            "disclaimer": DISCLAIMER,
        }


_SERVICE_INSTANCE: Optional[AgroCareModelService] = None


def get_model_service() -> AgroCareModelService:
    global _SERVICE_INSTANCE
    if _SERVICE_INSTANCE is None:
        _SERVICE_INSTANCE = AgroCareModelService()
    return _SERVICE_INSTANCE


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Run single-image AgroCare prediction")
    parser.add_argument("image_path", type=Path, help="Path to leaf image (JPG/PNG)")
    args = parser.parse_args()

    service = get_model_service()
    try:
        data = args.image_path.read_bytes()
        result = service.predict_image(data, filename=args.image_path.name)
        print(json.dumps(result, indent=2))
    except (OSError, ImageValidationError) as err:
        print(json.dumps({"status": "ERROR", "message": str(err)}, indent=2))
