import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configure() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export async function uploadBoardCover(file: Buffer, boardId: string): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured.");
  }
  const client = configure();
  const folder = process.env.CLOUDINARY_FOLDER || "taskflow/boards";

  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        overwrite: true,
        invalidate: true,
        transformation: [{ width: 1600, height: 900, crop: "limit", quality: "auto", fetch_format: "auto" }],
        public_id: `board-${boardId}`,
      },
      (error, uploaded) => {
        if (error || !uploaded) {
          reject(error ?? new Error("Upload failed."));
          return;
        }
        resolve(uploaded as { secure_url: string; public_id: string });
      },
    );
    stream.end(file);
  });

  return { url: result.secure_url, publicId: result.public_id };
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!isCloudinaryConfigured() || !publicId) return;
  const client = configure();
  await client.uploader.destroy(publicId, { resource_type: "image" });
}
