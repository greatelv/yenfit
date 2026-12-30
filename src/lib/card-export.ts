export interface SummaryCardRow {
  label: string;
  value: string;
}

export interface SummaryCardPayload {
  badge: string;
  title: string;
  highlightNumber: string;
  subline: string;
  rows: Array<{ label: string; value: string }>;
  footerNote: string;
  fileName?: string;
  accent?: "cobalt" | "emerald";
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const WATERMARK_TEXT = "yenfit.kr · 일본 여행·쇼핑 30초 손익 계산기";

const FONT_SANS =
  '"Noto Sans KR", "Pretendard Variable", "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

interface AccentPalette {
  bar: string;
  badgeBg: string;
  badgeText: string;
  panelBg: string;
  panelBorder: string;
  numberColor: string;
  glowColor: string;
}

const PALETTES: Record<"cobalt" | "emerald", AccentPalette> = {
  cobalt: {
    bar: "#1D4ED8",
    badgeBg: "#EFF6FF",
    badgeText: "#1D4ED8",
    panelBg: "#F0F6FF",
    panelBorder: "#BFDBFE",
    numberColor: "#1D4ED8",
    glowColor: "rgba(37, 99, 235, 0.28)",
  },
  emerald: {
    bar: "#059669",
    badgeBg: "#ECFDF5",
    badgeText: "#047857",
    panelBg: "#ECFDF5",
    panelBorder: "#A7F3D0",
    numberColor: "#047857",
    glowColor: "rgba(5, 150, 105, 0.28)",
  },
};

export function buildCardFilename(prefix?: string): string {
  const safePrefix = (prefix ?? "yenfit-summary")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${safePrefix || "yenfit-summary"}-${yyyy}${mm}${dd}.png`;
}

export function wrapTextLines(
  measure: (text: string) => number,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const tokens = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushToken = (token: string) => {
    const candidate = current ? `${current} ${token}` : token;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      return;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (measure(token) <= maxWidth) {
      current = token;
      return;
    }

    // Break long single token character-by-character (handles long Korean phrases safely)
    let chunk = "";
    for (const ch of token) {
      const next = chunk + ch;
      if (measure(next) <= maxWidth) {
        chunk = next;
      } else {
        if (chunk) lines.push(chunk);
        chunk = ch;
      }
    }
    current = chunk;
  };

  for (const token of tokens) {
    pushToken(token);
  }
  if (current) {
    lines.push(current);
  }

  if (lines.length <= maxLines) {
    return lines;
  }

  const trimmed = lines.slice(0, maxLines);
  let last = trimmed[maxLines - 1];
  while (last.length > 1 && measure(`${last}…`) > maxWidth) {
    last = last.slice(0, -1);
  }
  trimmed[maxLines - 1] = `${last.trimEnd()}…`;
  return trimmed;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: number | string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${FONT_SANS}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  }
  return minSize;
}

export function renderSummaryCardToCanvas(
  canvas: HTMLCanvasElement,
  payload: SummaryCardPayload
): boolean {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const palette = PALETTES[payload.accent ?? "cobalt"];

  // 1. Deep high-contrast fintech canvas backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bgGrad.addColorStop(0, "#0B1220");
  bgGrad.addColorStop(0.55, "#111D38");
  bgGrad.addColorStop(1, "#0F172A");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle decorative radial glows
  const topGlow = ctx.createRadialGradient(
    CARD_WIDTH - 110,
    120,
    10,
    CARD_WIDTH - 110,
    120,
    420
  );
  topGlow.addColorStop(0, palette.glowColor);
  topGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const bottomGlow = ctx.createRadialGradient(
    140,
    CARD_HEIGHT - 140,
    10,
    140,
    CARD_HEIGHT - 140,
    360
  );
  bottomGlow.addColorStop(0, "rgba(29, 78, 216, 0.2)");
  bottomGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // 2. Top Brand Header Bar
  const cardX = 56;
  const cardW = CARD_WIDTH - cardX * 2; // 968px
  const headerY = 58;

  // Brand mark square [¥]
  drawRoundedRectPath(ctx, cardX, headerY, 54, 54, 14);
  ctx.fillStyle = "#1D4ED8";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 32px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("¥", cardX + 27, headerY + 28);

  // Brand name
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.fillText("엔핏 YenFit", cardX + 72, headerY + 38);

  // Right status pill
  const tagText = "2026 DATA REPORT";
  ctx.font = `700 20px ${FONT_SANS}`;
  const tagW = ctx.measureText(tagText).width + 34;
  const tagX = cardX + cardW - tagW;
  drawRoundedRectPath(ctx, tagX, headerY + 7, tagW, 40, 20);
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#E2E8F0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tagText, tagX + tagW / 2, headerY + 28);

  // 3. Elevated Main White Card
  const cardY = 148;
  const cardH = 1074;
  const innerPad = 56;
  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2; // 856px

  ctx.save();
  ctx.shadowColor = "rgba(2, 6, 23, 0.45)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  // Top color accent strip clipped cleanly inside the card
  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.clip();
  ctx.fillStyle = palette.bar;
  ctx.fillRect(cardX, cardY, cardW, 14);
  ctx.restore();

  let cursorY = cardY + 56;

  // 4. Badge Pill
  ctx.font = `800 24px ${FONT_SANS}`;
  const badgeText = payload.badge.trim();
  const badgeWidth = Math.min(contentW, ctx.measureText(badgeText).width + 44);
  drawRoundedRectPath(ctx, contentX, cursorY, badgeWidth, 48, 24);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();

  ctx.fillStyle = palette.badgeText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, contentX + 22, cursorY + 25, contentW - 44);

  cursorY += 76;

  // 5. Title (up to 2 lines)
  const titleFontSize = 42;
  ctx.font = `900 ${titleFontSize}px ${FONT_SANS}`;
  const titleLines = wrapTextLines(
    (t) => ctx.measureText(t).width,
    payload.title,
    contentW,
    2
  );
  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  for (const line of titleLines) {
    ctx.fillText(line, contentX, cursorY);
    cursorY += 56;
  }

  cursorY += 14;

  // 6. Highlight Number Panel
  ctx.font = `600 26px ${FONT_SANS}`;
  const sublineLines = wrapTextLines(
    (t) => ctx.measureText(t).width,
    payload.subline,
    contentW - 64,
    2
  );
  const highlightBoxH = 148 + Math.max(1, sublineLines.length) * 38;
  drawRoundedRectPath(ctx, contentX, cursorY, contentW, highlightBoxH, 24);
  ctx.fillStyle = palette.panelBg;
  ctx.fill();
  ctx.strokeStyle = palette.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const highlightSize = fitFontSize(
    ctx,
    payload.highlightNumber,
    contentW - 64,
    74,
    40,
    900
  );
  ctx.font = `900 ${highlightSize}px ${FONT_SANS}`;
  ctx.fillStyle = palette.numberColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(payload.highlightNumber, contentX + 32, cursorY + 30);

  let subY = cursorY + 30 + highlightSize + 20;
  ctx.font = `600 26px ${FONT_SANS}`;
  ctx.fillStyle = "#334155";
  for (const line of sublineLines) {
    ctx.fillText(line, contentX + 32, subY);
    subY += 36;
  }

  cursorY += highlightBoxH + 34;

  // 7. Key-Value Detail Ledger Rows (up to 6 rows)
  const visibleRows = payload.rows.slice(0, 6);
  const footerBoxHeight = 112;
  const maxRowsBottom = cardY + cardH - footerBoxHeight - 38;
  const availableRowsH = Math.max(200, maxRowsBottom - cursorY);
  const rowStep =
    visibleRows.length > 0
      ? Math.min(82, Math.floor(availableRowsH / visibleRows.length))
      : 72;

  for (let i = 0; i < visibleRows.length; i++) {
    const row = visibleRows[i];
    const rowTop = cursorY + i * rowStep;
    const rowCenterY = rowTop + rowStep / 2;

    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(contentX, rowTop);
      ctx.lineTo(contentX + contentW, rowTop);
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Left label
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillStyle = "#64748B";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(row.label, contentX, rowCenterY, contentW * 0.44);

    // Right value (auto-fitted so long Korean/number strings stay crisp)
    const valSize = fitFontSize(ctx, row.value, contentW * 0.54, 28, 21, 800);
    ctx.font = `800 ${valSize}px ${FONT_SANS}`;
    ctx.fillStyle = "#0F172A";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(row.value, contentX + contentW, rowCenterY, contentW * 0.54);
  }

  // 8. Footer Note Callout Box inside Card
  const footerBoxY = cardY + cardH - footerBoxHeight - 32;
  drawRoundedRectPath(
    ctx,
    contentX,
    footerBoxY,
    contentW,
    footerBoxHeight,
    18
  );
  ctx.fillStyle = "#F8FAFC";
  ctx.fill();
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = `500 22px ${FONT_SANS}`;
  const footerLines = wrapTextLines(
    (t) => ctx.measureText(t).width,
    payload.footerNote,
    contentW - 48,
    2
  );
  ctx.fillStyle = "#475569";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const footerTextBlockH = footerLines.length * 32;
  let fy = footerBoxY + Math.max(18, (footerBoxHeight - footerTextBlockH) / 2);
  for (const line of footerLines) {
    ctx.fillText(line, contentX + 24, fy);
    fy += 32;
  }

  // 9. Bottom Watermark Bar
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 26px ${FONT_SANS}`;
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(WATERMARK_TEXT, CARD_WIDTH / 2, 1286);

  return true;
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportSummaryCardPng(
  payload: SummaryCardPayload
): Promise<boolean> {
  if (typeof document === "undefined") return false;

  try {
    // Wait briefly for web fonts (Noto Sans KR) to settle before drawing
    if ("fonts" in document && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 250)),
      ]);
    }

    const canvas = document.createElement("canvas");
    const rendered = renderSummaryCardToCanvas(canvas, payload);
    if (!rendered) return false;

    const filename = buildCardFilename(payload.fileName);

    if (typeof canvas.toBlob === "function") {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (blob) {
        const objectUrl = URL.createObjectURL(blob);
        triggerDownload(objectUrl, filename);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
        return true;
      }
    }

    const dataUrl = canvas.toDataURL("image/png");
    triggerDownload(dataUrl, filename);
    return true;
  } catch {
    return false;
  }
}
