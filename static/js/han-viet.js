(() => {
  const words = Array.isArray(window.WORDS) ? window.WORDS : [];
  const listEl = document.getElementById('word-list');
  const detailEl = document.getElementById('detail');
  const searchEl = document.getElementById('search');
  const levelEl = document.getElementById('level-filter');
  const topicEl = document.getElementById('topic-filter');
  const valueEl = document.getElementById('value-filter');
  const countEl = document.getElementById('count');

  if (!listEl || !detailEl) return;

  const state = {
    q: '',
    level: 'all',
    topic: 'all',
    value: 'high',
    selected: null
  };

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function fillSelect(select, values) {
    values.forEach((value) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = value;
      select.appendChild(opt);
    });
  }

  fillSelect(levelEl, unique(words.map((w) => w.level)));
  fillSelect(topicEl, unique(words.map((w) => w.topic)));

  function normalize(s) {
    return (s || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function matches(word) {
    if (state.level !== 'all' && word.level !== state.level) return false;
    if (state.topic !== 'all' && word.topic !== state.topic) return false;
    if (state.value === 'high' && !word.high_value) return false;
    if (state.value === 'false' && !word.false_friend) return false;
    if (!state.q) return true;
    const hay = [
      word.hanzi,
      word.pinyin,
      word.meaning_vi,
      word.han_viet,
      word.topic,
      word.level,
      ...(word.chars || []).map((c) => c.han_viet),
      ...(word.chars || []).map((c) => c.pinyin)
    ]
      .join(' ');
    return normalize(hay).includes(normalize(state.q));
  }

  function escapeHtml(s) {
    return (s || '')
      .toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderList() {
    const filtered = words.filter(matches);
    countEl.textContent = String(filtered.length);
    listEl.innerHTML = '';

    if (filtered.length === 0) {
      listEl.innerHTML = '<p class="empty">Không tìm thấy từ phù hợp.</p>';
      detailEl.innerHTML = '<p class="muted">Thử đổi bộ lọc hoặc từ khóa.</p>';
      return;
    }

    if (!filtered.some((w) => w.id === state.selected)) {
      state.selected = filtered[0].id;
    }

    filtered.forEach((word) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'word-item' +
        (word.id === state.selected ? ' active' : '') +
        (word.false_friend ? ' is-false-friend' : '');
      btn.dataset.id = word.id;
      const badge = word.false_friend ? '<span class="badge-false">dễ nhầm</span>' : '';
      btn.innerHTML = `
        <span class="word-hanzi">${escapeHtml(word.hanzi)}</span>
        <span class="word-pinyin">${escapeHtml(word.pinyin)}</span>
        <span class="word-vi">${escapeHtml(word.meaning_vi)}</span>
        <span class="word-hv">${escapeHtml(word.han_viet)} ${badge}</span>
      `;
      btn.addEventListener('click', () => {
        state.selected = word.id;
        renderList();
        renderDetail();
      });
      listEl.appendChild(btn);
    });
  }

  function renderDetail() {
    const filtered = words.filter(matches);
    const word = words.find((w) => w.id === state.selected) || filtered[0];
    if (!word) return;

    const chars = (word.chars || [])
      .map(
        (c) => `
        <div class="char-card">
          <div class="char-hanzi">${escapeHtml(c.hanzi)}</div>
          <div class="char-pinyin">${escapeHtml(c.pinyin)}</div>
          <div class="char-hv">${escapeHtml(c.han_viet)}</div>
          <div class="char-gloss">${escapeHtml(c.gloss || '')}</div>
        </div>`
      )
      .join('');

    const badges = [];
    if (word.high_value) badges.push('<span class="badge-good">gợi nhớ tốt</span>');
    if (word.false_friend) badges.push('<span class="badge-false">dễ nhầm</span>');
    const badgeHtml = badges.length ? `<div class="badges">${badges.join(' ')}</div>` : '';

    const note = word.note
      ? `<div class="note ${word.false_friend ? 'note-false' : ''}"><span class="note-label">${word.false_friend ? 'Dễ nhầm' : 'Lưu ý'}</span><p>${escapeHtml(word.note)}</p></div>`
      : '';

    const example = word.example
      ? `
      <div class="example">
        <p class="section-label">Ví dụ</p>
        <p class="example-hanzi">${escapeHtml(word.example.hanzi)}</p>
        <p class="example-pinyin">${escapeHtml(word.example.pinyin)}</p>
        <p class="example-vi">${escapeHtml(word.example.vi)}</p>
      </div>`
      : '';

    detailEl.innerHTML = `
      <div class="detail-head">
        <p class="detail-level">${escapeHtml(word.level)} · ${escapeHtml(word.topic)}</p>
        <h2 class="detail-hanzi">${escapeHtml(word.hanzi)}</h2>
        <p class="detail-pinyin">${escapeHtml(word.pinyin)}</p>
        <p class="detail-meaning">${escapeHtml(word.meaning_vi)}</p>
        ${badgeHtml}
      </div>

      <div class="breakdown">
        <p class="section-label">Tách chữ &amp; Hán-Việt</p>
        <div class="char-grid">${chars}</div>
        <p class="breakdown-word"><span class="label">Đọc Hán-Việt:</span> <span class="hv">${escapeHtml(word.han_viet)}</span></p>
        <p class="breakdown-hint muted">Mỗi chữ Hán có một âm Hán-Việt và một nghĩa. Ghép nghĩa các chữ lại để đoán nghĩa từ.</p>
      </div>

      ${example}
      ${note}
    `;
  }

  searchEl.addEventListener('input', (e) => {
    state.q = e.target.value;
    renderList();
    renderDetail();
  });
  levelEl.addEventListener('change', (e) => {
    state.level = e.target.value;
    renderList();
    renderDetail();
  });
  topicEl.addEventListener('change', (e) => {
    state.topic = e.target.value;
    renderList();
    renderDetail();
  });
  valueEl.addEventListener('change', (e) => {
    state.value = e.target.value;
    renderList();
    renderDetail();
  });

  renderList();
  renderDetail();
})();
