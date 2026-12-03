const rail = document.querySelector('.rail');
const dots = document.querySelector('.dots');
const prev = document.querySelector('.prev');
const next = document.querySelector('.next');
const caption = document.querySelector('.caption');
const tones = ['#d6cace','#c5cbd3','#ded5cf','#bfcfe2','#ded0d5'];
const media = document.querySelector("#wedding-media, #advertising-media, #events-media")?.content.children;
const items = media ? Array.from(media, el => el.dataset.title || (el.tagName === "VIDEO" ? "Юрий и Дарья" : "Фото")) : ['Фото','Видео','Фото','Фото','Видео','Фото','Видео','Фото','Фото','Видео'];
let active = document.body.classList.contains('events') ? 2 : 3;

const galleryMotion = matchMedia('(prefers-reduced-motion: reduce)');
const swipeLayout = matchMedia('(max-width:767px), (hover:none) and (pointer:coarse) and (orientation:landscape) and (max-height:540px)');
const openedPreviews = new WeakSet();
let galleryOpened = false;

function revealPreviews() {
  if (galleryMotion.matches || !Element.prototype.animate) return;
  const slides = Array.from(rail.children);
  const opening = swipeLayout.matches
    ? [slides[active]]
    : galleryOpened ? [] : slides.slice(Math.max(active - 2, 0), active + 3);
  galleryOpened = true;
  opening.forEach((slide, position) => {
    const preview = slide?.querySelector('.frame > :is(img, video)');
    if (!preview || openedPreviews.has(preview)) return;
    openedPreviews.add(preview);
    preview.animate([
      {clipPath: 'inset(48% 0 round 5px)', opacity: .7},
      {clipPath: 'inset(0 0 round 5px)', opacity: 1}
    ], {duration: 620, delay: swipeLayout.matches ? 0 : position * 80,
      easing: 'cubic-bezier(.22,.72,.24,1)', fill: 'backwards'});
  });
}

function select(index) {
  active = Math.max(0, Math.min(items.length - 1, index));
  rail.style.setProperty('--rail-shift', (-active * 100/items.length)+'%');
  Array.from(rail.children).forEach((slide, i) => {
    const offset = active - i;
    slide.style.setProperty('--depth', items.length - Math.abs(offset));
    slide.style.setProperty('--angle', offset * 60 + 'deg');
    slide.style.setProperty('--scale', offset === 0 ? 1 : 0.85);
    const video = slide.querySelector('video');
    if (video && i !== active) video.pause();
    slide.classList.toggle('active', i === active);
    slide.classList.toggle('outside', Math.abs(offset) > 2);
    dots.children[i].setAttribute('aria-current', String(i === active));
  });
  caption.textContent = items[active]+' · '+(active+1)+' из '+items.length;
  prev.disabled = active===0;
  next.disabled = active===items.length-1;
  revealPreviews();
}

function enableFilmFullscreen(video, frame, index) {
  const play = document.createElement('button');
  play.className = 'film-start';
  play.type = 'button';
  play.textContent = '▶';
  play.setAttribute('aria-label', 'Смотреть на весь экран — ' + items[index]);
  frame.append(play);
  const dialog = document.createElement('dialog');
  dialog.className = 'film-screen';
  const close = document.createElement('button');
  close.textContent = 'Закрыть';
  close.onclick = () => dialog.close();
  dialog.append(close);
  document.body.append(dialog);

  function reset() {
    video.pause();
    play.hidden = false;
  }
  dialog.addEventListener('close', () => {
    frame.prepend(video);
    reset();
    play.focus();
  });
  function expandInPage() {
    if (play.hidden && !dialog.open) {
      dialog.prepend(video);
      dialog.showModal();
      video.play().catch(() => {});
    }
  }
  play.onclick = event => {
    event.stopPropagation();
    select(index);
    play.hidden = true;
    if (video.requestFullscreen && document.fullscreenEnabled) {
      video.requestFullscreen().catch(expandInPage);
    } else if (video.webkitEnterFullscreen) {
      try { video.webkitEnterFullscreen(); } catch { expandInPage(); }
    } else {
      expandInPage();
    }
    video.play().catch(() => { if (!dialog.open && !document.fullscreenElement) reset(); });
  };
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !dialog.open) reset();
  });
  video.addEventListener('webkitendfullscreen', reset);
  video.addEventListener('ended', () => {
    if (dialog.open) dialog.close();
    else if (document.fullscreenElement === video) document.exitFullscreen().catch(() => {});
    else reset();
  });
}

