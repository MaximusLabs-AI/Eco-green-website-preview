// Turns Paper's JSX into plain HTML so Chrome can measure it
export const toHtml = (jsx) => jsx
  .replace(/style=\{\{([\s\S]*?)\}\}/g, (_, b) => {
    const o = []; const re = /(\w+): (?:'((?:[^'\\]|\\.)*)'|(-?[\d.]+))/g; let m
    while ((m = re.exec(b))) o.push(`${m[1].replace(/^(Webkit|Moz)/, '-$1').replace(/[A-Z]/g, c => '-' + c.toLowerCase())}:${(m[2] ?? m[3])}`)
    return `style="${o.join(';').replace(/"/g, '&quot;')}"`
  })
  .replace(/stroke(Width|Linecap|Linejoin)/g, (_, a) => 'stroke-' + a.toLowerCase())
  .replace(/<(div|svg|path|circle|p|span|img)([^>]*?) \/>/g, (_, t, a) => t === 'img' ? `<img${a}>` : `<${t}${a}></${t}>`)
  .replace(/\{'(\s+)'\}\s*/g, '$1')
  .replace(/>\s*\n\s*([^<\s])/g, '>$1').replace(/([^>\s])\s*\n\s*<\//g, '$1</')
  .replace(/<\/span>\s*\n\s*<\/p>/g, '</span></p>')
