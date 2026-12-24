# S3-compatible object storage setup

The media API uses short-lived presigned PUT and GET URLs. Configure a private S3-compatible bucket (AWS S3, Cloudflare R2 with S3 API, or another compatible service).

## Environment
- `S3_ENDPOINT`: provider's S3-compatible endpoint.
- `S3_REGION`: region or provider-specific value (for R2, commonly `auto`).
- `S3_BUCKET`: private bucket name.
- `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`: least-privilege credentials.

## Browser CORS
Allow your app's exact origin and these operations:
- Allowed methods: `PUT`, `GET`, `HEAD`.
- Allowed headers: `Content-Type`, `x-amz-*`.
- Expose headers: `ETag`.
- Avoid wildcard origins in production.

The bucket should remain private. The app creates signed URLs that expire after five minutes. Do not set public-read ACLs.

## Upload validation
The API allows selected image/video MIME types and a maximum of 100 MB, then verifies object size and content-type metadata using a server-side HEAD request before creating the database record. MIME metadata is not a full malware scan or deep file signature inspection; add a scanning pipeline before accepting untrusted public uploads at scale.
