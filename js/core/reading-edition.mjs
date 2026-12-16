// 브라우저가 그린 유료 풀이의 글을 이 사람의 문구 판으로 바꾼다(서버 POST /api/reading-edition, worker/routes/reading-edition.js).
// 새 문구는 여기 싣지 않는다 — 그려진 글을 보내고 서버가 고쳐 준 글을 같은 자리에 넣을 뿐이다.
// 옛 판이거나 요청이 실패하면 그려 둔 글을 그대로 둔다. 접근·결제 판정과 무관하다.
const ENDPOINT = '/api/reading-edition';
const SKIP = 'script,style,svg,button,select,textarea,input,[data-reading-edition-skip]';

const language = () => { try { return String((window.cdGetCurrentLanguage && window.cdGetCurrentLanguage()) || 'ko'); } catch { return 'ko'; } };

function textNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (/[가-힣]/.test(node.data) && !node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

async function request(body) {
  const headers = { 'Content-Type': 'application/json' };
  try { const token = localStorage.getItem('fortune_auth_token'); if (token) headers.Authorization = `Bearer ${token}`; } catch { /* 쿠키로만 확인한다 */ }
  const response = await fetch(ENDPOINT, { method: 'POST', credentials: 'include', cache: 'no-store', headers, body: JSON.stringify(body) });
  return response.ok ? response.json() : null;
}

/** @param {string} featureKey @param {Element|null} root 유료 풀이가 그려진 칸 @returns {Promise<boolean>} 글을 바꿨는가 */
export async function applyReadingEdition(featureKey, root) {
  if (!root || !/^ko\b/i.test(language())) return false;
  const nodes = textNodes(root);
  if (!nodes.length) return false;
  const texts = nodes.map((node) => node.data);
  try {
    const result = await request({ featureKey, texts });
    if (!result?.ok || result.edition < 2 || result.texts?.length !== nodes.length) return false;
    // 기다리는 동안 다시 그려졌거나 다른 스크립트가 바꾼 칸은 건드리지 않는다.
    nodes.forEach((node, index) => { if (node.isConnected && node.data === texts[index]) node.data = result.texts[index]; });
    return true;
  } catch (error) {
    console.warn('[reading-edition] keeping the original copy', error?.message || error);
    return false;
  }
}
