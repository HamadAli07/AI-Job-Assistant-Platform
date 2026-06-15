import sanitizeHtml from 'sanitize-html';

const STOPWORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with',
  'by','from','up','about','into','through','during','is','are','was',
  'were','be','been','being','have','has','had','do','does','did','will',
  'would','could','should','may','might','shall','can','need','dare',
  'ought','used','this','that','these','those','i','you','he','she','it',
  'we','they','what','which','who','whom','whose','when','where','why',
  'how','all','both','each','few','more','most','other','some','such',
  'no','not','only','own','same','so','than','too','very','just','as',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ')       // strip HTML tags
    .replace(/[^a-z0-9\s+#]/g, ' ') // keep alphanumeric, + (C++), # (C#)
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function stripHtml(html: string): string {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
}

export function tokenOverlap(setA: string[], setB: string[]): number {
  const b = new Set(setB.map((t) => t.toLowerCase()));
  return setA.filter((t) => b.has(t.toLowerCase())).length;
}

export function normalizeQueryParam(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, '_');
}
