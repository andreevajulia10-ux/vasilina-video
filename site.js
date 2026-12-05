const node = id => document.querySelector('[data-node-id="'+id+'"]');
const modal = document.querySelector('dialog');
const content = document.querySelector('#dialog-content');
const mobileView = matchMedia('(max-width:767px)');
const labels = ['Обо мне','Портфолио','Услуги','Отзывы'];
const destinations = [['2:75','2:138','26:77','2:479'],['69:86','69:169','71:268','150:100']];
function fitLayout() {
  const width = document.documentElement.clientWidth;
  document.querySelector('#desktop').style.zoom = width / 1536;
  document.querySelector('#mobile').style.zoom = width / 375;
}
fitLayout();
addEventListener('resize', fitLayout);
function activate(element, action, label) {
  if (!element) return;
  if (element.tagName !== 'BUTTON') {
    element.setAttribute('role','button');
    element.tabIndex = 0;
    element.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); element.click();}
    });
  }
  if (label) element.setAttribute('aria-label',label);
  element.addEventListener('click',action);
}
function show(panel, title) {
  modal.classList.toggle('contact-dialog', panel.classList.contains('contact-options'));
  modal.classList.toggle('navigation-dialog', panel.tagName === 'NAV');
  content.replaceChildren(panel);
  modal.setAttribute('aria-label',title);
  if (modal.open) modal.querySelector('.close').focus();
  else modal.showModal();
}
function navigate(index) {
  if (modal.open) modal.close();
  node(destinations[Number(mobileView.matches)][index]).scrollIntoView({block:'start'});
}
function contact(event) {
  const anchor = event.currentTarget.getBoundingClientRect();
  const panel = document.createElement('section');
  panel.className = 'contact-options';
  const heading = document.createElement('h2');
  heading.textContent = 'Где удобно общаться?';
  panel.append(heading);
  for (const name of ['Telegram', 'Instagram', 'ВКонтакте']) {
    const profile = document.querySelector('#desktop a[aria-label^="' + name + ' ·"]');
    const link = document.createElement('a');
    link.href = profile.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = name;
    panel.append(link);
  }
  show(panel, heading.textContent);
  const bounds = modal.getBoundingClientRect();
  const below = anchor.bottom + 8;
  const top = below + bounds.height <= innerHeight - 12 ? below : anchor.top - bounds.height - 8;
  modal.style.setProperty('--contact-top', Math.max(12, top) + 'px');
  modal.style.setProperty('--contact-left', Math.max(12, Math.min(anchor.left, innerWidth - bounds.width - 12)) + 'px');
}
document.querySelector('.close').onclick = () => modal.close();
modal.onclick = event => {if(event.target === modal) modal.close();};
activate(document.querySelector('#menu'), () => {
  const menu = document.createElement('nav');
  menu.setAttribute('aria-label','Разделы сайта');
  const flower = new Image();
  flower.src = 'assets/mobileimgImage.svg';
  flower.alt = '';
  flower.className = 'menu-flower flower';
  menu.append(flower);
  labels.forEach((label,index) => {
    const link = document.createElement('button');
    link.textContent = label;
    link.onclick = () => navigate(index);
    menu.append(link);
  });
  const booking = document.createElement('button');
  booking.type = 'button';
  booking.className = 'menu-booking';
  booking.textContent = 'Заказать съёмку';
  booking.onclick = contact;
  menu.append(booking);
  show(menu,'Меню');
});
for (const p of document.querySelectorAll('main p')) {
  const label = p.textContent.trim().replace(/\s+/g,' ');
  if (labels.includes(label) && p.closest('[data-node-id="2:10"]')) activate(p.parentElement,()=>navigate(labels.indexOf(label)),label);
  if (/^(Заказать съёмку|Записаться на съёмку|Обсудить съёмку|Обсудить рекламу)$/i.test(label)) activate(p.parentElement,contact,label);
}
function carousel(trackId,prev,next) {
  const track = node(trackId);
  track.classList.add('track');
  for (const [id,dir] of [[prev,-1],[next,1]]) {
    activate(node(id), () => {
      const card = track.querySelector('[data-name="Card"],[data-name="card"]');
      const row = card.parentElement;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      track.scrollBy({left:dir*(card.offsetWidth+gap),behavior:'smooth'});
    },dir<0?'Назад':'Дальше');
  }
}
carousel('23:519','2:291','2:286');
carousel('26:101','26:145','26:149');
carousel('141:632','71:272','71:275');
carousel('150:219','150:240','150:243');
function togglePreviewPlayback(entries) {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) {
      target.muted = true;
      target.play().catch(() => {});
    } else {
      target.pause();
    }
  }
}
const serviceVideoObserver = new IntersectionObserver(togglePreviewPlayback, { rootMargin:'180px 0px' });
const viewportPreviewObserver = new IntersectionObserver(togglePreviewPlayback);
function observeHeroReels() {
  document.querySelectorAll('.hero-reel[data-autoplay]').forEach(video => {
    video.addEventListener('playing', () => video.classList.add('is-ready'), { once:true });
    video.addEventListener('error', () => video.classList.remove('is-ready'), { once:true });
    viewportPreviewObserver.observe(video);
  });
}
if (document.querySelector('[data-vas-preloader]')?.getClientRects().length) {
  document.addEventListener('vas-preloader-ready', observeHeroReels, { once:true });
} else {
  observeHeroReels();
}
document.querySelectorAll('.film-launch video[data-autoplay]').forEach(video => viewportPreviewObserver.observe(video));
function wireServiceCards(section, templateId) {
  const fronts = section.querySelectorAll('[data-name="Card"]');
  const designs = document.getElementById(templateId).content.querySelectorAll('[data-name="Card"]');
  let active = null;
  function reveal(next) {
    if (active) {
      active.classList.remove('show-description');
      active.setAttribute('aria-expanded','false');
    }
    active = next;
    if (active) {
      active.classList.add('show-description');
      active.setAttribute('aria-expanded','true');
    }
  }
  fronts.forEach((card,index) => {
    const media = card.dataset.preview;
    if (media) {
      const video = document.getElementById('preview-' + media).content.firstElementChild.cloneNode(true);
      const coverSource = video.getAttribute('poster');
      video.removeAttribute('poster');
      video.muted = true;
      const revealVideo = () => video.classList.add('is-ready');
      video.addEventListener('loadeddata', revealVideo, { once:true });
      video.addEventListener('error', () => {
        serviceVideoObserver.unobserve(video);
        video.remove();
      }, { once:true });
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) revealVideo();
      card.prepend(video);
      if (coverSource) {
        const poster = new Image();
        poster.className = 'service-poster';
        poster.alt = '';
        poster.loading = 'lazy';
        poster.decoding = 'async';
        poster.addEventListener('error', () => poster.remove(), { once:true });
        poster.src = coverSource;
        card.prepend(poster);
      }
      serviceVideoObserver.observe(video);
    }
    const detail = designs[index].cloneNode(true);
    detail.classList.add('service-description');
    detail.removeAttribute('data-name');
    detail.id = templateId+'-'+index;
    const title = card.querySelector('p').textContent.trim();
    card.classList.add('service-card');
    const control = document.createElement('button');
    control.className = 'service-toggle';
    control.setAttribute('aria-label','Подробнее об услуге «'+title+'»');
    control.setAttribute('aria-controls',detail.id);
    control.setAttribute('aria-expanded','false');
    card.append(detail,control);
    control.addEventListener('pointerenter',event=>{
      if(event.pointerType==='mouse') reveal(control);
    });
    control.addEventListener('pointerleave',event=>{
      if(event.pointerType==='mouse' && active===control) reveal(null);
    });
    control.addEventListener('click',event=>{
      if(event.pointerType==='mouse') reveal(control);
      else reveal(active===control ? null : control);
    });
    control.addEventListener('blur',()=>{if(active===control) reveal(null);});
  });
  document.addEventListener('pointerdown',event=>{
    if(active && !active.contains(event.target)) reveal(null);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape') reveal(null);
  });
}
wireServiceCards(node('26:77'),'details');
wireServiceCards(node('71:268'),'mobile-details');

