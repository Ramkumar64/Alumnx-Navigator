export function sanitizeEvidenceCitations(answer: string, evidenceCount: number): string {
  const maximum = Math.max(0, Math.trunc(evidenceCount));
  return answer.replace(/\[E(\d+)\]/g, (citation, rawIndex: string) => {
    const index = Number(rawIndex);
    return Number.isSafeInteger(index) && index >= 1 && index <= maximum ? citation : "";
  }).replace(/[ \t]{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1");
}
