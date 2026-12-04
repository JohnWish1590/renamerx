// app.js — RenamerX 前端交互逻辑（独立预览版）
import { computeRenames, planSafeRenames, resolveTargetPath, sortFiles } from './engine.js';
import { COUNT_API } from './config.js';

const PAGES_URL = 'https://johnwish1590.github.io/renamerx/';
const MAX_PREVIEW = 500;
const LARGE_FOLDER = 5000;
const MAX_DEPTH = 10;
const ENGLISH = String(document.documentElement.lang || '').toLowerCase().startsWith('en');

const CHECK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';

const ui = {
  readFiles: n => ENGLISH ? `Read ${n} file${n === 1 ? '' : 's'}.` : `已读取 ${n} 个文件。`,
  largeFolder: ENGLISH
    ? ' This folder is large — consider working in smaller batches.'
    : '（文件较多，建议分批处理，或只处理需要的子文件夹）',
  subfolderHint: ENGLISH
    ? 'Choose whether to include files inside subfolders or work on the top level only.'
    : '你可以直接连同子文件夹一起读取，或仅处理当前这一层的文件。',
  templateNote: name => ENGLISH ? `From: ${name}` : `取自：${name}`,
  countPill: (total, selected) => ENGLISH
    ? (selected === total ? `${total} file${total === 1 ? '' : 's'}` : `${selected}/${total} selected`)
    : (selected === total ? `${total} 个文件` : `已选 ${selected} / ${total}`),
  changedPill: n => ENGLISH
    ? `${n} to rename`
    : `${n} 项将改名`,
  warnPill: n => ENGLISH
    ? `⚠ ${n} issue${n === 1 ? '' : 's'}`
    : `⚠ ${n} 项冲突`,
  applyLabel: n => ENGLISH
    ? (n > 0 ? `Rename ${n} file${n === 1 ? '' : 's'}` : 'Rename files')
    : (n > 0 ? `确认改名 (${n})` : '确认改名'),
  demoApplyLabel: ENGLISH ? 'Choose local folder' : '选择本地文件夹',
  noFolder: ENGLISH ? 'No folder' : '未选择文件夹',
  rowLabel: name => ENGLISH ? `Select ${name}` : `选择 ${name}`,
  overflow: (shown, total, selected) => ENGLISH
    ? `Showing ${shown} of ${total} files (${selected} selected).`
    : `仅显示前 ${shown} 个文件（共 ${total} 个，已选 ${selected} 个）。`,
  warningCount: n => ENGLISH
    ? `${n} file${n === 1 ? '' : 's'} need attention before renaming.`
    : `有 ${n} 个文件存在冲突或非法名称，请先修正。`,
  noSelection: ENGLISH ? 'Select at least one file to rename.' : '请先勾选要改名的文件。',
  compatPreview: ENGLISH
    ? 'Compatibility mode is preview-only. Open in Chrome or Edge to rename directly.'
    : '兼容模式仅供预览；请使用 Chrome 或 Edge 在线直接改名。',
  demoStatus: ENGLISH
    ? 'Sample mode: edit the template above to test live highlighting, tags, and conflict checks.'
    : '示例模式：可直接修改上方模板，体验实时高亮、标签插入和冲突检测。',
  noChanges: ENGLISH ? 'No filenames changed yet.' : '当前没有任何文件名发生变化。',
  readyToApply: n => ENGLISH
    ? `Ready to rename ${n} file${n === 1 ? '' : 's'}.`
    : `准备就绪，将修改 ${n} 个文件。`,
  renaming: n => ENGLISH ? `Renaming ${n} file${n === 1 ? '' : 's'}…` : `正在改名（${n} 个文件）……`,
  undoing: n => ENGLISH ? `Undoing ${n} rename${n === 1 ? '' : 's'}…` : `正在撤销（${n} 个文件）……`,
  browserOnly: ENGLISH
    ? 'Direct renaming requires Chrome or Edge on desktop.'
    : '当前模式无法直接改名，请用 Chrome 或 Edge 打开在线版。',
  previewOnlyToast: ENGLISH ? '⚠ Preview only — cannot modify local files' : '⚠ 当前仅预览，不会修改本机文件',
  selectFirstToast: ENGLISH ? '⚠ Select at least one file first' : '⚠ 请先勾选要改名的文件',
  occupied: name => ENGLISH
    ? `“${name}” is already used by an unselected file.`
    : `新名称「${name}」与未勾选文件重名，已阻止改名。`,
  occupiedInline: ENGLISH ? 'Conflicts with an unselected file' : '与未勾选文件重名',
  duplicateToast: ENGLISH ? '⚠ Conflicts with an unselected file' : '⚠ 与未勾选文件重名',
  invalid: ENGLISH ? 'Fix highlighted issues before renaming.' : '存在冲突或非法文件名，请先修正。',
  invalidToast: ENGLISH ? '⚠ Fix highlighted issues first' : '⚠ 请先修正标黄的冲突项',
  unsupported: ENGLISH
    ? 'This browser cannot rename files directly. Use the latest Chrome or Edge.'
    : '当前浏览器不支持直接改名，请使用最新版 Chrome 或 Edge。',
  unsupportedToast: ENGLISH ? '⚠ Browser does not support direct rename' : '⚠ 当前浏览器不支持直接改名',
  partial: (ok, remaining, error) => ENGLISH
    ? `${ok} renamed; ${remaining} remaining. Stopped: ${error}`
    : `已修改 ${ok} 个文件，剩余 ${remaining} 个未完成。已停止：${error}`,
  failed: error => ENGLISH ? `Rename failed: ${error}` : `重命名失败：${error}`,
  done: n => ENGLISH
    ? `Rename complete — ${n} file${n === 1 ? '' : 's'} changed.`
    : `重命名完成，已修改 ${n} 个文件。`,
  doneToast: n => ENGLISH
    ? `✓ Rename complete — ${n} file${n === 1 ? '' : 's'} changed`
    : `✓ 重命名完成，已修改 ${n} 个文件`,
  undoDone: n => ENGLISH
    ? `Restored ${n} original filename${n === 1 ? '' : 's'}.`
    : `已撤销，恢复了 ${n} 个原文件名。`,
  undoDoneToast: n => ENGLISH
    ? `↩ Restored ${n} filename${n === 1 ? '' : 's'}`
    : `↩ 已撤销，恢复 ${n} 个文件名`,
  undoFailed: error => ENGLISH ? `Undo failed: ${error}` : `撤销失败：${error}`,
  unchanged: ENGLISH ? 'No files needed renaming.' : '没有需要修改的文件。',
  unchangedToast: ENGLISH ? 'No filenames changed' : '没有需要修改的文件',
  loadedFrom: (n, root) => ENGLISH ? `Loaded ${n} files from “${root}”.` : `已从「${root}」读取 ${n} 个文件。`,
  fileOpenBanner: ENGLISH
    ? '<strong>Opened as a local file.</strong> Use compatibility mode to preview, or open the <a href="' + PAGES_URL + 'en/" target="_blank" rel="noopener">online version</a> to rename files.'
    : '<strong>当前以本地文件方式打开</strong>，浏览器限制直接读写。可使用兼容模式预览，或打开<a href="' + PAGES_URL + '" target="_blank" rel="noopener">在线版</a>直接改名。',
  unsupportedBanner: ENGLISH
    ? '<strong>Browser API unavailable.</strong> Use Chrome or Edge on desktop for direct renaming, or try Compatibility mode for preview.'
    : '<strong>当前浏览器不支持直接读取文件夹</strong>。请使用 Chrome 或 Edge 桌面版，或点击下方「兼容模式」预览。',
  chooseFolder: ENGLISH
    ? 'Cannot read folders directly here. Try Compatibility mode or Chrome/Edge.'
    : '当前无法直接选择文件夹，请使用兼容模式或 Chrome / Edge。',
  chooseFailed: error => ENGLISH ? `Could not open folder: ${error}` : `打开文件夹失败：${error}`,
  reset: '',
  dropUnsupported: ENGLISH
    ? 'Dropped folders are not supported here. Use Compatibility mode.'
    : '当前浏览器不支持拖入文件夹，请使用兼容模式。',
  dropFile: ENGLISH ? 'Drop a folder, not an individual file.' : '请拖入文件夹，不要拖入单个文件。',
};

