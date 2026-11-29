/* Progressive enhancement only: never fetch or rewrite posts, comments or billing data. */
(() => {
  'use strict';
  const body = document.body;
  const search = document.querySelector('#header .search');
  if (search) {
    search.tabIndex = 0;
    search.setAttribute('aria-label', '블로그 검색창 열기');
    search.addEventListener('keydown', event => {
      if (event.target === search && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault(); search.click();
      }
      if (event.key === 'Escape') { search.classList.remove('on'); search.focus(); }
    });
  }
  const entry = document.querySelector('.entry-content');
  if (entry) {
    const content = entry.querySelector('.tt_article_useless_p_margin') || entry;
    const headings = Array.from(content.querySelectorAll('h1,h2,h3')).filter(node => node.textContent.trim());
    if (headings.length >= 3 && !entry.querySelector('.my-toc')) {
      const nav = document.createElement('nav');
      nav.className = 'my-toc';
      nav.setAttribute('aria-label', '읽을 차례');
      const details = document.createElement('details');
      details.open = window.matchMedia('(min-width: 901px)').matches;
      const title = document.createElement('summary');
      title.textContent = `읽을 차례 · ${headings.length}개 항목`;
      const list = document.createElement('ol');
      headings.forEach((heading, index) => {
        if (!heading.id) {
          let id = `my-section-${index + 1}`;
          while (document.getElementById(id)) id += '-part';
          heading.id = id;
        }
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${encodeURIComponent(heading.id)}`;
        link.textContent = heading.textContent.trim();
        item.append(link);
        list.append(item);
      });
      details.append(title, list);
      nav.append(details);
      entry.prepend(nav);
    }
    content.querySelectorAll('table').forEach((table, index) => {
      if (table.closest('.my-table-scroll')) return;
      const nativeWrapper = table.parentElement.classList.contains('table-wrap') ? table.parentElement : null;
      const wrapper = nativeWrapper || document.createElement('div');
      wrapper.classList.add('table-wrap', 'my-table-scroll');
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', `본문 표 ${index + 1}, 좌우로 이동하여 읽기`);
      if (!nativeWrapper) { table.before(wrapper); wrapper.append(table); }
      if ((table.rows[0]?.cells.length || 0) > 5) table.classList.add('my-table-wide');
      const hint = document.createElement('p');
      hint.className = 'my-table-hint';
      hint.textContent = '표가 잘리면 표 안에서 좌우로 밀어 읽어주세요.';
      wrapper.after(hint);
    });
    if (!document.querySelector('.my-back')) {
      const back = document.createElement('a');
      back.className = 'my-back';
      back.textContent = '← 명리학 글 목록으로';
      back.href = '/category/' + encodeURIComponent('사주 명리학 이론');
      entry.after(back);
    }
  }
  document.querySelectorAll('[data-my-play]').forEach(button => {
    const player = button.closest('.my-film-player');
    const video = player.querySelector('video');
    const status = player.querySelector('[data-my-video-status]');
    button.addEventListener('click', async () => {
      if (!video.getAttribute('src')) video.src = video.dataset.myVideo;
      else if (video.error) video.load();
      button.hidden = true;
      status.textContent = '';
      try { await video.play(); }
      catch { status.textContent = '영상을 재생하지 못했어요. 재생 버튼을 눌러 다시 시도해 주세요.'; button.hidden = false; }
    });
    video.addEventListener('error', () => { status.textContent = '영상을 불러오지 못했어요. 잠시 후 다시 재생해 주세요.'; button.hidden = false; });
  });
  // The native Tistory list pagination stays owned by the original skin script.
  if (body.id === 'tt-body-index' && new URLSearchParams(location.search).has('page')) {
    document.querySelectorAll('.my-home').forEach(section => { section.hidden = true; section.style.display = 'none'; });
    const heading = document.querySelector('#content > .post-header');
    if (heading) heading.style.display = 'block';
  }
})();
