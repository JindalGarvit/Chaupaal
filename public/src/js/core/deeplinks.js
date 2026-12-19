/**
 * Deep linking / client router (Phase 4).
 *
 * Paths (shareable + PWA):
 *   /profile/{username}
 *   /post/{id}          — peepal or duniya (resolved by lookup)
 *   /chat/{id}
 *   /u/{username}       — short alias
 *   /p/{id}             — short alias
 *   /c/{id}             — short alias
 *
 * Vercel rewrites unknown paths → index.html; SW serves index.html for navigations.
 * History API keeps the URL without full reloads inside the running app.
 */
(function () {
  const ROUTES = [
    { name: 'profile', re: /^\/(?:profile|u)\/([^/?#]+)\/?$/i },
    { name: 'post', re: /^\/(?:post|p)\/([^/?#]+)\/?$/i },
    { name: 'chat', re: /^\/(?:chat|c)\/([^/?#]+)\/?$/i },
    { name: 'story', re: /^\/story\/([^/?#]+)\/?$/i },
    { name: 'join', re: /^\/join(?:\/g)?\/([^/?#]+)\/?$/i },
    { name: 'challenge', re: /^\/challenge\/([^/?#]+)\/?$/i },
    { name: 'invite', re: /^\/invite\/([^/?#]+)\/?$/i },
    { name: 'party', re: /^\/party\/([^/?#]+)\/?$/i },
  ];

  const PENDING_GROUP_INVITE_KEY = 'chaupaal_pending_group_invite';

  function parseDeepLink(pathname = location.pathname) {
    const path = pathname.replace(/\/+$/, '') || '/';
    for (const r of ROUTES) {
      const m = path.match(r.re);
      if (m) return { name: r.name, id: decodeURIComponent(m[1]) };
    }
    // Query fallbacks (legacy /?post= /?user= /?join=)
    const params = new URLSearchParams(location.search);
    if (params.get('post')) return { name: 'post', id: params.get('post') };
    if (params.get('user') || params.get('profile')) {
      return { name: 'profile', id: params.get('user') || params.get('profile') };
    }
    if (params.get('uid')) return { name: 'user', id: params.get('uid') };
    if (params.get('chat')) return { name: 'chat', id: params.get('chat') };
    if (params.get('join') || params.get('groupInvite')) {
      return { name: 'join', id: params.get('join') || params.get('groupInvite') };
    }
    return null;
  }

  function buildDeepLink(name, id) {
    const safe = encodeURIComponent(String(id || '').replace(/^@/, ''));
    if (name === 'profile') return `/profile/${safe}`;
    if (name === 'post') return `/post/${safe}`;
    if (name === 'chat') return `/chat/${safe}`;
    if (name === 'join') return `/join/g/${safe}`;
    if (name === 'story') return `/story/${safe}`;
    if (name === 'challenge') return `/challenge/${safe}`;
    if (name === 'party') return `/party/${safe}`;
    return '/';
  }

  function shareUrl(name, id) {
    const base = `${location.origin}${buildDeepLink(name, id)}`;
    return typeof withReferralParam === 'function' ? withReferralParam(base) : base;
  }

  function navigateToDeepLink(pathOrName, id) {
    let path = pathOrName;
    if (id != null) path = buildDeepLink(pathOrName, id);
    if (!path.startsWith('/')) path = '/' + path;
    return showDeepLinkInApp(path);
  }

  /** Open an in-app route; the URL rides on the screen it opens (nav-stack owns history). */
  async function showDeepLinkInApp(path) {
    const before = typeof navStackDebug === 'function' ? navStackDebug().stack.length : 0;
    const out = await handleDeepLink(parseDeepLink(String(path).split('?')[0]));
    try {
      const after = typeof navStackDebug === 'function' ? navStackDebug().stack.length : 0;
      if (after > before && typeof setNavLayerUrl === 'function') setNavLayerUrl(null, path);
    } catch (e) {}
    return out;
  }
  window.showDeepLinkInApp = showDeepLinkInApp;

  function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      if (b.dataset.tab === tab) b.click();
    });
  }

  async function openPublicProfile(user, { uid, username, context = 'profile' } = {}) {
    const uIn = user || {};
    const profileUid = uid || uIn.uid || '';
    const uname = String(username || uIn.username || '').replace(/^@/, '');
    // Self → openUserProfile mode matrix (never public Message chrome for self)
    if (
      profileUid &&
      typeof currentUser !== 'undefined' &&
      currentUser?.uid &&
      profileUid === currentUser.uid
    ) {
      if (typeof openUserProfile === 'function') {
        openUserProfile(uIn, {
          uid: profileUid,
          username: uname,
          context: context === 'profile' ? 'third_person' : context,
          initialMode: 'preview',
        });
        return;
      }
    }

    // Friendship + friend_projection before visibility decision (Friends only unlock).
    let isFriend = false;
    if (profileUid && typeof currentUser !== 'undefined' && currentUser?.uid) {
      try {
        if (typeof hydrateRelationships === 'function') {
          const st = await hydrateRelationships([profileUid]);
          isFriend = !!(
            st?.[profileUid]?.friend ||
            (typeof relationshipState === 'function' && relationshipState(profileUid)?.friend)
          );
        } else if (typeof relationshipState === 'function') {
          isFriend = !!relationshipState(profileUid)?.friend;
        }
      } catch (e) {}
    }

    let u = { ...uIn };
    let friendProj = null;
    const visHint = String(u.profileVisibility || u.profile?.profileVisibility || '').toLowerCase();
    if (
      profileUid &&
      isFriend &&
      (visHint.includes('friend') || !u.bio) &&
      typeof DigitalLayout?.fetchFriendDigitalProjection === 'function'
    ) {
      try {
        friendProj = await DigitalLayout.fetchFriendDigitalProjection(profileUid);
        const card = friendProj?.card || {};
        const slice = friendProj?.profileSlice || {};
        u = {
          ...u,
          bio: u.bio || card.bio || '',
          age: u.age ?? card.age,
          city: u.city || card.city || '',
          gender: u.gender || card.gender || '',
          occupation: u.occupation || card.occupation || slice.occupation || '',
          lookingFor: u.lookingFor || card.lookingFor || slice.lookingFor || '',
          interests: u.interests || card.interests,
          hobbies: u.hobbies || card.hobbies,
          icebreakers: u.icebreakers || card.icebreakers,
          prompts: u.prompts || card.prompts,
          profileMedia: u.profileMedia || card.profileMedia,
          digitalLayout: friendProj?.digitalLayout || u.digitalLayout,
          profile: {
            ...(u.profile || {}),
            bio: (u.profile && u.profile.bio) || card.bio || '',
            currentCity: (u.profile && u.profile.currentCity) || card.city || '',
            age: (u.profile && u.profile.age) ?? card.age,
            occupation: (u.profile && u.profile.occupation) || card.occupation || '',
            lookingFor: (u.profile && u.profile.lookingFor) || card.lookingFor || '',
            relationshipStatus: (u.profile && u.profile.relationshipStatus) || card.relationshipStatus || '',
            interests: (u.profile && u.profile.interests) || card.interests,
            hobbies: (u.profile && u.profile.hobbies) || card.hobbies,
            icebreakers: (u.profile && u.profile.icebreakers) || card.icebreakers,
            prompts: (u.profile && u.profile.prompts) || card.prompts,
            profileMedia: (u.profile && u.profile.profileMedia) || card.profileMedia,
            digitalLayout: friendProj?.digitalLayout || u.profile?.digitalLayout,
            ...slice,
          },
        };
      } catch (e) {}
    }

    const sheet = document.createElement('div');
    sheet.className = 'archive-overlay public-profile-sheet';
    sheet.dataset.navManaged = '1';
    const profile = { ...(u.profile || {}) };
    // Flatten so visibility helpers see profile.* fields at top level
    const dp = {
      ...profile,
      displayName: u.profile?.displayName || u.name || u.displayName,
      username: uname,
      bio: u.profile?.bio || u.bio || '',
      age: u.profile?.age ?? u.age,
      currentCity: u.profile?.currentCity || u.city || '',
      occupation: u.profile?.occupation || u.occupation || '',
      lookingFor: u.profile?.lookingFor || u.lookingFor || '',
      relationshipStatus: u.profile?.relationshipStatus || '',
      profileType: u.profileType || u.profile?.profileType,
      profileVisibility: u.profile?.profileVisibility || u.profileVisibility,
      icebreakers: u.profile?.icebreakers || u.icebreakers,
      interests: u.profile?.interests || u.interests,
      hobbies: u.profile?.hobbies || u.hobbies,
      showAge: u.showAge ?? u.profile?.showAge,
      showLocation: u.showLocation ?? u.profile?.showLocation,
      showRelationship: u.showRelationship ?? u.profile?.showRelationship,
      showIncome: u.showIncome ?? u.profile?.showIncome,
      showReligion: u.showReligion ?? u.profile?.showReligion,
    };
    const view =
      typeof getPublicVisibleProfile === 'function'
        ? getPublicVisibleProfile(
            dp,
            {
              name: u.name || dp.displayName,
              username: uname,
              photoURL: u.photoURL || null,
              profileType: dp.profileType,
              profileVisibility: dp.profileVisibility,
            },
            { isFriend }
          )
        : {
            displayName: u.name || dp.displayName || (uname ? `@${uname}` : t('common.someone')),
            username: uname,
            photoURL: u.photoURL || null,
            bio: dp.bio || '',
            locked: false,
            fields: [],
            profileType: dp.profileType || 'personal',
          };
    const esc =
      typeof escapeHtmlText === 'function'
        ? escapeHtmlText
        : (s) =>
            String(s || '')
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/"/g, '&quot;');
    const media = Array.isArray(u.profile?.profileMedia)
      ? u.profile.profileMedia
      : Array.isArray(u.profileMedia)
        ? u.profileMedia
        : [];
    const nameHtml =
      typeof formatDisplayNameHtml === 'function'
        ? formatDisplayNameHtml(view.displayName || (uname ? `@${uname}` : t('common.someone')), view.profileType)
        : esc(view.displayName || (uname ? `@${uname}` : t('common.someone')));
    const bioRaw = String(view.bio || '').trim();
    const bioSnippet = bioRaw.length > 140 ? bioRaw.slice(0, 137) + '…' : bioRaw;
    const bioHtml =
      bioSnippet && !view.locked
        ? typeof linkifyText === 'function'
          ? linkifyText(bioSnippet)
          : esc(bioSnippet)
        : '';
    const identityLine =
      view.identityLine ||
      (!view.locked
        ? [dp.currentCity || dp.city || u.city, dp.occupation || dp.headline].filter(Boolean).join(' · ')
        : '');
    // Translate (L7): only a public profile may use the shared server cache.
    const profileScope = String(dp.profileVisibility || u.profileVisibility || 'public') === 'public' ? 'public' : 'private';
    const lockedNote = view.locked
      ? `<p class="public-profile-locked-note">${tHtml('common.locked_profile_note', { visibility: view.visibilityLabel || t('common.private_profile') })}</p>`
      : '';
    sheet.innerHTML = `
      <div class="archive-header">
        ${typeof backButtonHtml === 'function' ? backButtonHtml({ attrs: 'data-public-profile-close' }) : '<button type="button" data-public-profile-close aria-label="' + tHtml('common.back') + '" class="cp-back-btn">←</button>'}
        <div style="font-family:Space Grotesk,sans-serif;font-weight:700;font-size:17px;flex:1;">${tHtml('common.profile')}</div>
        ${uname ? '<button type="button" data-public-profile-share aria-label="' + tHtml('common.share_profile') + '" style="background:none;border:none;font-size:18px;cursor:pointer;">↗</button>' : ''}
      </div>
      <div class="public-profile-scroll">
        <div class="public-profile-hero">
          <div data-public-profile-avatar class="public-profile-avatar">
            ${typeof renderUserAvatarHtml==='function'?renderUserAvatarHtml({...u,...view,uid:profileUid},{decorative:false,alt:view.displayName||u.name}):(view.photoURL||u.photoURL?`<img src="${esc(view.photoURL||u.photoURL)}" alt="">`:esc(u.avatar||'👤'))}
          </div>
          <div class="public-profile-name">${nameHtml}</div>
          ${uname ? `<div class="public-profile-uname">@${esc(uname)}</div>` : ''}
          ${identityLine ? `<div class="public-profile-identity">${typeof ugcHtml === 'function' ? ugcHtml('profile_identity', esc(identityLine), { scope: profileScope }) : esc(identityLine)}</div>` : ''}
          ${bioHtml ? `<p class="public-profile-bio">${typeof ugcHtml === 'function' ? ugcHtml('profile_bio', bioHtml, { scope: profileScope, v: dp.updatedAt || '' }) : bioHtml}</p>` : ''}
          ${lockedNote}
          <div data-public-profile-counts data-rel-counts-uid="${esc(profileUid)}" class="relationship-counts-loading public-profile-chrome-slot">
            <span class="public-profile-chrome-label">${tHtml('common.connections')}</span>
          </div>
          <div class="public-profile-actions" data-rel-actions>
            <button class="btn btn--primary" data-rel-primary type="button">${String(dp.profileType || u.profileType || '').toLowerCase() === 'professional' ? tHtml('common.follow') : tHtml('common.add_friend')}</button>
            <button class="btn" data-rel-message type="button">${tHtml('common.message')}</button>
            <button class="btn" data-rel-more type="button" aria-label="${tHtml('common.more')}">⋯</button>
          </div>
        </div>
        <div class="public-profile-shell-host" data-public-profile-shell></div>
        <div class="public-profile-ordered-sections" data-public-ordered-sections hidden></div>
      </div>`;
    const deviceEl = document.querySelector('.device');
    let profileLayer = null;
    const dismissProfile = () => {};
    if (typeof openLayer === 'function') {
      profileLayer = openLayer(sheet, dismissProfile, { host: deviceEl, remove: true });
    } else {
      deviceEl?.appendChild(sheet);
      if (typeof pushNavLayer === 'function') pushNavLayer(sheet, dismissProfile);
    }
    if (profileUid && !view.locked) {
      const sectionProfile = {
        ...(u.profile || {}),
        sectionOrder: u.profile?.sectionOrder || u.sectionOrder,
        customSections: u.profile?.customSections || u.customSections,
        digitalLayout: friendProj?.digitalLayout || u.profile?.digitalLayout || u.digitalLayout,
        profileTheme: u.profile?.profileTheme || u.profileTheme,
        tabOrder: u.profile?.tabOrder || u.tabOrder,
        profileMedia: media,
        bio: dp.bio,
        prompts: u.profile?.prompts || dp.prompts,
        icebreakers: dp.icebreakers,
        interests: dp.interests,
        hobbies: dp.hobbies,
        currentCity: u.profile?.currentCity || dp.currentCity,
        occupation: u.profile?.occupation || dp.occupation,
        lookingFor: u.profile?.lookingFor || dp.lookingFor,
        relationshipStatus: u.profile?.relationshipStatus || dp.relationshipStatus,
        languages: u.profile?.languages,
        diet: u.profile?.diet,
        drinking: u.profile?.drinking,
        smoking: u.profile?.smoking,
        fitness: u.profile?.fitness,
        website: u.profile?.website || dp.website,
        instagram: u.profile?.instagram || dp.instagram,
        profileLinks: u.profile?.profileLinks,
        ...(friendProj?.profileSlice || {}),
      };
      const shellHost = sheet.querySelector('[data-public-profile-shell]');
      if (typeof mountProfileShell === 'function' && shellHost) {
        mountProfileShell(shellHost, {
          uid: profileUid,
          profile: sectionProfile,
          view,
          editable: false,
          isOwner: !!(currentUser && currentUser.uid === profileUid),
          isFriend,
          includeArchived: !!(currentUser && currentUser.uid === profileUid),
        });
      }
      // Legacy sectionOrder path intentionally not mounted when shell exists (canonical = digitalLayout).
    } else if (view.locked) {
      const host = sheet.querySelector('[data-public-profile-shell]') || sheet.querySelector('[data-public-ordered-sections]');
      if (host) host.innerHTML = '';
    }

    sheet.querySelector('[data-public-profile-close]')?.addEventListener('click', () => {
      if (profileLayer?.close) profileLayer.close();
      else {
        if (typeof removeNavLayer === 'function') removeNavLayer(sheet);
        sheet.remove();
      }
    });
    sheet.querySelector('[data-public-profile-share]')?.addEventListener('click', () => {
      const url = shareUrl('profile', uname);
      const display = u.name || uname;
      const stats =
        typeof buildShareStats === 'function'
          ? buildShareStats({
              scoreLine: `@${uname}`,
              caption: display,
              meta: view.locked ? 'on Chaupaal' : view.bio ? String(view.bio).slice(0, 60) : 'on Chaupaal',
              text: t('common.check_out_uname_on_chaupaal', { uname }),
              url,
            })
          : {
              scoreLine: `@${uname}`,
              caption: display,
              meta: 'on Chaupaal',
              text: t('common.check_out_uname_on_chaupaal', { uname }),
              url,
            };
      if (typeof openUnifiedShareSheet === 'function') {
        openUnifiedShareSheet({
          gameId: 'profile',
          title: t('common.share_profile'),
          subtitle: `@${uname}`,
          stats,
        });
      } else if (navigator.share) {
        navigator.share({ title: t('common.uname_on_chaupaal', { uname }), url });
      } else {
        navigator.clipboard?.writeText(url).then(() => showToast(t('common.link_copied')));
      }
    });
    sheet.querySelectorAll('[data-voice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof playVoiceNote === 'function') playVoiceNote(btn.dataset.voice);
      });
    });
    sheet.querySelectorAll('[data-ppm-video]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.querySelector('video');
        if (!v) return;
        if (v.paused) {
          v.muted = false;
          v.play().catch(() => {});
          btn.classList.add('is-playing');
        } else {
          v.pause();
          btn.classList.remove('is-playing');
        }
      });
    });
    const avatarEl = sheet.querySelector('[data-public-profile-avatar]');
    if (avatarEl && typeof markIdentityAvatar === 'function') markIdentityAvatar(avatarEl);
    else if (avatarEl) {
      avatarEl.classList.add('cp-identity-avatar');
      avatarEl.style.userSelect = 'none';
      avatarEl.style.webkitUserSelect = 'none';
      avatarEl.style.webkitTouchCallout = 'none';
    }
    if (profileUid && typeof bindProfileLongPress === 'function') bindProfileLongPress(avatarEl, { ...u, uid: profileUid });
    avatarEl?.addEventListener('click', (e) => {
      if (avatarEl.dataset.suppressClick === '1') {
        avatarEl.dataset.suppressClick = '0';
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (typeof openAvatarLightbox === 'function') {
        openAvatarLightbox({
          photoURL: u.photoURL || u.photoThumb || '',
          name: u.name || u.displayName || username || 'Photo',
          uid: profileUid,
          username: u.username || username,
          avatar: u.avatar,
        });
      }
    });
    if (profileUid && !view.locked && typeof storyCall === 'function') {
      storyCall('profile', { targetUid: profileUid })
        .then((data) => {
          const count = (data.stories?.duniya?.length || 0) + (data.stories?.baithak?.length || 0);
          avatarEl?.classList.toggle('profile-avatar-has-story', count > 0);
        })
        .catch(() => {});
      storyCall('list_highlights', { targetUid: profileUid })
        .then((data) => {
          const row = sheet.querySelector('[data-highlights-row]');
          const highlights = data.highlights || [];
          if (!row) return;
          if (!highlights.length) {
            row.innerHTML = '<span class="public-profile-highlights-empty">' + tHtml('common.no_highlights_yet') + '</span>';
            return;
          }
          row.innerHTML = highlights
            .map(
              (h) =>
                `<button type="button" class="highlight-circle" data-highlight-id="${h.id}" title="${h.title}">
                  ${h.coverUrl ? `<img src="${h.coverUrl}" alt="">` : '<span>◎</span>'}
                  <small>${h.title}</small>
                </button>`
            )
            .join('');
          row.querySelectorAll('[data-highlight-id]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              try {
                const open = await storyCall('open_highlight', {
                  targetUid: profileUid,
                  highlightId: btn.dataset.highlightId,
                });
                const stories = open.stories || [];
                if (stories[0] && typeof openStoryViewer === 'function') openStoryViewer(stories[0], stories);
                else if (typeof showToast === 'function') showToast(t('common.empty_highlight'));
              } catch (e) {
                if (typeof showToast === 'function') showToast(t('common.could_not_open_highlight'));
              }
            });
          });
        })
        .catch(() => {
          const row = sheet.querySelector('[data-highlights-row]');
          if (row) row.innerHTML = '<span class="public-profile-highlights-empty">' + tHtml('common.highlights_unavailable') + '</span>';
        });
    }
    if (profileUid && !view.locked && db) {
      const duniyaEl = sheet.querySelector('[data-public-duniya-posts]');
      const peepalEl = sheet.querySelector('[data-public-peepal-posts]');
      db.collection('duniya')
        .where('uid', '==', profileUid)
        .limit(24)
        .get()
        .then((snap) => {
          const posts = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((p) => !p.deleted && p.archived !== true);
          if (!duniyaEl) return;
          if (!posts.length) {
            duniyaEl.innerHTML = '<div class="public-profile-posts-empty">' + tHtml('common.no_public_duniya_posts') + '</div>';
            return;
          }
          duniyaEl.innerHTML = posts
            .slice(0, 12)
            .map((p) => {
              const media = p.thumb || p.media || '';
              return `<div class="public-profile-post-cell">${media ? `<img src="${media}" alt="">` : `<span>${(p.caption || '').slice(0, 40)}</span>`}</div>`;
            })
            .join('');
        })
        .catch(() => {
          if (duniyaEl) duniyaEl.innerHTML = '<div class="public-profile-posts-empty">' + tHtml('common.posts_unavailable') + '</div>';
        });
      db.collection('peepal')
        .where('uid', '==', profileUid)
        .limit(24)
        .get()
        .then((snap) => {
          const posts = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((p) => !p.deleted && p.archived !== true);
          if (!peepalEl) return;
          if (!posts.length) {
            peepalEl.innerHTML = '<div class="public-profile-posts-empty">' + tHtml('common.no_public_peepal_posts') + '</div>';
            return;
          }
          peepalEl.innerHTML = posts
            .slice(0, 8)
            .map((p) => {
              const snippet = esc(String(p.question || '').slice(0, 120));
              const scope = !p.audience || p.audience === 'everyone' || p.audience === 'public' || p.audience === 'ai' ? 'public' : 'private';
              const stamp = p.updatedAt || p.editedAt || '';
              const ver = stamp && typeof stamp.toMillis === 'function' ? String(stamp.toMillis()) : stamp && stamp.seconds ? String(stamp.seconds * 1000) : String(stamp || '');
              const body = typeof ugcHtml === 'function' ? ugcHtml('peepal_question', snippet, { scope, v: ver }) : snippet;
              return `<div class="public-profile-peepal-card"><strong>${esc(p.tag || 'Peepal')}</strong><p>${body}</p></div>`;
            })
            .join('');
        })
        .catch(() => {
          if (peepalEl) peepalEl.innerHTML = '<div class="public-profile-posts-empty">' + tHtml('common.posts_unavailable') + '</div>';
        });
    }
    const visitContext = context === 'peepal' || context === 'duniya' ? context : 'profile';
    const relProfile = {
      ...u,
      uid: profileUid,
      profileType: u.profileType || u.profile?.profileType || 'personal',
      name: u.name || (uname ? `@${uname}` : t('common.someone')),
    };
    if (profileUid && typeof wireProfileRelationshipActions === 'function') {
      wireProfileRelationshipActions(sheet.querySelector('[data-rel-actions]'), relProfile, {
        context: visitContext,
      });
    }
    if (profileUid && typeof loadRelationshipProfile === 'function') {
      const countsEl = sheet.querySelector('[data-public-profile-counts]');
      if (countsEl && typeof renderSkeleton === 'function') {
        const skWrap = document.createElement('div');
        countsEl.appendChild(skWrap);
        renderSkeleton(skWrap, { variant: 'detail', count: 1 });
      }
      loadRelationshipProfile(profileUid)
        .then((data) => {
          const counts = sheet.querySelector('[data-public-profile-counts]');
          if (counts && typeof paintRelationshipCounts === 'function') {
            paintRelationshipCounts(counts, data.counts, profileUid);
          } else if (counts) {
            counts.innerHTML = relationshipCountsHtml(data.counts);
            if (typeof wireRelationshipCountButtons === 'function') {
              wireRelationshipCountButtons(counts, { targetUid: profileUid });
            }
          }
        })
        .catch((err) => {
          const counts = sheet.querySelector('[data-public-profile-counts]');
          if (counts && typeof renderErrorState === 'function') {
            renderErrorState(counts, {
              message: typeof friendlyError === 'function' ? friendlyError(err) : t('common.could_not_load_counts'),
              onRetry: () => loadRelationshipProfile(profileUid).then((data) => {
                if (typeof paintRelationshipCounts === 'function') paintRelationshipCounts(counts, data.counts, profileUid);
              }),
            });
          } else if (counts) {
            counts.innerHTML = '<span class="public-profile-chrome-label">' + tHtml('common.connections') + '</span>';
          }
        });
    }
    return sheet;
  }

  async function openProfileByUsername(username) {
    const uname =
      typeof ChaupaalUsername !== 'undefined' && ChaupaalUsername.normalizeUsername
        ? ChaupaalUsername.normalizeUsername(username)
        : String(username || '')
            .replace(/^@/, '')
            .toLowerCase();
    if (!uname) return;
    switchTab('peepal');
    if (!db) {
      if (typeof showToast === 'function') showToast(`@${uname}`);
      return;
    }
    try {
      const snap = await db.collection('usernames').doc(uname).get();
      if (!snap.exists) {
        if (typeof showToast === 'function') showToast(t('common.uname_not_found', { uname }));
        return;
      }
      const uid = snap.data().uid;
      const u =
        (typeof UsersPublic?.getPublicProfile === 'function'
          ? await UsersPublic.getPublicProfile(uid)
          : null) || {};
      await openPublicProfile({ ...u, uid }, { uid, username: uname, context: 'deeplink' });
    } catch (e) {
      if (typeof showToast === 'function') {
        showToast(typeof friendlyError === 'function' ? friendlyError(e) : t('common.could_not_open_profile'));
      }
    }
  }

  async function openPostById(id) {
    if (!id) return;
    // Try peepal local → duniya local → firestore peepal → firestore duniya
    const localP =
      typeof peepalQuestions !== 'undefined' ? peepalQuestions.find((q) => q.id === id || q.firestoreId === id) : null;
    if (localP) {
      if (localP.deleted && localP.uid !== currentUser?.uid) {
        if (typeof showToast === 'function') showToast(t('common.this_post_was_removed'));
        return;
      }
      switchTab('peepal');
      setTimeout(() => {
        if (typeof openPeepalDetail === 'function') openPeepalDetail(localP);
      }, 200);
      return;
    }
    const localD =
      typeof duniyaPosts !== 'undefined' ? duniyaPosts.find((p) => p.id === id || p.firestoreId === id) : null;
    if (localD) {
      if (localD.isSample || localD.isDemo) {
        if (typeof showToast === 'function') showToast(t('common.demo_sample_not_a_live_post'));
        switchTab('duniya');
        setTimeout(() => {
          if (typeof initDuniya === 'function') initDuniya();
          if (typeof openDuniyaDetail === 'function') openDuniyaDetail(localD);
        }, 200);
        return;
      }
      if ((localD.deleted || localD.archived) && localD.uid !== currentUser?.uid) {
        if (typeof showToast === 'function') {
          showToast(localD.archived ? t('common.this_post_is_no_longer_public') : t('common.this_post_was_removed'));
        }
        return;
      }
      switchTab('duniya');
      setTimeout(() => {
        if (typeof initDuniya === 'function') initDuniya();
        if (typeof openDuniyaDetail === 'function') openDuniyaDetail(localD);
      }, 200);
      return;
    }
    // Sample ids (d1–d5) are never live Firestore docs
    if (/^d[1-5]$/.test(String(id))) {
      if (typeof showToast === 'function') showToast(t('common.demo_sample_not_a_live_post'));
      return;
    }
    if (db) {
      try {
        let snap = await db.collection('peepal').doc(id).get();
        if (snap.exists) {
          const data = snap.data() || {};
          if (data.deleted && data.uid !== currentUser?.uid) {
            if (typeof showToast === 'function') showToast(t('common.this_post_was_removed'));
            return;
          }
          switchTab('peepal');
          const q = { id: snap.id, firestoreId: snap.id, ...data };
          setTimeout(() => openPeepalDetail?.(q), 200);
          return;
        }
        snap = await db.collection('duniya').doc(id).get();
        if (snap.exists) {
          const data = snap.data() || {};
          if ((data.deleted || data.archived) && data.uid !== currentUser?.uid) {
            if (typeof showToast === 'function') {
              showToast(data.archived ? t('common.this_post_is_no_longer_public') : t('common.this_post_was_removed'));
            }
            return;
          }
          switchTab('duniya');
          const raw = { id: snap.id, firestoreId: snap.id, ...data };
          const p = typeof mapDuniyaDoc === 'function' ? mapDuniyaDoc(raw) : raw;
          setTimeout(() => {
            initDuniya?.();
            openDuniyaDetail?.(p);
          }, 200);
          return;
        }
      } catch (e) {
        if (typeof showToast === 'function') {
          showToast(t('common.could_not_open_this_post_you'));
        }
        return;
      }
    }
    if (typeof showToast === 'function') showToast(t('common.post_not_found_or_no_longer'));
  }

  async function openChatById(id, opts) {
    if (!id) return;
    const wantMehfil = !!(opts && opts.mehfil) || (() => {
      try {
        return new URLSearchParams(location.search).get('mehfil') === '1';
      } catch (e) {
        return false;
      }
    })();
    // Already open on this chat — still honor mehfil=1 / re-tap join
    const open = document.getElementById('activeChatScreen');
    const openId = open?.dataset?.chatId || window.currentOpenChat?.firestoreId || window.currentOpenChat?.id;
    if (open && openId && String(openId) === String(id)) {
      if (wantMehfil && currentUser) {
        const chat = window.currentOpenChat || { id, firestoreId: id };
        if (typeof mehfilEligible === 'function' && !mehfilEligible(chat)) return;
        if (typeof ensureOpenMehfil === 'function') ensureOpenMehfil(chat);
        else if (typeof openMehfil === 'function') openMehfil(chat);
        else if (typeof requestMehfilAutoJoin === 'function') requestMehfilAutoJoin(id);
      }
      return;
    }

    switchTab('baithak');
    let local =
      typeof baithakChats !== 'undefined'
        ? baithakChats.find((c) => c.id === id || c.firestoreId === id)
        : null;
    // Never use SAMPLE_CHATS for signed-in sessions (demo names)
    if (!local && !currentUser && typeof SAMPLE_CHATS !== 'undefined') {
      local = SAMPLE_CHATS.find((c) => c.id === id) || null;
    }

    if (!local && typeof db !== 'undefined' && db) {
      try {
        const snap = await db.collection('chats').doc(id).get();
        if (snap.exists) {
          const raw = { id: snap.id, ...snap.data() };
          if (raw.mergedInto) {
            return openChatById(raw.mergedInto, opts);
          }
          const me = typeof currentUser !== 'undefined' ? currentUser?.uid : '';
          const parts = Array.isArray(raw.participants) ? raw.participants : [];
          if (me && parts.length && !parts.includes(me)) {
            if (typeof showToast === 'function') {
              showToast(t('common.you_re_not_a_member_of'));
            }
            return;
          }
          local = typeof mapChatDoc === 'function' ? mapChatDoc(raw) : raw;
        } else {
          const me = typeof currentUser !== 'undefined' ? currentUser?.uid : '';
          if (me && id.includes('_') && !id.startsWith('chat_')) {
            const peer = id.split('_').find((p) => p && p !== me) || '';
            if (peer && typeof openPeerDm === 'function') {
              await openPeerDm({ uid: peer, origin: 'deeplink_chat', seedHello: false });
              return;
            }
          }
        }
      } catch (e) {
        if (typeof showToast === 'function') {
          showToast(t('common.could_not_open_this_chat_you'));
        }
        return;
      }
    }

    setTimeout(() => {
      if (typeof initBaithak === 'function') initBaithak();
      if (!local) {
        if (typeof showToast === 'function') {
          showToast(currentUser ? t('common.chat_not_found_or_you_re') : t('common.sign_in_to_open_this_chat'));
        }
        return;
      }
      const still = document.getElementById('activeChatScreen');
      const stillId = still?.dataset?.chatId;
      if (still && stillId && String(stillId) === String(id)) {
        if (wantMehfil && currentUser) {
          const chat = window.currentOpenChat || local;
          if (!(typeof mehfilEligible === 'function' && !mehfilEligible(chat))) {
            if (typeof ensureOpenMehfil === 'function') ensureOpenMehfil(chat);
            else if (typeof openMehfil === 'function') openMehfil(chat);
          }
        }
        return;
      }
      setTimeout(() => {
        if (wantMehfil && currentUser) {
          if (typeof mehfilEligible === 'function' && !mehfilEligible(local)) {
            openChatScreen?.(local);
            return;
          }
          if (typeof requestMehfilAutoJoin === 'function') requestMehfilAutoJoin(id);
        }
        openChatScreen?.(local);
      }, 250);
    }, 100);
  }

  async function openGroupInvite(token) {
    if (!token) return;
    switchTab('baithak');
    if (!currentUser) {
      try {
        sessionStorage.setItem(PENDING_GROUP_INVITE_KEY, String(token));
      } catch (e) {}
      if (typeof showToast === 'function') showToast(t('common.sign_in_to_join_this_group'));
      if (typeof openAuthSheet === 'function') openAuthSheet('login');
      else if (typeof showAuth === 'function') showAuth();
      return;
    }
    if (typeof joinGroupByInviteToken !== 'function') {
      if (typeof showToast === 'function') showToast(t('common.group_invites_unavailable_right_now'));
      return;
    }
    setTimeout(async () => {
      if (typeof initBaithak === 'function') initBaithak();
      const result = await joinGroupByInviteToken(token);
      try {
        sessionStorage.removeItem(PENDING_GROUP_INVITE_KEY);
      } catch (e) {}
      if (result?.pending && typeof showToast === 'function') {
        showToast(t('common.join_request_sent_waiting_for_admin'));
      } else if (result?.ok && result.chat && typeof openChatScreen === 'function') {
        openChatScreen(result.chat);
        if (typeof showToast === 'function') showToast(result.already ? t('common.already_in_this_group') : t('common.joined_group'));
      } else if (typeof showToast === 'function') {
        const reason = result?.reason || '';
        if (reason === 'disabled' || reason === 'expired') {
          showToast(t('common.this_invite_link_was_revoked_or'));
        } else if (reason === 'not_found') {
          showToast(t('common.invite_link_not_found_ask_for'));
        } else if (reason === 'auth') {
          showToast(t('common.sign_in_to_join_this_group'));
        } else {
          showToast(t('common.could_not_join_invite_may_be'));
        }
      }
    }, 200);
  }

  /** After login: resume stashed /join/g/{token} (guest → auth). */
  async function resumePendingGroupInvite() {
    let token = '';
    try {
      token = sessionStorage.getItem(PENDING_GROUP_INVITE_KEY) || '';
    } catch (e) {}
    if (!token || !currentUser) return false;
    await openGroupInvite(token);
    return true;
  }

  async function openProfileByUid(uid) {
    if (!uid) return;
    if (!db) {
      if (typeof showToast === 'function') showToast(t('common.profile_unavailable'));
      return;
    }
    try {
      const u =
        (typeof UsersPublic?.getPublicProfile === 'function'
          ? await UsersPublic.getPublicProfile(uid)
          : null) || {};
      if (!u || (!u.uid && !Object.keys(u).length)) {
        if (typeof showToast === 'function') showToast(t('common.profile_not_found'));
        return;
      }
      await openPublicProfile({ ...u, uid }, { uid, username: u.username, context: 'deeplink' });
    } catch (e) {
      if (typeof showToast === 'function') showToast(t('common.could_not_open_profile'));
    }
  }

  async function handleDeepLink(route) {
    if (!route) return false;
    try {
      if (typeof isFeatureEnabled === 'function') {
        const on = await isFeatureEnabled('deeplinks_v1', {
          uid: typeof currentUser !== 'undefined' ? currentUser?.uid : null,
          defaultValue: true,
        });
        if (!on) {
          if (typeof showToast === 'function') showToast(t('common.links_are_temporarily_unavailable'));
          return false;
        }
      }
    } catch (e) {}
    try {
      if (typeof TabHabits !== 'undefined' && TabHabits.markOverride) {
        TabHabits.markOverride('deeplink:' + route.name);
      }
    } catch (e) {}
    if (route.name === 'profile') await openProfileByUsername(route.id);
    else if (route.name === 'user') await openProfileByUid(route.id);
    else if (route.name === 'post') await openPostById(route.id);
    else if (route.name === 'chat') await openChatById(route.id);
    else if (route.name === 'join') await openGroupInvite(route.id);
    else if (route.name === 'party') {
      // /party/{CODE} or /party/{game}-{CODE} — join a party-kit room (Imposter …)
      switchTab('dangal');
      const raw = String(route.id || '');
      const sf = raw.match(/^shabd-([0-9a-z]{10})$/i);
      if (sf) {
        // /party/shabd-{token} — a friend's Shabd Five word (encrypted in the token)
        if (window.ShabdFive) setTimeout(() => ShabdFive.openChallenge(sf[1]), 250);
        return true;
      }
      const m = raw.match(/^([a-z]+)-([A-Za-z0-9]{6})$/);
      const game = m ? m[1] : 'imposter';
      const code = m ? m[2] : raw;
      if (window.PartyKit && typeof PartyKit.joinFromLink === 'function') {
        setTimeout(() => PartyKit.joinFromLink(game, code), 250);
      } else if (typeof showToast === 'function') {
        showToast(t('common.party_games_are_loading_try_the'));
      }
    } else if (route.name === 'challenge') {
      // Hand off to viral challenge handler (path + query)
      if (typeof checkViralLink === 'function') checkViralLink();
    } else if (route.name === 'invite') {
      if (typeof ChaupaalReferrals?.persistPendingRef === 'function') {
        /* capture via captureReferralFromLocation */
      }
      if (typeof captureReferralFromLocation === 'function') captureReferralFromLocation();
      else if (typeof ChaupaalReferrals?.captureReferralFromLocation === 'function') {
        ChaupaalReferrals.captureReferralFromLocation();
      }
      // Guest-first: land on home; attribution waits for signup
      if (typeof showToast === 'function' && !currentUser) {
        showToast(t('common.welcome_explore_freely_sign_up_to'));
      }
    } else if (route.name === 'story') {
      switchTab('duniya');
      const sid = String(route.id || '');
      if (/^d[1-5]$/.test(sid)) {
        if (typeof showToast === 'function') showToast(t('common.demo_sample_not_a_live_post'));
        return true;
      }
      if (typeof DuniyaStory !== 'undefined' && DuniyaStory.openById) {
        const ok = await DuniyaStory.openById(route.id);
        if (ok === false && typeof showToast === 'function') {
          showToast(t('common.story_not_found_or_expired'));
        }
      } else if (typeof showToast === 'function') {
        showToast(t('common.stories_unavailable'));
      }
    }
    return true;
  }

  function initDeepLinks() {
    window.addEventListener('popstate', () => {
      if (typeof hasNavLayers === 'function' && hasNavLayers()) return;

      const route = parseDeepLink(location.pathname);
      const chatOpen = !!document.getElementById('activeChatScreen');

      // Still on /chat/… after dismissing a layer (e.g. music seek UI desync) —
      // do NOT reopen; wait for the next Back to leave the deep route.
      if (route?.name === 'chat' && chatOpen) {
        const openId =
          document.getElementById('activeChatScreen')?.dataset?.chatId ||
          window.currentOpenChat?.firestoreId ||
          window.currentOpenChat?.id;
        if (openId && String(openId) === String(route.id)) return;
      }

      if (route) {
        handleDeepLink(route);
        return;
      }
      // Left a deep route (browser/phone back) — same cleanup as explicit close
      if (typeof closeChatScreen === 'function' && chatOpen) {
        closeChatScreen({ fromHistory: true, updateHistory: false, animate: true });
      }
      if (typeof closeAiKeyboard === 'function') closeAiKeyboard();
      // Detail panels that push history
      const peepalDetail = document.getElementById('peepalDetail');
      if (peepalDetail && peepalDetail.classList.contains('open')) {
        peepalDetail.classList.remove('open');
        setTimeout(() => peepalDetail.classList.add('hidden'), 300);
      }
      const duniyaDetail = document.getElementById('duniyaPostDetail');
      if (duniyaDetail && duniyaDetail.classList.contains('open')) {
        duniyaDetail.classList.remove('open');
        setTimeout(() => duniyaDetail.classList.add('hidden'), 300);
      }
    });
    // Defer until app chrome is ready
    setTimeout(() => {
      const route = parseDeepLink();
      if (route) handleDeepLink(route);
      // Growth G5/G6 — FCM + retention + manifest shortcuts (?section= or legacy ?tab=)
      try {
        const params = new URLSearchParams(location.search);
        const section = params.get('section') || params.get('tab');
        const tabs = ['akhbaar', 'duniya', 'peepal', 'baithak', 'dangal'];
        if (section && tabs.includes(section)) {
          switchTab(section);
        }
      } catch (e) {}
      // Also keep legacy viral challenge query handler
      if (typeof checkViralLink === 'function') checkViralLink();
    }, 900);
  }

  // Patch share helpers on Duniya if present
  window.parseDeepLink = parseDeepLink;
  window.buildDeepLink = buildDeepLink;
  window.shareUrl = shareUrl;
  window.navigateToDeepLink = navigateToDeepLink;
  window.handleDeepLink = handleDeepLink;
  window.openChatById = openChatById;
  window.openPublicProfile = openPublicProfile;
  window.resumePendingGroupInvite = resumePendingGroupInvite;
  window.initDeepLinks = initDeepLinks;
})();
