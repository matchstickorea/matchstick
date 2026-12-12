(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const getText = (url) => fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject(r.status)));
  const getJSON = (url) => fetch(url, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  /* 0 마키: banner.txt 한 줄. "화려하게"는 무지개색 */
  const RAINBOW = '화려하게';
  const paint = (t) => esc(t).replace(RAINBOW, [...RAINBOW].map((c, i) => `<span class="c${i + 1}">${c}</span>`).join(''));
  const buildMarquee = (text) => {
    const one = `<span class="marquee__item">${paint(text.trim())}</span><span class="marquee__item marquee__sep">·</span>`;
    const track = $('#marquee');
    track.innerHTML = one.repeat(6);
    track.innerHTML = track.innerHTML + track.innerHTML; // 끊김 없이 이어지도록 두 벌
  };
  buildMarquee('"심플하지만 화려하게" 됩니다.');
  getText('/banner.txt').then((t) => t.trim() && buildMarquee(t.split('\n')[0])).catch(() => {});

  /* 1 메뉴: 모바일에서 내리면 숨김, 올리면 보임 / 현재 섹션 표시 */
  const menu = $('#menu');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (window.innerWidth <= 600) menu.classList.toggle('is-hidden', y > lastY && y > 120);
    else menu.classList.remove('is-hidden');
    lastY = y;
  }, { passive: true });
  const links = document.querySelectorAll('.menu__nav a[data-sec]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-on', a.dataset.sec === e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['work', 'price', 'ask'].forEach((id) => io.observe(document.getElementById(id)));

  /* 2 히어로: 무작위로 시작해서 8초마다 천천히 바뀜 (마우스 올리면 멈춤) */
  const HERO_MS = 8000;
  getJSON('/assets/hero.json').then((nums) => {
    if (!nums.length) return;
    const pic = $('#hero');
    const base = pic.querySelector('img');
    const next = $('#heroNext');
    const btn = $('#heroPause');
    const mq = window.matchMedia('(max-width: 600px)');
    const src = (n) => (mq.matches ? `/assets/hero/mobile-${n}.jpg` : `/assets/hero/pc-${n}.jpg`);
    let i = Math.floor(Math.random() * nums.length);
    const setBase = () => {
      pic.querySelector('source').srcset = `/assets/hero/mobile-${nums[i]}.jpg`;
      base.src = `/assets/hero/pc-${nums[i]}.jpg`;
    };
    setBase();
    if (nums.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    nums.forEach((n) => { const im = new Image(); im.src = src(n); }); // 미리 불러두기
    let paused = false, hover = false;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      paused = !paused;
      btn.textContent = paused ? '▶' : '❚❚';
      btn.setAttribute('aria-label', paused ? '이미지 넘김 다시 시작' : '이미지 넘김 멈추기');
    });
    const hero = pic.parentElement;
    hero.addEventListener('mouseenter', () => { hover = true; });
    hero.addEventListener('mouseleave', () => { hover = false; });
    setInterval(() => {
      if (paused || hover || document.hidden) return;
      i = (i + 1) % nums.length;
      next.onload = () => {
        next.classList.add('is-in');
        setTimeout(() => { setBase(); next.classList.remove('is-in'); }, 1300);
      };
      next.src = src(nums[i]);
    }, HERO_MS);
  }).catch(() => {});

  /* 3 소개: intro.txt 세 줄, {연차} 자동 계산 */
  const years = new Date().getFullYear() - 2015 + 1;
  const fillIntro = (t) => {
    const [a, b, c] = t.replace(/\{연차\}/g, years).split('\n').map((s) => s.trim());
    let k = 0;
    if (a) $('#intro1').innerHTML = [...a].map((ch) => ('"“”'.includes(ch) ? `<span class="q">${k++ % 2 ? '”' : '“'}</span>` : esc(ch))).join('');
    if (b) $('#intro2').textContent = b;
    if (c) $('#intro3').textContent = c;
  };
  fillIntro(`"대충 이런 느낌"도 됩니다.\n행사 디자인 {연차}년차, 키비주얼부터 로고, 제안서까지 말 한마디면 감 잡습니다.\n행사 키비주얼 · 포스터 · 현수막 · 로고·브랜딩 · 패키지 · 기업소개서 · 제안서 · 발표자료`);
  getText('/intro.txt').then(fillIntro).catch(() => {});

  /* 4 작업: works.json, 큰 번호가 맨 앞, 세로 3칸씩 채움 */
  const grid = $('#workGrid');
  const scroller = $('#workScroll');
  let works = [];
  getJSON('/assets/works.json').then((items) => {
    works = items;
    grid.innerHTML = items.map((it, i) =>
      `<li><a href="/assets/works/${it.n}.jpg" data-i="${i}"><img src="/assets/works/${it.n}_t.jpg" alt="작업 ${it.n}" width="140" height="140" loading="${i < 21 ? 'eager' : 'lazy'}" decoding="async"></a></li>`
    ).join('');
    updateFades();
  }).catch(() => {});

  const fadeL = $('#fadeL');
  const fadeR = $('#fadeR');
  const updateFades = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    fadeL.style.opacity = scroller.scrollLeft > 4 ? 1 : 0;
    fadeR.style.opacity = scroller.scrollLeft < max - 4 ? 1 : 0;
  };
  scroller.addEventListener('scroll', updateFades, { passive: true });
  window.addEventListener('resize', updateFades);

  // 마우스로 끌어서 넘기기 (터치는 기본 스크롤)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = 0; startX = e.clientX; startLeft = scroller.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 5) scroller.classList.add('is-drag');
    scroller.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', () => {
    down = false;
    setTimeout(() => scroller.classList.remove('is-drag'), 0);
  });
  scroller.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.shiftKey) { scroller.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  scroller.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') scroller.scrollBy({ left: 300, behavior: 'smooth' });
    if (e.key === 'ArrowLeft') scroller.scrollBy({ left: -300, behavior: 'smooth' });
  });

  // 라이트박스
  const lb = $('#lb');
  const lbImg = $('#lbImg');
  let cur = 0, lastFocus = null;
  const show = (i) => {
    cur = (i + works.length) % works.length;
    lbImg.src = `/assets/works/${works[cur].n}.jpg`;
    lbImg.alt = `작업 ${works[cur].n}`;
  };
  const open = (i) => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('#lbClose').focus(); };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; lbImg.src = ''; lastFocus && lastFocus.focus(); };
  grid.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    if (moved > 5) return;
    open(+a.dataset.i);
  });
  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', () => show(cur - 1));
  $('#lbNext').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  let tx = 0;
  lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    const d = e.changedTouches[0].clientX - tx;
    if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1));
  });

  /* 5 가격: price.txt (항목 | 보조설명 | 가격), ! 로 시작하면 급행 줄 */
  const FLAME = '<svg class="flame" viewBox="0 0 14 16" aria-hidden="true"><path fill="#EF4640" d="M7 0c.6 2.6 3.2 4.2 4.6 6.6C13.4 9.7 12.7 16 7 16S.6 10.4 2.3 7.6c.5 1.6 1.4 2.4 2.4 2.6C3.9 6.4 5.8 2.6 7 0z"/></svg>';
  const fillPrice = (t) => {
    const rows = t.split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
    if (!rows.length) return;
    $('#priceList').innerHTML = rows.map((r) => {
      const rush = r.startsWith('!');
      const [name = '', note = '', val = ''] = r.replace(/^!\s*/, '').split('|').map((s) => s.trim());
      let v = esc(val);
      const m = rush && val.match(/^(.*?)\s*(\(.*\))$/);
      if (m) v = `${esc(m[1])}<small>${esc(m[2])}</small>`;
      return `<li class="${rush ? 'rush' : ''}"><span class="rc__n">${rush ? FLAME : ''}[${esc(name)}]</span><span class="rc__d">${esc(note)}</span><span class="rc__v">${v}</span></li>`;
    }).join('');
  };
  fillPrice(`메인 키비주얼 | | 30만원~\n포스터 | 단독 1종 | 20만원~\n응용 디자인 | 1건당 · 행사 제작물 바리에이션 | 3만원~\n발표자료 | 1장당 · 템플릿 별도 10만원 | 1.5만원~\n제안서 · 그 밖에 뭐든 | | 얘기해 보기\n! 급한 불 끄기 | 당일·익일 | 전체 금액 +20% (최소 5만원)`);
  getText('/price.txt').then(fillPrice).catch(() => {});

  /* 7 푸터 */
  $('#year').textContent = new Date().getFullYear();
  $('#priceYear').textContent = new Date().getFullYear();
  const copyBtn = $('#copyLink');
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('https://matchstick.kr'); } catch (e) {
      const ta = document.createElement('textarea'); ta.value = 'https://matchstick.kr'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    copyBtn.textContent = '복사됐어요';
    setTimeout(() => { copyBtn.textContent = '링크 복사'; }, 1500);
  });
})();
