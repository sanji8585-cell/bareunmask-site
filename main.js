(() => {
  'use strict';
  const get = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const header = get('header');
  const hero = get('.hero');
  const ko = document.documentElement.lang === 'ko';
  const koreanOriginConfirmed = false;
  if (koreanOriginConfirmed) {
    get('.source span', hero).textContent = ko ? '한국에서 만드는 마스크' : 'Made in Korea';
  }
  const dialog = get('dialog');
  const navToggles = all('header button[aria-controls]');
  const panels = (active = null) => {
    for (const toggle of navToggles) {
      const show = toggle === active;
      toggle.setAttribute('aria-expanded', String(show));
      document.getElementById(toggle.getAttribute('aria-controls')).hidden = !show;
    }
  };
  header.addEventListener('click', e => {
    const toggle = e.target.closest('[aria-controls]');
    panels(toggle?.getAttribute('aria-expanded') === 'false' ? toggle : null);
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target)) panels();
  });
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target)) panels();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const toggle = get('header [aria-expanded=true]');
    if (toggle) { panels(); toggle.focus(); }
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => panels());
  const updateLang = () => {
    all('a[hreflang]').forEach(a => a.hash = location.hash);
  };
  updateLang();
  window.addEventListener('hashchange', updateLang);
  function scrollState() {
    header.classList.toggle('scrolled', scrollY > 4);
    const current = all('main section[id]').filter(s => s.getBoundingClientRect().top <= header.offsetHeight + 40).pop();
    all('.bar nav a').forEach(a => a.classList.toggle('active', a.hash === '#' + current?.id));
  }
  window.addEventListener('scroll', scrollState, { passive:true });
  scrollState();
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) {
          if (target.getBoundingClientRect().top > innerHeight * .7) target.classList.add('enter');
          watch.unobserve(target);
        }
      }
    });
    all('.reveal').forEach(el => watch.observe(el));
  }

  const slides = all('.slide');
  const next = step => {
    const index = (Number(hero.dataset.slide) + step + slides.length) % slides.length;
    hero.dataset.slide = index;
    slides.forEach((slide, i) => {
      slide.setAttribute('aria-hidden', String(i !== index));
      get('button', slide).tabIndex = i === index ? 0 : -1;
    });
    get('.counter b').textContent = String(index + 1).padStart(2, '0');
    get('.controls [role=status]').textContent = get('.portrait', slides[index]).alt;
  };
  all('[data-step]').forEach(button => button.addEventListener('click', () => next(Number(button.dataset.step))));
  hero.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      next(e.key === 'ArrowRight' ? 1 : -1);
      if (e.target.closest('.caption')) get('.slide[aria-hidden=false] .caption').focus();
    }
  });
  let start;
  hero.addEventListener('touchstart', e => start = e.touches.length === 1 ? e.touches[0] : null, {passive:true});
  hero.addEventListener('touchend', e => {
    if (!start) return;
    const x = start.clientX - e.changedTouches[0].clientX;
    const y = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(x) > 52 && Math.abs(x) > Math.abs(y) * 1.6) next(Math.sign(x));
    start = null;
  }, {passive:true});

  const checklist = all('.brief li').map(li => li.textContent);
  const subject = ko ? '바른마스크 대량 구매·유통 문의' : 'Bareun Mask wholesale & distribution inquiry';
  function prepareInquiry(area, selection) {
    const link = get('[data-inquiry]', area);
    const title = selection ? subject + ' — ' + selection : subject;
    const body = (selection ? selection + '\r\n\r\n' : '') + checklist.join('\r\n');
    link.search = '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }
  prepareInquiry(get('#business'));
  const cards = all('.card');
  const setShade = (area, index) => {
    const card = cards[Number(area.dataset.item)];
    const photo = get('.photos',card).content.children[index];
    const image = get('img',area);
    for (const attr of ['alt','width','height','src']) image.setAttribute(attr, photo.getAttribute(attr));
    const buttons = all('.tone',area);
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)));
    const color = buttons[index].title;
    get('[data-label]',area).textContent = color;
    if (area === dialog) prepareInquiry(dialog, get('#item-name').textContent + ' · ' + color);
  };
  document.addEventListener('click', e => {
    const chip = e.target.closest('.tone');
    if (chip) setShade(chip.closest('[data-item]'), Number(chip.dataset.index));
    const trigger = e.target.closest('[data-product]');
    if (!trigger) return;
    const card = cards[trigger.dataset.product];
    dialog.dataset.item = trigger.dataset.product;
    get('.product-image',dialog).replaceChildren(get('img',card).cloneNode());
    get('.options',dialog).replaceChildren(get('.colors',card).cloneNode(true));
    get('#item-name').textContent = get('h3',card).textContent;
    get('.info p').textContent = get('template',card).content.textContent;
    setShade(dialog,Number(trigger.dataset.shade ?? get('.tone[aria-pressed=true]',card).dataset.index));
    get('img',dialog).loading = 'eager';
    dialog.showModal();
    get('.product', dialog).scrollTop = 0;
  });
  get('.close',dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  const copy = get('[data-copy]');
  let reset;
  copy.addEventListener('click', async () => {
    const list = get('.brief ul');
    const status = get('span',copy);
    const select = () => {
      const range = new Range();
      range.selectNodeContents(list);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
    };
    try {
      await navigator.clipboard.writeText(checklist.join('\n'));
      status.textContent = copy.dataset.done;
    } catch {
      select();
      if (document.execCommand('copy')) {
        window.getSelection().removeAllRanges();
        status.textContent = copy.dataset.done;
      } else status.textContent = copy.dataset.fail;
    }
    clearTimeout(reset);
    reset = setTimeout(() => status.textContent = copy.dataset.copy, 3200);
  });
})();
