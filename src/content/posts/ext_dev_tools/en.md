---
title: Locating Source Code from Page Elements
published: 2021-06-22
description: "Ext dev tools"
image: ""
tags: ["Babel", "Ext"]
category: "Tech"
draft: false
---

## Contents

## Fun While Slacking Off

While slacking off at work today, I came across a very interesting article: [I clicked an element on the page and VSCode dutifully opened the corresponding component? Behind the scenes.](https://juejin.cn/post/6901466406823575560)

Although `vue-dev-tools` has supported this feature for a long time, reading about the implementation details of the `react` version finally made me understand how it works. Here is a quick summary:

1. During compilation, `babel` parses the `ast`. When it encounters a node whose `type` is `JSXOpeningElement`, it injects the current source file, line, and column information into the node's `fiber node`.
2. Externally, a `chrome extension` or user code injects an event listener. When the user manually triggers a click on a node, it searches the clicked node for the metadata injected in *step 1*. If found, it sends a request to localhost.
3. A local server runs to receive requests sent by *step 2*. When a request arrives, it checks which common `IDE` process is currently open on the machine and runs a system command to open the corresponding `IDE`. If none is found, it falls back to opening the file in Notepad.

:::NOTE
Just a quick gripe: why does it keep falling back to Notepad during my tests even though my IDE is open?
:::


## A Simple Implementation

Our current project uses `Ext`. That old framework doesn't have `dev-tools`, so tracking down page code is quite painful. I decided to build my own `ext-dev-tool` plugin.

The overall flow is similar to the one above:

1. In `dev` mode, during `babel` compilation, when encountering a `new` component declaration or an `xtype` node declaration, inject the current source line, column, and file path into the node metadata.
2. When the user triggers a `dev-tool` lookup, use `closest()` to find the nearest element and call `Ext.get(id)` to get the component instance.
3. Look up the source location metadata injected in step 1 on the instance. If it isn't found, walk up to the parent node until reaching `body`.
4. Have `webpack devserver` receive the source location sent from step 3 and invoke the command line to open the file in `WebStorm`.

> `webstorm64.exe [--line <number>] [--column <number>] <path ...>`

Our component declarations look roughly like this:

![xtype](xtype.png)

A simple `babel` plugin implementation for injection:

![babel](babel.png)

As for having the `dev server` accept requests, automatically open the IDE, and adapt the CLI arguments for passing files and `loc` positions across different IDEs, I copied it straight from [Vite's source implementation](https://github.com/yyx990803/launch-editor). Super convenient—thanks yyx!

In practice, roughly 70% of nodes can have source location info injected. The remaining 30% are created with statements too complex to bother injecting...
