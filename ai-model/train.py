"""
AgroCare Plant Disease Classification Model Training Script
Compatible with Google Colab (GPU) and local Python environments.

Usage:
    python train.py --dataset-dir dataset --epochs 15 --batch-size 32
    python train.py --dataset-dir dataset --test-dir dataset/real_world_test --fine-tune-epochs 5
"""

import argparse
import json
import os
from pathlib import Path
from typing import Tuple, List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix
import tensorflow as tf


IMG_SIZE = (224, 224)
AUTOTUNE = tf.data.AUTOTUNE


def configure_gpu() -> None:
    """Enable memory growth if TensorFlow detects GPU devices (e.g., Google Colab T4)."""
    gpus = tf.config.list_physical_devices("GPU")
    if gpus:
        for gpu in gpus:
            try:
                tf.config.experimental.set_memory_growth(gpu, True)
            except RuntimeError:
                pass
        print(f"[INFO] GPU detected and configured: {[g.name for g in gpus]}")
    else:
        print("[INFO] No GPU detected. Training will run on CPU.")


def load_datasets(
    dataset_dir: Path,
    batch_size: int,
    val_split: float = 0.2,
    seed: int = 42,
) -> Tuple[tf.data.Dataset, tf.data.Dataset, List[str]]:
    """Load PlantVillage dataset from either pre-split train/val folders or a single root."""
    train_dir = dataset_dir / "train"
    val_dir = dataset_dir / "val"

    if train_dir.is_dir() and val_dir.is_dir():
        print(f"[INFO] Loading pre-split datasets from {train_dir} and {val_dir}")
        train_ds = tf.keras.utils.image_dataset_from_directory(
            train_dir,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="int",
            shuffle=True,
            seed=seed,
        )
        val_ds = tf.keras.utils.image_dataset_from_directory(
            val_dir,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="int",
            shuffle=False,
        )
        class_names = train_ds.class_names
    else:
        print(f"[INFO] Splitting dataset at {dataset_dir} ({int((1 - val_split) * 100)}/{int(val_split * 100)})")
        train_ds = tf.keras.utils.image_dataset_from_directory(
            dataset_dir,
            validation_split=val_split,
            subset="training",
            seed=seed,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="int",
        )
        val_ds = tf.keras.utils.image_dataset_from_directory(
            dataset_dir,
            validation_split=val_split,
            subset="validation",
            seed=seed,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="int",
        )
        class_names = train_ds.class_names

    if not class_names:
        raise RuntimeError(f"No class folders found inside {dataset_dir}")

    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)
    return train_ds, val_ds, class_names


def build_mobilenetv2_model(num_classes: int, learning_rate: float = 1e-3) -> Tuple[tf.keras.Model, tf.keras.Model]:
    """Construct MobileNetV2 transfer learning model with built-in augmentation and preprocessing."""
    data_augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal_and_vertical"),
            tf.keras.layers.RandomRotation(0.2),
            tf.keras.layers.RandomZoom(0.15),
            tf.keras.layers.RandomContrast(0.15),
        ],
        name="data_augmentation",
    )

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(*IMG_SIZE, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = tf.keras.Input(shape=(*IMG_SIZE, 3), name="image_input")
    x = data_augmentation(inputs)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    x = tf.keras.layers.Dense(256, activation="relu")(x)
    x = tf.keras.layers.Dropout(0.2)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="predictions")(x)

    model = tf.keras.Model(inputs, outputs, name="AgroCare_MobileNetV2")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model, base_model


