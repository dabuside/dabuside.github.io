---
title: How to Handle Static Assets in an npm Package
published: 2023-04-01
description: "ship assets in a npm package"
image: ""
tags: ["npm"]
category: "Tech"
draft: false
---

## Contents

## Background

:::note
This scenario is the same problem described in the following issue:

https://github.com/webpack/webpack/issues/7353
:::


A big-screen dashboard project needs to remotely load business components at runtime, and those component npm packages contain static assets such as background images and font files. Previously, we bundled images and fonts as base64 directly into each business component's JS file.

Normally, when a component references fonts, images, or other assets and is bundled into JS, exporting those assets directly results in hardcoded relative paths in the generated JS, with all static assets stored in the corresponding relative directory.

The problem is that the relative paths baked into the bundled JS are fixed, while every host project stores its static assets in a different path. Once the host project's asset path differs from the path inside the component's JS, loading the assets fails.

So when building a business component library as an npm package, we need to think carefully about how to handle these static assets.

In the screenshot below, the basic donut pie chart is a remotely loaded business component, and its blue background image is a static image asset required by that component.

![Demo of a remotely loaded donut pie chart component with a static background image](demo.en.png)

## Industry Approaches

Today, there are generally two common ways to handle static assets in npm packages:

- Inline all static assets as base64 into the JS file.
- Let consumers decide how to reference the static assets.

The drawbacks of both are clear:
- Converting static assets to base64 increases payload size by about 30%. Moreover, the images and component rendering code must finish downloading together before anything can render, which feels less smooth than rendering the component first and fetching images afterward.
- Similar to how idux handles SVG icons, consumers must manually copy SVG files into their static assets directory and configure an icon loader function in code. When the component library updates frequently, this becomes tedious to maintain.
- Business components will later support external imports, and static assets from externally imported components might collide in name with internal component assets.
- Component code lives inside the component directory, while component images live in the host platform's static folder. Managing code and images in two separate repositories makes versioning unclear and invites mistakes.

## My Approach

Use `import.meta.url + new URL()` to express relative asset locations.

`import.meta` is an **ES2020** specification feature. The `import.meta` object exposes metadata related to module loading—such as the URL from which the module was loaded.

Suppose component A has the following directory structure:
```
componentA/
├─ index.js
├─ img.png
```

And `index.js` contains the following code:
```
// If index.js is loaded from ui.com/bigscreen/static/componentA/index.js, then import.meta.url is that URL
// Combining it with new URL resolves the relative path
// img = ui.com/bigscreen/static/componentA/img.png
const img = new URL('./image.png', import.meta.url)
```

That single line achieves relative path resolution for the asset.

Compared with the two common industry approaches, the advantages are:
- Component code and image files are managed together, which is much clearer.
- When consumers use the component, assets are copied to the static assets folder.
- Consumers do not need to manually place static assets into the corresponding directory.
- It uses native browser syntax, compatible with Chrome 63+.


## Compatibility
- In ESM environments—such as components loaded with `type=module`—you can use the `import.meta.url` property.
For environments such as IE or scripts loaded via UMD, the similar `document.currentScript.src` property can be used instead.

- The compatibility transform above is supported natively by webpack 5 and in Rollup via `@web/rollup-plugin-import-meta-assets`, covering ESM, CJS, AMD, UMD, and SystemJS.

- When running Vite in dev mode, you need to configure `optimizeDeps` to disable pre-bundling for the corresponding npm package ([issue](https://github.com/vitejs/vite/issues/8427)).
- The static asset reference statement must be placed at the top level—where it executes immediately when the script runs—not inside deferred code such as a `setup` function. That is because `document.currentScript` is only valid while the script is actively being parsed and executed.
