/** Small lunar engraving, tinted by the owning surface. */
export default function MoonOrnament() {
  return <svg aria-hidden="true" focusable="false" width="176" height="36" viewBox="0 0 176 36"
    fill="none" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round"
    style={{display:"block", margin:"0 auto 6px", maxWidth:"100%"}}>
    <path d="M2 18h36m11 0h17m44 0h17m11 0h36M13 21q25 1 51 6m48 0q26-5 51-6" opacity=".55" />
    <path d="M43 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM133 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
    <circle cx="88" cy="18" r="17" strokeDasharray="1 3.45" opacity=".7"/>
    <path fill="currentColor" stroke="none" d="M88 5a13 13 0 1 0 13 17A12.2 12.2 0 0 1 88 5Z"/>
    <path d="M94 6q.7 5.5 5 6-4.3.5-5 6-.7-5.5-5-6 4.3-.5 5-6Z" fill="currentColor" stroke="none"/>
    <g fill="currentColor" stroke="none"><circle cx="66" cy="18" r="1.4"/><circle cx="110" cy="18" r="1.4"/><circle cx="87" cy="17" r="1"/></g>
  </svg>;
}
