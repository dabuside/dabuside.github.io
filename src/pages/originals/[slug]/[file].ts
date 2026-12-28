import fs from 'node:fs'
import path from 'node:path'
import type { APIRoute, GetStaticPaths } from 'astro'

const POSTS_DIR = path.resolve(process.cwd(), 'src/content/posts')
const TRANSLATED_IMG_RE = /\.(en|zh)\.(png|jpe?g|gif|webp)$/i

function detectContentType(bytes: Buffer): string {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png'
  }
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString('ascii') === 'GIF8') {
    return 'image/gif'
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }
  return 'application/octet-stream'
}

export const getStaticPaths: GetStaticPaths = () => {
  const seen = new Set<string>()
  const paths: { params: { slug: string; file: string } }[] = []

  if (!fs.existsSync(POSTS_DIR)) {
    return paths
  }

  for (const entry of fs.readdirSync(POSTS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const slug = entry.name
    const postDir = path.join(POSTS_DIR, slug)

    for (const fileName of fs.readdirSync(postDir)) {
      if (!TRANSLATED_IMG_RE.test(fileName)) continue
      if (slug === 'vue_compiler_template' && fileName === 'chart.en.png') {
        continue
      }

      const origFile = fileName.replace(/\.(en|zh)(\.[^.]+)$/i, '$2')
      const origPath = path.join(postDir, origFile)
      if (!fs.existsSync(origPath)) continue

      const key = `${slug}/${origFile}`
      if (seen.has(key)) continue
      seen.add(key)

      paths.push({
        params: { slug, file: origFile },
      })
    }
  }

  return paths
}

export const GET: APIRoute = ({ params }) => {
  const slug = params.slug
  const file = params.file
  if (!slug || !file) {
    return new Response('Not found', { status: 404 })
  }

  const filePath = path.join(POSTS_DIR, slug, file)
  const resolved = path.resolve(filePath)
  if (!resolved.startsWith(POSTS_DIR + path.sep) || !fs.existsSync(resolved)) {
    return new Response('Not found', { status: 404 })
  }

  const bytes = fs.readFileSync(resolved)
  return new Response(bytes, {
    headers: {
      'Content-Type': detectContentType(bytes),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