items.forEach((type,i)=>{
  const slide = document.createElement('div');
  slide.className = 'slide';
  const frame = document.createElement(media?.[i].tagName === 'VIDEO' ? 'div' : 'button');
  frame.className = 'frame';
  frame.tabIndex = -1;
  frame.style.setProperty('--tone',tones[i%tones.length]);
  const label = document.createElement('span');
  label.textContent = type;
  if (media) {
    const item = media[i].cloneNode(true);
    frame.style.setProperty('--ratio', item.width / item.height);
    frame.append(item);
    if (item.tagName === 'VIDEO') enableFilmFullscreen(item, frame, i);
  } else {
    frame.append(label);
  }
  frame.onclick = ()=>select(i);
  const description = document.createElement('span');
  description.className = 'slide-caption';
  description.textContent = type + ' · ' + (i + 1) + ' из ' + items.length;
  description.setAttribute('aria-hidden', 'true');
  slide.append(frame, description);
  rail.append(slide);
  const dot = document.createElement('button');
  dot.setAttribute('aria-label',type+', слайд '+(i+1));
  dot.onclick = ()=>select(i);
  dots.append(dot);
});
prev.onclick = ()=>select(active-1);
next.onclick = ()=>select(active+1);
document.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft') select(active-1);
  if(event.key==='ArrowRight') select(active+1);
});
let start;
rail.addEventListener('touchstart',event=>{start=event.touches[0].clientX},{passive:true});
rail.addEventListener('touchend',event=>{
  const dx=event.changedTouches[0].clientX-start;
  if(Math.abs(dx)>35){event.preventDefault();select(active-Math.sign(dx));}
},{passive:false});
select(active);

let mouseDrag = null;
let ignoreMouseClick = false;
rail.addEventListener('pointerdown', event => {
  if (event.target.tagName === 'VIDEO' || event.pointerType !== 'mouse' || event.button !== 0) return;
  ignoreMouseClick = false;
  mouseDrag = { id: event.pointerId, x: event.clientX };
  event.target.setPointerCapture(event.pointerId);
  rail.classList.add('is-dragging');
});
rail.addEventListener('pointerup', event => {
  if (mouseDrag?.id !== event.pointerId) return;
  const distance = event.clientX - mouseDrag.x;
  if (Math.abs(distance) >= 32) {
    ignoreMouseClick = true;
    select(active - Math.sign(distance));
  }
  endMouseDrag(event);
});
function endMouseDrag(event) {
  if (mouseDrag?.id === event.pointerId) {
    mouseDrag = null;
    rail.classList.remove('is-dragging');
  }
}
rail.addEventListener('lostpointercapture', endMouseDrag);
rail.addEventListener('pointercancel', endMouseDrag);
rail.addEventListener('dragstart', event => event.preventDefault());
rail.addEventListener('click', event => {
  if (ignoreMouseClick && event.detail) {
    ignoreMouseClick = false;
    event.stopPropagation();
    event.preventDefault();
  }
}, true);

let wheelDistance = 0;
let lastWheel = -Infinity;
let lastSlide = -Infinity;
rail.addEventListener('wheel', event => {
  if (event.ctrlKey || !matchMedia('(any-pointer:fine)').matches) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta || (delta > 0 && next.disabled) || (delta < 0 && prev.disabled)) return;
  event.preventDefault();
  if (event.timeStamp - lastWheel > 160 || Math.sign(wheelDistance) !== Math.sign(delta)) wheelDistance = 0;
  lastWheel = event.timeStamp;
  if (lastWheel - lastSlide < 300) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
  wheelDistance += delta * unit;
  if (Math.abs(wheelDistance) >= 24) {
    select(active + Math.sign(wheelDistance));
    lastSlide = lastWheel;
    wheelDistance = 0;
  }
}, { passive: false });
