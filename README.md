# AgroCare — AI-Powered Multilingual Crop Disease Management System (AG-03)

AgroCare is a full-stack agricultural assistance platform that helps farmers screen crop leaf photographs using a custom-trained **MobileNetV2 CNN (TensorFlow/Keras)**, check symptoms manually when photos are unavailable, and view verified disease guidance in **Telugu (తెలుగు)**, **English**, and **Hindi (हिन्दी)**.

> **Important Agronomic & AI Disclaimer:**
> Automated leaf classification is a **preliminary screening aid** only. PlantVillage-trained models are captured mostly on uniform studio backgrounds and may lose accuracy on cluttered field photos or unseen crop varieties. Always confirm diagnoses with your local **Krishi Vigyan Kendra (KVK)** or agriculture officer before applying any treatment.

---

## Architecture

- **Frontend (`frontend/`)**: HTML5, CSS3, Vanilla JavaScript, Fetch API (no frontend frameworks).
- **Backend (`backend/`)**: Node.js, Express.js, REST API, `mysql2`, `bcrypt`, `jsonwebtoken`, `multer`.
- **Database (`database/`)**: MySQL Community Edition (`schema.sql` & `seed.sql`, 8 relational tables).
- **AI Service (`ai-model/`)**: Python Flask prediction API (`app.py`, `predict.py`, `preprocessing.py`) + TensorFlow/Keras MobileNetV2 training pipeline (`train.py`).

---

## Prerequisites & Installation (Windows)

1. **Install Node.js (v20+ LTS)**: Download from https://nodejs.org/ and verify:
   ```powershell
   node -v
   npm.cmd -v
   ```
2. **Install Python (3.10 – 3.12 recommended for TensorFlow)**: Download from https://www.python.org/downloads/ and verify:
   ```powershell
   python --version
   pip --version
   ```
3. **Install MySQL Community Edition & MySQL Workbench**:
   Download from https://dev.mysql.com/downloads/installer/ and ensure the MySQL server service is running.

---

## 1. Database Setup (MySQL)

1. Open **MySQL Workbench** (or MySQL CLI) and run:
   - `database/schema.sql` (creates `agrocare_db` and all 8 tables with foreign keys & indexes)
   - `database/seed.sql` (populates crops, PlantVillage-aligned diseases, symptoms, English/Telugu/Hindi translations, and management recommendations)
2. Alternatively from PowerShell:
   ```powershell
   mysql -u root -p < database\schema.sql
   mysql -u root -p < database\seed.sql
   ```
3. To create an **Admin** account: register normally through `/register.html`, then promote that user in MySQL:
   ```sql
   USE agrocare_db;
   UPDATE users SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```

---

## 2. Environment Configuration

Copy `.env.example` to `.env` (in the project root or `backend/.env`) and update your MySQL credentials and `JWT_SECRET`:
```powershell
Copy-Item .env.example .env
```

---

## 3. Backend Setup (Node.js + Express)

```powershell
cd backend
npm.cmd install
npm.cmd start
```
The backend starts at `http://localhost:5000` and serves both `/api/*` endpoints and the static `frontend/` pages.

---

## 4. Python AI Service & Model Training

Install Python dependencies:
```powershell
cd ai-model
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Training the MobileNetV2 Model (Local GPU or Google Colab)

1. Download the **PlantVillage** dataset (e.g., from Kaggle or TensorFlow Datasets) and place class folders inside `ai-model/dataset/` (see `ai-model/dataset/README.md`).
2. Run training locally or upload `ai-model/train.py` + dataset to **Google Colab (T4 GPU)**:
   ```powershell
   python train.py --dataset-dir dataset --epochs 12 --fine-tune-epochs 5 --batch-size 32
   ```
   This script:
   - Applies image resizing (`224x224`), MobileNetV2 preprocessing, and data augmentation
   - Trains a transfer-learning MobileNetV2 classifier with fine-tuning
   - Saves the trained model to `ai-model/model/agrocare_mobilenetv2.keras`
   - Saves class ordering to `ai-model/class_labels.json`
   - Generates `training_curves.png`, precision/recall/F1 report, and confusion matrix in `ai-model/model/evaluation_plots/`
   - Evaluates unseen real-world images in `ai-model/dataset/real_world_test/` if present

### Starting the Python Prediction Service
```powershell
cd ai-model
python app.py
```
The AI service runs at `http://127.0.0.1:8000` and loads the `.keras` model once at startup.
> **Note:** Until a trained `.keras` model file exists at `ai-model/model/agrocare_mobilenetv2.keras`, `/predict` honestly returns `503 MODEL_NOT_CONFIGURED` instead of faking predictions.

---

## 5. Opening the Website

With MySQL, `ai-model/app.py`, and `backend/server.js` running, open:
- `http://localhost:5000`

---

## 6. Running Automated Tests

**Backend API & Workflow Tests (Node.js):**
```powershell
cd backend
npm.cmd test
```

**Python AI Service Tests:**
```powershell
cd ai-model
python -m unittest discover -s tests
```
