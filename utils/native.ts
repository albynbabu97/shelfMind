import { requireOptionalNativeModule, NativeModule } from "expo-modules-core";
declare class Reader extends NativeModule<{
  progress: (value: { percent: number }) => void;
}> {
  build: number;
  version: string;
  install(
    tag: string,
    code: number,
    hash: string,
    assetId: string,
    token: string,
  ): Promise<string>;
  saveCard(path: string): Promise<boolean>;
  widgets(value: string | null): Promise<void>;
}
export const reader = requireOptionalNativeModule<Reader>("ShelfReader");
