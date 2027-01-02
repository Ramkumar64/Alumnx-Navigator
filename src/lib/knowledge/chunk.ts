export type KnowledgeChunk = {
  content: string;
  sectionPath: string[];
  chunkIndex: number;
};

const MARKDOWN_HEADING = /^(#{1,6})\s+(.+)$/;

export function chunkDocument(text: string, maxChars = 2600, overlapChars = 320): KnowledgeChunk[] {
  if (!Number.isInteger(maxChars) || !Number.isInteger(overlapChars) || maxChars < 100 || overlapChars < 0 || overlapChars >= maxChars) {
    throw new Error("Chunk size must be at least 100 characters and overlap must be smaller than chunk size.");
  }

  const normalized = text.replace(/\r\n/g, "\n").replace(/[\t ]+\n/g, "\n").trim();
  if (!normalized) return [];

  const sections: Array<{ path: string[]; paragraphs: string[] }> = [];
  let headings: string[] = [];
  let lines: string[] = [];
  const flush = () => {
    const body = lines.join("\n").trim();
    if (body) sections.push({ path: [...headings], paragraphs: body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) });
    lines = [];
  };

  for (const line of normalized.split("\n")) {
    const match = line.trim().match(MARKDOWN_HEADING);
    if (match) {
      flush();
      const level = match[1].length;
      headings = [...headings.slice(0, level - 1), match[2].trim()];
    } else {
      lines.push(line);
    }
  }
  flush();

  const result: KnowledgeChunk[] = [];
  const push = (value: string, sectionPath: string[]) => {
    const content = value.trim();
    if (content) result.push({ content, sectionPath, chunkIndex: result.length });
  };

  for (const section of sections) {
    let buffer = "";
    for (const paragraph of section.paragraphs) {
      if (paragraph.length > maxChars) {
        if (buffer) { push(buffer, section.path); buffer = ""; }
        let start = 0;
        while (start < paragraph.length) {
          const end = Math.min(start + maxChars, paragraph.length);
          push(paragraph.slice(start, end), section.path);
          if (end === paragraph.length) break;
          start = end - overlapChars;
        }
        continue;
      }

      if (!buffer) {
        buffer = paragraph;
      } else if (buffer.length + paragraph.length + 2 <= maxChars) {
        buffer += "\n\n" + paragraph;
      } else {
        push(buffer, section.path);
        const tail = buffer.slice(-Math.min(overlapChars, buffer.length));
        buffer = tail && tail.length + paragraph.length + 2 <= maxChars ? tail + "\n\n" + paragraph : paragraph;
      }
    }
    if (buffer) push(buffer, section.path);
  }

  return result;
}
