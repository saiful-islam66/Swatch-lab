(function () {
  'use strict';

  // ---------------- Color math ----------------

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const num = parseInt(hex, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToHex(r, g, b) {
    const toHex = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    if (max === min) { h = s = 0; }
    else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4;
      }
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.min(100, Math.max(0, s)) / 100;
    l = Math.min(100, Math.max(0, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r, g, b;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  }

  function hexToHsl(hex) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHsl(r, g, b);
  }

  function hslToHex(h, s, l) {
    const { r, g, b } = hslToRgb(h, s, l);
    return rgbToHex(r, g, b);
  }

  function isValidHex(hex) {
    return /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/.test(hex);
  }

  // WCAG relative luminance + contrast ratio
  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const channel = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }

  function contrastRatio(hexA, hexB) {
    const lA = relativeLuminance(hexA);
    const lB = relativeLuminance(hexB);
    const lighter = Math.max(lA, lB);
    const darker = Math.min(lA, lB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function idealTextColor(hex) {
    return relativeLuminance(hex) > 0.4 ? '#17171A' : '#FFFFFF';
  }

  // ---------------- Palette generation ----------------

  const HARMONY_OFFSETS = {
    complementary: [
      { h: 0, l: 20 }, { h: 0, l: 0 }, { h: 0, l: -20 },
      { h: 180, l: 0 }, { h: 180, l: -22 }
    ],
    analogous: [
      { h: -30, l: 5 }, { h: -15, l: 0 }, { h: 0, l: 0 },
      { h: 15, l: 0 }, { h: 30, l: -5 }
    ],
    triadic: [
      { h: 0, l: 15 }, { h: 0, l: -15 }, { h: 120, l: 0 },
      { h: 240, l: 0 }, { h: 240, l: -20 }
    ],
    monochrome: [
      { h: 0, l: 36 }, { h: 0, l: 18 }, { h: 0, l: 0 },
      { h: 0, l: -18 }, { h: 0, l: -36 }
    ],
    shades: [
      { h: 0, l: 40, s: 0 }, { h: 0, l: 20, s: -8 }, { h: 0, l: 0, s: 0 },
      { h: 0, l: -20, s: -8 }, { h: 0, l: -38, s: -16 }
    ]
  };

  function generatePalette(baseHex, mode) {
    const base = hexToHsl(baseHex);
    const offsets = HARMONY_OFFSETS[mode] || HARMONY_OFFSETS.complementary;
    return offsets.map(o => {
      const h = base.h + o.h;
      const s = Math.min(92, Math.max(12, base.s + (o.s || 0)));
      const l = Math.min(94, Math.max(8, base.l + o.l));
      return hslToHex(h, s, l);
    });
  }

  // ---------------- State ----------------

  let state = {
    baseHex: '#2D2A6E',
    mode: 'complementary',
    palette: [],
    fgIndex: 2,
    bgIndex: 0
  };

  // ---------------- DOM refs ----------------

  const $ = (id) => document.getElementById(id);
  const baseColorInput = $('baseColor');
  const baseHexInput = $('baseHex');
  const harmonyPicker = $('harmonyPicker');
  const randomBtn = $('randomBtn');
  const chipsEl = $('chips');
  const ribbonEl = $('ribbon');
  const fgSelect = $('fgSelect');
  const bgSelect = $('bgSelect');
  const ratioNumber = $('ratioNumber');
  const badgesEl = $('badges');
  const previewCard = $('previewCard');
  const previewHeading = $('previewHeading');
  const previewBody = $('previewBody');
  const previewBtn = $('previewBtn');
  const previewEyebrow = $('previewEyebrow');
  const toastEl = $('toast');
  const infoBtn = $('infoBtn');
  const infoModal = $('infoModal');
  const closeInfo = $('closeInfo');
  const themeToggle = $('themeToggle');
  const exportBtn = $('exportBtn');

  // ---------------- Render ----------------

  function render() {
    state.palette = generatePalette(state.baseHex, state.mode);
    renderRibbon();
    renderChips();
    renderSelects();
    renderContrast();
  }

  function renderRibbon() {
    ribbonEl.innerHTML = '';
    state.palette.forEach(hex => {
      const span = document.createElement('span');
      span.style.backgroundColor = hex;
      ribbonEl.appendChild(span);
    });
  }

  function renderChips() {
    chipsEl.innerHTML = '';
    state.palette.forEach((hex) => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.style.backgroundColor = hex;
      chip.type = 'button';
      chip.setAttribute('aria-label', 'Copy ' + hex);

      const code = document.createElement('span');
      code.className = 'chip-code';
      code.textContent = hex.toUpperCase();
      code.style.color = idealTextColor(hex);
      chip.appendChild(code);

      chip.addEventListener('click', () => copyToClipboard(hex));
      chipsEl.appendChild(chip);
    });
  }

  function renderSelects() {
    const prevFg = fgSelect.value;
    const prevBg = bgSelect.value;
    fgSelect.innerHTML = '';
    bgSelect.innerHTML = '';
    state.palette.forEach((hex, i) => {
      const optF = document.createElement('option');
      optF.value = String(i);
      optF.textContent = hex.toUpperCase();
      fgSelect.appendChild(optF);
      const optB = document.createElement('option');
      optB.value = String(i);
      optB.textContent = hex.toUpperCase();
      bgSelect.appendChild(optB);
    });
    const maxIndex = state.palette.length - 1;
    const restoredFg = prevFg !== '' && Number(prevFg) <= maxIndex ? Number(prevFg) : state.fgIndex;
    const restoredBg = prevBg !== '' && Number(prevBg) <= maxIndex ? Number(prevBg) : state.bgIndex;
    state.fgIndex = Math.min(restoredFg, maxIndex);
    state.bgIndex = Math.min(restoredBg, maxIndex);
    fgSelect.value = String(state.fgIndex);
    bgSelect.value = String(state.bgIndex);
  }

  function renderContrast() {
    const fgHex = state.palette[state.fgIndex];
    const bgHex = state.palette[state.bgIndex];
    const ratio = contrastRatio(fgHex, bgHex);

    ratioNumber.textContent = ratio.toFixed(2) + ':1';

    const checks = [
      { label: 'AA normal', min: 4.5 },
      { label: 'AA large', min: 3.0 },
      { label: 'AAA normal', min: 7.0 },
      { label: 'AAA large', min: 4.5 }
    ];

    badgesEl.innerHTML = '';
    checks.forEach(c => {
      const pass = ratio >= c.min;
      const badge = document.createElement('span');
      badge.className = 'badge ' + (pass ? 'pass' : 'fail');
      badge.textContent = (pass ? '✓ ' : '✕ ') + c.label;
      badgesEl.appendChild(badge);
    });

    previewCard.style.backgroundColor = bgHex;
    previewCard.style.color = fgHex;
    previewHeading.style.color = fgHex;
    previewBody.style.color = fgHex;
    previewEyebrow.style.color = fgHex;
    previewBtn.style.color = fgHex;
  }

  // ---------------- Interactions ----------------

  function setBaseColor(hex) {
    if (!isValidHex(hex)) return;
    state.baseHex = hex.length === 4 ? expandHex(hex) : hex;
    baseColorInput.value = state.baseHex;
    baseHexInput.value = state.baseHex;
    render();
  }

  function expandHex(hex) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex(r, g, b);
  }

  baseColorInput.addEventListener('input', (e) => setBaseColor(e.target.value));

  baseHexInput.addEventListener('change', (e) => {
    let val = e.target.value.trim();
    if (val[0] !== '#') val = '#' + val;
    if (isValidHex(val)) {
      setBaseColor(val);
    } else {
      baseHexInput.value = state.baseHex;
      showToast('Enter a valid hex code, e.g. #2D2A6E');
    }
  });

  harmonyPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.harmony-btn');
    if (!btn) return;
    document.querySelectorAll('.harmony-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    render();
  });

  randomBtn.addEventListener('click', () => {
    const h = Math.floor(Math.random() * 360);
    const s = 45 + Math.floor(Math.random() * 40);
    const l = 35 + Math.floor(Math.random() * 30);
    setBaseColor(hslToHex(h, s, l));
  });

  fgSelect.addEventListener('change', (e) => {
    state.fgIndex = Number(e.target.value);
    renderContrast();
  });
  bgSelect.addEventListener('change', (e) => {
    state.bgIndex = Number(e.target.value);
    renderContrast();
  });

  function copyToClipboard(text, message) {
    const successMsg = message || ('Copied ' + text.toUpperCase());
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast(successMsg || 'Copied');
    } catch (err) {
      showToast('Could not copy — select and copy manually.');
    }
    document.body.removeChild(textarea);
  }

  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // ---------------- Modal ----------------

  function openModal() {
    infoModal.classList.add('open');
    closeInfo.focus();
    document.addEventListener('keydown', onModalKeydown);
  }
  function closeModal() {
    infoModal.classList.remove('open');
    infoBtn.focus();
    document.removeEventListener('keydown', onModalKeydown);
  }
  function onModalKeydown(e) {
    if (e.key === 'Escape') closeModal();
  }

  infoBtn.addEventListener('click', openModal);
  closeInfo.addEventListener('click', closeModal);
  infoModal.addEventListener('click', (e) => {
    if (e.target === infoModal) closeModal();
  });

  // ---------------- Theme toggle ----------------

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
    themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(prefersDark ? 'dark' : 'light');

  // ---------------- Export as CSS ----------------

  function buildCssVariables() {
    const lines = [':root {'];
    state.palette.forEach((hex, i) => {
      lines.push('  --swatch-' + (i + 1) + ': ' + hex.toUpperCase() + ';');
    });
    lines.push('}');
    return lines.join('\n');
  }

  exportBtn.addEventListener('click', () => {
    const css = buildCssVariables();
    copyToClipboard(css, 'Palette copied as CSS variables');
  });

  // ---------------- Init ----------------

  render();
})();
