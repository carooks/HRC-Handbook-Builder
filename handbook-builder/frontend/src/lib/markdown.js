// Minimal markdown -> HTML for previews. Replace with react-markdown + remark-gfm
// when porting the full builder.
export function renderMarkdown(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const inline = (s) =>
    s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  const lines = esc(md).split('\n')
  const out = []
  let inList = false
  for (const line of lines) {
    if (/^\s*[-*] /.test(line)) {
      if (!inList) { out.push('<ul>'); inList = true }
      out.push('<li>' + inline(line.replace(/^\s*[-*] /, '')) + '</li>')
      continue
    }
    if (inList) { out.push('</ul>'); inList = false }
    if (/^### /.test(line)) out.push('<h3>' + inline(line.slice(4)) + '</h3>')
    else if (/^## /.test(line)) out.push('<h2>' + inline(line.slice(3)) + '</h2>')
    else if (/^# /.test(line)) out.push('<h1>' + inline(line.slice(2)) + '</h1>')
    else if (/^---+$/.test(line.trim())) out.push('<hr/>')
    else if (line.trim() === '') out.push('')
    else out.push('<p>' + inline(line) + '</p>')
  }
  if (inList) out.push('</ul>')
  return out.join('\n')
}
