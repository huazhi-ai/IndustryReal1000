(() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = $('hero-carousel'), video = $('hero-pipeline');
  const slides = [...hero.querySelectorAll('.hero-slide')];
  const tabs = [...hero.querySelectorAll('[data-slide]')];
  let current = 0;
  // Only these explicit user controls can change the cover.
  function show(index) {
    const next = (index + slides.length) % slides.length;
    if (next === current) return;
    video.pause();
    current = next;
    slides.forEach((slide,i) => { slide.hidden = i !== current; });
    tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', String(i === current)));
    if (current === 1) video.play().catch(() => { /* Native controls remain available. */ });
  }
  tabs.forEach(tab => tab.addEventListener('click', () => show(Number(tab.dataset.slide))));
  $('hero-prev').addEventListener('click', () => show(current - 1));
  $('hero-next').addEventListener('click', () => show(current + 1));
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });

  const dialog=$('sample-dialog'), dialogImage=$('sample-dialog-image');
  const taskLink=$('dialog-task');
  const groups=[
    {root:$('filmstrip'),toggle:$('film-toggle'),selector:'button[data-task]',active:!reduced.matches},
    {root:$('dynamic-samples'),toggle:$('sample-toggle'),selector:'.sample-media',active:!reduced.matches}
  ];
  const visible=new Set();
  let focused=null;
  function source(img,value){
    if (img.getAttribute('src')!==value)img.src=value;
  }
  function sync(){
    const showPage=!document.hidden&&!dialog.open;
    for(const g of groups){
      g.toggle.textContent=g.active?'暂停动图':'播放动图';
      g.toggle.setAttribute('aria-pressed',String(!g.active));
      for(const img of g.images){
        source(img,showPage&&visible.has(img)&&g.active?img.dataset.animated:img.dataset.still);
      }
    }
    if(dialog.open&&focused){
      source(dialogImage,!document.hidden&&focused.active?focused.img.dataset.animated:focused.img.dataset.still);
      $('dialog-toggle').textContent=focused.active?'暂停动图':'播放动图';
      $('dialog-toggle').setAttribute('aria-pressed',String(!focused.active));
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(item.isIntersecting)visible.add(item.target);
      else visible.delete(item.target);
    }
    sync();
  },{rootMargin:'50px 0px'});
  for(const g of groups){
    const buttons=[...g.root.querySelectorAll(g.selector)];
    g.images=buttons.map(b=>b.querySelector('img'));
    g.toggle.addEventListener('click',()=>{g.active=!g.active;sync()});
    buttons.forEach((button,index)=>{
      const img=g.images[index];
      observer.observe(img);
      button.addEventListener('click',()=>{
        const task=button.dataset.task;
        focused={img,active:g.active};
        $('sample-dialog-title').textContent=img.alt;
        dialogImage.alt=img.alt;
        $('dialog-note').textContent=task?'现场采集选例 · 5 秒循环动图':'左右双目画面 · 8 秒循环动图';
        dialog.classList.toggle('field-detail',!!task);
        taskLink.hidden=!task;
        if(task)taskLink.dataset.task=task;
        else delete taskLink.dataset.task;
        dialog.showModal();
        sync();
      });
    });
  }
  $('dialog-toggle').addEventListener('click',()=>{if(focused){focused.active=!focused.active;sync()}});
  $('dialog-close').addEventListener('click',()=>dialog.close());
  taskLink.addEventListener('click',()=>{
    const id=taskLink.dataset.task;
    if(!id)return;
    dialog.close();
    openFieldTask(id);
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{dialogImage.removeAttribute('src');focused=null;sync()});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{
    for(const g of groups)g.active=!reduced.matches;
    if(focused)focused.active=!reduced.matches;
    sync();
  });
  sync();
})();
// Draw the selected region from the decoded sheet. No additional image request.
(() => {
  const section = document.getElementById('dimensions');
  const headers = section.querySelectorAll('.dim-heads th');
  const viewer = document.getElementById('dim-dialog');
  const picture = document.getElementById('dim-focus-img');
  const ctx = picture.getContext('2d');
  let pending;
  section.addEventListener('click', async event => {
    const tile = event.target.closest('.dim-tile');
    if (!tile) return;
    const sheet = tile.closest('.dim-sheet').querySelector('img');
    const row = Number(tile.dataset.row), col = Number(tile.dataset.col);
    const header = headers[col];
    pending = tile;
    if (!sheet.complete || !sheet.naturalWidth) {
      sheet.loading = 'eager';
      try { await sheet.decode(); } catch { return; }
    }
    if (pending !== tile || viewer.open) return;
    const w = sheet.naturalWidth / 4, h = sheet.naturalHeight / 3;
    ctx.drawImage(sheet, (col % 4) * w, row * h, w, h, 0, 0, picture.width, picture.height);
    viewer.querySelector('#dim-name').textContent = header.lastElementChild.textContent;
    viewer.querySelector('#dim-en').textContent = header.firstElementChild.textContent;
    viewer.querySelector('#dim-detail').textContent = header.dataset.note;
    picture.setAttribute('aria-label',tile.getAttribute('aria-label'));
    viewer.showModal();
  });
  viewer.querySelector('#dim-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    if (e.target === viewer || e.target === picture) viewer.close();
  });
  viewer.addEventListener('close', () => { pending = null; });
})();
