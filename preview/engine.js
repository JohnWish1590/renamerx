// engine.js — RenamerX 重命名引擎（独立预览版）
//
// 核心能力：
//   1. 模板式重命名（加权 LCS 分词对齐 + 词级变换传播 + 影视集数智能跟随）
//   2. 标签求值（<n>、<n,5>、<dir>、<dir,2>、<r>、<rn/rl/ru/ra/rA,k>、<自定义>）
//   3. 完整文件名与路径校验（非法字符含 |、空名、保留名、末尾空格/点、越界 ../、大小写冲突）
//   4. 自然数字排序（2.mp4 排在 10.mp4 前）
//   5. 两阶段安全重命名计划（防止链式/交换改名覆盖原文件或中途失败）

function isWordChar(ch) {
  return /\p{L}|\p{N}/u.test(ch);
}

function wordCharType(ch) {
  if (/\p{L}/u.test(ch)) return 'letter';
  if (/\p{N}/u.test(ch)) return 'number';
  return 'sep';
}

export function tokenize(text, parseTags = false) {
  const tokens = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (parseTags && text[i] === '<') {
      const end = text.indexOf('>', i + 1);
      if (end !== -1) {
        tokens.push({ kind: 'tag', text: text.slice(i, end + 1), inner: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    const word = isWordChar(text[i]);
    const type = wordCharType(text[i]);
    let j = i + 1;
    while (j < n) {
      if (parseTags && text[j] === '<') break;
      if (isWordChar(text[j]) !== word || (word && wordCharType(text[j]) !== type)) break;
      j++;
    }
    tokens.push({ kind: word ? 'word' : 'sep', text: text.slice(i, j) });
    i = j;
  }
  return tokens;
}

function tokenScore(a, b) {
  if (a.kind !== b.kind) return 0;
  if (a.text === b.text) return 100;
  if (a.text.length > b.text.length && (a.text.startsWith(b.text) || a.text.endsWith(b.text))) return 50;
  if (b.text.length > a.text.length && (b.text.startsWith(a.text) || b.text.endsWith(a.text))) return 50;
  return 1;
}

function lcsAlignment(a, b, scoreFn = tokenScore) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const s = scoreFn(a[i], b[j]);
      dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1], dp[i + 1][j + 1] + s);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    const s = scoreFn(a[i], b[j]);
    if (s > 0 && dp[i][j] === dp[i + 1][j + 1] + s) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

function buildOps(a, b, pairs) {
  const ops = [];
  let i = 0, j = 0, p = 0;
  const nextAi = () => (p < pairs.length ? pairs[p][0] : Infinity);
  const nextBj = () => (p < pairs.length ? pairs[p][1] : Infinity);
  while (i < a.length || j < b.length) {
    if (p < pairs.length && pairs[p][0] === i && pairs[p][1] === j) {
      ops.push({ type: a[i].text === b[j].text ? 'equal' : 'replace', ai: i, bj: j });
      i++; j++; p++;
    } else if (i < a.length && nextAi() === i) {
      ops.push({ type: 'insert', bj: j }); j++;
    } else if (j < b.length && nextBj() === j) {
      ops.push({ type: 'delete', ai: i }); i++;
    } else if (i < a.length && j < b.length) {
      ops.push({ type: 'delete', ai: i });
      ops.push({ type: 'insert', bj: j });
      i++; j++;
    } else if (i < a.length) {
      ops.push({ type: 'delete', ai: i }); i++;
    } else {
      ops.push({ type: 'insert', bj: j }); j++;
    }
  }
  return ops;
}

function digits(n) { return String(Math.max(0, Math.floor(n))).length; }
function pad(v, w) { return String(v).padStart(w, '0'); }
function randChars(charset, len, rng) {
  rng = rng || Math.random;
  let s = '';
  for (let i = 0; i < len; i++) s += charset[Math.floor(rng() * charset.length)];
  return s;
}

function fullDirChain(ctx) {
  const parts = Array.isArray(ctx.dirParts) ? ctx.dirParts : [];
  if (ctx.rootName) return [ctx.rootName, ...parts];
  return parts;
}

export function evaluateTag(inner, ctx = {}, rng) {
  const t = inner.trim();
  let m;
  if (t === 'n') return pad(ctx.index, digits(ctx.total));
  if ((m = /^n,(\d+)$/.exec(t))) {
    const x = +m[1];
    const max = x + ctx.total - 1;
    return pad(x + ctx.index - 1, digits(max));
  }
  if (t === 'dir' || t === 'dir,1') {
    const chain = fullDirChain(ctx);
    return chain.length ? chain[chain.length - 1] : '';
  }
  if ((m = /^dir,(\d+)$/.exec(t))) {
    const x = +m[1];
    const chain = fullDirChain(ctx);
    const idx = chain.length - x;
    return idx >= 0 ? chain[idx] : '';
  }
  if (t === 'r') return randChars('0123456789', 6, rng);
  if ((m = /^r,(\d+)$/.exec(t)) || (m = /^rn,(\d+)$/.exec(t))) return randChars('0123456789', +m[1], rng);
  if ((m = /^rl,(\d+)$/.exec(t))) return randChars('abcdefghijklmnopqrstuvwxyz', +m[1], rng);
  if ((m = /^ru,(\d+)$/.exec(t))) return randChars('ABCDEFGHIJKLMNOPQRSTUVWXYZ', +m[1], rng);
  if ((m = /^ra,(\d+)$/.exec(t))) return randChars('abcdefghijklmnopqrstuvwxyz0123456789', +m[1], rng);
  if ((m = /^rA,(\d+)$/.exec(t))) return randChars('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', +m[1], rng);
  if ((m = /^r([\s\S]+?),(\d+)$/.exec(t)) && m[1].length > 0) return randChars(m[1], +m[2], rng);
  return t;
}

function transformWord(etext, origText, targetText) {
  if (targetText == null) return etext;
  if (etext === origText) return targetText;
  if (etext.length > 0 && etext.length < origText.length && origText.startsWith(etext)) {
    return targetText.slice(0, etext.length);
  }
  if (etext.length > 0 && etext.length < origText.length && origText.endsWith(etext)) {
    return targetText.slice(-etext.length);
  }
  if (etext.length > origText.length && etext.endsWith(origText)) {
    return etext.slice(0, etext.length - origText.length) + targetText;
  }
  if (etext.length > origText.length && etext.startsWith(origText)) {
    return targetText + etext.slice(origText.length);
  }
  if (etext.toLowerCase() === origText.toLowerCase()) {
    if (/[a-zA-Z]/.test(etext) && etext === etext.toUpperCase()) return targetText.toUpperCase();
    if (/[a-zA-Z]/.test(etext) && etext === etext.toLowerCase()) return targetText.toLowerCase();
    if (/[a-zA-Z]/.test(etext) && etext[0] === etext[0].toUpperCase() && etext.slice(1) === etext.slice(1).toLowerCase()) {
      return targetText.charAt(0).toUpperCase() + targetText.slice(1).toLowerCase();
    }
    return targetText;
  }
  return etext;
}

function findEpisodeMarker(text) {
  const s = String(text);
  let match = /(?:^|[^A-Za-z])(EP|Ep|ep|E|e)(\d{1,4})(?!\d)/.exec(s);
  if (match) {
    const prefix = match[1];
    const num = match[2];
    const token = prefix + num;
    const offset = match[0].length - token.length;
    return { text: token, prefix, number: num, index: match.index + offset };
  }
  match = /(第)(\d{1,4})([集话話期回])/.exec(s);
  if (match) {
    return { text: match[0], prefix: match[1], number: match[2], suffix: match[3], index: match.index };
  }
  return null;
}

function propagateEpisodeNumber(renamed, templateOriginal, templateEdited, targetName) {
  const originalEpisode = findEpisodeMarker(templateOriginal);
  const editedEpisode = findEpisodeMarker(templateEdited);
  const targetEpisode = findEpisodeMarker(targetName);
  if (!originalEpisode || !editedEpisode || !targetEpisode) return renamed;
  if (Number(originalEpisode.number) !== Number(editedEpisode.number)) return renamed;
  if (editedEpisode.text === targetEpisode.text) return renamed;
  const formatted = editedEpisode.suffix
    ? `${editedEpisode.prefix}${targetEpisode.number}${editedEpisode.suffix}`
    : `${editedEpisode.prefix}${targetEpisode.number}`;
  if (formatted === editedEpisode.text) return renamed;
  const str = String(renamed);
  const idx = str.indexOf(editedEpisode.text);
  if (idx === -1) return renamed;
  return str.slice(0, idx) + formatted + str.slice(idx + editedEpisode.text.length);
}

export function applyToTarget(O, E, T, ctx, rng) {
  const pairsOT = lcsAlignment(O, T, tokenScore);
  const mapOtoT = new Map();
  for (const [oi, ti] of pairsOT) mapOtoT.set(oi, ti);

  const ops = buildOps(O, E, lcsAlignment(O, E, tokenScore));
  let out = '';
  for (const op of ops) {
    if (op.type === 'delete') continue;
    const et = E[op.bj];
    if (op.type === 'insert') {
      out += et.kind === 'tag' ? evaluateTag(et.inner, ctx, rng) : et.text;
      continue;
    }
    const oi = op.ai;
    const ti = mapOtoT.get(oi);
    const targetTok = ti !== undefined ? T[ti] : null;
    if (op.type === 'equal') {
      out += targetTok ? targetTok.text : (et.kind === 'tag' ? evaluateTag(et.inner, ctx, rng) : et.text);
      continue;
    }
    if (et.kind === 'tag') {
      out += evaluateTag(et.inner, ctx, rng);
    } else if (et.kind === 'sep') {
      out += et.text;
    } else {
      out += transformWord(et.text, O[oi].text, targetTok ? targetTok.text : null);
    }
  }
  return out;
}

export function compareFileNames(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

export function sortFiles(files, key = 'name', ascending = true) {
  const arr = files.slice();
  const cmp = (a, b) => {
    let r = 0;
    if (key === 'ctime') r = (a.ctime || 0) - (b.ctime || 0);
    else if (key === 'mtime') r = (a.mtime || 0) - (b.mtime || 0);
    else if (key === 'size') r = (a.size || 0) - (b.size || 0);
    else r = compareFileNames(a.name, b.name);
    if (r === 0 && key !== 'name') r = compareFileNames(a.name, b.name);
    return ascending ? r : -r;
  };
  arr.sort(cmp);
  return arr;
}

const WINDOWS_RESERVED_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

export function resolveTargetPath(file, newName) {
  const raw = String(newName ?? '');
  const tokens = raw.split(/[\/\\]+/).filter(Boolean);
  const parts = (file.dirParts || []).slice();
  let escapedRoot = false;
  let base = null;
  for (const t of tokens) {
    if (t === '..') {
      if (parts.length === 0) escapedRoot = true;
      else parts.pop();
    } else if (t === '.') {
      /* 当前目录，忽略 */
    } else {
      parts.push(t);
      base = t;
    }
  }
  const hasTrailingSlash = /[\/\\]\s*$/.test(raw);
  const parent = base != null ? parts.slice(0, parts.length - 1) : parts;
  return {
    parent,
    base: hasTrailingSlash ? '' : (base ?? ''),
    escapedRoot,
  };
}

function pathKey(parent, base) {
  return (parent && parent.length ? parent.join('/') + '/' : '') + base;
}

function validateRenamed(file, renamed, en) {
  const warnings = [];
  const raw = String(renamed ?? '');
  const resolved = resolveTargetPath(file, raw);

  if (!raw.trim() || !resolved.base || !resolved.base.trim()) {
    warnings.push(en ? 'Filename cannot be empty' : '文件名不能为空');
    return { resolved, warnings };
  }
  if (resolved.escapedRoot) {
    warnings.push(en ? 'Cannot move files outside the chosen folder' : '不能移动到所选文件夹之外');
  }
  const segments = [...resolved.parent, resolved.base];
  for (const seg of segments) {
    const illegalMatch = seg.match(/[:*?"<>|\x00-\x1f]/);
    if (illegalMatch) {
      const ch = illegalMatch[0];
      warnings.push(en
        ? `Contains invalid character (${ch})`
        : `包含非法字符（${ch}）`);
      break;
    }
  }
  for (const seg of segments) {
    if (/[ .]$/.test(seg)) {
      warnings.push(en
        ? 'Name cannot end with a space or period'
        : '文件名不能以空格或点号结尾');
      break;
    }
    if (WINDOWS_RESERVED_RE.test(seg)) {
      warnings.push(en
        ? `“${seg}” is a reserved Windows name`
        : `「${seg}」是 Windows 系统保留名称`);
      break;
    }
  }
  return { resolved, warnings };
}

export function computeRenames({ files, templateOriginal, templateEdited, options = {}, rng }) {
  rng = rng || Math.random;
  const sortKey = options.sort || 'name';
  const ascending = options.order !== 'desc';
  const rootName = options.rootName || '';
  const en = Boolean(options.en);
  const sorted = sortFiles(files, sortKey, ascending);

  const O = tokenize(templateOriginal, false);
  const E = tokenize(templateEdited, true);

  const results = [];
  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i];
    const ctx = {
      index: i + 1,
      total: sorted.length,
      dirParts: f.dirParts || [],
      rootName,
    };
    const T = tokenize(f.name, false);
    let renamed = applyToTarget(O, E, T, ctx, rng);
    renamed = propagateEpisodeNumber(renamed, templateOriginal, templateEdited, f.name);
    const { resolved, warnings } = validateRenamed(f, renamed, en);
    const sourceKey = pathKey(f.dirParts || [], f.name);
    const targetKey = pathKey(resolved.parent, resolved.base);
    const changed = sourceKey !== targetKey;
    results.push({
      file: f,
      original: f.name,
      renamed,
      resolved,
      sourceKey,
      relativeKey: targetKey,
      changed,
      warnings,
    });
  }

  const count = new Map();
  for (const r of results) {
    if (!r.resolved.base) continue;
    const k = r.relativeKey.toLowerCase();
    count.set(k, (count.get(k) || 0) + 1);
  }
  for (const r of results) {
    if (!r.resolved.base) continue;
    if (count.get(r.relativeKey.toLowerCase()) > 1) {
      r.warnings.push(en ? 'Duplicate target name' : '目标名与其他文件重复');
    }
  }
  return results;
}

export function planSafeRenames(moves, token = '') {
  const active = moves.filter(m =>
    pathKey(m.fromParent, m.fromBase) !== pathKey(m.toParent, m.toBase)
  );
  if (!active.length) return [];

  const fromLowerSet = new Set(active.map(m => pathKey(m.fromParent, m.fromBase).toLowerCase()));
  const toLowerSet = new Set(active.map(m => pathKey(m.toParent, m.toBase).toLowerCase()));

  const needsTemp = new Set();
  for (const m of active) {
    const fromL = pathKey(m.fromParent, m.fromBase).toLowerCase();
    const toL = pathKey(m.toParent, m.toBase).toLowerCase();
    if (fromLowerSet.has(toL) || toLowerSet.has(fromL)) {
      needsTemp.add(m);
    }
  }

  const stamp = token || Math.random().toString(36).slice(2, 8);
  const phase1 = [];
  const phase2 = [];

  let idx = 0;
  for (const m of active) {
    if (needsTemp.has(m)) {
      idx++;
      const tempBase = `.__renamerx_tmp_${stamp}_${idx}`;
      phase1.push({
        kind: 'temp',
        move: m,
        parent: m.fromParent,
        base: tempBase,
      });
      phase2.push({
        kind: 'final',
        move: m,
        parent: m.toParent,
        base: m.toBase,
      });
    } else {
      phase2.push({
        kind: 'final',
        move: m,
        parent: m.toParent,
        base: m.toBase,
      });
    }
  }

  return [...phase1, ...phase2];
}
