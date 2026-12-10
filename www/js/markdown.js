// markdown.js — a small, dependency-free Markdown renderer for the app's authored
// content (track notes, "why this, right now?" intros, the consolidated safety note).
// This app is fully offline with no INTERNET permission, so pulling in a library from a
// CDN isn't an option — the data only uses a handful of constructs (headers, bold,
// italic, inline code, hr, lists, tables), so a small hand-written renderer covers it
// completely without the weight of a general-purpose parser.
//
// Wrapped in an IIFE so its helper names never sit in the shared global scope — the
// same class of bug that broke the whole app before (two files each declaring a
// top-level `let DATA`) can't happen here even by accident.
(function () {
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // A run of exactly three asterisks glued directly to a letter (no separating space,
  // e.g. "sol***") is genuinely ambiguous by character sequence alone: it could parse as
  // marker+bold-close ("sol" + "*" + "**") or as bold-close-then-something ("sol" + "**" +
  // "*"). This app's content only ever trails the gender-neutral marker onto the END of a
  // word, never leads with one, so "letter immediately followed by ***" always means
  // "this word's own marker, then a bold or italic delimiter" — never the reverse. Swap
  // that leading marker out for a placeholder before the bold/italic passes run, so it
  // can't be mistaken for part of the delimiter, then swap it back at the very end.
  const MARKER_PLACEHOLDER = '\u0001';
  function protectAdjacentMarkers(s) {
    return s.replace(/([\p{L}\p{N}])\*(?=\*\*(?!\*))/gu, '$1' + MARKER_PLACEHOLDER);
  }
  function restoreAdjacentMarkers(s) {
    return s.split(MARKER_PLACEHOLDER).join('*');
  }

  // A single asterisk can OPEN emphasis only when it is not preceded by a letter or digit
  // (a trailing marker is always preceded by one, so it's excluded from opening) and not
  // immediately followed by whitespace. It can CLOSE emphasis only when it is not preceded
  // by whitespace and not immediately followed by a letter or digit (so it can't be
  // mistaken for the start of the following word's own marker). A marker with no eligible
  // partner on either side is never touched, and stays a literal asterisk, as intended.
  //
  // What a single regex pass can't decide on its own is WHICH eligible closer belongs to
  // a given opener, and this content has real examples of both patterns: several short,
  // separate italic phrases in one field (each opener's nearest closer is correct), and a
  // single long italic phrase whose interior happens to contain a marker that also
  // qualifies as a closer (where the true closer is further along, not the marker). This
  // scanner picks between those two strategies based on how many real openers the string
  // actually has, rather than guessing from one fixed rule.
  function applyItalics(s) {
    const isWordChar = ch => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
    const isSpace = ch => ch !== undefined && /\s/.test(ch);

    function canOpen(idx) {
      if (isWordChar(s[idx - 1])) return false;
      if (s[idx + 1] === undefined || isSpace(s[idx + 1])) return false;
      return true;
    }
    function canClose(idx) {
      if (s[idx - 1] === undefined || isSpace(s[idx - 1])) return false;
      if (isWordChar(s[idx + 1])) return false;
      return true;
    }

    const stars = [];
    for (let i = 0; i < s.length; i++) { if (s[i] === '*') stars.push(i); }
    const openerPositions = stars.filter(canOpen);
    if (openerPositions.length === 0) return s;

    const spans = [];
    if (openerPositions.length === 1) {
      // Exactly one real opener: this is the "long phrase with an embedded marker" shape.
      // Take the LAST eligible closer in the string, not the nearest one, so a marker
      // partway through doesn't cut the phrase short.
      const openIdx = openerPositions[0];
      for (let j = stars.length - 1; j >= 0; j--) {
        if (stars[j] > openIdx && canClose(stars[j])) { spans.push({ start: openIdx, end: stars[j] }); break; }
      }
    } else {
      // Multiple real openers: this is the "several short separate phrases" shape. Each
      // one pairs with its own nearest closer, left to right, same as ordinary Markdown,
      // then scanning resumes right after that closer.
      let i = 0;
      while (i < stars.length) {
        if (canOpen(stars[i])) {
          for (let j = i + 1; j < stars.length; j++) {
            if (canClose(stars[j])) { spans.push({ start: stars[i], end: stars[j] }); i = j; break; }
          }
        }
        i++;
      }
    }
    if (!spans.length) return s;

    let out = '';
    let cursor = 0;
    spans.forEach(({ start, end }) => {
      out += s.slice(cursor, start) + '<em>' + s.slice(start + 1, end) + '</em>';
      cursor = end + 1;
    });
    out += s.slice(cursor);
    return out;
  }

  // Turns a bare "https://…" URL into a clickable link. Runs on already-escaped text, so
  // the URL itself can't contain the characters escapeHtml() just encoded (<, >, &, etc.)
  // — a real concern for the ampersands that show up constantly in reference-list query
  // strings and DOI-adjacent text. A trailing run of sentence punctuation (a period ending
  // the sentence, a closing parenthesis, …) is peeled off the match and placed back outside
  // the <a> tag rather than swallowed into the href, since this content always trails a URL
  // straight into prose rather than pre-wrapping it in its own delimiters.
  function linkify(s) {
    return s.replace(/https?:\/\/[^\s<]+/g, (url) => {
      const trailing = url.match(/[.,;:!?)\]]+$/);
      const core = trailing ? url.slice(0, -trailing[0].length) : url;
      const punct = trailing ? trailing[0] : '';
      return `<a href="${core}" target="_blank" rel="noopener noreferrer">${core}</a>${punct}`;
    });
  }

  // Inline-only markdown: bold, italic, inline code. Safe to run on ANY text field —
  // when the input has no markdown syntax the output is identical to a plain escape,
  // so this can replace escapeHtml() everywhere without changing already-plain fields.
  //
  // Both bold and italic have to coexist with this app's own content convention: a bare
  // trailing asterisk used for Italian gender-neutral writing (e.g. "stess*", "sol*",
  // "un*", "amic*"). A naive "no asterisks allowed inside" delimiter (the previous
  // version of this function) breaks the moment one of those markers falls inside, or
  // between, a bold/italic span — see the project's audit notes for real examples. The
  // rules below are a deliberately small, script-agnostic subset of CommonMark's actual
  // flanking-delimiter logic: they use Unicode letter/number properties (not \w, which
  // does not cover accented Italian letters), not English-specific patterns, and they
  // only decide "can this asterisk open, or close, emphasis" from the characters
  // immediately touching it, not from any dictionary of known markers.
  function mdInline(str) {
    let s = escapeHtml(str);
    s = linkify(s);
    s = protectAdjacentMarkers(s);
    s = s.replace(/`([^`]+?)`/g, '<code>$1</code>');

    // Bold: "**...**". The content may contain single asterisks (a marker) freely; it may
    // not contain another "**", which is what keeps two separate bold phrases in the same
    // string from merging into one overly-greedy match.
    s = s.replace(/\*\*((?:(?!\*\*)[^\n])+?)\*\*/g, '<strong>$1</strong>');

    // Italic: "*...*". A single regex can't safely cover this on its own: this content
    // sometimes has several short, separate italic phrases in the same field (each one's
    // own nearest asterisk is its correct closer), and sometimes has one long italic
    // phrase whose interior happens to contain a gender-neutral marker that could also
    // structurally pass as a closer (where the correct closer is further along, not the
    // marker). applyItalics() below picks the right strategy for each case.
    s = applyItalics(s);

    s = restoreAdjacentMarkers(s);
    return s;
  }

  function isTableSeparatorRow(line) {
    return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(line.trim());
  }

  function splitTableRow(line) {
    let t = line.trim();
    if (t.startsWith('|')) t = t.slice(1);
    if (t.endsWith('|')) t = t.slice(0, -1);
    return t.split('|').map(c => c.trim());
  }

  // Block-level markdown: headers, paragraphs, hr, bullet/numbered lists, tables.
  // Used for the longer hand-authored notes where structure — not just line breaks —
  // needs to actually render, rather than showing up as literal #, **, and | characters.
  function mdBlock(str) {
    const lines = String(str == null ? '' : str).replace(/\r\n/g, '\n').split('\n');
    let html = '';
    let para = [];
    let i = 0;

    function flushPara() {
      if (para.length) {
        html += '<p>' + mdInline(para.join(' ')) + '</p>';
        para = [];
      }
    }

    while (i < lines.length) {
      const trimmed = lines[i].trim();

      if (trimmed === '') { flushPara(); i++; continue; }

      if (/^-{3,}$/.test(trimmed)) { flushPara(); html += '<hr/>'; i++; continue; }

      const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
      if (heading) {
        flushPara();
        const level = heading[1].length;
        html += `<h${level}>${mdInline(heading[2])}</h${level}>`;
        i++; continue;
      }

      if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparatorRow(lines[i + 1])) {
        flushPara();
        const headerCells = splitTableRow(lines[i]);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          bodyRows.push(splitTableRow(lines[i]));
          i++;
        }
        html += '<div class="md-table-wrap"><table><thead><tr>' +
          headerCells.map(c => `<th>${mdInline(c)}</th>`).join('') +
          '</tr></thead><tbody>' +
          bodyRows.map(r => '<tr>' + r.map(c => `<td>${mdInline(c)}</td>`).join('') + '</tr>').join('') +
          '</tbody></table></div>';
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        flushPara();
        html += '<ul>';
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          html += `<li>${mdInline(lines[i].trim().replace(/^[-*]\s+/, ''))}</li>`;
          i++;
        }
        html += '</ul>';
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        flushPara();
        html += '<ol>';
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          html += `<li>${mdInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`;
          i++;
        }
        html += '</ol>';
        continue;
      }

      para.push(trimmed);
      i++;
    }
    flushPara();
    return html;
  }

  // Research-library entries follow a fixed three-paragraph convention — a findings
  // paragraph, a worked example, and a reference (sometimes a reference LIST, when a
  // finding rests on more than one study) — each starting with a plain-text label of its
  // own. Recognizing that label at the head of a paragraph and giving it a bit more
  // weight makes the three-part shape scannable at a glance, the way a real label would
  // in print, without touching the prose itself. This lives here as its own entry point
  // rather than as a general mdBlock behavior because it's this one field's authoring
  // convention, not a markdown construct — anywhere else, a paragraph that happens to
  // start with "word:" is just a paragraph.
  const RESEARCH_LABELS = [
    'Risultati della ricerca', 'Risultato', 'Riferimenti bibliografici', 'Riferimento bibliografico',
    'Findings', 'Finding', 'Example', 'Esempio', 'References', 'Reference'
  ];
  // Longest-first so e.g. the plural "Riferimenti bibliografici" is tried before the
  // shorter "Riferimento bibliografico" could win a shorter, wrong-length match against
  // the same paragraph — alternation order matters here, not just which strings are listed.
  const RESEARCH_LABEL_RE = new RegExp(
    '^(' + RESEARCH_LABELS.slice().sort((a, b) => b.length - a.length)
      .map(l => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '):'
  );
  const LABEL_MARK = '\u0002';

  function mdResearchBody(str) {
    const withMarkedLabels = String(str == null ? '' : str)
      .split('\n\n')
      .map(para => para.replace(RESEARCH_LABEL_RE, (m, label) => `${LABEL_MARK}${label}:${LABEL_MARK}`))
      .join('\n\n');
    const html = mdBlock(withMarkedLabels);
    // The marker survives escapeHtml/mdInline untouched (it isn't a character either pass
    // treats specially), so by the time mdBlock returns, each marked label is still framed
    // by exactly one open/close pair — turn that pair into the real markup here.
    return html.replace(new RegExp(LABEL_MARK + '([^' + LABEL_MARK + ']*)' + LABEL_MARK, 'g'),
      '<span class="research-label">$1</span>');
  }

  window.PenelopeMarkdown = { mdInline, mdBlock, mdResearchBody };
})();