const els = {
  tool: document.getElementById('tool'),
  pickBtn: document.getElementById('pickBtn'),
  demoBtn: document.getElementById('demoBtn'),
  startCard: document.getElementById('startCard'),
  pageIntro: document.getElementById('pageIntro'),
  folderName: document.getElementById('folderName'),
  recursive: document.getElementById('recursive'),
  recursiveWrap: document.getElementById('recursiveWrap'),
  sort: document.getElementById('sort'),
  order: document.getElementById('order'),
  count: document.getElementById('count'),
  changedPill: document.getElementById('changedPill'),
  warnPill: document.getElementById('warnPill'),
  demoPill: document.getElementById('demoPill'),
  reselectBtn: document.getElementById('reselectBtn'),
  resetTplBtn: document.getElementById('resetTplBtn'),
  undoBtn: document.getElementById('undoBtn'),
  renamedCount: document.getElementById('renamed-count'),
  renamedCountTop: document.getElementById('renamed-count-top'),
  userCount: document.getElementById('busuanzi_value_site_uv'),
  dropzone: document.getElementById('dropzone'),
  templateInput: document.getElementById('templateInput'),
  templateNote: document.getElementById('templateNote'),
  applyBtn: document.getElementById('applyBtn'),
  previewBody: document.getElementById('previewBody'),
  tableWrap: document.getElementById('tableWrap'),
  status: document.getElementById('status'),
  banner: document.getElementById('banner'),
  pickCompatBtn: document.getElementById('pickCompatBtn'),
  dirInput: document.getElementById('dirInput'),
  tagPalette: document.getElementById('tagPalette'),
  toast: document.getElementById('toast'),
  selectAll: document.getElementById('selectAll'),
  subModal: document.getElementById('subModal'),
  subModalMsg: document.getElementById('subModalMsg'),
  subModalHint: document.getElementById('subModalHint'),
  subIncludeBtn: document.getElementById('subIncludeBtn'),
  subTopOnlyBtn: document.getElementById('subTopOnlyBtn'),
  subCancelBtn: document.getElementById('subCancelBtn'),
  dropOverlay: document.getElementById('dropOverlay'),
  themeLight: document.getElementById('themeLight'),
  themeDark: document.getElementById('themeDark'),
  themeSystem: document.getElementById('themeSystem'),
};

