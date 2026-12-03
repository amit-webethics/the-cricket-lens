type Alignment = 'left' | 'center' | 'right';
export type ArticleTable = {headers: string[]; alignments: Alignment[]; rows: string[][]};

// Split GFM-style pipe rows without interpreting HTML or escaped pipes.
function cells(line: string): string[] {
  let text = line.trim();
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|') && !text.endsWith('\\|')) text = text.slice(0, -1);
  const result: string[] = [];
  let cell = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === '|') {cell += '|'; i++;}
    else if (text[i] === '|') {result.push(cell.trim()); cell = '';}
    else cell += text[i];
  }
  result.push(cell.trim());
  return result;
}

export function parseArticleTable(value: string): ArticleTable | null {
  const lines = value.trim().split(/\r?\n/).map(line => line.trim());
  // A strict header and delimiter prevent ordinary pipe-containing prose from
  // becoming a table. The importer stores each Markdown table as one block.
  if (lines.length < 2 || lines.some(line => !line.includes('|'))) return null;
  const headers = cells(lines[0]);
  const separator = cells(lines[1]);
  if (headers.length < 2 || separator.length !== headers.length ||
      !separator.every(cell => /^:?-{3,}:?$/.test(cell))) return null;
  const rows = lines.slice(2).map(cells);
  if (rows.some(row => row.length !== headers.length)) return null;
  const alignments: Alignment[] = separator.map(cell => cell.endsWith(':')
    ? (cell.startsWith(':') ? 'center' : 'right') : 'left');
  return {headers, alignments, rows};
}
