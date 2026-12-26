// Language registry + a small dependency-free syntax highlighter.
// It is deliberately lightweight: tokenization is regex-based and always
// preserves the original text so it can sit underneath the editor textarea.

export const LANGUAGES = [
  { id: 'plaintext', name: 'Plain text', short: 'TXT', color: '#9aa3b2', exts: ['txt', 'text', 'log'] },
  { id: 'javascript', name: 'JavaScript', short: 'JS', color: '#d0ad35', exts: ['js', 'mjs', 'cjs', 'jsx'] },
  { id: 'typescript', name: 'TypeScript', short: 'TS', color: '#5b8def', exts: ['ts', 'tsx'] },
  { id: 'python', name: 'Python', short: 'PY', color: '#3f9fd0', exts: ['py'] },
  { id: 'html', name: 'HTML / XML', short: 'HTML', color: '#e36544', exts: ['html', 'htm', 'xml', 'svg'] },
  { id: 'css', name: 'CSS / SCSS', short: 'CSS', color: '#4da3f5', exts: ['css', 'scss', 'less'] },
  { id: 'json', name: 'JSON', short: 'JSON', color: '#9ca7b8', exts: ['json', 'jsonc'] },
  { id: 'markdown', name: 'Markdown', short: 'MD', color: '#a78bfa', exts: ['md', 'mdx', 'markdown'] },
  { id: 'sql', name: 'SQL', short: 'SQL', color: '#2bb8a6', exts: ['sql'] },
  { id: 'bash', name: 'Shell / Bash', short: 'SH', color: '#43b373', exts: ['sh', 'bash', 'zsh', 'fish'] },
  { id: 'java', name: 'Java', short: 'JAVA', color: '#e6962e', exts: ['java'] },
  { id: 'c', name: 'C', short: 'C', color: '#7398e8', exts: ['c', 'h'] },
  { id: 'cpp', name: 'C++', short: 'C++', color: '#e06fa8', exts: ['cpp', 'cc', 'cxx', 'hpp'] },
  { id: 'csharp', name: 'C#', short: 'C#', color: '#b08df2', exts: ['cs'] },
  { id: 'go', name: 'Go', short: 'GO', color: '#1aa7bd', exts: ['go'] },
  { id: 'rust', name: 'Rust', short: 'RS', color: '#e58445', exts: ['rs'] },
  { id: 'php', name: 'PHP', short: 'PHP', color: '#8999ee', exts: ['php'] },
  { id: 'ruby', name: 'Ruby', short: 'RB', color: '#e85a6c', exts: ['rb'] },
  { id: 'yaml', name: 'YAML', short: 'YAML', color: '#c2a22a', exts: ['yml', 'yaml'] }
];

const LANGUAGE_MAP = new Map(LANGUAGES.map((lang) => [lang.id, lang]));
const EXTENSION_MAP = new Map();
for (const lang of LANGUAGES) {
  for (const ext of lang.exts) EXTENSION_MAP.set(ext, lang.id);
}

export function getLanguage(id) {
  return LANGUAGE_MAP.get(id) || LANGUAGE_MAP.get('plaintext');
}