const state = {
  rootHandle: null,
  rootName: '',
  mode: 'fsa',
  recursive: false,
  files: [],
  templateOriginal: '',
  templateEdited: '',
  dirty: false,
  lastBatch: null,
  busy: false,
};

async function loadFromHandle(handle, recursive) {
  state.mode = 'fsa';
  state.rootHandle = handle;
  state.rootName = handle.name || '';
  state.recursive = recursive;
  state.files = [];
  state.lastBatch = null;
  if (els.recursive) els.recursive.checked = recursive;
  await collect(handle, [], recursive);
  resetTemplate();
  const warn = state.files.length > LARGE_FOLDER ? ui.largeFolder : '';
  render();
  setStatus(`${ui.readFiles(state.files.length)}${warn}`, state.files.length > LARGE_FOLDER ? 'err' : '');
}

async function collect(dirHandle, relParts, recursive) {
  if (relParts.length >= MAX_DEPTH) return;
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file') {
      let ctime = 0, mtime = 0, size = 0;
      try {
        const f = await entry.getFile();
        mtime = f.lastModified || 0;
        size = f.size || 0;
        ctime = mtime;
      } catch (_) {}
      state.files.push({ handle: entry, name: entry.name, dirParts: relParts, ctime, mtime, size, selected: true });
    } else if (entry.kind === 'directory' && recursive) {
      await collect(entry, relParts.concat(entry.name), recursive);
    }
  }
}

async function scanTopLevel(dirHandle) {
  let fileCount = 0, hasSub = false;
  try {
    for await (const entry of dirHandle.values()) {
      if (entry.kind === 'file') fileCount++;
      else if (entry.kind === 'directory') hasSub = true;
      if (fileCount && hasSub) break;
    }
  } catch (_) {}
  return { fileCount, hasSub };
}

function askSubfolderChoice(folderName) {
  return new Promise(resolve => {
    const msg = els.subModalMsg;
    msg.textContent = '';
    const s = document.createElement('strong');
    s.textContent = folderName;
    if (ENGLISH) {
      msg.appendChild(document.createTextNode('“'));
      msg.appendChild(s);
      msg.appendChild(document.createTextNode('” contains subfolders.'));
    } else {
      msg.appendChild(document.createTextNode('「'));
      msg.appendChild(s);
      msg.appendChild(document.createTextNode('」里包含子文件夹。'));
    }
    els.subModalHint.textContent = ui.subfolderHint;
    els.subModal.hidden = false;

    const finish = choice => {
      els.subModal.hidden = true;
      els.subIncludeBtn.removeEventListener('click', onInclude);
      els.subTopOnlyBtn.removeEventListener('click', onTop);
      els.subCancelBtn.removeEventListener('click', onCancel);
      document.removeEventListener('keydown', onKey);
      resolve(choice);
    };
    const onInclude = () => finish('include');
    const onTop = () => finish('top');
    const onCancel = () => finish('cancel');
    const onKey = e => { if (e.key === 'Escape') finish('cancel'); };

    els.subIncludeBtn.addEventListener('click', onInclude);
    els.subTopOnlyBtn.addEventListener('click', onTop);
    els.subCancelBtn.addEventListener('click', onCancel);
    document.addEventListener('keydown', onKey);
  });
}

async function loadFolder(handle) {
  if (!els.recursive.checked) {
    const { hasSub } = await scanTopLevel(handle);
    if (hasSub) {
      const choice = await askSubfolderChoice(handle.name);
      if (choice === 'cancel') return;
      await loadFromHandle(handle, choice === 'include');
      return;
    }
  }
  await loadFromHandle(handle, els.recursive.checked);
}

function loadSamplePreview() {
  state.mode = 'demo';
  state.rootHandle = null;
  state.rootName = ENGLISH ? 'SciFi_Series_S01' : '三体剧集_S01';
  state.recursive = false;
  state.lastBatch = null;
  const now = Date.now();
  const names = [
    'Show.S01E01.2160p.HDR.WEB-DL.mkv',
    'Show.S01E02.2160p.HDR.WEB-DL.mkv',
    'Show.S01E03.2160p.HDR.WEB-DL.mkv',
    'Show.S01E04.2160p.HDR.WEB-DL.mkv',
    'Show.S01E10.2160p.HDR.WEB-DL.mkv',
    'Show.S01E11.2160p.HDR.WEB-DL.mkv',
  ];
  state.files = names.map((name, i) => ({
    handle: null,
    name,
    dirParts: [],
    ctime: now - (6 - i) * 3600_000,
    mtime: now - (6 - i) * 3600_000,
    size: (1400 + i * 75) * 1024 * 1024,
    selected: true,
  }));
  resetTemplate();
  const sampleEdited = ENGLISH
    ? 'Show - S01.E01 [4K HDR].mkv'
    : '三体 - S01.E01 [4K HDR].mkv';
  state.templateEdited = sampleEdited;
  state.dirty = true;
  els.templateInput.value = sampleEdited;
  render();
}

