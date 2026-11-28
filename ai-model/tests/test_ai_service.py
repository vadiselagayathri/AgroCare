import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app
from predict import AgroCareModelService


class TestAgroCareAIService(unittest.TestCase):
    def setUp(self):
        # Point to a guaranteed non-existent model path to verify honest missing-model behavior
        self.service = AgroCareModelService(
            model_path=Path("model/nonexistent_model.keras"),
            labels_path=Path("class_labels.json"),
        )
        self.app = create_app(model_service=self.service)
        self.client = self.app.test_client()

    def test_health_reports_model_not_loaded(self):
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertFalse(data["model_loaded"])
        self.assertIn("not found", data["error"].lower())

    def test_predict_missing_image_returns_400(self):
        resp = self.client.post("/predict", data={})
        self.assertEqual(resp.status_code, 400)

    def test_predict_invalid_extension_returns_400(self):
        resp = self.client.post(
            "/predict",
            data={"image": (io.BytesIO(b"not an image"), "notes.txt")},
            content_type="multipart/form-data",
        )
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
