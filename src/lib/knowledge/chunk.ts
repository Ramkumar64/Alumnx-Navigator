export type KnowledgeChunk = {
  content: string;
  sectionPath: string[];
  chunkIndex: number;
};

const HEADING = /^#{1,6}\s+(.+)$|^([A-Z][^\n]{2,100})\s*$/;

export function chunkDocument(text: string, maxChars = 2600, overlapChars = 320): KnowledgeChunk[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/[\t ]+\n/g, "\n").trim();
  if (!normalized) return [];
  const lines = normalized.split("\n");
  const sections: Array<{ path: string[]; text: string[] }> = [];
  let headings: string[] = [];
  let current: string[] = [];

  const flush = () => {
    if (current.join("\n").trim()) sections.push({ path: [...headings], text: [...current] });
    current = [];
  };

  for (const line of lines) {
    const match = line.trim().match(HEADING);
    if (match) {
      flush();
      const heading = (match[1] ?? match[2] ?? "").trim();
      if (match[1]) headings = [...headings.slice(0, Math.max(0, (line.match(/^#+/)?.[0].length ?? 1) - 1)), heading];
      else headings = [heading];
    } else {
      current.push(line);
    }
  }
  flush();

  const output: KnowledgeChunk[] = [];
  for (const section of sections) {
    const paragraphs = section.text.join("\n").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    let buffer = "";
    const add = (value: string) => {
      const content = value.trim();
      if (content) output.push({ content, sectionPath: section.path, chunkIndex: output.length });
    };
    for (const paragraph of paragraphs) {
      if (paragraph.length > maxChars) {
        if (buffer) { add(buffer); buffer = ""; }
        for (let start = 0; start < paragraph.length; start += maxChars - overlapChars) {
          add(paragraph.slice(start, start + maxChars));
        }
      } else if (!buffer) {
        buffer = paragraph;
      } else if (buffer.length + paragraph.length + 2 <= maxChars) {
        buffer += "\n\n" + paragraph;
      } else {
        add(buffer);
        const tail = buffer.slice(Math.max(0, buffer.length - overlapChars));
        buffer = tail ? tail + "\n\n" + paragraph : paragraph;
      }
    }
    if (buffer) add(buffer);
  }
  return output.map((chunk, index) => ({ ...chunk, chunkIndex: index }));
}