function resetTemplate() {
  const sorted = getSorted();
  const first = sorted.find(f => f.selected) || sorted[0];
  state.templateOriginal = first ? first.name : '';
  state.templateEdited = state.templateOriginal;
  state.dirty = false;
  els.templateInput.value = state.templateEdited;
  updateTemplateNote();
}

function updateTemplateNote() {
  els.templateNote.textContent = state.templateOriginal
    ? ui.templateNote(state.templateOriginal)
    : '';
}

function getSorted() {
  return sortFiles(state.files, els.sort.value, els.order.value !== 'desc');
}

function render() {
  const sorted = getSorted();
  const selected = sorted.filter(f => f.selected);
  const loaded = sorted.length > 0;

  if (els.tool && els.tool.classList) els.tool.classList.toggle('is-loaded', loaded);
  if (els.startCard) els.startCard.hidden = loaded;
  if (els.pageIntro) els.pageIntro.hidden = loaded;
  if (els.folderName) els.folderName.textContent = loaded ? (state.rootName || ui.noFolder) : ui.noFolder;
  if (els.demoPill) els.demoPill.hidden = state.mode !== 'demo';
  if (els.recursiveWrap) els.recursiveWrap.hidden = state.mode !== 'fsa';
  if (els.undoBtn) els.undoBtn.hidden = !(state.mode === 'fsa' && state.lastBatch && state.lastBatch.length > 0);

  if (els.count) {
    els.count.textContent = loaded ? ui.countPill(sorted.length, selected.length) : ui.noFolder;
  }

  const firstSel = sorted.find(f => f.selected);
  if (firstSel && state.templateOriginal !== firstSel.name) {
    state.templateOriginal = firstSel.name;
    if (!state.dirty) {
      state.templateEdited = firstSel.name;
      els.templateInput.value = state.templateEdited;
    }
    updateTemplateNote();
  }

  if (els.resetTplBtn) {
    els.resetTplBtn.hidden = !(loaded && state.templateEdited !== state.templateOriginal);
  }

  if (!loaded) {
    els.previewBody.innerHTML = '';
    els.applyBtn.disabled = true;
    if (els.changedPill) els.changedPill.hidden = true;
    if (els.warnPill) els.warnPill.hidden = true;
    if (els.selectAll) { els.selectAll.checked = false; els.selectAll.indeterminate = false; }
    return;
  }

  const res = computeRenames({
    files: selected,
    templateOriginal: state.templateOriginal,
    templateEdited: state.templateEdited,
    options: {
      sort: els.sort.value,
      order: els.order.value,
      rootName: state.rootName,
      en: ENGLISH,
    },
  });

  const unselKeys = new Set(
    state.files
      .filter(f => !f.selected)
      .map(f => ((f.dirParts && f.dirParts.length ? f.dirParts.join('/') + '/' : '') + f.name).toLowerCase())
  );
  for (const r of res) {
    if (r.resolved.base && unselKeys.has(r.relativeKey.toLowerCase())) {
      r.warnings.push(ui.occupiedInline);
    }
  }

  const warnRows = res.filter(r => r.warnings.length > 0);
  const changedRows = res.filter(r => r.changed);
  const hasWarn = warnRows.length > 0;

  if (els.changedPill) {
    els.changedPill.hidden = changedRows.length === 0;
    els.changedPill.textContent = ui.changedPill(changedRows.length);
  }
  if (els.warnPill) {
    els.warnPill.hidden = !hasWarn;
    els.warnPill.textContent = ui.warnPill(warnRows.length);
  }

  if (state.mode === 'demo') {
    els.applyBtn.hidden = false;
    els.applyBtn.disabled = false;
    els.applyBtn.innerHTML = `${ui.demoApplyLabel} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>`;
  } else if (state.mode === 'compat') {
    els.applyBtn.hidden = true;
    els.applyBtn.disabled = true;
  } else {
    els.applyBtn.hidden = false;
    els.applyBtn.disabled = state.busy || !selected.length || changedRows.length === 0 || hasWarn;
    els.applyBtn.innerHTML = `${ui.applyLabel(changedRows.length)} ${CHECK_ICON}`;
  }

  if (els.selectAll) {
    els.selectAll.checked = selected.length === sorted.length;
    els.selectAll.indeterminate = selected.length > 0 && selected.length < sorted.length;
  }

  const renameMap = new Map(res.map(r => [r.file, r]));
  const showCount = Math.min(sorted.length, MAX_PREVIEW);
  let html = '';

  for (let i = 0; i < showCount; i++) {
    const f = sorted[i];
    const isSel = f.selected;
    const r = renameMap.get(f);
    const hasRowWarn = Boolean(isSel && r && r.warnings.length);
    const isChanged = Boolean(isSel && r && r.changed);
    const oldDisplay = formatWithSubdir(f.dirParts, f.name);
    const newDisplay = isSel && r ? formatTargetDisplay(f.dirParts, r) : oldDisplay;
    const diff = isSel ? diffFileName(oldDisplay, newDisplay) : null;

    const classes = [];
    if (!isSel) classes.push('row-unchecked');
    else if (hasRowWarn) classes.push('row-warn');
    else if (isChanged) classes.push('row-changed');
    else classes.push('row-unchanged');

    const arrowSymbol = hasRowWarn ? '⚠' : (isChanged ? '→' : '·');
    const warnHtml = hasRowWarn
      ? `<div class="row-warning-list">${r.warnings.map(w => `<span class="row-warning-badge">⚠ ${escapeHtml(w)}</span>`).join('')}</div>`
      : '';

    const oldCellHtml = diff && isChanged ? diff.oldHtml : formatMutedExt(oldDisplay);
    const newCellHtml = diff && isChanged ? diff.newHtml : formatMutedExt(newDisplay);

    html += `<tr class="${classes.join(' ')}"${hasRowWarn ? ' data-warn="1"' : ''}>
      <td class="col-check"><input type="checkbox" class="row-check" data-idx="${i}" ${isSel ? 'checked' : ''} aria-label="${ui.rowLabel(escapeHtml(f.name))}" /></td>
      <td class="col-idx">${String(i + 1).padStart(2, '0')}</td>
      <td class="col-old">${oldCellHtml}</td>
      <td class="col-arrow"><span class="row-arrow" aria-hidden="true">${arrowSymbol}</span></td>
      <td class="col-new"><div>${newCellHtml}</div>${warnHtml}</td>
    </tr>`;
  }

  if (sorted.length > MAX_PREVIEW) {
    html += `<tr><td colspan="5" class="warn-cell">${
      ENGLISH
        ? `${sorted.length - MAX_PREVIEW} more files hidden (${sorted.length} total). Selected files will still be processed.`
        : `还有 ${sorted.length - MAX_PREVIEW} 个文件未展开（共 ${sorted.length} 个），确认改名时仍会处理全部已选文件。`
    }</td></tr>`;
  }

  els.previewBody.innerHTML = html;

  if (hasWarn) {
    setStatus(ui.warningCount(warnRows.length), 'err');
  } else if (!selected.length) {
    setStatus(ui.noSelection, 'err');
  } else if (state.mode === 'demo') {
    setStatus(ui.demoStatus, '');
  } else if (state.mode === 'compat') {
    setStatus(ui.compatPreview, '');
  } else if (sorted.length > MAX_PREVIEW) {
    setStatus(ui.overflow(MAX_PREVIEW, sorted.length, selected.length), '');
  } else if (changedRows.length === 0) {
    setStatus(ui.noChanges, '');
  } else {
    setStatus(ui.readyToApply(changedRows.length), '');
  }
}