function enableMouseScrolling(track) {
  track.classList.add('service-track');
  let start = null;
  let dragging = false;
  let suppressClick = false;

  function finish(event) {
    if (!start || event.pointerId !== start.id) return;
    suppressClick = dragging;
    const id = start.id;
    start = null;
    dragging = false;
    track.classList.remove('dragging');
    if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
  }

  function move(event) {
    if (!start || event.pointerId !== start.id) return;
    if (!(event.buttons & 1)) return finish(event);
    const distance = event.clientX - start.x;
    if (!dragging && Math.abs(distance) < 5) return;
    if (!dragging) {
      dragging = true;
      track.classList.add('dragging');
      track.setPointerCapture(event.pointerId);
    }
    track.scrollLeft = start.scroll - distance / start.scale;
  }

  track.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    start = {id:event.pointerId, x:event.clientX, scroll:track.scrollLeft,
      scale:track.getBoundingClientRect().width / track.offsetWidth};
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  });
  track.addEventListener('lostpointercapture', finish);
  track.addEventListener('click', event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }
  }, true);
  track.addEventListener('wheel', event => {
    if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    const max = track.scrollWidth - track.clientWidth;
    if (event.deltaY > 0 ? track.scrollLeft >= max - 1 : track.scrollLeft <= 0) return;
    event.preventDefault();
    track.scrollLeft += event.deltaY * unit;
  }, {passive:false});
}
enableMouseScrolling(node('23:519'));
enableMouseScrolling(node('141:632'));

