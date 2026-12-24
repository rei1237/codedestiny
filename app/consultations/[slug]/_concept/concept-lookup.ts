/** 점 경로로 사전 값을 찾는다. 없으면 빈 문자열. 서버(metadata)와 화면이 함께 쓴다. */
export function conceptLookup(source: unknown, key: string): string {
  let node: unknown = source;
  for (const part of key.split(".")) {
    if (!node || typeof node !== "object") return "";
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : "";
}
