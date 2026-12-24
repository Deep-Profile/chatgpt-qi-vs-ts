export interface CodeMetrics {
  /** 非空行数 */
  lines: number;
  /** 总字符数（按 Unicode 码点） */
  chars: number;
  /** 中文字符数 */
  chineseChars: number;
  /** 中文字符 / 非空白字符 */
  chineseRatio: number;
  /** 视觉宽度：CJK 算 2 列，其余算 1 列 */
  visualWidth: number;
  /** 超过 80 列的行数 */
  over80: number;
}

const CJK = /[\u4e00-\u9fff\u3400-\u4dbf]/;

export function computeMetrics(code: string): CodeMetrics {
  const rawLines = code.split(/\r?\n/);
  const nonEmpty = rawLines.filter((line) => line.trim() !== '');

  let chars = 0;
  let chineseChars = 0;
  let visualWidth = 0;
  let over80 = 0;

  for (const line of rawLines) {
    let lineWidth = 0;

    for (const ch of line) {
      chars += 1;

      if (CJK.test(ch)) {
        chineseChars += 1;
        lineWidth += 2;
      } else {
        lineWidth += 1;
      }
    }

    visualWidth += lineWidth;
    if (lineWidth > 80) over80 += 1;
  }

  const nonSpaceCount = [...code.replace(/\s/g, '')].length;

  return {
    lines: nonEmpty.length,
    chars,
    chineseChars,
    chineseRatio: nonSpaceCount
      ? Number((chineseChars / nonSpaceCount).toFixed(3))
      : 0,
    visualWidth,
    over80,
  };
}
