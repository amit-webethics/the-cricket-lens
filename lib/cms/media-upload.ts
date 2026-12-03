export const MAX_IMAGE_UPLOAD_MB = 4;
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024;

// Allow room for multipart headers and image metadata within Vercel's request limit.
export const MAX_IMAGE_UPLOAD_REQUEST_BYTES = MAX_IMAGE_UPLOAD_BYTES + 64 * 1024;
