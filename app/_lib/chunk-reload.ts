// 배포 전환 순간 이전 HTML이 사라진 청크를 요청하면 ChunkLoadError로 떨어진다. 새 HTML을 받으면
// 해결되므로 경로당 1회만 자동 새로고침한다(무한 루프 방지). app/error.tsx·app/global-error.tsx 가 함께 쓴다.
//
// 단, 다른 문서로 떠나는 중에는 바로 새로고침하지 않는다. WebKit(Safari)은 문서 간 이동이 시작되는
// 순간(새 문서가 들어오기 전) 옛 문서의 진행 중인 청크 요청을 취소하고, webpack 은 이를 ChunkLoadError 로
// 올린다. 그때 reload() 를 부르면 진행 중인 이동(로그인 뒤 결제창, 결제 확인 뒤 결과)을 덮어써 사용자가
// 떠나던 화면에 다시 남는다. 이동이 끝나면 이 문서는 사라지므로, 유예 시간이 지나도 남아 있을 때
// (이동이 취소된 경우)만 새로고침한다.

const LEAVE_GRACE_MS = 10_000;

let leavingAt = 0;

type NavigateEventLike = Event & {
  destination?: { sameDocument?: boolean };
  downloadRequest?: string | null;
};

if (typeof window !== "undefined") {
  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  if (navigation && typeof navigation.addEventListener === "function") {
    navigation.addEventListener("navigate", (event) => {
      const e = event as NavigateEventLike;
      if (e.destination?.sameDocument === false && !e.downloadRequest) leavingAt = Date.now();
    });
  }
  // 브라우저 UI(주소창·북마크·뒤로 가기·자동화 goto)가 시작한 문서 간 이동에는 navigate 이벤트가 없고,
  // Navigation API 가 없는 Safari 도 마찬가지다. beforeunload 는 둘 다 같은 시점(요청 취소 직전)에 온다.
  // 기본 동작을 막지 않으므로 확인 창은 뜨지 않는다.
  window.addEventListener("beforeunload", () => {
    leavingAt = Date.now();
  });
  window.addEventListener("pageshow", () => {
    leavingAt = 0;
  });
}

export function isChunkLoadError(error: unknown): boolean {
  const e = error as { name?: unknown; message?: unknown } | null | undefined;
  return e?.name === "ChunkLoadError" || /Loading chunk \S+ failed/i.test(String(e?.message || ""));
}

function reloadOncePerPath(): void {
  const reloadKey = `cd:chunk-reload:${window.location.pathname}`;
  try {
    if (window.sessionStorage.getItem(reloadKey)) return;
    window.sessionStorage.setItem(reloadKey, String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
}

/** 청크 로드 실패면 새로고침을 예약하고, 효과 정리 때 부를 취소 함수를 돌려준다. */
export function scheduleChunkErrorReload(error: unknown): () => void {
  if (typeof window === "undefined" || !isChunkLoadError(error)) return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const attempt = () => {
    timer = undefined;
    const wait = leavingAt ? leavingAt + LEAVE_GRACE_MS - Date.now() : 0;
    if (wait > 0) {
      timer = setTimeout(attempt, wait);
      return;
    }
    reloadOncePerPath();
  };
  attempt();
  return () => {
    if (timer !== undefined) clearTimeout(timer);
  };
}
