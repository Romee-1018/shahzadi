import importlib
import inspect
import math
from collections.abc import Mapping


class ModelUnavailableError(RuntimeError):
    pass


class ModelInferenceError(RuntimeError):
    pass


def is_model_available() -> bool:
    try:
        model_module = importlib.import_module("app.services.model")
    except Exception:
        return False
    return callable(getattr(model_module, "predict_image", None))


async def analyze_image(image_bytes: bytes, content_type: str) -> dict[str, str | float]:
    if not image_bytes or not content_type.startswith("image/"):
        raise ValueError("A valid image is required.")

    try:
        model_module = importlib.import_module("app.services.model")
    except (ImportError, ModuleNotFoundError) as error:
        raise ModelUnavailableError("The image analysis model or its dependencies are not installed.") from error

    predict_image = getattr(model_module, "predict_image", None)
    if not callable(predict_image):
        raise ModelUnavailableError("The model module must provide predict_image().")

    try:
        if inspect.iscoroutinefunction(predict_image):
            prediction = await predict_image(image_bytes, content_type)
        else:
            from starlette.concurrency import run_in_threadpool

            prediction = await run_in_threadpool(predict_image, image_bytes, content_type)
            if inspect.isawaitable(prediction):
                prediction = await prediction
    except Exception as error:
        raise ModelInferenceError("The image analysis model failed.") from error

    if not isinstance(prediction, Mapping):
        raise ModelInferenceError("The model must return a mapping.")

    diagnosis = prediction.get("diagnosis")
    risk = prediction.get("risk")
    confidence = prediction.get("confidence")
    if not isinstance(diagnosis, str) or not diagnosis.strip():
        raise ModelInferenceError("Model diagnosis must be a non-empty string.")
    if risk not in {"Low", "Medium", "High"}:
        raise ModelInferenceError("Model risk must be Low, Medium, or High.")
    try:
        confidence = float(confidence)
    except (TypeError, ValueError) as error:
        raise ModelInferenceError("Model confidence must be a number from 0 to 100.") from error
    if not math.isfinite(confidence) or not 0 <= confidence <= 100:
        raise ModelInferenceError("Model confidence must be a number from 0 to 100.")

    return {
        "diagnosis": diagnosis.strip(),
        "risk": risk,
        "confidence": confidence,
        "mode": "model",
        "disclaimer": "AI-generated screening output only; not a medical diagnosis. Consult a qualified clinician.",
    }