function markPortfolioSection() {
  const visible = node(destinations[Number(mobileView.matches)][1]);
  document.getElementById('portfolio')?.removeAttribute('id');
  visible.id = 'portfolio';
}
markPortfolioSection();
mobileView.addEventListener('change',markPortfolioSection);
if (location.hash === '#portfolio') document.getElementById('portfolio').scrollIntoView();

for (const trigger of document.querySelectorAll('.film-launch')) {
  trigger.addEventListener('click', () => {
    const player = document.querySelector('#first-film').content.firstElementChild.cloneNode(true);
    show(player, 'Мой первый фильм — Апокалипсис');
    modal.addEventListener('close', () => { player.pause(); player.remove(); }, {once:true});
    player.play().catch(() => {});
  });
}

document.querySelectorAll('.review-preview').forEach(button => {
  button.onclick = () => {
    const image = button.querySelector('img').cloneNode();
    image.className = 'review-full';
    show(image, button.getAttribute('aria-label'));
  };
});

document.querySelectorAll('.review-pages').forEach(group => {
  const slides = Array.from(group.querySelectorAll('.review-preview'));
  const counter = group.querySelector('output');
  let current = 0;
  function turn(step) {
    slides[current].hidden = true;
    current = (current + step + slides.length) % slides.length;
    slides[current].hidden = false;
    counter.textContent = (current + 1) + ' из ' + slides.length;
  }
  group.querySelector('.review-prev').onclick = () => turn(-1);
  group.querySelector('.review-next').onclick = () => turn(1);
  // On mobile, the whole review row owns the horizontal gesture.
  if (!group.closest('#desktop')) return;
  let start;
  let swiped = false;
  group.addEventListener('pointerdown', e => {
    swiped = false;
    if (e.pointerType === 'touch' && e.target.closest('.review-preview')) start = e.clientX;
  });
  group.addEventListener('pointercancel', () => { start = undefined; });
  group.addEventListener('pointerup', e => {
    if (start === undefined) return;
    const dx = e.clientX - start;
    start = undefined;
    if (Math.abs(dx) > 30) { swiped = true; turn(dx < 0 ? 1 : -1); }
  });
  group.addEventListener('click', e => {
    if (swiped && e.detail) { e.stopPropagation(); swiped = false; }
  }, true);
});
