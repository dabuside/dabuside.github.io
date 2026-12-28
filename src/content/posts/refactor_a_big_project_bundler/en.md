---
title: Refactoring a Massive Project (Build Tooling)
published: 2022-03-20
description: "Migrating from Webpack to Vite"
image: ""
tags: ["Ext", "Vue", "Webpack", "Vite", "Babel", "AST"]
category: "Tech"
draft: false
---

## Contents

## The Giant Pit

I took over a massive admin management system with 10+ years of history, 200+ page routes, 3,000+ JS files, and 2,000+ CSS/Less files. Its scaffolding was the company's internally customized `sfx`, a heavily wrapped `webpack4`. Its UI looked like this:

![ui](image.en.png)

The following issues severely hurt development efficiency:

1. Dev server startup took 3–4 min, and HMR updates when modifying JS files typically took 30s+.
2. The business framework was Ext, which had a steep learning curve for newcomers and lower development efficiency for veterans compared to modern frameworks.
3. CI builds were painfully slow, commonly taking 40 min.
4. Because the component library implemented its own styling system in JS, adapting to different i18n languages required intrusive code changes, making it impossible to separate language configuration from code.

**After more than a year on the project, it was time for a major overhaul.**

## Trying Webpack Tuning

I attached the Webpack performance profiling [SMP plugin](https://github.com/stephencookdev/speed-measure-webpack-plugin) to measure the runtime of each task during dev startup.

The runtimes reported by the plugin for each loader and plugin were as follows:

> The profiling plugin itself affects performance. The sum of all runtimes exceeds the total time because tasks run in parallel.

0. Total dev startup time: 4 min+
1. happypack + babel-loader + eslint-loader + vue-loader + ts-loader ~ 2–3 min (with cache)
2. css-loader + postcss-loader + less-loader + style-loader ~ 1–2 min (without cache)
3. file-loader + url-loader + svgo-loader ~ 1 min
4. progress plugin ~ 4 min (the progress plugin runs continuously, so its runtime equals the total time)
5. Sourcemap generation was not included in the stats, but visually it took around 30s

Among these, JS-related loaders processed 2,000+ files and CSS-related loaders processed 1,000+ files. It was obvious that the dev startup bottleneck was simply the sheer number of files that had to be processed. Even with caching enabled, the speed remained unsatisfactory.

> HMR for CSS files mostly responded in milliseconds. For JS files, most updates only reduced the number of files to process by one or two orders of magnitude, and about 1/3 of the time was spent generating sourcemaps.

The core issue was Webpack's poor support for lazy compilation—it could not compile on demand. Since all 200+ page routes were lazy-loaded, we could easily compile the relevant files only when a route was visited instead of pre-compiling all 200+ routes before startup. [Webpack 5.4+ experimentally supports lazy compilation](https://webpack.js.org/configuration/experiments/#experimentslazycompilation).

Following the [official Webpack build performance guide](https://webpack.js.org/guides/build-performance/), I tried these optimizations:

1. Upgrade Webpack to the latest version
2. Trim unused loaders and plugins
3. Pre-compile third-party packages with DLL
4. Enable multi-threading
5. Enable caching
6. Remove the progress plugin

The experimental results were:

1. Upgrading directly to Webpack 5 threw tons of errors and wouldn't run; since it couldn't be fixed quickly, I shelved it.
2. Removing unused loaders didn't yield a noticeable speedup.
3. `sfx` already had DLL pre-compilation built in.
4. `sfx` already had a multi-threading plugin built in.
5. `sfx` already had a caching plugin built in; CSS HMR was already very fast, so I didn't add more for now.
6. Effective! Removing the progress plugin saved about 30s on startup, and dev speed improved proportionally.

Overall, the gains were modest, and slow HMR remained the key bottleneck. After checking with other large internal projects using Webpack 5, their HMR times were still unsatisfactory. Seeing the [original author of Webpack](https://github.com/sokra) move on to build [Turbo](https://github.com/vercel/turbo), and Vue CLI entering maintenance mode, I felt `Webpack` wouldn't remain the mainstream choice going forward. Facing 3–5 more years of codebase growth and additional compilation steps, migrating to `Vite` sooner rather than later made more sense.

## Trying Vite

Vite uses native ESM module loading, so HMR only updates a small number of files without re-bundling. Vite also natively supports on-demand compilation, compiling only the files needed for the page you visit.

To upgrade to Vite, the following problems had to be solved:

1. All ESM modules run in strict mode, whereas the existing codebase had many non-strict-mode patterns that needed to be batch-converted.
2. The existing module format was CommonJS, which needed to be batch-converted to ESM.
3. Translating differences in configuration files and rewriting existing Webpack plugins as Rollup plugins.

### Strict Mode Conversion

Ext is a framework from 2009, before ES6 class inheritance existed. To make defining inheritance between classes convenient, Ext code described inheritance like this:

```
var Page = simpleExtend(SF.BasePage, {
    onLayout: function() {
        // Similar to this.super(), calling the parent SF.BasePage's onLayout method
        this.callparent();
        console.log('custom layout');
    },
});
```

Under the hood, `this.callparent` relies on [`Function.prototype.caller`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/caller)—a non-strict-mode lookup—to find the parent method name and invoke it. It is equivalent to `this.callparent.caller.name.apply(this, arguments)`.

These non-strict-mode calls had to be rewritten into explicit calls to the parent method to satisfy strict mode (ES Modules).

So the code above needs to be transformed into:

```
var Page = simpleExtend(SF.BasePage, {
    onLayout: function() {
        SF.BasePage.prototype.onLayout.apply(this);
        console.log('custom layout');
    },
});
```

Here is a demo of non-strict-mode inheritance:

```
function simpleExtend(base, props) {
    function NewConstructor() {
        base.apply(this, arguments);
    }

    NewConstructor.prototype = Object.create(base.prototype);
    NewConstructor.prototype.constructor = NewConstructor;

    for (var prop in props) {
        if (props.hasOwnProperty(prop)) {
            NewConstructor.prototype[prop] = props[prop];
        }
    }

    NewConstructor.prototype._parent = base.prototype

    return NewConstructor;
}

var SF = {
    BasePage: (function() {
        var f = function() {}
        f.prototype.onLayout = function onLayout() {
            console.log('base page layout')
        }
        f.prototype.hello = function onLayout() {
            console.log('hello')
        }
        f.prototype.callparent = function() {
            return this._parent?.[this.callparent.caller.name].apply(this, arguments);
        }
        return f
    }
    )()
}

var Page = simpleExtend(SF.BasePage, {
    onLayout: function() {
        // SF.BasePage.prototype.onLayout.apply(this, arguments)
        this.callparent();
        console.log('custom layout')
    },

    myFunc: function() {}
})

var p = new Page();
p.onLayout();
```

You can also refer to the [full Ext source implementation](https://cdn.sencha.com/ext/gpl/3.4.1.1/docs/source/Ext.html).

#### Babel Plugin

The problem was that nearly every one of the 2,000+ JS files in the project contained these non-strict-mode calls, making manual conversion unrealistic. The best approach was to write a plugin to batch-transform them.

A Babel plugin was the ideal tool for this.

Babel is a compiler that transforms code into another form of code. The general pipeline looks like:

```
const ast = parse(code);
const astTransformed = transform(ast);
const codeNew = generate(astTransformed);
```

What we need to do is write an AST transformation plugin that plugs into the `transform` phase and modifies the AST to produce the desired output.

`this.callParent()` is represented in the AST as follows:

![ast1](ast1.en.png)

We need to:

1. Find the AST node for `this.callparent()`
2. Find the parent class node passed to Extend
3. Find the method name on the object passed to Extend
4. Rewrite node 1 using the information gathered in steps 2 and 3

A simplified example looks like this:

```
Identifier(path) {
    // 1. Find the AST node for `this.callparent()`
    if (path.node.name === "callparent") {

        // 2. Find the parent class node passed to Extend
        const extendPath = path.findParent(
            (p) =>
                p.node.type === "CallExpression" &&
                p.node.callee.name === "simpleExtend",
        );
        const extendNode = extendPath.node.arguments[0];

        // 3. Find the method name on the object passed to Extend
        const methodPath = path.findParent(
            (p) => p.node.type === "ObjectProperty",
        );
        const methodString = methodPath.node.key.name;

        const extendString = `${extendNode.object.name}.${extendNode.property.name}.prototype.${methodString}.`;

        // 4. Rewrite node 1 using the info from methodPath and extendPath
        path.parentPath.parentPath.replaceWithSourceString(
            `${extendString}apply(this)`,
        );
    }
}
```

[Example playground](https://astexplorer.net/#/gist/d56c1a29f344c5c6b73cf316e08a93a9/138db87532b490f063cacb23d47cb121f47ae6b5)

#### Edge Cases

When writing this kind of transform plugin, about 20% of the time goes into the standard happy path, and the remaining 80% goes into handling edge cases. Once a project gets large enough, you encounter every imaginable coding pattern:

Ambiguous parent class reference:

```
let grid = new Ext.extend(SF.grid.GeneralGrid, {
    initComponent: function () {
        this.portDisplayField = this._createDisplayField({
            setWidth () {
                this.callParent([0]);
            }
        });
    }
});
```

Function parameters using default parameters, destructuring, etc.:

```
let Win = Ext.extend(SF.form.FormWindow, {
    constructor (cfg = {}) {
        cfg.form = new Form();
        this.callParent([cfg]);
    }
});
```

Non-assignment statements:

```
new Ext.extend(ContainerCombo, {
    expand () {
        this.callParent();
        this.reload();
    },
});
```

... and way too many more.

I started to understand why ESLint rules are so hard to write. For example, for the unused variable warning rule, the [code](https://github.com/eslint/eslint/blob/main/tests/lib/rules/no-unused-vars.js) is only 800 lines, while the [test cases](https://github.com/eslint/eslint/blob/main/lib/rules/no-unused-vars.js) are a whopping 1,800 lines.

What else can you do? Just add them to the test suite one by one and keep grinding through the pitfalls.

#### Recast

After finally handling all the transformation scenarios, I ran into another issue. Even when a file only had a tiny AST node modified, why did the generated file have a huge diff?

![diff-large](diff-large.en.png)

The project didn't use a unified formatter like Prettier—only ESLint autofix. Even after re-running ESLint formatting, there were still massive diffs. It turned out that Babel's `generate` phase prints the entire AST as if it were brand new. Since there were around 20 developers on the team, diffs this huge would cause severe merge conflicts for everyone else committing code. This had to be fixed.

After some searching, I discovered `Recast`, a tool that precisely modifies only the targeted AST nodes without disturbing the rest of the file, and it integrates easily with Babel:

```
import { parse, print } from "recast";
import { transformFromAstSync } from "@babel/core";
export function babelRecast(code) {
  const ast = parse(code, { parser: require("recast/parsers/babel") });
  const options = { plugins: [updateContent] };
  const { ast: transformedAST } = transformFromAstSync(ast, code, options);
  const result = print(transformedAST).code;
  return result;
}
```

Recast works by diffing the AST nodes before and after transformation, locating only the modified nodes, and updating them precisely.

Babel, on the other hand, regenerates code directly from the modified AST nodes (discarding `loc` position information).

The final result looked like this:

![diff-small](diff-small.png)

### Batch-Converting CommonJS to ESM

Because CommonJS import/export syntax is much more varied than the scenario above, writing a complete AST transformer from scratch in a short time was unrealistic. There were also plenty of existing CJS-to-ESM tools on the market, so rather than reinventing the wheel, I tried popular open-source solutions with high GitHub stars or npm downloads one by one:

- https://github.com/lebab/lebab
- https://github.com/5to6/5to6-codemod
- https://github.com/wessberg/cjstoesm
- https://github.com/tnfe/wp2vite
- https://www.npmjs.com/package/@rollup/plugin-commonjs

None of them could cleanly handle all the patterns in our project. Quite a few open-source converters even mishandled the most basic import/export cases.

#### Key Differences Between Module Import and Export

The biggest issue is that `require` determines imports and exports at **runtime**, whereas `import` determines them at **compile time**.

For example, module A uses CommonJS to declare an exported object `obj`:

```
var obj = {
	foo() {
		return 2 + 2;
	},
	bar: 3,
	baz: new RegExp("")
};
module.exports = obj;
```

In module B, both of these CJS imports are valid even without explicitly declaring named exports, because `require` is just a runtime function call:

```
var pkg = require('b.js');
var { foo } = require('b.js');
```

When converted to ESM, the export code above needs to become:

```
export function foo() {
	return 2 + 2;
}
export const bar = 3;
export const baz = new RegExp("");
export default { foo, bar, baz };
```

In other words, how a module's exports should be rewritten depends heavily on how it is imported elsewhere. To stay compatible with *most* import patterns, the exporting module needs to explicitly declare:

1. Each named export (`export const xxx`)
2. The default export (`export default xxx`)

Additionally, ESM import syntax does not support nested destructuring.

For example:
```
const {
  a: { b: c },
} = require("b.js");
```

There is no equivalent ESM import syntax for this, so it has to be converted to a default import followed by a separate destructuring assignment:
```
import bMod from 'b.js';
const {
  a: { b: c },
} = bMod;
```

#### Syntax Too New for Older Parsers

Because the project used some Stage 3 proposal syntax such as `??` and `?.`, many converters crashed right at the AST parsing stage. I had to fork those projects, dive into their source code, and upgrade their parsers just to build the AST.

#### Edge Cases

```
// condition import
const img = isEnglish ? require('img_en.jpg') ? : require('img_cn.jpg');
```

```
// unnamed import
const imgs = [require('1.jpg'), require('2.jpg'), require('3.jpg')];
```

```
// direct import call
require('method.js')();
```

```
// dynamic export
var obj = {
    b: 20
};
module.exports = {
    ...obj,
    a,
};
```

#### Approach

I prioritized tools built on `jscodeshift`, because they are usually plugin-based and let you enable or disable individual transforms. Converting one syntax pattern at a time is much less error-prone. Every open-source tool gets part of it right—you just need to keep the parts that work, disable the parts that break, and write custom transforms for what the open-source tools don't cover.

Because the syntax and edge cases here were far more numerous than in the strict mode conversion, even with help from many open-source tools, this conversion still took several times longer than the strict mode conversion above.

## Final Results

- Cold/dev startup time: 30s
- HMR time: under 1s