def plot_training_history(history_dict: dict, output_path: Path) -> None:
    """Save accuracy and loss curves for training and validation splits."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    epochs_range = range(1, len(history_dict["accuracy"]) + 1)

    plt.figure(figsize=(12, 5))
    plt.subplot(1, 2, 1)
    plt.plot(epochs_range, history_dict["accuracy"], label="Training Accuracy")
    plt.plot(epochs_range, history_dict["val_accuracy"], label="Validation Accuracy")
    plt.title("AgroCare Training & Validation Accuracy")
    plt.xlabel("Epoch")
    plt.ylabel("Accuracy")
    plt.legend()
    plt.grid(alpha=0.3)

    plt.subplot(1, 2, 2)
    plt.plot(epochs_range, history_dict["loss"], label="Training Loss")
    plt.plot(epochs_range, history_dict["val_loss"], label="Validation Loss")
    plt.title("AgroCare Training & Validation Loss")
    plt.xlabel("Epoch")
    plt.ylabel("Loss")
    plt.legend()
    plt.grid(alpha=0.3)

    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close()
    print(f"[INFO] Saved training curves to {output_path}")


def evaluate_and_save_metrics(
    model: tf.keras.Model,
    dataset: tf.data.Dataset,
    class_names: List[str],
    output_dir: Path,
    split_name: str = "validation",
) -> None:
    """Compute precision, recall, F1-score, and save confusion matrix plot."""
    output_dir.mkdir(parents=True, exist_ok=True)
    y_true = []
    y_pred = []

    for images, labels in dataset:
        probs = model.predict(images, verbose=0)
        preds = np.argmax(probs, axis=1)
        y_true.extend(labels.numpy().tolist())
        y_pred.extend(preds.tolist())

    report = classification_report(
        y_true,
        y_pred,
        target_names=class_names,
        digits=4,
        zero_division=0,
    )
    print(f"\n=== Classification Report ({split_name}) ===\n{report}")
    (output_dir / f"{split_name}_classification_report.txt").write_text(report, encoding="utf-8")

    cm = confusion_matrix(y_true, y_pred)
    fig_size = max(8, len(class_names) * 0.65)
    plt.figure(figsize=(fig_size, fig_size))
    plt.imshow(cm, interpolation="nearest", cmap=plt.cm.Greens)
    plt.title(f"Confusion Matrix ({split_name})")
    plt.colorbar()
    tick_marks = np.arange(len(class_names))
    plt.xticks(tick_marks, class_names, rotation=60, ha="right", fontsize=8)
    plt.yticks(tick_marks, class_names, fontsize=8)
    plt.ylabel("True Label")
    plt.xlabel("Predicted Label")
    plt.tight_layout()
    cm_path = output_dir / f"{split_name}_confusion_matrix.png"
    plt.savefig(cm_path, dpi=150)
    plt.close()
    print(f"[INFO] Saved confusion matrix to {cm_path}")


def test_unseen_images(model: tf.keras.Model, test_dir: Path, class_names: List[str], output_dir: Path) -> None:
    """Evaluate model on unseen / real-world farm photographs."""
    if not test_dir.is_dir():
        print(f"[WARN] Unseen test directory not found at {test_dir}; skipping.")
        return

    print(f"[INFO] Evaluating on unseen images in {test_dir}...")
    test_ds = tf.keras.utils.image_dataset_from_directory(
        test_dir,
        image_size=IMG_SIZE,
        batch_size=16,
        label_mode="int",
        shuffle=False,
    )
    evaluate_and_save_metrics(model, test_ds, class_names, output_dir, split_name="unseen_real_world")


def save_class_labels(class_names: List[str], output_path: Path) -> None:
    payload = {
        "trained": True,
        "num_classes": len(class_names),
        "classes": class_names,
    }
    output_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[INFO] Saved {len(class_names)} class labels to {output_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train AgroCare Plant Disease MobileNetV2 Model")
    parser.add_argument("--dataset-dir", type=Path, default=Path("dataset"))
    parser.add_argument("--model-out", type=Path, default=Path("model/agrocare_mobilenetv2.keras"))
    parser.add_argument("--labels-out", type=Path, default=Path("class_labels.json"))
    parser.add_argument("--plots-dir", type=Path, default=Path("model/evaluation_plots"))
    parser.add_argument("--test-dir", type=Path, default=Path("dataset/real_world_test"))
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--fine-tune-epochs", type=int, default=5)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()

    configure_gpu()
    train_ds, val_ds, class_names = load_datasets(args.dataset_dir, args.batch_size)
    print(f"[INFO] Found {len(class_names)} classes: {class_names}")

    model, base_model = build_mobilenetv2_model(num_classes=len(class_names), learning_rate=1e-3)
    args.model_out.parent.mkdir(parents=True, exist_ok=True)

    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(args.model_out),
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
    ]

    print("[INFO] Stage 1: Training classification head with frozen MobileNetV2 backbone...")
    hist1 = model.fit(train_ds, validation_data=val_ds, epochs=args.epochs, callbacks=callbacks)

    combined_history = {k: list(v) for k, v in hist1.history.items()}

    if args.fine_tune_epochs > 0:
        print("[INFO] Stage 2: Fine-tuning top layers of MobileNetV2...")
        base_model.trainable = True
        for layer in base_model.layers[:-30]:
            layer.trainable = False

        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
            loss="sparse_categorical_crossentropy",
            metrics=["accuracy"],
        )
        hist2 = model.fit(train_ds, validation_data=val_ds, epochs=args.fine_tune_epochs, callbacks=callbacks)
        for k in combined_history:
            combined_history[k].extend(hist2.history.get(k, []))

    # Load best checkpoint before final save & evaluation
    if args.model_out.exists():
        model = tf.keras.models.load_model(args.model_out)
    else:
        model.save(args.model_out)

    save_class_labels(class_names, args.labels_out)
    plot_training_history(combined_history, args.plots_dir / "training_curves.png")
    evaluate_and_save_metrics(model, val_ds, class_names, args.plots_dir, split_name="validation")
    test_unseen_images(model, args.test_dir, class_names, args.plots_dir)
    print(f"[DONE] Model saved to {args.model_out}")


if __name__ == "__main__":
    main()
