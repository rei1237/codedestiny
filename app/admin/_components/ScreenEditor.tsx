"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { operatorRequest, useAdminSession, type Session } from "./AdminSession";

const destinations = {
  "#screen-edit": "/?edit=1",
  "#screen-catalog": "/?edit=catalog",
  "#screen-history": "/?edit=history",
  "#screen-qa": "/admin/screen-qa/?edit=1",
};

export function isScreenAction(href: string): href is keyof typeof destinations {
  return Object.prototype.hasOwnProperty.call(destinations, href);
}

export function canSeeContentMenu(href: string, session: Session | null) {
  return !(isScreenAction(href) || href === "/admin/copy-review") ||
    Boolean(session?.userId && session.permissions.includes("content.edit"));
}

// Only a click inside the authenticated admin shell creates a workspace.
// Nothing in the address bar, cookies or browser storage can reopen one.
export function ScreenEditorButton({ href, children, ...props }: {
  href: string; children: ReactNode; className?: string; title?: string; "aria-label"?: string;
}) {
  const session = useAdminSession();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!isScreenAction(href) || !session?.userId || !canSeeContentMenu(href, session)) return null;
  return <>
    <button type="button" {...props} onClick={() => { setFailed(false); setOpen(true); }}>{children}</button>
    {failed && <p role="alert">편집 화면을 닫았어요. 관리자 권한을 확인하고 다시 열어 주세요.</p>}
    {open && createPortal(<ScreenWorkspace src={destinations[href]} operator={session.userId}
      close={error => { setOpen(false); setFailed(error); }}/>, document.body)}
  </>;
}

function ScreenWorkspace({ src, operator, close }: { src: string; operator: string; close: (error: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const finish = useRef(close);
  finish.current = close;
  const [id] = useState(() => crypto.randomUUID());
  useLayoutEffect(() => {
    const container = dialog.current!, editor = frame.current!;
    container.showModal();
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    let pending: AbortController | undefined;
    const stop = () => finish.current(true);
    const exit = () => finish.current(false);
    const verify = () => {
      pending?.abort();
      editor.style.visibility = "hidden";
      if (document.hidden) return;
      pending = new AbortController();
      const {signal} = pending;
      operatorRequest<Session>("/api/admin/session",signal).then(next => {
        if (signal.aborted) return;
        if (!next.ok || next.userId !== operator || !next.permissions.includes("content.edit")) stop();
        else editor.style.visibility = "";
      }).catch(() => { if (!signal.aborted) stop(); });
    };
    const storage = (e: StorageEvent) => { if (e.key === "cd-operator-logout") stop(); };
    editor.addEventListener("cd-editor-exit",exit);
    editor.addEventListener("cd-editor-error",stop);
    document.addEventListener("visibilitychange",verify);
    window.addEventListener("storage",storage);
    window.addEventListener("pagehide",exit);
    return () => {
      pending?.abort();
      editor.removeEventListener("cd-editor-exit",exit);
      editor.removeEventListener("cd-editor-error",stop);
      document.removeEventListener("visibilitychange",verify);
      window.removeEventListener("storage",storage);
      window.removeEventListener("pagehide",exit);
      document.documentElement.style.overflow = previous;
      container.close();
    };
  }, [operator]);
  return <dialog ref={dialog} aria-label="화면 편집" onCancel={e => e.preventDefault()}
    style={{margin:0, padding:0, maxWidth:"none", maxHeight:"none", width:"100%", height:"100dvh", border:0, background:"#fffaf3"}}>
    <iframe ref={frame} title="운영 화면 편집" data-cd-workspace={id} data-operator-id={operator}
      sandbox="allow-scripts allow-same-origin allow-modals" referrerPolicy="no-referrer"
      style={{display:"block",width:"100%",height:"100%",border:0}} src={src}
      onLoad={event => {
        const doc = event.currentTarget.contentDocument;
        if (!doc || (doc.URL !== "about:blank" && doc.documentElement.dataset.cdWorkspace !== id)) finish.current(true);
      }}/>
  </dialog>;
}
