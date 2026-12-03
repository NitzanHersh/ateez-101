document.addEventListener('DOMContentLoaded', () => {
  const { members, loreActs, memberLoreArcs, glossary, theories, eras, lines } = window.ATEEZ_DATA;
  const memberMap = Object.fromEntries(members.map(m => [m.id, m]));

  const STORAGE_SONGS = 'ateez101_songs_v2';
  const STORAGE_MVS = 'ateez101_mvs_v2';

  let learnedSongs = new Set(JSON.parse(localStorage.getItem(STORAGE_SONGS) || '[]'));
  let watchedMVs = new Set(JSON.parse(localStorage.getItem(STORAGE_MVS) || '[]'));

  let activeEra = 'all';
  let mvOnly = false;
  let loreOnly = false;

  const allTracks = eras.flatMap(e => e.tracks);
  const allMVs = allTracks.filter(t => t.mv);

  function saveState() {
    localStorage.setItem(STORAGE_SONGS, JSON.stringify([...learnedSongs]));
    localStorage.setItem(STORAGE_MVS, JSON.stringify([...watchedMVs]));
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function updateProgress() {
    const sc = learnedSongs.size;
    const st = allTracks.length;
    const mc = watchedMVs.size;
    const mt = allMVs.length;

    document.getElementById('nav-song-count').textContent = `${sc}/${st}`;
    document.getElementById('home-song-stat').textContent = `${sc} / ${st}`;
    document.getElementById('home-mv-stat').textContent = `${mc} / ${mt}`;
    document.getElementById('home-song-bar').style.width = `${st ? Math.round((sc / st) * 100) : 0}%`;
    document.getElementById('home-mv-bar').style.width = `${mt ? Math.round((mc / mt) * 100) : 0}%`;
  }

  function switchTab(tabId, scrollToId, updateHash = true) {
    if (typeof hideMemberTooltip === 'function') hideMemberTooltip();
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tabId}`));
    if (updateHash && history.replaceState) {
      history.replaceState(null, '', `#${tabId}`);
    }
    if (scrollToId) {
      setTimeout(() => {
        const el = document.getElementById(scrollToId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function avatarImgHtml(m) {
    const initials = m.name.slice(0, 2).toUpperCase();
    return `<img src="${m.photo}" alt="${m.name}" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('${initials}'));" />`;
  }

  let cachedVoices = [];
  if ('speechSynthesis' in window) {
    const loadVoices = () => { cachedVoices = window.speechSynthesis.getVoices() || []; };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  let activeSpeakBtn = null;
  let speakResetTimer = null;

  function clearSpeakingState() {
    if (activeSpeakBtn) {
      activeSpeakBtn.classList.remove('is-speaking');
      activeSpeakBtn = null;
    }
    if (speakResetTimer) {
      clearTimeout(speakResetTimer);
      speakResetTimer = null;
    }
  }

  function speakPronunciation(krText, fallbackText, btn) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      showToast(`Pronunciation: ${fallbackText || krText}`);
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    clearSpeakingState();

    const voices = cachedVoices.length ? cachedVoices : (synth.getVoices() || []);
    const koVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ko'));
    const useKorean = !voices.length || Boolean(koVoice);

    const utter = new SpeechSynthesisUtterance(useKorean ? krText : (fallbackText || krText));
    utter.lang = useKorean ? 'ko-KR' : 'en-US';
    if (koVoice) utter.voice = koVoice;
    utter.rate = 0.88;
    utter.pitch = 1;

    if (btn) {
      activeSpeakBtn = btn;
      btn.classList.add('is-speaking');
    }
    utter.onend = clearSpeakingState;
    utter.onerror = clearSpeakingState;
    speakResetTimer = setTimeout(clearSpeakingState, 3500);

    synth.speak(utter);
  }

  function pronounceBtnHtml(label, krText, fallbackText) {
    return `<button type="button" class="pronounce-btn" data-speak-kr="${krText}" data-speak-en="${fallbackText}" aria-label="Listen to ${label} pronunciation" title="Pronounce ${label} (${fallbackText})"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg></button>`;
  }

  function renderMembers() {
    const grid = document.getElementById('member-roster');
    grid.innerHTML = members.map(m => `
      <article class="member-card" id="member-${m.id}">
        <div class="member-photo-wrap">
          <img class="member-photo" src="${m.photo}" alt="${m.name}" referrerpolicy="no-referrer"
               onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="member-monogram" style="display:none;">${m.name.slice(0, 2).toUpperCase()}</div>
          <button class="member-aniteez-chip" data-jump-aniteez="aniteez-${m.id}" title="View ${m.aniteez.name}">
            <img class="mini-mascot" src="${m.aniteez.img}" alt="${m.aniteez.name}" />
            <span>${m.aniteez.name}</span>
          </button>
        </div>
        <div class="member-body">
          <div class="member-top">
            <span class="member-name-wrap">
              <span class="member-name">${m.name}</span>
              ${pronounceBtnHtml(m.name, m.kr, m.pronounce)}
            </span>
            <span class="member-birth">${m.birth}</span>
          </div>
          <div class="member-role">${m.role}</div>
          <p class="member-bio">${m.bio}</p>
          ${m.customNick ? `
          <div class="member-meta">
            <span class="badge badge-nick">★ ${m.customNick}</span>
          </div>` : ''}
        </div>
      </article>
    `).join('');
  }

  const memberNameRegex = new RegExp(
    `(<[^>]+>)|\\b(${members.map(m => m.name).join('|')})\\b`,
    'g'
  );
  const memberByName = Object.fromEntries(members.map(m => [m.name, m]));

  function linkMemberMentions(html) {
    return html.replace(memberNameRegex, (match, tag, name) => {
      if (tag) return tag;
      const m = memberByName[name];
      if (!m) return match;
      return `<span class="member-mention" data-member-id="${m.id}" tabindex="0">${name}</span>`;
    });
  }

  function renderLore() {
    document.getElementById('lore-timeline').innerHTML = loreActs.map(a => `
      <div class="act-group">
        ${a.glossary && a.glossary.length ? `
          <div class="act-glossary">
            <div class="act-glossary-header">
              <span class="act-glossary-eyebrow">${a.act} Key Terms &amp; Characters</span>
              <span class="act-glossary-hint">Read before ${a.act}</span>
            </div>
            <div class="act-glossary-grid">
              ${a.glossary.map(g => `
                <div class="act-glossary-item">
                  <div class="glossary-head">
                    <h3>${linkMemberMentions(g.term)}</h3>
                    <span class="badge badge-canon">${g.badge}</span>
                  </div>
                  <p>${linkMemberMentions(g.text)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        <article class="act-card">
          <div>
            <div class="act-label">${a.act}</div>
            <div class="act-era">${a.era}</div>
            <div class="act-years">${a.years}</div>
          </div>
          <div class="act-content">
            <div class="act-text">${linkMemberMentions(a.text)}</div>
            ${a.video ? `
              <div class="act-video">
                <div class="act-video-head">
                  <span>${a.video.title}</span>
                  <a class="mv-link" href="${a.video.url}" target="_blank" rel="noopener">Watch on YouTube ↗</a>
                </div>
                <div class="act-video-frame">
                  <iframe src="https://www.youtube.com/embed/${a.video.id}" title="${a.video.title}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
                </div>
              </div>
            ` : ''}
          </div>
        </article>
      </div>
    `).join('');

    const arcsEl = document.getElementById('lore-arcs');
    if (arcsEl && memberLoreArcs) {
      arcsEl.innerHTML = memberLoreArcs.map(arc => {
        const m = memberMap[arc.id];
        return `
          <article class="lore-arc-card">
            <div class="lore-arc-head">
              <div class="lore-arc-av" data-member-id="${m.id}" tabindex="0">${avatarImgHtml(m)}</div>
              <div>
                <h3 style="margin-bottom:0;"><span class="member-mention" data-member-id="${m.id}" tabindex="0">${m.name}</span></h3>
                <div class="muted-sm" style="font-size:0.76rem;">${m.role}</div>
              </div>
            </div>
            <div class="lore-arc-rows">
              <div><span class="lore-arc-label">World A Youth (FEVER)</span>${linkMemberMentions(arc.wound)}</div>
              <div><span class="lore-arc-label">World Z Role (THE WORLD)</span>${linkMemberMentions(arc.worldZ)}</div>
              <div><span class="lore-arc-label">World A Adult (+3 Yrs • GOLDEN HOUR)</span>${linkMemberMentions(arc.career)}</div>
              <div><span class="lore-arc-label">Pivotal Turning Point</span>${linkMemberMentions(arc.pivot)}</div>
            </div>
          </article>
        `;
      }).join('');
    }

    const glossaryEl = document.getElementById('lore-glossary');
    if (glossaryEl && glossary) {
      glossaryEl.innerHTML = glossary.map(g => `
        <div class="glossary-item">
          <div class="glossary-head">
            <h3>${linkMemberMentions(g.term)}</h3>
            <span class="badge badge-canon">${g.badge}</span>
          </div>
          <p>${linkMemberMentions(g.text)}</p>
        </div>
      `).join('');
    }

    document.getElementById('lore-theories').innerHTML = theories.map(t => `
      <div class="glossary-item">
        <div class="glossary-head">
          <h3>${linkMemberMentions(t.term)}</h3>
          <span class="badge badge-theory">Fan Theory</span>
        </div>
        <p>${linkMemberMentions(t.text)}</p>
      </div>
    `).join('');
  }

  function renderMusic() {
    const container = document.getElementById('music-container');
    const filteredEras = eras
      .filter(e => activeEra === 'all' || e.id === activeEra)
      .map(e => ({
        ...e,
        tracks: e.tracks.filter(t => (!mvOnly || t.mv) && (!loreOnly || t.lore))
      }))
      .filter(e => e.tracks.length > 0);

    if (!filteredEras.length) {
      container.innerHTML = `<div class="card"><p class="muted-sm">No tracks match the current filters.</p></div>`;
      return;
    }

    container.innerHTML = filteredEras.map(era => {
      const albumGroups = [];
      const groupMap = new Map();
      era.tracks.forEach(t => {
        const key = t.album || era.title;
        if (!groupMap.has(key)) {
          const grp = { album: key, tracks: [] };
          groupMap.set(key, grp);
          albumGroups.push(grp);
        }
        groupMap.get(key).tracks.push(t);
      });

      return `
      <div class="era-block">
        <div class="era-header">
          <div class="era-title-row">
            <h2>${era.title}</h2>
            <span class="badge">${era.tracks.length} ${era.tracks.length === 1 ? 'track' : 'tracks'}</span>
          </div>
          <p class="era-lore">${linkMemberMentions(era.lore)}</p>
          ${era.loreGuide && era.loreGuide.length ? `
            <ul class="era-lore-guide">
              ${era.loreGuide.map(item => `<li>${linkMemberMentions(item)}</li>`).join('')}
            </ul>
          ` : ''}
        </div>
        <div class="track-list">
          ${albumGroups.map(grp => `
            <div class="album-subheader">
              <span class="album-name">${grp.album}</span>
              <span class="album-count">${grp.tracks.length} ${grp.tracks.length === 1 ? 'song' : 'songs'}</span>
            </div>
            ${grp.tracks.map(t => {
              const isLearned = learnedSongs.has(t.id);
              const isWatched = watchedMVs.has(t.id);
              return `
                <div class="track-row ${isLearned ? 'learned' : ''}">
                  <button class="check-btn ${isLearned ? 'checked' : ''}" data-song-toggle="${t.id}" aria-label="Mark ${t.title} learned">✓</button>
                  <div>
                    <div class="track-title">
                      <span>${linkMemberMentions(t.title)}</span>
                      ${t.lore ? '<span class="badge badge-canon">Lore</span>' : ''}
                      ${t.mv ? '<span class="badge badge-crimson">MV</span>' : ''}
                      ${t.warning ? `<span class="badge badge-warn">⚠️ ${t.warning}</span>` : ''}
                    </div>
                    <div class="track-note">${linkMemberMentions(t.note)}</div>
                    ${t.soloMvs && t.soloMvs.length ? `
                      <div class="solo-mv-grid">
                        ${t.soloMvs.map(s => `<a class="solo-mv-chip" href="${s.url}" target="_blank" rel="noopener" data-member-id="${s.memberId}"><strong>${s.title}</strong> <span>(${s.member})</span> ↗</a>`).join('')}
                      </div>
                    ` : ''}
                  </div>
                  <div class="track-actions">
                    ${t.url ? `<a class="mv-link" href="${t.url}" target="_blank" rel="noopener">${t.linkLabel || (t.mv ? 'Watch MV ↗' : 'Listen ↗')}</a>` : ''}
                    ${t.mv ? `<button class="mv-check ${isWatched ? 'watched' : ''}" data-mv-toggle="${t.id}">${isWatched ? '✓ Watched' : 'Mark Watched'}</button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          `).join('')}
        </div>
      </div>
    `;
    }).join('');
  }

  function renderFandom() {
    document.getElementById('aniteez-grid').innerHTML = members.map(m => `
      <div class="aniteez-card" id="aniteez-${m.id}">
        <div class="aniteez-art">
          <img src="${m.aniteez.img}" alt="${m.aniteez.name}" />
        </div>
        <div class="aniteez-member">${linkMemberMentions(m.name)} • ${m.aniteez.animal}</div>
        <div class="aniteez-name-row">
          <span class="aniteez-name">${m.aniteez.name}</span>
          ${pronounceBtnHtml(m.aniteez.name, m.aniteez.kr, m.aniteez.pronounce)}
        </div>
        <div class="aniteez-kr">${m.aniteez.kr}</div>
        <p class="aniteez-desc">${m.aniteez.desc}</p>
      </div>
    `).join('');

    document.getElementById('lines-grid').innerHTML = lines.map(l => `
      <div class="line-card">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <h3 style="margin-bottom:0;">${l.name}</h3>
          <div class="avatar-stack">
            ${l.members.map(id => {
              const m = memberMap[id];
              return `<div class="av" data-member-id="${m.id}" tabindex="0" aria-label="${m.name}">${avatarImgHtml(m)}</div>`;
            }).join('')}
          </div>
        </div>
        <p class="muted-sm">${linkMemberMentions(l.desc)}</p>
      </div>
    `).join('');

    document.getElementById('nick-grid').innerHTML = members.map(m => `
      <div class="nick-card">
        <div class="nick-av" data-member-id="${m.id}" tabindex="0" aria-label="${m.name}">${avatarImgHtml(m)}</div>
        <div>
          <div style="font-weight:700; font-size:0.95rem; margin-bottom:4px;"><span class="member-mention" data-member-id="${m.id}" tabindex="0">${m.name}</span></div>
          ${m.customNick ? `<div style="margin-bottom:6px;"><span class="badge badge-nick">★ ${m.customNick}</span></div>` : ''}
          <div class="muted-sm" style="font-size:0.8rem;">${linkMemberMentions(m.otherNicks)}</div>
        </div>
      </div>
    `).join('');
  }

  // Event delegation
  document.addEventListener('click', (e) => {
    const speakBtn = e.target.closest('[data-speak-kr]');
    if (speakBtn) {
      e.stopPropagation();
      speakPronunciation(speakBtn.dataset.speakKr, speakBtn.dataset.speakEn, speakBtn);
      return;
    }

    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

    const jumpBtn = e.target.closest('[data-tab-jump]');
    if (jumpBtn) { switchTab(jumpBtn.dataset.tabJump); return; }

    const aniJump = e.target.closest('[data-jump-aniteez]');
    if (aniJump) { switchTab('fandom', aniJump.dataset.jumpAniteez || 'aniteez-section'); return; }

    const eraPill = e.target.closest('[data-era-filter]');
    if (eraPill) {
      activeEra = eraPill.dataset.eraFilter;
      document.querySelectorAll('[data-era-filter]').forEach(p => p.classList.toggle('active', p === eraPill));
      renderMusic();
      return;
    }

    if (e.target.id === 'toggle-mv-only') {
      mvOnly = !mvOnly;
      e.target.classList.toggle('active', mvOnly);
      renderMusic();
      return;
    }

    if (e.target.id === 'toggle-lore-only') {
      loreOnly = !loreOnly;
      e.target.classList.toggle('active', loreOnly);
      renderMusic();
      return;
    }

    const songBtn = e.target.closest('[data-song-toggle]');
    if (songBtn) {
      const id = songBtn.dataset.songToggle;
      if (learnedSongs.has(id)) learnedSongs.delete(id);
      else learnedSongs.add(id);
      saveState();
      updateProgress();
      renderMusic();
      return;
    }

    const mvBtn = e.target.closest('[data-mv-toggle]');
    if (mvBtn) {
      const id = mvBtn.dataset.mvToggle;
      if (watchedMVs.has(id)) watchedMVs.delete(id);
      else watchedMVs.add(id);
      saveState();
      updateProgress();
      renderMusic();
      return;
    }

    const fanPill = e.target.closest('[data-fandom-filter]');
    if (fanPill) {
      const cat = fanPill.dataset.fandomFilter;
      document.querySelectorAll('[data-fandom-filter]').forEach(p => p.classList.toggle('active', p === fanPill));
      document.querySelectorAll('.fandom-section').forEach(sec => {
        sec.classList.toggle('hidden', cat !== 'all' && sec.dataset.fandomCat !== cat);
      });
      return;
    }
  });

  // Member profile hover tooltip for Lore mentions
  const tooltip = document.createElement('div');
  tooltip.id = 'member-tooltip';
  tooltip.className = 'member-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  document.body.appendChild(tooltip);

  let activeMention = null;

  function showMemberTooltip(target) {
    const m = memberMap[target.dataset.memberId];
    if (!m) return;
    activeMention = target;

    tooltip.innerHTML = `
      <div class="mt-header">
        <img class="mt-photo" src="${m.photo}" alt="${m.name}" referrerpolicy="no-referrer" />
        <div style="min-width:0; flex:1;">
          <div class="mt-title-row">
            <span class="mt-name">${m.name}</span>
            <span class="mt-birth">${m.birth}</span>
          </div>
          <div class="mt-role">${m.role}</div>
        </div>
      </div>
      <p class="mt-bio">${m.bio}</p>
      <div class="mt-footer">
        <span class="mt-aniteez">
          <img src="${m.aniteez.img}" alt="${m.aniteez.name}" />
          <span>${m.aniteez.name} (${m.aniteez.animal})</span>
        </span>
        ${m.customNick ? `<span class="badge badge-nick">★ ${m.customNick}</span>` : ''}
      </div>
    `;

    tooltip.style.left = '-9999px';
    tooltip.style.top = '-9999px';
    tooltip.classList.add('visible');

    const rect = target.getBoundingClientRect();
    const tw = tooltip.offsetWidth;
    const th = tooltip.offsetHeight;
    const pad = 12;

    let left = rect.left + rect.width / 2 - tw / 2;
    left = Math.max(pad, Math.min(left, window.innerWidth - tw - pad));

    let top = rect.top - th - 10;
    if (top < pad) {
      top = rect.bottom + 10;
    }

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function hideMemberTooltip() {
    activeMention = null;
    tooltip.classList.remove('visible');
  }

  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('[data-member-id]');
    if (target && target !== activeMention) {
      showMemberTooltip(target);
    }
  });

  document.addEventListener('mouseout', (e) => {
    const target = e.target.closest('[data-member-id]');
    if (target && (!e.relatedTarget || !target.contains(e.relatedTarget))) {
      hideMemberTooltip();
    }
  });

  document.addEventListener('focusin', (e) => {
    const target = e.target.closest('[data-member-id]');
    if (target) showMemberTooltip(target);
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.closest('[data-member-id]')) hideMemberTooltip();
  });

  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-member-id]');
    if (target) {
      if (target.closest('button, a')) {
        hideMemberTooltip();
        return;
      }
      if (activeMention === target && tooltip.classList.contains('visible')) {
        hideMemberTooltip();
      } else {
        showMemberTooltip(target);
      }
      return;
    }
    if (activeMention) hideMemberTooltip();
  });

  window.addEventListener('scroll', () => {
    if (activeMention) hideMemberTooltip();
  }, { passive: true });

  function linkStaticMemberMentions() {
    document.querySelectorAll('.spotlight-list li, .fandom-section[data-fandom-cat="concert"] li, .fandom-section[data-fandom-cat="jokes"] li')
      .forEach(li => { li.innerHTML = linkMemberMentions(li.innerHTML); });
  }

  renderMembers();
  renderLore();
  renderMusic();
  renderFandom();
  linkStaticMemberMentions();
  updateProgress();

  // Restore tab from URL hash if present (e.g. #lore, #music, #fandom)
  const initialHash = location.hash.replace('#', '');
  if (['home', 'lore', 'music', 'fandom'].includes(initialHash)) {
    switchTab(initialHash, null, false);
  }

  // Register PWA service worker when served over HTTPS or localhost
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
