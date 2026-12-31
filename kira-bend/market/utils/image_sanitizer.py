# MAKUTANONI_SECURE_IMAGE_SANITIZER_V1

import io
import uuid
import warnings

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_UPLOAD_BYTES = 2 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
MAX_IMAGE_DIMENSION = 6000
MAX_OUTPUT_DIMENSION = 1800

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


def sanitize_listing_image(upload):
    """
    Validate, decode, and re-encode an untrusted product image.

    Returns a Django ContentFile containing a fresh JPEG.
    The original uploaded bytes should never be saved.
    """

    if not upload:
        raise ValidationError("Please select an image.")

    if upload.size > MAX_UPLOAD_BYTES:
        raise ValidationError("Image must be 2 MB or smaller.")

    try:
        upload.seek(0)

        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)

            with Image.open(upload) as source:
                if source.format not in ALLOWED_FORMATS:
                    raise ValidationError(
                        "Only JPEG, PNG and WebP images are allowed."
                    )

                width, height = source.size

                if (
                    width <= 0
                    or height <= 0
                    or width > MAX_IMAGE_DIMENSION
                    or height > MAX_IMAGE_DIMENSION
                    or width * height > MAX_IMAGE_PIXELS
                ):
                    raise ValidationError(
                        "Image dimensions exceed the allowed limit."
                    )

                source.load()
                image = ImageOps.exif_transpose(source)

                if image.mode in ("RGBA", "LA"):
                    background = Image.new("RGB", image.size, "white")
                    background.paste(image, mask=image.getchannel("A"))
                    image = background
                elif image.mode != "RGB":
                    image = image.convert("RGB")

                image.thumbnail(
                    (MAX_OUTPUT_DIMENSION, MAX_OUTPUT_DIMENSION),
                    Image.Resampling.LANCZOS,
                )

                buffer = io.BytesIO()
                image.save(
                    buffer,
                    format="JPEG",
                    quality=82,
                    optimize=True,
                )

        filename = f"{uuid.uuid4().hex}.jpg"
        return ContentFile(buffer.getvalue(), name=filename)

    except ValidationError:
        raise
    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as exc:
        raise ValidationError(
            "The selected file is not a valid or safe image."
        ) from exc

    finally:
        try:
            upload.seek(0)
        except (OSError, ValueError):
            pass