function formatWithSubdir(dirParts, name) {
  return dirParts && dirParts.length ? `${dirParts.join('/')}/${name}` : name;
}

function formatTargetDisplay(dirParts, r) {
  if (r.resolved && r.resolved.base && !r.resolved.escapedRoot) {
    return formatWithSubdir(r.resolved.parent, r.resolved.base);
  }
  if (!dirParts || !dirParts.length) return r.renamed;
  return `${dirParts.join('/')}/${r.renamed}`;
}

function formatMutedExt(name) {
  const dot = name.lastIndexOf('.');
  const slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
  if (dot > slash + 1 && dot < name.length - 1) {
    return `${escapeHtml(name.slice(0, dot))}<span class="file-ext">${escapeHtml(name.slice(dot))}</span>`;
  }
  return escapeHtml(name);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function mergeDiffParts(parts) {
  const merged = [];
  for (const part of parts) {
    if (!part.text) continue;
    const last = merged[merged.length - 1];
    if (last && last.changed === part.changed) last.text += part.text;
    else merged.push({ ...part });
  }
  return merged;
}

function diffFileName(oldName, newName) {
  if (oldName === newName) {
    const html = formatMutedExt(oldName);
    return { oldHtml: html, newHtml: html };
  }

  const oldChars = [...String(oldName)];
  const newChars = [...String(newName)];
  const dp = Array.from({ length: oldChars.length + 1 }, () => new Uint16Array(newChars.length + 1));
  for (let i = oldChars.length - 1; i >= 0; i--) {
    for (let j = newChars.length - 1; j >= 0; j--) {
      dp[i][j] = oldChars[i] === newChars[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const oldParts = [], newParts = [];
  let i = 0, j = 0;
  while (i < oldChars.length || j < newChars.length) {
    if (i < oldChars.length && j < newChars.length && oldChars[i] === newChars[j]) {
      oldParts.push({ text: oldChars[i], changed: false });
      newParts.push({ text: newChars[j], changed: false });
      i++; j++;
    } else if (i < oldChars.length && (j >= newChars.length || dp[i + 1][j] >= dp[i][j + 1])) {
      oldParts.push({ text: oldChars[i], changed: true });
      i++;
    } else {
      newParts.push({ text: newChars[j], changed: true });
      j++;
    }
  }

  const renderParts = (parts, className) => mergeDiffParts(parts)
    .map(part => part.changed
      ? `<mark class="${className}">${escapeHtml(part.text)}</mark>`
      : escapeHtml(part.text))
    .join('');

  return {
    oldHtml: renderParts(oldParts, 'diff-removed'),
    newHtml: renderParts(newParts, 'diff-added'),
  };
}

function setStatus(msg, kind) {
  if (!els.status) return;
  els.status.textContent = msg;
  els.status.className = 'status' + (kind ? ' ' + kind : '');
}

const THEME_KEY = 'renamerx-theme';
function systemPrefersDark() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

function applyTheme(mode, persist = true) {
  const resolved = mode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : mode;
  const root = document.documentElement;
  if (root) {
    root.dataset.theme = resolved;
    root.dataset.themeMode = mode;
  }
  for (const [name, button] of [['light', els.themeLight], ['dark', els.themeDark], ['system', els.themeSystem]]) {
    if (button) button.className = name === mode ? 'active' : '';
  }
  if (persist && typeof localStorage !== 'undefined') {
    try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
  }
}

function initTheme() {
  let mode = 'system';
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') mode = saved;
    } catch (_) {}
  }
  applyTheme(mode, false);
  const media = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (media) {
    const update = () => {
      if (document.documentElement && document.documentElement.dataset.themeMode === 'system') {
        applyTheme('system', false);
      }
    };
    if (media.addEventListener) media.addEventListener('change', update);
    else if (media.addListener) media.addListener(update);
  }
}

let toastTimer;
function showToast(msg, type = 'ok', duration = 3000) {
  const el = els.toast;
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.className = 'toast ' + type + ' show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = 'toast ' + type;
    el.hidden = true;
  }, duration);
}

