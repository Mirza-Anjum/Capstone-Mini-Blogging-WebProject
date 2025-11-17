(function(){
      const LS_KEY = 'task5_posts_v1';
      const form = document.getElementById('postForm');
      const titleEl = document.getElementById('title');
      const bodyEl = document.getElementById('body');
      const imageEl = document.getElementById('image');
      const postsContainer = document.getElementById('postsContainer');
      const clearBtn = document.getElementById('clearAll');
      const searchEl = document.getElementById('search');

      // Utility: load posts from localStorage or return []
      function loadFromStorage(){
        try {
          const raw = localStorage.getItem(LS_KEY);
          return raw ? JSON.parse(raw) : [];
        } catch (e) {
          console.error('load error', e);
          return [];
        }
      }

      // Save posts array to localStorage
      function saveToStorage(posts){
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(posts));
        } catch (e) {
          console.error('save error', e);
        }
      }

      // Escape text to avoid XSS when inserting as HTML
      function escapeHtml(str){
        return String(str || '')
          .replaceAll('&','&amp;')
          .replaceAll('<','&lt;')
          .replaceAll('>','&gt;')
          .replaceAll('"','&quot;')
          .replaceAll("'","&#39;");
      }

      // Create a post object
      function createPostObj(title, body, image){
        return {
          id: Date.now() + Math.floor(Math.random()*999),
          title: title,
          body: body,
          image: image || null,
          createdAt: new Date().toISOString()
        };
      }

      // Render posts array into container (newest first)
      function renderPosts(posts){
        if(!posts || posts.length === 0){
          postsContainer.innerHTML = '<div class="empty">No posts yet. Create one!</div>';
          return;
        }
        // Map to HTML
        postsContainer.innerHTML = posts.slice().reverse().map(p => {
          // We render escaped text but keep the image URL raw in src after validation below
          const when = new Date(p.createdAt);
          const dateStr = when.toLocaleString();
          const safeTitle = escapeHtml(p.title);
          const safeBody = escapeHtml(p.body).replaceAll('\n','<br>');
          const imageHtml = p.image ? `<img loading="lazy" src="${escapeHtml(p.image)}" alt="post image">` : '';
          return `
            <article class="post" data-id="${p.id}">
              <div class="meta">${dateStr}</div>
              <h3>${safeTitle}</h3>
              <p>${safeBody}</p>
              ${imageHtml}
            </article>
          `;
        }).join('');
      }

      // Validate URL (basic)
      function isValidUrl(url){
        if(!url) return false;
        try {
          const u = new URL(url);
          // allow only http/https
          return u.protocol === 'http:' || u.protocol === 'https:';
        } catch(e) {
          return false;
        }
      }

      // Initial load
      let posts = loadFromStorage();
      renderPosts(posts);

      // Submit handler
      form.addEventListener('submit', function(e){
        e.preventDefault();
        const title = titleEl.value.trim();
        const body = bodyEl.value.trim();
        const image = imageEl.value.trim();

        if(!title || !body){
          alert('Please add both title and body.');
          return;
        }

        if(image && !isValidUrl(image)){
          alert('Image must be a valid URL (start with http:// or https://).');
          return;
        }

        // Create & store
        const p = createPostObj(title, body, image && isValidUrl(image) ? image : null);
        posts.push(p);
        saveToStorage(posts);

        // Reset & re-render
        form.reset();
        titleEl.focus();
        renderPosts(posts);

        // Accessibility: announce
        postsContainer.setAttribute('aria-live','polite');
      });

      // Clear all posts
      clearBtn.addEventListener('click', function(){
        if(!confirm('Clear all posts from your browser? This cannot be undone.')) return;
        posts = [];
        saveToStorage(posts);
        renderPosts(posts);
      });

      // Search
      searchEl.addEventListener('input', function(){
        const q = searchEl.value.trim().toLowerCase();
        if(!q){
          renderPosts(posts);
          return;
        }
        const filtered = posts.filter(p => {
          return (p.title && p.title.toLowerCase().includes(q)) ||
                 (p.body && p.body.toLowerCase().includes(q));
        });
        renderPosts(filtered);
      });

      // Optional: keyboard shortcut to focus compose (press 'n')
      window.addEventListener('keydown', function(e){
        if(e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey){
          e.preventDefault();
          titleEl.focus();
        }
      });

      // Simple feature: try to lazy-check images broken and hide them if failed
      // (improves UX if the image URL is invalid)
      function handleBrokenImages(){
        // run after a short delay so images may have started loading
        setTimeout(() => {
          const imgs = postsContainer.querySelectorAll('img');
          imgs.forEach(img => {
            img.addEventListener('error', () => {
              img.style.display = 'none';
            });
          });
        }, 200);
      }
      // run whenever posts change (hook it by overriding renderPosts)
      const originalRender = renderPosts;
      renderPosts = function(postsArg){
        postsContainer.innerHTML = ''; // clear
        if(!postsArg || postsArg.length === 0){
          postsContainer.innerHTML = '<div class="empty">No posts yet. Create one!</div>';
          return;
        }
        postsContainer.innerHTML = postsArg.slice().reverse().map(p => {
          const when = new Date(p.createdAt);
          const dateStr = when.toLocaleString();
          const safeTitle = escapeHtml(p.title);
          const safeBody = escapeHtml(p.body).replaceAll('\n','<br>');
          const imageHtml = p.image ? `<img loading="lazy" src="${escapeHtml(p.image)}" alt="post image">` : '';
          return `
            <article class="post" data-id="${p.id}">
              <div class="meta">${dateStr}</div>
              <h3>${safeTitle}</h3>
              <p>${safeBody}</p>
              ${imageHtml}
            </article>
          `;
        }).join('');
        // attach broken image handler
        handleBrokenImages();
      };

      // Re-render to attach image events
      renderPosts(posts);

      // Extra small polyfill-friendly notes (for older browsers):
      // - localStorage is widely supported; if you need IE9 compatibility use a cookie fallback (not included).
      // - URL() constructor is used in isValidUrl; if you need older browsers, use a simpler regex check.

    })();