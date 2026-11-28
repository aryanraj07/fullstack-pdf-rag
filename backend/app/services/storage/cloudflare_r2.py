
import os

import boto3
from pathlib import Path
from botocore.config import Config
from botocore.exceptions import ClientError
from fastapi import UploadFile
from starlette.concurrency import run_in_threadpool


class CloudflareR2Storage:
    def __init__(self):
        account_id = os.getenv("CLOUDFLARE_R2_ACCOUNT_ID")
        access_key = os.getenv("CLOUDFLARE_R2_ACCESS_KEY_ID")
        secret_key = os.getenv("CLOUDFLARE_R2_SECRET_ACCESS_KEY")

        self.bucket_name = os.getenv("CLOUDFLARE_R2_BUCKET_NAME")

        if not all([
            account_id,
            access_key,
            secret_key,
            self.bucket_name,
        ]):
            raise ValueError("Cloudflare R2 configuration is incomplete")

        endpoint_url = os.getenv(
            "CLOUDFLARE_R2_ENDPOINT_URL",
            f"https://{account_id}.r2.cloudflarestorage.com",
        )

        self.client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name="auto",
            config=Config(
                signature_version="s3v4",
                retries={"max_attempts": 3},
            ),
        )

    async def upload_file(
        self,
        source_path:Path,
        storage_key: str,
    ) -> None:
        await run_in_threadpool(
            self.client.upload_file,
            str(source_path),
            self.bucket_name,
            storage_key,
            ExtraArgs={
                "ContentType": "application/pdf",
            },
        )

    async def download_file(
        self,
        storage_key: str,
        destination_path: str,
    ) -> None:
        await run_in_threadpool(
            self.client.download_file,
            self.bucket_name,
            storage_key,
            destination_path,
        )

    async def delete_file(self, storage_key: str) -> None:
        await run_in_threadpool(
            self.client.delete_object,
            Bucket=self.bucket_name,
            Key=storage_key,
        )

    async def file_exists(self, storage_key: str) -> bool:
        try:
            await run_in_threadpool(
                self.client.head_object,
                Bucket=self.bucket_name,
                Key=storage_key,
            )
            return True

        except ClientError as exc:
            status_code = exc.response.get(
                "ResponseMetadata", {}
            ).get("HTTPStatusCode")

            if status_code == 404:
                return False

            raise