function notifyRenamed(count) {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'renamerx:renamed', count }, '*');
    }
  } catch (_) {}
}

function fmtNum(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function setRenamedCountText(n) {
  const text = fmtNum(n);
  for (const el of [els.renamedCount, els.renamedCountTop]) {
    if (el) el.textContent = text;
  }
}
function setUserCountText(n) {
  if (els.userCount && Number.isFinite(n)) els.userCount.textContent = fmtNum(n);
}

let sharedCount = null;
async function fetchSharedCount() {
  try {
    const r = await fetch(COUNT_API, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || typeof j.count !== 'number') return null;
    return j;
  } catch (_) { return null; }
}

async function loadRenamedCount() {
  const shared = await fetchSharedCount();
  if (shared !== null) {
    sharedCount = shared.count;
    setRenamedCountText(shared.count);
    setUserCountText(shared.users);
  }
}

async function addRenamedCount(n) {
  if (!n || n <= 0) return;
  const base = sharedCount !== null ? sharedCount : 0;
  setRenamedCountText(base + n);
  try {
    const r = await fetch(COUNT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ n }),
    });
    const j = await r.json().catch(() => null);
    if (j && typeof j.count === 'number') sharedCount = j.count;
    else sharedCount = base + n;
    setRenamedCountText(sharedCount);
  } catch (_) {
    sharedCount = base + n;
  }
}

async function resolveParent(rootHandle, parts) {
  let h = rootHandle;
  for (const p of parts) h = await h.getDirectoryHandle(p, { create: true });
  return h;
}

async function executePlannedMoves(moves) {
  const steps = planSafeRenames(moves);
  const completed = [];
  let failure = null;

  for (const step of steps) {
    const m = step.move;
    try {
      const parentHandle = await resolveParent(state.rootHandle, step.parent);
      await m.file.handle.move(parentHandle, step.base);
      m.file.name = step.base;
      m.file.dirParts = step.parent.slice();
      if (step.kind === 'final') completed.push(m);
    } catch (e) {
      failure = String(e && e.message ? e.message : e);
      break;
    }
  }
  return { completed, failure };
}

async function applyRenames() {
  if (state.busy) return;
  if (state.mode === 'demo') {
    await pickFolder();
    return;
  }
  try {
    if (state.mode === 'compat' || !state.rootHandle) {
      setStatus(ui.browserOnly, 'err');
      showToast(ui.previewOnlyToast, 'err');
      return;
    }
    const sorted = getSorted();
    const selected = sorted.filter(f => f.selected);
    if (!selected.length) {
      setStatus(ui.noSelection, 'err');
      showToast(ui.selectFirstToast, 'err');
      return;
    }

    const res = computeRenames({
      files: selected,
      templateOriginal: state.templateOriginal,
      templateEdited: state.templateEdited,
      options: {
        sort: els.sort.value,
        order: els.order.value,
        rootName: state.rootName,
        en: ENGLISH,
      },
    });

    const unselKeys = new Set(
      state.files
        .filter(f => !f.selected)
        .map(f => ((f.dirParts && f.dirParts.length ? f.dirParts.join('/') + '/' : '') + f.name).toLowerCase())
    );
    for (const r of res) {
      if (r.resolved.base && unselKeys.has(r.relativeKey.toLowerCase())) {
        setStatus(ui.occupied(r.renamed), 'err');
        showToast(ui.duplicateToast, 'err');
        return;
      }
    }

    if (res.some(r => r.warnings.length)) {
      setStatus(ui.invalid, 'err');
      showToast(ui.invalidToast, 'err');
      return;
    }
    if (!('move' in (selected[0]?.handle || {}))) {
      setStatus(ui.unsupported, 'err');
      showToast(ui.unsupportedToast, 'err');
      return;
    }

    const moves = res
      .filter(r => r.changed)
      .map(r => {
        const { parent, base } = resolveTargetPath(r.file, r.renamed);
        return {
          file: r.file,
          fromParent: (r.file.dirParts || []).slice(),
          fromBase: r.file.name,
          toParent: parent,
          toBase: base,
        };
      });

    if (!moves.length) {
      setStatus(ui.unchanged, '');
      showToast(ui.unchangedToast, 'ok');
      return;
    }

    state.busy = true;
    els.applyBtn.disabled = true;
    setStatus(ui.renaming(moves.length), '');

    const { completed, failure } = await executePlannedMoves(moves);
    state.busy = false;

    if (completed.length > 0) {
      state.lastBatch = completed;
      addRenamedCount(completed.length);
      notifyRenamed(completed.length);
    }

    if (failure === null && completed.length > 0) {
      resetTemplate();
    }
    render();

    if (failure !== null) {
      const remaining = moves.length - completed.length;
      const message = completed.length > 0
        ? ui.partial(completed.length, remaining, failure)
        : ui.failed(failure);
      setStatus(message, 'err');
      showToast(message, 'err', 5000);
    } else if (completed.length > 0) {
      setStatus(ui.done(completed.length), 'ok');
      showToast(ui.doneToast(completed.length), 'ok', 4500);
    }
  } catch (e) {
    state.busy = false;
    const message = e && e.message ? e.message : e;
    setStatus(ENGLISH ? `Rename error: ${message}` : `改名时发生错误：${message}`, 'err');
  }
}

