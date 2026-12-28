---
title: 'How Vue Files "Run" in the Browser'
published: 2024-08-04
description: "Vue compiler for templates"
image: ""
tags: ["Vue"]
category: "Tech"
draft: false
---

## Contents

## Introduction

In `Vue` projects, `.vue` files are the most common way to define components. They bundle HTML, CSS, and JavaScript into a single file, making development and maintenance much more convenient. However, browsers cannot understand `.vue` files directly, so they must be compiled into standard `JavaScript` before running in the browser. This post takes a deep look at `Vue.js`'s compilation pipeline and explains how a `.vue` file gets transformed into executable `JavaScript` code, helping you better understand how `Vue.js` works under the hood.

```
<script setup>
import { ref } from 'vue'

const msg = ref('Hello World!')
</script>

<template>
  <h1>{{ msg }}</h1>
  <input v-model="msg" />
</template>
```

## Template Compilation Pipeline

A compiler is simply a program that translates "language A" into "language B". Language A is typically called the `source code`, and language B is called the `object code` or `target code`. The process of translating source code into target code is called compilation (`compile`).

![Vue template compilation flowchart](./chart.en.png)

As you can see, the target code of the `Vue.js` template compiler is actually a **render function**.
More specifically:
1. The `Vue.js` template compiler first performs lexical analysis and syntax analysis on the template to produce a template `AST`.
2. Next, it transforms (`transform`) the template `AST` into a `JavaScript AST`.
3. Finally, it generates `JavaScript` code—the render function—from the `JavaScript AST`.

In code, it looks like this:
```
function compile(template: string): string {

  const tokens = tokenlize(template);
  const htmlAST = tokenToAST(tokens);
  const jsAST = transform(tokens);
  const renderFunctionCode = generate(jsAST);

  return renderFunctionCode;
}
```

Let's build a simple `compile` function here.

## parse

### tokenlize

For example, suppose we have the following template:
```
<h1>Hello <span>World</span></h1><h2>hi</h2>
```

This template will be parsed into the following `tokens`:
```
[
  { type: 'tagOpen', value: 'h1' },
  { type: 'text', value: 'Hello ' },
  { type: 'tagOpen', value: 'span' },
  { type: 'text', value: 'World' },
  { type: 'tagEnd', value: 'span' },
  { type: 'tagEnd', value: 'h1' },
  { type: 'tagOpen', value: 'h2' },
  { type: 'text', value: 'hi' },
  { type: 'tagEnd', value: 'h2' }
]
```

So how is this implemented?

:::note
A Finite State Machine (FSM), also known as a finite-state automaton, is an abstract computational model designed to study finite-memory computation and certain classes of languages. It has a finite number of states, each of which can transition to zero or more states depending on the input sequence.
:::

![Finite state machine diagram](./finate_state_machine.en.png)

In short, an FSM has three defining characteristics:

- The total number of states is finite.
- At any given moment, it is in only one state.
- Under certain conditions, it transitions from one state to another.

Let's implement it. Since regular expression engines are essentially **finite state machines**, this implementation avoids regular expressions altogether (it only handles a subset of states and transitions, not full HTML semantics).

```
function tokenizer(code: string) {
  let state: State = State.init;
  let chars: string[] = [];
  const tokens: Token[] = [];
  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    switch (state) {
      case State.init: {
        if (char === "<") {
          state = State.tagOpen;
        } else if (char) {
          state = State.text;
          chars.push(char);
        }
        break;
      }
      case State.tagOpen: {
        if (char === "/") {
          state = State.tagEnd;
        } else if (isAlpha(char)) {
          chars.push(char);
        } else if (char === ">") {
          tokens.push({
            type: state,
            value: chars.join(""),
          });
          chars = [];
          state = State.init;
        }
        break;
      }
      case State.tagEnd: {
        if (isAlpha(char)) {
          chars.push(char);
        } else if (char === ">") {
          tokens.push({
            type: state,
            value: chars.join(""),
          });
          chars = [];
          state = State.init;
        }
        break;
      }
      case State.text: {
        if (char === "<") {
          tokens.push({
            type: "text",
            value: chars.join(""),
          });
          chars = [];
          state = State.tagOpen;
        } else {
          chars.push(char);
        }
        break;
      }
    }
  }
  return tokens;
}

function isAlpha(char: string) {
  const charCode = char.charCodeAt(0);
  return (
    (charCode >= 65 && charCode <= 90) || // Uppercase A-Z
    (charCode >= 97 && charCode <= 122) || // Lowercase a-z
    (charCode >= 48 && charCode <= 57) // Numbers 0-9
  );
}
```


