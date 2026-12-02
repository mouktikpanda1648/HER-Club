/* ==========================================================================
   HER Club · Scientific Blog Renderer & Theme Sync (other_pages/blog.js)
   Works with either:
   1. Raw Markdown injected into <textarea id="blogMarkdownSource" hidden>
   2. Server-rendered HTML already inside <div id="markdownRenderTarget">
   ========================================================================== */

(function () {
  // 1. Pre-process Scientific Markdown extensions BEFORE Marked.js runs
  function preprocessScientificMarkdown(md) {
    const mathHolders = [];
    const codeHolders = [];

    // Protect fenced code blocks first so $ inside code is untouched
    md = md.replace(/```[\s\S]*?```/g, (match) => {
      const idx = codeHolders.push(match) - 1;
      return `@@CODE_BLOCK_${idx}@@`;
    });

    // Protect display math $$...$$ and \[...\]
    md = md.replace(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g, (match) => {
      const idx = mathHolders.push(match) - 1;
      return `@@MATH_BLOCK_${idx}@@`;
    });

    // Protect inline math $...$ and \(...\)
    md = md.replace(/(\$[^\n$]+?\$|\\\([\s\S]*?\\\))/g, (match) => {
      const idx = mathHolders.push(match) - 1;
      return `@@MATH_INLINE_${idx}@@`;
    });

    // Extract Footnote definitions [^id]: text
    const footnotes = {};
    md = md.replace(/^\[\^([^\]]+)\]:\s*(.+)$/gm, (_, id, text) => {
      footnotes[id] = text.trim();
      return '';
    });

    // Replace inline footnote citations [^id]
    const footnoteOrder = [];
    md = md.replace(/\[\^([^\]]+)\]/g, (_, id) => {
      if (!footnotes[id]) return `[^${id}]`;
      let num = footnoteOrder.indexOf(id) + 1;
      if (num === 0) {
        footnoteOrder.push(id);
        num = footnoteOrder.length;
      }
      return `<a href="#fn-${id}" id="fnref-${id}" class="footnote-ref">[${num}]</a>`;
    });

    // Support ==highlighted text==
    md = md.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');

    // Replace [TOC] with a plain inline token so Marked doesn't swallow subsequent blocks
    md = md.replace(/^\[TOC\]\s*$/gm, '@@TOC_PLACEHOLDER@@');

    // Restore math & fenced code placeholders
    md = md.replace(/@@MATH_(?:BLOCK|INLINE)_(\d+)@@/g, (_, i) => mathHolders[Number(i)]);
    md = md.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, i) => codeHolders[Number(i)]);

    return { processedMd: md, footnotes, footnoteOrder };
  }

  // Helper to render/re-render Mermaid diagrams in the active light/dark theme
  async function renderMermaidDiagrams() {
    if (!window.mermaid) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'neutral',
      fontFamily: 'IBM Plex Mono, monospace'
    });

    const blocks = document.querySelectorAll('.mermaid-block');
    for (const el of blocks) {
      const src = el.getAttribute('data-mermaid-src');
      if (!src) continue;
      el.removeAttribute('data-processed');
      el.textContent = src;
    }
    if (blocks.length > 0) {
      await mermaid.run({ querySelector: '.mermaid-block' });
    }
  }

  // 2. Render Full Scientific Article
  async function renderArticle() {
    const target = document.getElementById('markdownRenderTarget');
    if (!target) return;

    const sourceEl = document.getElementById('blogMarkdownSource');
    let footnotes = {};
    let footnoteOrder = [];

    // Parse raw Markdown if <textarea id="blogMarkdownSource"> is provided by the backend
    if (sourceEl && sourceEl.value.trim() && window.marked) {
      marked.setOptions({ gfm: true, breaks: false });
      const rawMarkdown = sourceEl.value.replace(/\r\n/g, '\n').trim();
      const parsed = preprocessScientificMarkdown(rawMarkdown);
      footnotes = parsed.footnotes;
      footnoteOrder = parsed.footnoteOrder;
      target.innerHTML = marked.parse(parsed.processedMd);
    }

    // A. Upgrade GitHub / Scientific Callouts: > [!NOTE], > [!THEOREM], > [!WARNING], > [!ABSTRACT], > [!TIP]
    const calloutIcons = {
      note: 'bi-info-circle-fill',
      abstract: 'bi-journal-text',
      theorem: 'bi-infinity',
      definition: 'bi-book-half',
      tip: 'bi-lightbulb-fill',
      warning: 'bi-exclamation-triangle-fill',
      caution: 'bi-exclamation-octagon-fill',
      important: 'bi-lightning-charge-fill'
    };

    target.querySelectorAll('blockquote').forEach(bq => {
      const firstP = bq.querySelector('p');
      if (!firstP) return;
      const match = firstP.innerHTML.match(/^\[!(NOTE|ABSTRACT|THEOREM|DEFINITION|TIP|WARNING|CAUTION|IMPORTANT)\](?:[ \t]*([^\n<]+))?(?:<br\s*\/?>|\n)?([\s\S]*)$/i);
      if (!match) return;

      const type = match[1].toLowerCase();
      const customTitle = match[2] ? match[2].trim() : type.toUpperCase();
      firstP.innerHTML = match[3] || '';
      if (!firstP.innerHTML.trim()) firstP.remove();

      const callout = document.createElement('div');
      callout.className = `md-callout callout-${type}`;
      callout.innerHTML = `
        <div class="md-callout-header">
          <i class="bi ${calloutIcons[type] || 'bi-info-circle-fill'}"></i>
          <span>${customTitle}</span>
        </div>
        <div class="md-callout-body">${bq.innerHTML}</div>
      `;
      bq.replaceWith(callout);
    });

    // B. Convert ```mermaid blocks into rendered diagrams + add language header & copy button to code blocks
    target.querySelectorAll('pre > code').forEach(codeEl => {
      const preEl = codeEl.parentElement;
      const langMatch = (codeEl.className || '').match(/language-([\w-]+)/);
      const lang = langMatch ? langMatch[1].toLowerCase() : 'code';

      if (lang === 'mermaid') {
        const mermaidDiv = document.createElement('div');
        mermaidDiv.className = 'mermaid-block';
        mermaidDiv.setAttribute('data-mermaid-src', codeEl.textContent.trim());
        mermaidDiv.textContent = codeEl.textContent.trim();
        preEl.replaceWith(mermaidDiv);
        return;
      }

      if (window.hljs) {
        hljs.highlightElement(codeEl);
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'md-code-block';

      const header = document.createElement('div');
      header.className = 'md-code-header';
      header.innerHTML = `<span>${lang}</span>`;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'md-copy-btn';
      copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
      copyBtn.addEventListener('click', async () => {
        await navigator.clipboard.writeText(codeEl.textContent);
        copyBtn.innerHTML = '<i class="bi bi-check2"></i> Copied';
        setTimeout(() => {
          copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
        }, 1800);
      });

      header.appendChild(copyBtn);
      preEl.parentNode.insertBefore(wrapper, preEl);
      wrapper.appendChild(header);
      wrapper.appendChild(preEl);
    });

    // C. Wrap Markdown tables for horizontal scroll safety on mobile
    target.querySelectorAll('table').forEach(table => {
      const wrapper = document.createElement('div');
      wrapper.className = 'md-table-wrap';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    // D. Upgrade titled Markdown images into semantic <figure> + <figcaption> blocks
    target.querySelectorAll('img[title]').forEach(img => {
      const captionText = img.getAttribute('title');
      if (!captionText) return;
      const figure = document.createElement('figure');
      const figcaption = document.createElement('figcaption');
      figcaption.textContent = captionText;
      img.parentNode.insertBefore(figure, img);
      figure.appendChild(img);
      figure.appendChild(figcaption);
    });

    // E. Generate Section Anchors & Populate @@TOC_PLACEHOLDER@@ if present
    const headings = Array.from(target.querySelectorAll('h2, h3'));
    const headingItems = headings.map((h, idx) => {
      const cleanLabel = h.textContent.trim();
      const slug = cleanLabel.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || `sec-${idx}`;
      h.id = slug;
      const anchor = document.createElement('a');
      anchor.href = `#${slug}`;
      anchor.className = 'heading-anchor';
      anchor.setAttribute('aria-label', 'Link to section');
      anchor.textContent = '#';
      h.appendChild(anchor);
      return { id: slug, label: cleanLabel, level: h.tagName };
    });

    target.querySelectorAll('p').forEach(p => {
      if (p.textContent.trim() !== '@@TOC_PLACEHOLDER@@') return;
      if (headingItems.length === 0) {
        p.remove();
        return;
      }
      const tocBox = document.createElement('nav');
      tocBox.className = 'md-toc-box';
      tocBox.setAttribute('aria-label', 'Table of Contents');
      tocBox.innerHTML = `
        <div class="md-toc-title"><i class="bi bi-list-nested"></i> Contents</div>
        <ul>
          ${headingItems.map(item => {
            const indent = item.level === 'H3' ? ' style="margin-left: 1rem;"' : '';
            return `<li${indent}><a href="#${item.id}">${item.label}</a></li>`;
          }).join('')}
        </ul>
      `;
      p.replaceWith(tocBox);
    });

    // F. Render Scientific Footnotes & References Footer if citations exist
    if (footnoteOrder.length > 0 && window.marked) {
      const fnSection = document.createElement('section');
      fnSection.className = 'md-footnotes';
      fnSection.innerHTML = `
        <div class="md-footnotes-title">References &amp; Footnotes</div>
        <ol>
          ${footnoteOrder.map(id => `
            <li id="fn-${id}">
              ${marked.parseInline(footnotes[id])}
              <a href="#fnref-${id}" class="footnote-backref" title="Back to text">↩</a>
            </li>
          `).join('')}
        </ol>
      `;
      target.appendChild(fnSection);
    }

    // G. Render LaTeX Math ($...$, $$...$$, \tag{...}) via KaTeX across entire article
    if (window.renderMathInElement) {
      renderMathInElement(target, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        throwOnError: false
      });
    }

    // H. Render Mermaid Diagrams
    await renderMermaidDiagrams();
  }

  // 3. Sync & Toggle Light/Dark Theme with ../style.css (Matches quantum.html & ../script.js)
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    if (themeIcon) themeIcon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    if (themeBtn) themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  applyTheme(localStorage.getItem('her-theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  themeBtn?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem('her-theme', next);
    applyTheme(next);
    renderMermaidDiagrams();
  });

  // Ensure deferred KaTeX, Highlight.js, and Mermaid scripts are loaded before rendering
  if (document.readyState === 'complete') {
    renderArticle();
  } else {
    window.addEventListener('load', renderArticle);
  }
})();
