import katex from "katex";

/**
 * Renders inline ($...$, \(...\)) and display ($$...$$, \[...\]) LaTeX math
 * inside an HTML string while leaving HTML tags, <pre>, <code>, and <svg> untouched.
 */
export function renderLatexInHtml(html: string): string {
  if (!html || (!html.includes("$") && !html.includes("\\(") && !html.includes("\\["))) {
    return html;
  }

  // Split around <pre>...</pre>, <code>...</code>, <svg>...</svg>, and any HTML tag <...>
  const parts = html.split(/(<pre\b[\s\S]*?<\/pre>|<code\b[\s\S]*?<\/code>|<svg\b[\s\S]*?<\/svg>|<[^>]+>)/gi);

  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    if (!seg || seg.startsWith("<")) continue;
    if (!seg.includes("$") && !seg.includes("\\(") && !seg.includes("\\[")) continue;

    let out = seg;

    // 1. Display math $$...$$
    out = out.replace(/\$\$([\s\S]+?)\$\$/g, (match, expr: string) => {
      try {
        return katex.renderToString(unescapeEntities(expr.trim()), {
          displayMode: true,
          throwOnError: false,
        });
      } catch {
        return match;
      }
    });

    // 2. Display math \[...\]
    out = out.replace(/\\\[([\s\S]+?)\\\]/g, (match, expr: string) => {
      try {
        return katex.renderToString(unescapeEntities(expr.trim()), {
          displayMode: true,
          throwOnError: false,
        });
      } catch {
        return match;
      }
    });

    // 3. Inline math \(...\)
    out = out.replace(/\\\(([\s\S]+?)\\\)/g, (match, expr: string) => {
      try {
        return katex.renderToString(unescapeEntities(expr.trim()), {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        return match;
      }
    });

    // 4. Inline math $...$ (avoid currency like $100 followed by space/punctuation without closing $)
    out = out.replace(/(?<!\\)\$(?!\s)([^\n$]+?)(?<!\s)\$/g, (match, expr: string) => {
      // Skip likely plain currency expressions like $100 and $200 in same text node if purely digits
      if (/^\d+(?:[.,]\d+)?$/.test(expr.trim())) {
        return match;
      }
      try {
        return katex.renderToString(unescapeEntities(expr.trim()), {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        return match;
      }
    });

    parts[i] = out;
  }

  return parts.join("");
}

function unescapeEntities(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