### token to ast

Once we have the `tokens`, we still need to parse them into an `AST` that mirrors the `html` tree structure.

```
function tokenToAst(tokens: Token[]): AstNode {
  const root: AstNode = {
    type: "root",
    children: [],
  };
  const elementStack = [root];
  while (tokens.length) {
    const token = tokens.shift()!;
    if (token.type === State.tagOpen) {
      const currentStack = elementStack[elementStack.length - 1]!;
      const astNode = {
        type: token.value,
        children: [],
      };
      currentStack.children.push(astNode);
      elementStack.push(astNode);
    } else if (token.type === State.tagEnd) {
      elementStack.pop()!;
    } else if (token.type === State.text) {
      const astNode = {
        type: "text",
        children: [],
        value: token.value,
      };
      const currentStack = elementStack[elementStack.length - 1]!;
      currentStack.children.push(astNode);
    }
  }
  return root;
}
```

Passing the `tokens` above as input produces the following result:

```
{
  type: 'root',
  children: [
    {
      type: 'h1',
      children: [
        { type: 'text', children: [], value: 'Hello ' },
        {
          type: 'span',
          children: [ { type: 'text', children: [], value: 'World' } ]
        }
      ]
    },
    {
      type: 'h2',
      children: [ { type: 'text', children: [], value: 'hi' } ]
    }
  ]
}
```

## transform

:::note
This section is still under construction.
:::

At its core, transformation converts the AST describing `html` content into an `AST` describing a `javascript` render function.

```
type Context = {
  parent: AstNode | undefined;
  index: number;
  replaceNode: (node: AstNode) => void;
  patchNode: (node: Partial<AstNode>) => void;
};

type VisitFn = (node: AstNode, ctx: Context) => void;

function transform(ast: AstNode, enterFn: VisitFn, exitFn: VisitFn): AstNode {
  const nodes = [ast];

  const exitFns: (() => void)[] = [];

  const rootContext = makeContext(undefined, 0);

  enterFn(ast, rootContext);

  while (nodes.length) {
    const firstNode = nodes.shift()!;
    firstNode.children.forEach((child, index) => {
      const context = makeContext(firstNode, index);
      enterFn(child, context);
      exitFns.push(() => exitFn(child, context));
      nodes.push(child);
    });
  }
  exitFns.reverse().forEach((fn) => fn());

  exitFn(ast, rootContext);

  return ast;
}

function makeContext(parent: AstNode | undefined, index: number) {
  function replaceNode(node: AstNode) {
    if (parent) {
      parent.children[index] = node;
    }
  }
  function patchNode(node: Partial<AstNode>) {
    if (parent) {
      parent.children[index] = Object.assign(parent.children[index], node);
    }
  }
  const context = {
    parent: parent,
    index,
    replaceNode,
    patchNode,
  };
  return context;
}
```

## generate

The generation phase converts the `JavaSctipt AST` into a `code` string.


```
function generate(ast: AstJs) {
  function gen(node: AstJs): string {
    switch (node.type) {
      case "ReturnStatement": {
        return handleReturnStatement(node);
      }
      case "FunctionDeclaration": {
        return handleFunctionDeclaration(node);
      }
      case "CallExpression": {
        return handleCallExpression(node);
      }
      case "Literal": {
        return handleLiteral(node);
      }
      default: {
        return "";
      }
    }
  }
  return gen(ast);

  function handleFunctionDeclaration(node: AstJs) {
    return `
    function ${node.name}() {
      ${node.body?.map((innerNode) => gen(innerNode)).join(" ")}
    }
    `;
  }

  function handleReturnStatement(node: AstJs) {
    return `return ${node.body
      ?.map((innerNode) => gen(innerNode))
      .join(" ")}`;
  }

  function handleCallExpression(node: AstJs) {
    return `${node.name}(${node.arguments
      ?.map((innerNode) => gen(innerNode))
      .join(",")})`;
  }

  function handleLiteral(node: AstJs) {
    return `'${node.value}'`;
  }
}
```


## References

- [Vue.js Design and Implementation (Chinese)](https://weread.qq.com/web/bookDetail/c5c32170813ab7177g0181ae)
- [JavaScript and Finite State Machines (Chinese)](https://www.ruanyifeng.com/blog/2013/09/finite-state_machine_for_javascript.html)
