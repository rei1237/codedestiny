// 탭·화면을 옮기기 전 스크롤 위치를 현재 기록 항목에 남기고, 뒤로 돌아왔을 때 되살린다.
function currentState():Record<string,unknown>{const state=window.history.state;return state&&typeof state==='object'?state:{};}

export function rememberScroll(){
 try{window.history.replaceState({...currentState(),scrollY:Math.round(window.scrollY)},'');}catch{/* 기록 상태를 못 쓰면 위치만 잃는다 */}
}

// 화면이 다 그려지기 전에는 높이가 모자라므로 몇 프레임 동안 다시 맞춘다.
export function restoreScroll(){
 const y=currentState().scrollY;
 if(typeof y!=='number'||y<=0)return;
 let tries=0;
 const step=()=>{window.scrollTo(0,y);if(Math.abs(window.scrollY-y)>2&&++tries<12)requestAnimationFrame(step);};
 requestAnimationFrame(step);
}