async function undoLastRename() {
  if (state.busy || state.mode !== 'fsa' || !state.rootHandle || !state.lastBatch || !state.lastBatch.length) return;
  const reverseMoves = state.lastBatch.map(m => ({
    file: m.file,
    fromParent: m.toParent.slice(),
    fromBase: m.toBase,
    toParent: m.fromParent.slice(),
    toBase: m.fromBase,
  }));

  state.busy = true;
  if (els.undoBtn) els.undoBtn.disabled = true;
  setStatus(ui.undoing(reverseMoves.length), '');

  const { completed, failure } = await executePlannedMoves(reverseMoves);
  state.busy = false;
  if (els.undoBtn) els.undoBtn.disabled = false;

  if (failure === null) {
    state.lastBatch = null;
    resetTemplate();
    render();
    setStatus(ui.undoDone(completed.length), 'ok');
    showToast(ui.undoDoneToast(completed.length), 'ok', 4000);
  } else {
    render();
    const msg = ui.undoFailed(failure);
    setStatus(msg, 'err');
    showToast(msg, 'err', 5000);
  }
}

async function loadFromCompat(input) {
  const files = Array.from(input.files || []);
  if (!files.length) return;
  state.mode = 'compat';
  state.rootHandle = null;
  state.recursive = true;
  state.files = [];
  state.lastBatch = null;

  let rootName = '';
  for (const f of files) {
    const rel = f.webkitRelativePath || f.name;
    const parts = rel.split('/');
    const leaf = parts.pop();
    if (!rootName && parts.length) rootName = parts[0];
    const dirParts = parts.slice(1);
    state.files.push({
      handle: null,
      name: leaf,
      dirParts,
      ctime: 0,
      mtime: f.lastModified || 0,
      size: f.size || 0,
      selected: true,
    });
  }
  state.rootName = rootName || (ENGLISH ? 'Selected folder' : '当前文件夹');
  resetTemplate();
  render();
  const warn = state.files.length > LARGE_FOLDER ? ui.largeFolder : '';
  setStatus(`${ui.loadedFrom(state.files.length, state.rootName)}${warn}`, state.files.length > LARGE_FOLDER ? 'err' : '');
}

function showBanner(html) {
  if (!els.banner) return;
  els.banner.innerHTML = html || (location.protocol === 'file:' ? ui.fileOpenBanner : ui.unsupportedBanner);
  els.banner.hidden = false;
}
function hideBanner() {
  if (els.banner) els.banner.hidden = true;
}
function setDropOverlay(visible) {
  if (els.dropOverlay) els.dropOverlay.hidden = !visible;
}

async function loadRandomQuote() {
  const el = document.getElementById('quoteFooter');
  if (!el) return;
  try {
    const response = await fetch(ENGLISH ? 'quotes-en.json' : 'quotes.json', { cache: 'no-store' });
    const quotes = await response.json();
    if (Array.isArray(quotes) && quotes.length) {
      el.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    }
  } catch (_) {}
}

function maybeShowBanner() {
  if (location.protocol === 'file:') showBanner(ui.fileOpenBanner);
}

function hasFilePayload(e) {
  const dt = e && e.dataTransfer;
  if (!dt) return false;
  const types = Array.from(dt.types || []);
  return types.includes('Files') || Boolean(dt.items && dt.items.length);
}

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
  document.addEventListener(ev, e => {
    if (!e.dataTransfer) return;
    if (ev === 'dragover' || ev === 'drop') e.preventDefault();
    if (!hasFilePayload(e)) return;
    e.preventDefault();
    if (ev === 'dragenter' || ev === 'dragover') setDropOverlay(true);
    else if (ev === 'drop' || (ev === 'dragleave' && !e.relatedTarget)) setDropOverlay(false);
  }, true);
});

async function pickFolder() {
  if (!window.isSecureContext || !window.showDirectoryPicker) {
    showBanner();
    setStatus(ui.chooseFolder, 'err');
    return;
  }
  try {
    const handle = await window.showDirectoryPicker();
    await loadFolder(handle);
  } catch (e) {
    if (e.name !== 'AbortError') setStatus(ui.chooseFailed(e.message), 'err');
  }
}

