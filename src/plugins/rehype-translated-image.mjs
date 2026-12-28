import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { h } from 'hastscript'
import { visit } from 'unist-util-visit'

const TRANSLATED_IMG_RE = /\.(en|zh)\.(png|jpe?g|gif|webp)$/i

function resolveFilePath(file) {
  const raw = file?.path
  if (!raw) return null
  if (typeof raw === 'string' && raw.startsWith('file://')) {
    return fileURLToPath(raw)
  }
  return path.resolve(String(raw))
}

function isWhitespaceNode(node) {
  return node?.type === 'text' && /^\s*$/.test(node.value || '')
}

function makeFigureNode(imgNode, slug, origFile, isEn) {
  return h('figure', { className: ['translated-image'] }, [
    imgNode,
    h('figcaption', { 'data-pagefind-ignore': '' }, [
      isEn ? 'Translated image · ' : '已翻译图片 · ',
      h(
        'a',
        {
          href: `/originals/${slug}/${origFile}`,
          target: '_blank',
          rel: 'noopener noreferrer',
          'data-no-swup': '',
        },
        [isEn ? 'View original' : '查看原图'],
      ),
    ]),
  ])
}

export function rehypeTranslatedImage() {
  return (tree, file) => {
    const filePath = resolveFilePath(file)
    if (!filePath) return

    const normalized = filePath.replace(/\\/g, '/')
    const match = normalized.match(/\/src\/content\/posts\/([^/]+)\/[^/]+$/)
    if (!match) return

    const slug = match[1]
    const postDir = path.dirname(filePath)

    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'p' || !parent || typeof index !== 'number') return
      if (!Array.isArray(node.children) || node.children.length === 0) return

      let hasTranslated = false
      const newNodes = []
      let currentChunk = []

      const flushChunk = () => {
        if (currentChunk.some(child => !isWhitespaceNode(child))) {
          // Trim leading/trailing pure whitespace text nodes
          while (currentChunk.length > 0 && isWhitespaceNode(currentChunk[0])) {
            currentChunk.shift()
          }
          while (
            currentChunk.length > 0 &&
            isWhitespaceNode(currentChunk[currentChunk.length - 1])
          ) {
            currentChunk.pop()
          }
          newNodes.push({
            type: 'element',
            tagName: 'p',
            properties: { ...node.properties },
            children: currentChunk,
          })
        }
        currentChunk = []
      }

      for (const child of node.children) {
        if (
          child.type === 'element' &&
          child.tagName === 'img' &&
          typeof child.properties?.src === 'string'
        ) {
          let decodedSrc = child.properties.src
          try {
            decodedSrc = decodeURI(decodedSrc)
          } catch (_err) {}

          if (
            !decodedSrc.startsWith('http://') &&
            !decodedSrc.startsWith('https://') &&
            !decodedSrc.startsWith('data:')
          ) {
            const fileName = path.posix.basename(decodedSrc.replace(/\\/g, '/'))
            const langMatch = fileName.match(TRANSLATED_IMG_RE)
            if (
              langMatch &&
              !(slug === 'vue_compiler_template' && fileName === 'chart.en.png')
            ) {
              const origFile = fileName.replace(/\.(en|zh)(\.[^.]+)$/i, '$2')
              const origPath = path.join(postDir, origFile)
              if (fs.existsSync(origPath)) {
                hasTranslated = true
                flushChunk()
                const isEn = langMatch[1].toLowerCase() === 'en'
                newNodes.push(makeFigureNode(child, slug, origFile, isEn))
                continue
              }
            }
          }
        }
        currentChunk.push(child)
      }

      if (!hasTranslated) return
      flushChunk()

      parent.children.splice(index, 1, ...newNodes)
      return index + newNodes.length
    })
  }
}
