(() => {
  const list = document.querySelector('#postList');
  const search = document.querySelector('#search');
  const tabs = [...document.querySelectorAll('.feed-tab')];
  const empty = document.querySelector('#emptyState');
  const toast = document.querySelector('#toast');
  let activeFilter = 'all';
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('visible'), 2200);
  };
  const applyFilters = () => {
    const term = search.value.trim().toLowerCase();
    let visible = 0;
    list.querySelectorAll('.post-card').forEach((card) => {
      const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
      const matchesSearch = !term || `${card.dataset.search} ${card.textContent}`.toLowerCase().includes(term);
      card.hidden = !(matchesCategory && matchesSearch);
      if (!card.hidden) visible++;
    });
    empty.hidden = visible > 0;
  };
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.toggle('selected', item === tab));
    activeFilter = tab.dataset.filter;
    applyFilters();
  }));
  search.addEventListener('input', applyFilters);
  document.querySelector('#clearSearch').addEventListener('click', () => {
    search.value = '';
    activeFilter = 'all';
    tabs.forEach((tab) => tab.classList.toggle('selected', tab.dataset.filter === 'all'));
    applyFilters();
    search.focus();
  });
  list.addEventListener('click', (event) => {
    const like = event.target.closest('.like');
    const save = event.target.closest('.save');
    if (like) {
      like.classList.toggle('is-liked');
      const count = like.querySelector('b');
      count.textContent = Number(count.textContent) + (like.classList.contains('is-liked') ? 1 : -1);
      like.querySelector('span').textContent = like.classList.contains('is-liked') ? '♥' : '♡';
    }
    if (save) {
      save.classList.toggle('is-saved');
      save.textContent = save.classList.contains('is-saved') ? '▣' : '⌑';
      showToast(save.classList.contains('is-saved') ? 'Saved to your fan bookmarks.' : 'Removed from your bookmarks.');
    }
  });
  document.querySelectorAll('.rsvp').forEach((button) => button.addEventListener('click', () => {
    const joined = button.classList.toggle('joined');
    button.textContent = joined ? '✓' : '＋';
    showToast(joined ? 'You’re on the list. See you there!' : 'You left this event.');
  }));
  const banner = document.querySelector('.mv-banner');
  const previews = [
    {
      "title": "IVE — After LIKE",
      "src": "https://video-ssl.itunes.apple.com/itunes-assets/Video211/v4/fd/0e/65/fd0e659b-b216-0cd7-f78c-5a19fe73722f/mzvf_7187009350498719404.1920w.h264lc.U.p.m4v"
    },
    {
      "title": "BABYMONSTER — SHEESH",
      "src": "https://video-ssl.itunes.apple.com/itunes-assets/Video221/v4/74/b7/02/74b70277-d050-47c4-693c-c0ae006ecf10/mzvf_2667522131399376493.1920w.h264lc.U.p.m4v"
    },
    {
      "title": "BTS — Dynamite",
      "src": "https://video-ssl.itunes.apple.com/itunes-assets/Video122/v4/93/63/31/93633131-d689-2624-acbb-915ece6ea64b/mzvf_6877246918315942679.1920w.h264lc.U.p.m4v"
    },
    {
      "title": "CORTIS — REDRED",
      "start": 14,
      "src": "https://video-ssl.itunes.apple.com/itunes-assets/Video221/v4/14/88/09/14880939-ee98-adff-61af-b18b9b582a37/mzvf_3861112531523517565.1920w.h264lc.U.p.m4v"
    }
  ];
  let current;
  let next;
  let index = 0;
  let inView = false;
  let sound = false;
  let switching = false;
  let failures = 0;
  let retry;
  const visible = () => inView && !document.hidden;

  function prepare() {
    const clip = previews[index];
    index = (index + 1) % previews.length;
    const video = document.createElement('video');
    video.className = 'native-preview';
    const start = clip.start || 0;
    video.dataset.clipStart = start;
    video.setAttribute('aria-label', clip.title);
    video.defaultMuted = true;
    video.muted = true;
    video.autoplay = !current;
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.addEventListener('playing', () => {
      if (video !== next) return;
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => reveal(video));
      else requestAnimationFrame(() => requestAnimationFrame(() => reveal(video)));
    });
    video.addEventListener('timeupdate', () => {
      if (video !== current || !visible()) return;
      if (!next && !retry && video.currentTime - start >= 4) prepare();
      if (video.currentTime - start >= 8.6) startNext();
    });
    video.addEventListener('ended', startNext);
    video.addEventListener('error', () => {
      if (video !== next) return;
      video.remove();
      next = null;
      switching = false;
      clearTimeout(retry);
      retry = setTimeout(() => {
        retry = null;
        if (visible() && !next) startNext();
      }, ++failures < previews.length ? 300 : 8000);
    });
    next = video;
    banner.append(video);
    video.src = start ? `${clip.src}#t=${start}` : clip.src;
  }

  function startNext() {
    if (!visible() || switching || retry) return;
    if (!next) prepare();
    switching = true;
    next.play().catch(() => { switching = false; });
  }

  function reveal(video) {
    if (video !== next || !visible()) return;
    const previous = current;
    current = video;
    next = null;
    switching = false;
    failures = 0;
    if (previous) previous.muted = true;
    video.classList.add('show');
    if (sound) enableSound();
    if (previous) setTimeout(() => {
      previous.pause();
      previous.remove();
      previous.removeAttribute('src');
      previous.load();
    }, 450);
  }

  function enableSound() {
    const video = current || next;
    if (!video || !visible()) return;
    sound = true;
    video.muted = false;
    video.play().catch(error => {
      if (error.name !== 'NotAllowedError' || (video !== current && video !== next)) return;
      sound = false;
      video.muted = true;
      if (visible()) video.play().catch(() => {});
    });
  }

  function sync() {
    if (!visible()) {
      switching = false;
      current?.pause();
      next?.pause();
      return;
    }
    if (!current) return startNext();
    current.play().catch(() => {});
    if (current.currentTime - Number(current.dataset.clipStart) >= 8.6) startNext();
  }
  document.addEventListener('click', event => {
    if (event.target.closest('.track-select')) {
      sound = false;
      if (current) current.muted = true;
    } else if (banner.parentElement.contains(event.target) && !event.target.closest('a')) enableSound();
  }, true);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(banner);
  document.querySelector('#postForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.querySelector('#postInput');
    const text = input.value.trim();
    if (!text) return;
    const card = document.createElement('article');
    card.className = 'post-card';
    card.dataset.category = 'chat';
    card.dataset.search = text.toLowerCase();
    card.innerHTML = `<div class="post-head"><div class="member-avatar a-lilac">r</div><div class="member-meta"><b>your new post <span class="member-badge">✦</span></b><span>just now <i class="tag">FAN CHAT</i></span></div></div><p></p><div class="post-tags"><span>#YourFeed</span></div><div class="post-actions"><button class="like" type="button"><span>♡</span><b>0</b></button><button class="comment" type="button"><span>◯</span> Start the conversation</button><button class="save" type="button" aria-label="Save post">⌑</button></div>`;
    card.querySelector('p').textContent = text;
    list.prepend(card);
    input.value = '';
    tabs.forEach((tab) => tab.classList.toggle('selected', tab.dataset.filter === 'all'));
    activeFilter = 'all';
    applyFilters();
    showToast('Your thought is on the board!');
  });
})();
