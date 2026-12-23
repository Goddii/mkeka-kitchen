"""Cloudinary image uploads for the admin dish form.

Uses Cloudinary's signed upload API with only the standard library, so no
extra package is needed. Keys come from the environment (see .env.example).
"""
import hashlib
import json
import time
import urllib.error
import urllib.request
import uuid

ALLOWED_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
REQUIRED_KEYS = ("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET")
TIMEOUT_SECONDS = 20


class UploadError(Exception):
    """Raised when Cloudinary cannot store the image."""


def is_configured(config):
    """True when all three Cloudinary keys are present."""
    return all((config.get(key) or "").strip() for key in REQUIRED_KEYS)


def _signature(params, api_secret):
    """Cloudinary signature: sorted key=value pairs joined by &, then the secret, hashed with SHA-1."""
    payload = "&".join(f"{key}={params[key]}" for key in sorted(params))
    return hashlib.sha1((payload + api_secret).encode("utf-8")).hexdigest()


def _multipart(fields, file_bytes, filename, content_type):
    boundary = uuid.uuid4().hex
    parts = []
    for key, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode("utf-8")
        )
    parts.append(
        (
            f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            f"Content-Type: {content_type}\r\n\r\n"
        ).encode("utf-8")
        + file_bytes
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def upload_image(config, file_bytes, content_type):
    """Upload image bytes to Cloudinary and return {"url", "public_id"}."""
    cloud_name = (config.get("CLOUDINARY_CLOUD_NAME") or "").strip()
    api_key = (config.get("CLOUDINARY_API_KEY") or "").strip()
    api_secret = (config.get("CLOUDINARY_API_SECRET") or "").strip()
    if not (cloud_name and api_key and api_secret):
        raise UploadError("Image uploads are not set up yet. Add the Cloudinary keys on the server.")

    signed = {"timestamp": str(int(time.time()))}
    folder = (config.get("CLOUDINARY_FOLDER") or "").strip()
    if folder:
        signed["folder"] = folder

    fields = {
        **signed,
        "api_key": api_key,
        "signature": _signature(signed, api_secret),
    }
    extension = ALLOWED_TYPES.get(content_type, "jpg")
    body, body_type = _multipart(fields, file_bytes, f"dish.{extension}", content_type)
    request = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload",
        data=body,
        headers={"Content-Type": body_type},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        message = "Cloudinary rejected the image."
        try:
            detail = json.loads(err.read().decode("utf-8")).get("error", {}).get("message")
            if detail:
                message = f"Cloudinary rejected the image: {detail}"
        except (ValueError, AttributeError):
            pass
        raise UploadError(message) from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise UploadError("Could not reach Cloudinary. Try again in a moment.") from None
    except ValueError:
        raise UploadError("Cloudinary sent an unexpected reply. Try again.") from None

    url = data.get("secure_url")
    if not url:
        raise UploadError("Cloudinary did not return an image link.")
    return {"url": url, "public_id": data.get("public_id")}