export function detectLanguage(filename = '') {
  const clean = String(filename).trim().toLowerCase();
  const dot = clean.lastIndexOf('.');
  if (dot === -1) return 'plaintext';
  return EXTENSION_MAP.get(clean.slice(dot + 1)) || 'plaintext';
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Keep in sync with MAX_SNIPPET_LENGTH in backend/server.js. Very large snippets
// skip tokenization so typing/painting stays responsive.
const MAX_HIGHLIGHT_LENGTH = 120000;

const KEYWORDS = {
  javascript: 'async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield',
  typescript: 'async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield abstract any as asserts boolean declare enum implements infer interface is keyof module namespace never number object override private protected public readonly satisfies string symbol type undefined unique unknown',
  python: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case',
  sql: 'select from where insert into values update set delete create table alter drop index view join left right inner outer full on as and or not null is in like between limit offset order by group having distinct union all case when then else end exists primary key foreign references default constraint unique check begin commit rollback transaction returning with asc desc count sum avg min max coalesce cast int integer varchar text date timestamp boolean',
  bash: 'if then else elif fi for in do done while until case esac function select time coproc return exit break continue local export readonly declare typeset unset shift source alias eval exec trap set unalias',
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits yield',
  c: 'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool',
  cpp: 'alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t char16_t char32_t class compl concept const consteval constexpr constinit const_cast continue co_await co_return co_yield decltype default delete do double dynamic_cast else enum explicit export extern float for friend goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw try typedef typeid typename union unsigned using virtual void volatile wchar_t while xor xor_eq',
  csharp: 'abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while record init get set',
  go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var',
  rust: 'as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while',
  php: 'abstract and array as break callable case catch class clone const continue declare default die do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield',
  ruby: 'alias and begin break case class def defined? do else elsif end ensure for if in module next not or redo rescue retry return self super then undef unless until when while yield require attr_accessor attr_reader attr_writer puts'
};

const IDENT = '[A-Za-z_$][\\w$]*';

const GENERIC_CONFIGS = {
  javascript: generic({ line: '//', block: true, quotes: ['"', "'", '`'], keywords: KEYWORDS.javascript, literals: 'true false null undefined NaN Infinity this super', operators: true }),
  typescript: generic({ line: '//', block: true, quotes: ['"', "'", '`'], decorators: true, keywords: KEYWORDS.typescript, literals: 'true false null undefined NaN Infinity this super', operators: true }),
  python: generic({ line: '#', quotes: ['"', "'"], triple: true, decorators: true, keywords: KEYWORDS.python, literals: 'True False None self cls Ellipsis NotImplemented', operators: true }),
  sql: generic({ line: '--', block: true, quotes: 'sql', keywords: KEYWORDS.sql, literals: 'null true false', ignoreCase: true, operators: true }),
  bash: generic({ line: '#', quotes: ['"', "'"], variables: true, keywords: KEYWORDS.bash, literals: 'true false', operators: true }),
  java: generic({ line: '//', block: true, quotes: ['"', "'"], decorators: true, keywords: KEYWORDS.java, literals: 'true false null this super', operators: true }),
  c: generic({ line: '//', block: true, quotes: ['"', "'"], directive: true, keywords: KEYWORDS.c, literals: 'NULL true false', operators: true }),
  cpp: generic({ line: '//', block: true, quotes: ['"', "'"], directive: true, keywords: KEYWORDS.cpp, literals: 'NULL nullptr true false this', operators: true }),
  csharp: generic({ line: '//', block: true, quotes: ['"', "'"], decorators: true, keywords: KEYWORDS.csharp, literals: 'true false null this base', operators: true }),
  go: generic({ line: '//', block: true, quotes: ['"', "'", '`'], keywords: KEYWORDS.go, literals: 'true false nil iota', operators: true }),
  rust: generic({ line: '//', block: true, quotes: ['"', "'"], keywords: KEYWORDS.rust, literals: 'true false None Some Ok Err self Self', operators: true }),
  php: generic({ tags: ['<\\?php', '\\?>'], line: '//', block: true, quotes: ['"', "'"], variables: true, keywords: KEYWORDS.php, literals: 'true false null TRUE FALSE NULL', operators: true }),
  ruby: generic({ line: '#', quotes: ['"', "'"], symbols: true, keywords: KEYWORDS.ruby, literals: 'true false nil self', operators: true }),
  json: generic({ line: '//', block: true, quotes: ['"'], keyStrings: true, keywords: '', literals: 'true false null', operators: false })
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generic(options) {
  const parts = [];
  const push = (type, source) => parts.push({ type, source });

  for (const tag of options.tags || []) push('meta', tag);
  if (options.directive) push('meta', '^[ \\t]*#[^\\n]*');
  if (options.block) push('comment', '\\/\\*[\\s\\S]*?\\*\\/');
  if (options.line) push('comment', escapeRegex(options.line) + '[^\\n]*');
  if (options.triple) {
    push('string', '"""[\\s\\S]*?"""');
    push('string', "'''[\\s\\S]*?'''");
  }
  if (options.quotes === 'sql') {
    push('string', "'(?:''|[^'])*'");
    push('string', '"(?:""|[^"])*"');
    push('string', '`(?:``|[^`])*`');
  } else {
    for (const quote of options.quotes || []) {
      if (quote === '`') push('string', '`(?:\\\\.|[^`\\\\])*`');
      else if (quote === '"') push('string', '"(?:\\\\.|[^"\\\\\\n])*"');
      else push('string', "'(?:\\\\.|[^'\\\\\\n])*'");
    }
  }
  if (options.variables) push('property', '\\$\\{?[A-Za-z_][\\w]*\\}?');
  if (options.symbols) push('literal', ':[A-Za-z_][\\w]*[!?]?');
  if (options.decorators) push('meta', '@[A-Za-z_$][\\w.]*');
  push('ident', IDENT);
  push('number', '\\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?)\\b');
  if (options.operators) push('operator', '=>|->|::|===|!==|==|!=|<=|>=|&&|\\|\\||\\?\\?|\\?\\.|[+\\-*/%=<>!&|^~?]+');
  push('punct', '[{}()\\[\\];,.:]');

  const keywords = new Set(String(options.keywords || '').split(/\s+/).filter(Boolean));
  const literals = new Set(String(options.literals || '').split(/\s+/).filter(Boolean));

  return {
    regex: new RegExp(parts.map((part) => `(${part.source})`).join('|'), options.flags || 'g'),
    types: parts.map((part) => part.type),
    keywords,
    literals,
    ignoreCase: Boolean(options.ignoreCase),
    properties: options.properties !== false,
    keyStrings: Boolean(options.keyStrings)
  };
}

function classifyIdentifier(text, start, code, config) {
  const probe = config.ignoreCase ? text.toLowerCase() : text;
  if (config.keywords.has(probe)) return 'keyword';
  if (config.literals.has(probe)) return 'literal';

  let prev = start - 1;
  while (prev >= 0 && (code[prev] === ' ' || code[prev] === '\t')) prev--;
  if (config.properties && code[prev] === '.') return 'property';

  let next = start + text.length;
  while (next < code.length && (code[next] === ' ' || code[next] === '\t')) next++;
  if (code[next] === '(') return 'function';

  if (/^[A-Z][A-Za-z0-9_]*$/.test(text)) {
    if (/^[A-Z][A-Z0-9_]+$/.test(text)) return 'constant';
    return 'type';
  }
  return 'plain';
}

function span(type, text) {
  if (!type || type === 'plain') return escapeHtml(text);
  return `<span class="tok-${type}">${escapeHtml(text)}</span>`;
}

function runRegexHighlighter(code, config) {
  const html = [];
  const regex = new RegExp(config.regex.source, config.regex.flags);
  let last = 0;
  let match;

  while ((match = regex.exec(code)) !== null) {
    if (match[0] === '') {
      regex.lastIndex += 1;
      continue;
    }
    if (match.index > last) html.push(escapeHtml(code.slice(last, match.index)));

    let group = 0;
    for (let i = 1; i < match.length; i++) {
      if (match[i] !== undefined) {
        group = i - 1;
        break;
      }
    }
    let type = config.types[group] || 'plain';
    const text = match[0];

    if (type === 'ident') {
      type = classifyIdentifier(text, match.index, code, config);
    } else if (config.keyStrings && type === 'string') {
      let next = regex.lastIndex;
      while (next < code.length && /\s/.test(code[next])) next++;
      if (code[next] === ':') type = 'key';
    }

    html.push(span(type, text));
    last = regex.lastIndex;
  }

  if (last < code.length) html.push(escapeHtml(code.slice(last)));
  return html.join('');
}

// ---------- HTML / XML ----------
const TAG_RE = /^(<\/?)([A-Za-z][\w:.-]*)|(\s+)|([A-Za-z_:@][\w:.-]*)(?=\s*=)|(=)|("[^"]*"|'[^']*')|(\/?>)/;

function highlightTag(tag) {
  let out = '';
  let rest = tag;
  let guard = 0;
  while (rest && guard++ < 5000) {
    const match = TAG_RE.exec(rest);
    if (!match) {
      out += escapeHtml(rest[0]);
      rest = rest.slice(1);
      continue;
    }
    const text = match[0];
    if (match[1] !== undefined) {
      out += span('punct', match[1]);
      out += span('tag', match[2]);
    } else if (match[3] !== undefined) {
      out += escapeHtml(match[3]);
    } else if (match[4] !== undefined) {
      out += span('attr', match[4]);
    } else if (match[5] !== undefined) {
      out += span('operator', match[5]);
    } else if (match[6] !== undefined) {
      out += span('string', match[6]);
    } else {
      out += span('punct', match[7]);
    }
    rest = rest.slice(text.length);
  }
  return out;
}

function highlightTextNodes(code) {
  return code
    .split(/(&[A-Za-z#0-9]+;)/g)
    .map((part) => (/^&[A-Za-z#0-9]+;$/.test(part) ? span('literal', part) : escapeHtml(part)))
    .join('');
}

function highlightMarkup(code) {
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<\/?[A-Za-z][\w:.-]*(?:\s+(?:[^<>"']+|"[^"]*"|'[^']*')*)?\/?>/g;
  let out = '';
  let last = 0;
  let match;
  while ((match = re.exec(code)) !== null) {
    if (match.index > last) out += highlightTextNodes(code.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('<!--') || token.startsWith('<![CDATA[')) out += span('comment', token);
    else if (token.startsWith('<!DOCTYPE')) out += span('meta', token);
    else out += highlightTag(token);
    last = re.lastIndex;
  }
  if (last < code.length) out += highlightTextNodes(code.slice(last));
  return out;
}

// ---------- CSS ----------
const CSS_RE = /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@[\w-]+)|(--[\w-]+)|(#[0-9a-fA-F]{3,8}\b)|(!important\b)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|vmin|vmax|s|ms|deg|fr|ch|ex|pt)?\b)|([A-Za-z-]+)(?=\s*:)|([A-Za-z-]+)(?=\()|(::?[A-Za-z-]+)|([{}();:,])|([A-Za-z-]+)/g;
const CSS_TYPES = ['comment', 'string', 'keyword', 'property', 'number', 'literal', 'number', 'property', 'function', 'keyword', 'punct', 'plain'];

function highlightCss(code) {
  const regex = new RegExp(CSS_RE.source, 'g');
  const out = [];
  let last = 0;
  let match;
  while ((match = regex.exec(code)) !== null) {
    if (match.index > last) out.push(escapeHtml(code.slice(last, match.index)));
    let group = CSS_TYPES[0];
    for (let i = 1; i < match.length; i++) {
      if (match[i] !== undefined) {
        group = CSS_TYPES[i - 1];
        break;
      }
    }
    out.push(span(group, match[0]));
    last = regex.lastIndex;
  }
  if (last < code.length) out.push(escapeHtml(code.slice(last)));
  return out.join('');
}

// ---------- Markdown ----------
function highlightInlineMarkdown(line) {
  const re = /(`+[^`\n]*`+)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\*[^*\n]+\*|_[^_\n]+_)|(\[[^\]\n]+\]\([^)\n]+\))|(~~[^~\n]+~~)/g;
  const out = [];
  let last = 0;
  let match;
  while ((match = re.exec(line)) !== null) {
    if (match.index > last) out.push(escapeHtml(line.slice(last, match.index)));
    if (match[1]) out.push(span('string', match[1]));
    else if (match[2]) out.push(`<span class="tok-keyword tok-bold">${escapeHtml(match[2])}</span>`);
    else if (match[3]) out.push(`<span class="tok-keyword tok-italic">${escapeHtml(match[3])}</span>`);
    else if (match[4]) out.push(span('link', match[4]));
    else out.push(span('comment', match[0]));
    last = re.lastIndex;
  }
  if (last < line.length) out.push(escapeHtml(line.slice(last)));
  return out.join('');
}

function highlightMarkdown(code) {
  let inFence = false;
  return code
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return span('meta', line);
      }
      if (inFence) return span('string', line);
      if (/^\s{0,3}#{1,6}(\s|$)/.test(line)) return span('heading', line);
      if (/^\s{0,3}>/.test(line)) return span('comment', line);
      if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) return span('punct', line);
      if (/^\s*\|.*\|\s*$/.test(line)) return span('property', line);
      const list = line.match(/^(\s*(?:[-*+]|\d+[.)])\s+)(.*)$/);
      if (list) return span('keyword', list[1]) + highlightInlineMarkdown(list[2]);
      return highlightInlineMarkdown(line);
    })
    .join('\n');
}

// ---------- YAML ----------
const YAML_RE = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:''|[^'\n])*')|(^[ \t]*(?:-[ \t]+)?[A-Za-z0-9_./-]+(?=[ \t]*:))|(\b(?:true|false|null|yes|no|on|off)\b)|(\b\d+(?:\.\d+)?\b)|([&*!][\w!./-]+)|([:[\]{},|>?-])/gm;
const YAML_TYPES = ['comment', 'string', 'key', 'literal', 'number', 'meta', 'punct'];

function highlightYaml(code) {
  const regex = new RegExp(YAML_RE.source, 'gm');
  const out = [];
  let last = 0;
  let match;
  while ((match = regex.exec(code)) !== null) {
    if (match[0] === '') {
      regex.lastIndex += 1;
      continue;
    }
    if (match.index > last) out.push(escapeHtml(code.slice(last, match.index)));
    let type = 'plain';
    for (let i = 1; i < match.length; i++) {
      if (match[i] !== undefined) {
        type = YAML_TYPES[i - 1];
        break;
      }
    }
    out.push(span(type, match[0]));
    last = regex.lastIndex;
  }
  if (last < code.length) out.push(escapeHtml(code.slice(last)));
  return out.join('');
}

export function highlightCode(code, languageId = 'plaintext') {
  const source = String(code ?? '');
  const id = getLanguage(languageId).id;
  if (id === 'plaintext') return escapeHtml(source);
  if (source.length > MAX_HIGHLIGHT_LENGTH) return escapeHtml(source);

  try {
    if (id === 'html') return highlightMarkup(source);
    if (id === 'css') return highlightCss(source);
    if (id === 'markdown') return highlightMarkdown(source);
    if (id === 'yaml') return highlightYaml(source);
    const config = GENERIC_CONFIGS[id];
    if (!config) return escapeHtml(source);
    return runRegexHighlighter(source, config);
  } catch (err) {
    // Never let a highlighter edge case stop someone from editing their code.
    console.error('Syntax highlighting failed:', err);
    return escapeHtml(source);
  }
}
