---
title: A Brief Overview of Babel's Loose Mode
published: 2021-01-20
description: "babel loose mode"
image: ""
tags: ["Babel"]
category: "Tech"
draft: false
---

## Contents

## Introduction

We all know that `babel` can transpile `es6` code into `es5` code. Its `presets` offer two modes to choose from:

- Normal mode (`loose: false`), which compiles code as closely as possible to the `es6` specification and preserves 99% semantic fidelity before and after transformation.
- Loose mode (`loose: true`), which compiles code into simpler `es5` output.

Our project uses `loose: true`.

Let's walk through a concrete example.

## Native ES6

Here is the `es6` `class` syntax:

> Output in the console: `x,y`

```
class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
    toString() {
        return `(${this.x}, ${this.y})`;
    }
}
const point = new Point(1,2);

// The ES6 specification stipulates that methods on a class are non-enumerable
for( let i in point ) { console.log(i) } //x,y
```

## Loose Mode
When transpiled with loose mode (`loose: true`):

> Output in the console: `x,y,toString`

```
var Point = /*#__PURE__*/function () {
  "use strict";

  function Point(x, y) {
    this.x = x;
    this.y = y;
  }
  var _proto = Point.prototype;
  _proto.toString = function toString() {
    return "(" + this.x + ", " + this.y + ")";
  };
  return Point;
}();
var point = new Point(1, 2);

for (var i in point) {
  console.log(i);
}
```
## Strict Mode

When transpiled with normal/strict mode (`loose: false`):
> Output in the console: `x,y`
```
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
require("core-js/modules/es.symbol.js");
require("core-js/modules/es.symbol.description.js");
require("core-js/modules/es.symbol.iterator.js");
require("core-js/modules/es.symbol.to-primitive.js");
require("core-js/modules/es.error.cause.js");
require("core-js/modules/es.array.concat.js");
require("core-js/modules/es.array.iterator.js");
require("core-js/modules/es.date.to-primitive.js");
require("core-js/modules/es.number.constructor.js");
require("core-js/modules/es.object.to-string.js");
require("core-js/modules/es.string.iterator.js");
require("core-js/modules/web.dom-collections.iterator.js");
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(e, r) { for (var t = 0; t < r.length; t++) { var o = r[t]; o.enumerable = o.enumerable || !1, o.configurable = !0, "value" in o && (o.writable = !0), Object.defineProperty(e, _toPropertyKey(o.key), o); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != _typeof(t) || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
var Point = /*#__PURE__*/function () {
  "use strict";

  function Point(x, y) {
    _classCallCheck(this, Point);
    this.x = x;
    this.y = y;
  }
  return _createClass(Point, [{
    key: "toString",
    value: function toString() {
      return "(".concat(this.x, ", ").concat(this.y, ")");
    }
  }]);
}();
var point = new Point(1, 2);
for (var i in point) {
  console.log(i);
}
```

[repl-link](https://babeljs.io/repl#?browsers=ie%2011&build=&builtIns=usage&corejs=3.21&spec=false&loose=false&code_lz=MYGwhgzhAEAKD2BLAdgF2gbwFDV9Y8yEqATgK7CrwkAUAHgDTQCeAlJjnl6gBaIQA6OtAC80OgG5OXXL34DmollK4BfadCoBlUigDmNdthl4SAU1RkSyaAAMaAEgxzBdVUycuFq1rZV51dQIidAAHJDQlZDMAdzgI1BoARgYAJlYpLAAzahpoEAtoRCKbcJR0I3xCCHgCgRB4A0R2VWggA&debug=false&forceAllTransforms=false&modules=false&shippedProposals=false&evaluate=false&fileSize=false&timeTravel=false&sourceType=script&lineWrap=false&presets=env%2Cstage-3&prettier=false&targets=&version=7.24.10&externalPlugins=%40babel%2Fplugin-transform-parameters%407.23.3&assumptions=%7B%7D)

As we can see, loose mode produces simpler `es5` code, though with subtle differences from the specification. Normal mode translates those method definitions into `Object.defineProperty` calls and marks them non-enumerable, producing the exact same result as running the `es6` code directly.

## Summary

- `loose` mode produces simpler code—similar to hand-written `es6`—with higher runtime efficiency. However, if the project later switches to native `es6`, unexpected **bugs** may appear.
- Normal mode uses more complex `es5` code to emulate the `es6` specification, with slightly lower runtime efficiency, but behavior remains largely consistent if the project later runs as native `es6`.
