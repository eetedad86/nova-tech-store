import uuid
from pathlib import PurePosixPath
from urllib.request import urlopen

import cloudinary
import cloudinary.api
import cloudinary.uploader

from cloudinary.utils import (
    cloudinary_url,
)

from django.core.files.base import (
    ContentFile,
)

from django.core.files.storage import (
    Storage,
)

from django.utils.deconstruct import (
    deconstructible,
)


@deconstructible
class CloudinaryMediaStorage(
    Storage
):
    def __init__(
        self,
        *args,
        **kwargs,
    ):
        super().__init__(
            *args,
            **kwargs,
        )

        cloudinary.config(
            secure=True
        )

    def _save(
        self,
        name,
        content,
    ):
        original_path = (
            PurePosixPath(name)
        )

        folder = (
            original_path
            .parent
            .as_posix()
        )

        if folder == ".":
            folder = "media"

        public_id = (
            f"{original_path.stem}-"
            f"{uuid.uuid4().hex}"
        )

        file_object = getattr(
            content,
            "file",
            content,
        )

        upload_result = (
            cloudinary.uploader.upload(
                file_object,
                folder=folder,
                public_id=public_id,
                resource_type="image",
                overwrite=False,
                unique_filename=False,
                use_filename=False,
            )
        )

        return upload_result[
            "public_id"
        ]

    def _open(
        self,
        name,
        mode="rb",
    ):
        if mode not in {
            "r",
            "rb",
        }:
            raise ValueError(
                "Cloudinary files can only "
                "be opened in read mode."
            )

        file_url = self.url(name)

        with urlopen(
            file_url
        ) as response:
            content = response.read()

        return ContentFile(
            content,
            name=name,
        )

    def delete(
        self,
        name,
    ):
        if not name:
            return

        cloudinary.uploader.destroy(
            name,
            resource_type="image",
            invalidate=True,
        )

    def exists(
        self,
        name,
    ):
        return False

    def size(
        self,
        name,
    ):
        resource = (
            cloudinary.api.resource(
                name,
                resource_type="image",
            )
        )

        return int(
            resource.get(
                "bytes",
                0,
            )
        )

    def url(
        self,
        name,
    ):
        file_url, _ = (
            cloudinary_url(
                name,
                secure=True,
                resource_type="image",
                fetch_format="auto",
                quality="auto",
            )
        )

        return file_url