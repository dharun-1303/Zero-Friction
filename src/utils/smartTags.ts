import { Bucket } from '../types';

export interface ParsedCapture {
  title: string;
  bucket: Bucket;
  wantsTop3: boolean;
}

/**
 * Parses inline smart tags from quick capture input:
 * - !1     -> pin to Top 3
 * - #quick -> Quick Wins (<15m)
 * - @wait  -> Waiting On
 * - default -> Personal & Errands
 */
export function parseQuickCapture(raw: string): ParsedCapture {
  let wantsTop3 = false;
  let bucket: Bucket = 'personal';

  const tokens = raw.trim().split(/\s+/);
  const kept: string[] = [];

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === '!1') {
      wantsTop3 = true;
    } else if (lower === '#quick') {
      bucket = 'quick';
    } else if (lower === '@wait') {
      bucket = 'waiting';
    } else if (token.length > 0) {
      kept.push(token);
    }
  }

  return {
    title: kept.join(' ').trim(),
    bucket,
    wantsTop3,
  };
}
