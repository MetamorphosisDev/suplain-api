
import { Readable } from "node:stream";
import cloudinary from "../config/cloudinary.js";

export const uploadImage = (
  file: Express.Multer.File,
  folder: string
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error) return reject(error);

        if (!result) return reject(new Error("Upload gambar gagal."));

        resolve(result.secure_url);
      }
    );

    Readable.from(file.buffer).pipe(stream);
  });
};
