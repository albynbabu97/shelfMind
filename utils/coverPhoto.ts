import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";

// Keep photos small enough for the existing Firestore book document and list reads.
export async function prepareCover(asset: ImagePickerAsset) {
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    const scale = Math.min(1, 420 / asset.width, 630 / asset.height);
    if (scale < 1)
      context.resize({ width: Math.max(1, Math.round(asset.width * scale)) });
    const image = await context.renderAsync();
    try {
      for (const compress of [0.82, 0.58, 0.36]) {
        const { base64 } = await image.saveAsync({
          format: SaveFormat.JPEG,
          compress,
          base64: true,
        });
        if (base64 && base64.length <= 150000)
          return "data:image/jpeg;base64," + base64;
      }
      throw new Error("Cover exceeds size limit");
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