function resetTool() {
  state.files = [];
  state.rootHandle = null;
  state.rootName = '';
  state.mode = 'fsa';
  state.templateOriginal = '';
  state.templateEdited = '';
  state.dirty = false;
  state.lastBatch = null;
  els.templateInput.value = '';
  updateTemplateNote();
  hideBanner();
  render();
  setStatus(ui.reset, '');
}

els.pickBtn.addEventListener('click', pickFolder);
if (els.demoBtn) els.demoBtn.addEventListener('click', loadSamplePreview);
els.reselectBtn.addEventListener('click', resetTool);

if (els.resetTplBtn) {
  els.resetTplBtn.addEventListener('click', () => {
    state.templateEdited = state.templateOriginal;
    state.dirty = false;
    els.templateInput.value = state.templateOriginal;
    els.templateInput.focus();
    render();
  });
}

if (els.warnPill) {
  els.warnPill.addEventListener('click', () => {
    const firstWarn = els.previewBody && els.previewBody.querySelector
      ? els.previewBody.querySelector('tr[data-warn="1"]')
      : null;
    if (firstWarn && typeof firstWarn.scrollIntoView === 'function') {
      firstWarn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

if (els.undoBtn) els.undoBtn.addEventListener('click', undoLastRename);

els.recursive.addEventListener('change', () => {
  if (state.rootHandle && state.mode === 'fsa') {
    loadFromHandle(state.rootHandle, els.recursive.checked);
  }
});

els.sort.addEventListener('change', () => { resetTemplate(); render(); });
els.order.addEventListener('change', () => { resetTemplate(); render(); });

let renderTimeout;
els.templateInput.addEventListener('input', () => {
  state.templateEdited = els.templateInput.value;
  state.dirty = true;
  clearTimeout(renderTimeout);
  renderTimeout = setTimeout(render, 90);
});

function insertTag(tag) {
  const inp = els.templateInput;
  const start = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
  const end = inp.selectionEnd == null ? inp.value.length : inp.selectionEnd;
  const v = inp.value;
  inp.value = v.slice(0, start) + tag + v.slice(end);
  const pos = start + tag.length;
  try { inp.setSelectionRange(pos, pos); } catch (_) {}
  inp.focus();
  state.templateEdited = inp.value;
  state.dirty = true;
  clearTimeout(renderTimeout);
  renderTimeout = setTimeout(render, 90);
}

els.tagPalette.addEventListener('click', e => {
  const btn = e.target.closest('button[data-tag]');
  if (!btn) return;
  insertTag(btn.getAttribute('data-tag'));
});

els.applyBtn.addEventListener('click', applyRenames);

els.previewBody.addEventListener('change', e => {
  const cb = e.target.closest('input.row-check');
  if (!cb) return;
  const idx = Number(cb.dataset.idx);
  const f = getSorted()[idx];
  if (f) { f.selected = cb.checked; render(); }
});

if (els.selectAll) {
  els.selectAll.addEventListener('change', () => {
    const on = els.selectAll.checked;
    for (const f of state.files) f.selected = on;
    render();
  });
}

['dragenter', 'dragover'].forEach(ev => els.dropzone.addEventListener(ev, e => {
  e.preventDefault();
  if (els.dropzone.classList) els.dropzone.classList.add('drag');
}));
['dragleave', 'drop'].forEach(ev => els.dropzone.addEventListener(ev, e => {
  e.preventDefault();
  if (els.dropzone.classList) els.dropzone.classList.remove('drag');
}));
els.dropzone.addEventListener('drop', async e => {
  await handleDroppedItem(e.dataTransfer && e.dataTransfer.items && e.dataTransfer.items[0]);
});

async function handleDroppedItem(item) {
  if (!item) return;
  if (!window.isSecureContext || !item.getAsFileSystemHandle) {
    showBanner();
    setStatus(ui.dropUnsupported, 'err');
    return;
  }
  let handle = null;
  try { handle = await item.getAsFileSystemHandle(); } catch (_) {}
  if (handle && handle.kind === 'directory') {
    await loadFolder(handle);
  } else {
    setStatus(ui.dropFile, 'err');
    showToast(ui.dropFile, 'err');
  }
}

window.addEventListener('drop', async e => {
  const target = e.target;
  if (target && typeof target.closest === 'function' && target.closest('#dropzone')) return;
  await handleDroppedItem(e.dataTransfer && e.dataTransfer.items && e.dataTransfer.items[0]);
});

if (els.pickCompatBtn) {
  els.pickCompatBtn.addEventListener('click', () => {
    els.dirInput.value = '';
    els.dirInput.click();
  });
}
els.dirInput.addEventListener('change', () => loadFromCompat(els.dirInput));

for (const [mode, button] of [['light', els.themeLight], ['dark', els.themeDark], ['system', els.themeSystem]]) {
  if (button) button.addEventListener('click', () => applyTheme(mode));
}
for (const [language, link] of [['zh', document.getElementById('langZh')], ['en', document.getElementById('langEn')]]) {
  if (link) link.addEventListener('click', () => {
    try { localStorage.setItem('renamerx-language', language); } catch (_) {}
  });
}

initTheme();
maybeShowBanner();
loadRenamedCount();
loadRandomQuote();
