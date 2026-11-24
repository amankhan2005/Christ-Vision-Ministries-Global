import { Fragment } from 'react';

/** "*emphasis*" → <em>. Used for the design's italic gold/purple phrases. */
export function inline(text = '') {
  const parts = String(text).split(/(\*[^*]+\*)/g);
  return parts.map((p, i) => (p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em> : <Fragment key={i}>{p}</Fragment>));
}

/** Heading with "\n" line breaks rendered as masked lines (design's line reveal). */
export function MaskedLines({ text = '' }) {
  return String(text).split('\n').map((line, i) => (
    <span className="line-mask" key={i}><span data-line="">{inline(line)}</span></span>
  ));
}

/** Plain text with \n → single line (for headings without masks). */
export const oneLine = (text = '') => inline(String(text).replace(/\n+/g, ' '));

/**
 * Body text: blank-line separated paragraphs; lines starting "- " become a list;
 * a short opening line without punctuation becomes a lead heading; a block that is a
 * single line starting "## " becomes a subheading.
 */
export function Prose({ text = '', className = 'prose', leadFirst = true }) {
  // A "## " subheading always forms its own block, even without a blank line after it.
  const blocks = String(text).trim().replace(/^(## .+)$/gm, '\n$1\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.length === 1 && lines[0].startsWith('## ')) return <h2 key={i} className="prose-h">{inline(lines[0].slice(3))}</h2>;
        if (lines.every((l) => l.startsWith('> '))) return <blockquote key={i}>{inline(lines.map((l) => l.slice(2)).join(' '))}</blockquote>;
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.trim().slice(2))}</li>)}</ul>;
        }
        if (lines[0].endsWith(':') && lines.slice(1).every((l) => l.trim().startsWith('- '))) {
          return (
            <Fragment key={i}>
              <p>{inline(lines[0])}</p>
              <ul>{lines.slice(1).map((l, j) => <li key={j}>{inline(l.trim().slice(2))}</li>)}</ul>
            </Fragment>
          );
        }
        if (leadFirst && i === 0 && lines.length === 1 && b.length < 60 && !/[.!?]$/.test(b)) return <p key={i} className="prose-lead">{inline(b)}</p>;
        return <p key={i}>{inline(b)}</p>;
      })}
    </div>
  );
}

export const paragraphs = (text = '') => String(text).trim().split(/\n{2,}/).filter(Boolean);
