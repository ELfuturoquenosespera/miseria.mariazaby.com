(() => {
  'use strict';
  const dialog = document.querySelector('#presentation-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector('h2');
  const image = dialog.querySelector('#presentation-viewer-image');
  const imageButton = dialog.querySelector('[data-image-expand]');
  const video = dialog.querySelector('video');
  const previous = dialog.querySelector('[data-prev]');
  const next = dialog.querySelector('[data-next]');
  const close = dialog.querySelector('[data-close]');
  const expand = dialog.querySelector('[data-expand]');
  const caption = dialog.querySelector('#presentation-viewer-caption');
  const counter = dialog.querySelector('[data-counter]');
  const thumbs = dialog.querySelector('.presentation-viewer__thumbs');
  let items = [], index = 0, opener = null, city = '', touchStart = null;

  function stopVideo() {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function setExpanded(value) {
    dialog.classList.toggle('is-expanded', value);
    expand.setAttribute('aria-pressed', String(value));
    expand.setAttribute('aria-label', value ? 'Reducir tamaño' : 'Ampliar elemento');
    expand.title = value ? 'Reducir tamaño' : 'Ampliar elemento';
    imageButton.setAttribute('aria-label', value ? 'Reducir imagen' : 'Ampliar imagen');
  }
  function render() {
    const item = items[index];
    stopVideo();
    const isVideo = item.kind === 'video';
    video.hidden = !isVideo;
    imageButton.hidden = isVideo;
    if (isVideo) {
      image.removeAttribute('src');
      video.src = item.src;
      video.setAttribute('aria-label', `${city}: ${item.label}`);
    } else {
      image.alt = `${city}: ${item.label}`;
      image.src = item.src;
    }
    caption.textContent = item.label;
    counter.textContent = `${index + 1} / ${items.length}`;
    previous.disabled = next.disabled = items.length <= 1;
    const buttons = Array.from(thumbs.children);
    buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    const active = buttons[index];
    if (active && thumbs.clientWidth) {
      const a = active.getBoundingClientRect(), t = thumbs.getBoundingClientRect();
      if (a.left < t.left || a.right > t.right) thumbs.scrollLeft += a.left - t.left - (t.width - a.width) / 2;
    }
  }
  function move(delta) {
    if (items.length < 2) return;
    index = (index + delta + items.length) % items.length;
    render();
  }
  function buildThumbs() {
    thumbs.replaceChildren();
    if (items.length < 2) return;
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Ver ${item.label.toLowerCase()}`);
      if (item.kind === 'video') {
        button.className = 'video-thumb';
        button.textContent = '▶ Vídeo';
      } else {
        const thumb = document.createElement('img');
        thumb.alt = '';
        thumb.loading = 'lazy';
        thumb.src = item.src;
        button.append(thumb);
      }
      button.addEventListener('click', () => { index = i; render(); });
      thumbs.append(button);
    });
  }
  document.querySelectorAll('[data-gallery-open]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const card = link.closest('[data-presentation]');
      city = card.querySelector('h2').textContent.trim();
      const date = card.querySelector('time').textContent.trim();
      items = [{src:link.href, kind:'image', label:'Cartel de presentación'}, ...Array.from(card.querySelectorAll('[data-gallery-items] a'), a => ({src:a.href,kind:a.dataset.kind,label:a.textContent.trim()}))];
      index = 0;
      title.textContent = `${city} · ${date}`;
      setExpanded(false);
      buildThumbs();
      dialog.showModal();
      document.body.classList.add('presentation-gallery-open');
      render();
      close.focus();
    });
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  close.addEventListener('click', () => dialog.close());
  const toggle = () => setExpanded(!dialog.classList.contains('is-expanded'));
  expand.addEventListener('click', toggle);
  imageButton.addEventListener('click', toggle);
  dialog.addEventListener('cancel', event => {
    if (dialog.classList.contains('is-expanded')) { event.preventDefault(); setExpanded(false); }
  });
  dialog.addEventListener('close', () => {
    stopVideo(); image.removeAttribute('src'); thumbs.replaceChildren();
    document.body.classList.remove('presentation-gallery-open');
    setExpanded(false);
    if (opener) opener.focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.target === video) return; // Las flechas del vídeo controlan la reproducción.
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  imageButton.addEventListener('touchstart', event => { const t = event.changedTouches[0]; touchStart = {x:t.clientX,y:t.clientY}; }, {passive:true});
  imageButton.addEventListener('touchend', event => {
    if (!touchStart) return;
    const t = event.changedTouches[0], dx = t.clientX-touchStart.x, dy = t.clientY-touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)*1.5) { event.preventDefault(); move(dx < 0 ? 1 : -1); }
  }, {passive:false});
})();
