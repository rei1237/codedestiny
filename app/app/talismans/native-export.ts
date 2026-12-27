import type { ScreenSize, WallpaperTarget } from "./wallpaper-fit";

type NativeExports = {
  getScreenInfo?: () => Promise<ScreenSize>;
  exportImage: (input: { action: string; base64: string; fileName: string; target: WallpaperTarget }) => Promise<{ status: string }>;
};
export function nativeExports(): NativeExports | undefined {
  return (window as unknown as { Capacitor?: { Plugins?: { CodeDestinyWallpaper?: NativeExports } } }).Capacitor?.Plugins?.CodeDestinyWallpaper;
}
export function platform(): string {
  return (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor?.getPlatform?.() || "web";
}
export function base64Of(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("IMAGE_READ_FAILED"));
    reader.readAsDataURL(file);
  });
}
