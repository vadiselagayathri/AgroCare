# AgroCare Plant Disease Dataset Directory

Place the **PlantVillage** dataset inside this folder before running `train.py`.

## Recommended Folder Structure

Option A (Single folder — `train.py` splits 80% training / 20% validation automatically):
```text
ai-model/dataset/
├── Apple___Apple_scab/
├── Corn_(maize)___Common_rust_/
├── Corn_(maize)___Northern_Leaf_Blight/
├── Corn_(maize)___healthy/
├── Pepper,_bell___Bacterial_spot/
├── Pepper,_bell___healthy/
├── Potato___Early_blight/
├── Potato___Late_blight/
├── Potato___healthy/
├── Tomato___Bacterial_spot/
├── Tomato___Early_blight/
├── Tomato___Late_blight/
├── Tomato___Tomato_Yellow_Leaf_Curl_Virus/
└── Tomato___healthy/
```

Option B (Pre-split folders):
```text
ai-model/dataset/
├── train/
│   └── <class_folders>
├── val/
│   └── <class_folders>
└── real_world_test/   # Optional unseen farm photos for realistic evaluation
    └── <class_folders>
```

## Notes on Real-World Farm Images
PlantVillage images are mostly single leaves photographed on uniform studio backgrounds.
Always evaluate the trained model on `real_world_test/` images captured under natural field lighting before deploying.
