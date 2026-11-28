"""
Flask Prediction API for AgroCare.
Loads the trained MobileNetV2 model once on startup and exposes POST /predict and GET /health.
"""

import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from preprocessing import ImageValidationError, MAX_FILE_SIZE_BYTES
from predict import get_model_service

load_dotenv()


def create_app(model_service=None) -> Flask:
    app = Flask(__name__)
    CORS(app)
    app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE_BYTES + 1024 * 1024  # allow multipart overhead

    # Load model once at service startup
    service = model_service if model_service is not None else get_model_service()

    @app.get("/health")
    def health():
        status = service.health_status()
        return jsonify(status), 200

    @app.post("/predict")
    def predict():
        if "image" not in request.files:
            return jsonify({
                "status": "ERROR",
                "message": "No 'image' file field found in multipart request.",
            }), 400

        file = request.files["image"]
        if not file or not file.filename:
            return jsonify({
                "status": "ERROR",
                "message": "Empty file upload.",
            }), 400

        file_bytes = file.read()
        try:
            result = service.predict_image(
                file_bytes=file_bytes,
                filename=file.filename,
                mimetype=file.mimetype or "",
            )
        except ImageValidationError as exc:
            return jsonify({
                "status": "INVALID_IMAGE",
                "message": str(exc),
            }), 400

        if result["status"] == "MODEL_NOT_CONFIGURED":
            return jsonify(result), 503

        return jsonify(result), 200

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({
            "status": "INVALID_IMAGE",
            "message": "Uploaded file exceeds maximum allowed size (5 MB).",
        }), 413

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("AI_PORT", "8000"))
    print(f"[AgroCare AI] Starting prediction service on http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
