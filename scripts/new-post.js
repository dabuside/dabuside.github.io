/* This is a script to create bilingual post markdown files with front-matter */

import fs from "node:fs"
import path from "node:path"

function getDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

const args = process.argv.slice(2)

if (args.length === 0) {
  console.error(`Error: No slug argument provided
Usage: pnpm new-post -- <slug>`)
  process.exit(1)
}

const slug = args[0].replace(/\.(md|mdx)$/i, "")
const targetDir = path.join("./src/content/posts/", slug)

if (fs.existsSync(targetDir)) {
  console.error(`Error: Directory ${targetDir} already exists`)
  process.exit(1)
}

fs.mkdirSync(targetDir, { recursive: true })

const date = getDate()
const enContent = `---
title: ${slug}
published: ${date}
description: ''
image: ''
tags: []
category: 'Tech'
draft: false
---

## Contents
`

const zhContent = `---
title: ${slug}
published: ${date}
description: ''
image: ''
tags: []
category: 'Tech'
draft: false
---

## 目录
`

fs.writeFileSync(path.join(targetDir, "en.md"), enContent)
fs.writeFileSync(path.join(targetDir, "zh.md"), zhContent)

console.log(`Post created at ${targetDir}/ (en.md, zh.md)`)
