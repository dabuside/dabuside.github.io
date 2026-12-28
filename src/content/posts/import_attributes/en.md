---
title: Importing Non-JavaScript Resources in JavaScript Modules
published: 2023-11-28
description: "Import Assertions Syntax"
image: ""
tags: ["ECMA"]
category: "Tech"
draft: false
---

## Contents

## Import Assertions

The original `Import Assertions` proposal specified a way for `JavaScript` modules to import non-`JavaScript` resources using explicit type assertions. This is important for handling various module types (especially `JSON` modules).

Its syntax is as follows:

```
import json from "./foo.json" assert { type: "json" };
```

:::note
The `Import Assertions` syntax proposal was implemented in `V8 v12.3`, and support for it is scheduled to be removed in `v12.6`.

In September 2020, the `Import Assertions` proposal advanced from `Stage 2` to `Stage 3`.

In February 2023, the `Import Assertions` proposal was updated to `Import Attributes` and reverted from `Stage 3` back to `Stage 2`—an extremely rare pullback of a feature syntax proposal already supported by multiple browser engines.

In March 2023, the `Import Assertions` proposal was updated to `Import Attributes` and advanced to `Stage 3`.
:::


### Original Motivation for Import Assertions

However, there were concerns about potential privilege escalation when importing `JSON` modules and similar non-executable module types. When a script imports something it intends to treat as a `JSON` module, unexpected code execution could occur if the server unexpectedly responds with a different `MIME` type. The solution is to somehow indicate outside of the `MIME` type that the module is `JSON`, or more generally, should not be executed. Import assertions provided a way to do this. Beyond `JSON` modules, other proposed `ES` module types blocked by this security concern include `CSS` modules and potentially `HTML` modules.

### Problems with Import Assertions

However, assertion-only semantics have a fatal flaw. On the Web, the shape of an `HTTP` request varies depending on the type of resource being requested. For example, the `Accept` header affects the `MIME` type of the response, and the `Sec-Fetch-Dest` metadata header affects whether a web server accepts or rejects the request. Because import assertions cannot influence how a module is loaded, they cannot change the shape of the HTTP request. The type of resource requested also affects which Content Security Policy applies: import assertions cannot integrate properly with the Web's security model.

## The Updated Proposal: Import Attributes

### New Syntax

Change the keyword from `assert` to `with`:

```
import json from "./foo.json" with { type: "json" };
```

Dynamic import:

```
import("foo.json", { with: { type: "json" } })
```

:::CAUTION
`ESLint` does not support parsing this syntax because it only supports `Stage 4` proposals.

`TypeScript` supports this syntax.

`Chrome 123` and `Node v20.10.0` and later support this syntax natively.
:::

### Differences and Improvements

- Allow `Import Attributes` to affect module loading

This was the primary goal TC39 set in response to feedback from HTML. Attributes can now be part of the cache key (this was previously possible, though discouraged), and they can be used to influence how a module is fetched and interpreted.

- Throw early for unsupported import attributes

To maximize portability, the earlier version of the Import Assertions proposal ignored any assertion that the host did not support. That made sense because code could continue working across environments unless someone explicitly expected an assertion to throw. Now that import attributes can change the result of importing a module, ignoring them could completely alter the module's runtime behavior (consider, for example, `type: "css-inject-global"` vs. `type: "css-module"`), so it is better to throw an error as early as possible.

## References

- https://v8.dev/features/import-attributes
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
- https://github.com/tc39/proposal-import-attributes
