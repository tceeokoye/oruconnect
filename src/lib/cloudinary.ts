import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function getCloudinaryTimestamp(): Promise<number> {
  try {
    const response = await fetch("https://api.cloudinary.com", {
      method: "HEAD",
      cache: "no-store",
    });
    const serverDate = response.headers.get("date");
    if (serverDate) {
      const timestamp = Math.floor(Date.parse(serverDate) / 1000);
      if (Number.isFinite(timestamp)) return timestamp;
    }
  } catch (error) {
    console.warn("Could not synchronize Cloudinary timestamp:", error);
  }

  return Math.floor(Date.now() / 1000);
}

export default cloudinary;
