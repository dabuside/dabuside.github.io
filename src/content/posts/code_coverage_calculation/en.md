---
title: How Line Coverage Is Calculated in Unit Tests
published: 2024-07-30
image: "coverage_example.png"
tags: ["Babel", "istanbul", "v8"]
category: "Tech"
draft: false
---

## Contents

## What Is Line Coverage?

![Code coverage example](./coverage_example.png)

Code coverage is a metric in software testing that describes the proportion and extent to which source code is executed by tests. The resulting percentage is commonly referred to as **line coverage**.

It can be broken down into:

- Statements
- Branches
- Functions

The result shown above is the coverage report after executing `isEven(10)`:
- `isEven` has two branches, and only the `num % 2 === 0` branch is executed, so branch coverage is 50%.
- There are two functions in total, `isEven` and `isOdd`, and only one of them is executed, so function coverage is 50%.
- Out of 14 statements in total, 6 are executed, so statement coverage is 42% (different tools vary slightly in how they count statements—for instance, whether `{` and `}` brace blocks count as declarations).


## Source Code Instrumentation

Most testing tools rely on `istanbul` for source-code-instrumented coverage detection. Let's explore how `istanbul` works under the hood.

Here is how the `istanbul` website describes it:

> `istanbul` instruments your ES5 and ES2015+ JavaScript code with line counters so that you can track how well your unit tests exercise your codebase.

Next, we'll use `babel-plugin-istanbul` to inject counters into a snippet of code:

```
import Babel from "@babel/core";
import babelPluginIstanbul from "babel-plugin-istanbul";

const output = Babel.transform(`
export function isEven(num) {
  if (num % 2 === 0) {
    return true;
  } else {
    return false;
  }
}
isEven(10);
  `, {
  plugins: [babelPluginIstanbul],
  filename:  'demo.js'
}).code;

console.log(output);
```

Running the code above gives us the instrumented output (simplified for readability):
```
var coverageData = {
  // Source block info for each statement, omitted here
  statementMap: {
    0: {
      start: {
        line: 2,
        column: 2,
      },
      end: {
        line: 6,
        column: 3,
      },
    },
  // ...
  // Other loc info omitted
  },
  // 4 statements
  s: {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
  },
  // 1 function declaration
  f: {
    0: 0,
  },
  // 2 branches
  b: {
    0: [0, 0],
  },
};
function isEven(num) {
  coverageData.f[0]++;
  coverageData.s[0]++;
  if (num % 2 === 0) {
    coverageData.b[0][0]++;
    coverageData.s[1]++;
    return true;
  } else {
    coverageData.b[0][1]++;
    coverageData.s[2]++;
    return false;
  }
}
coverageData.s[3]++;
isEven(10);
```

As we can see, `s`, `f`, and `b` in `coverageData` correspond to `Statements`, `Functions`, and `Branches` respectively.

In other words, through a `babel` plugin, `istanbul`:

1. Parses the source code into an `AST`.
2. Traverses the `AST` to find all function declaration, branch, and statement nodes, counts them, and initializes a `coverageData` object with all counters set to 0.
3. Transforms the `AST`:
    1. Inserts a corresponding `Functions` counter inside each function declaration node.
    2. Inserts a corresponding `Branches` counter inside each branch node.
    3. Inserts a corresponding `Statements` counter inside each statement node.
4. Serializes the `AST` back into instrumented code.
5. Executes the instrumented code. Whenever execution reaches a point in the code, its corresponding counter is incremented; unexecuted blocks stay at 0.
6. Computes each coverage percentage by dividing the number of entries in `coverageData` with a count of 1 or higher by the total number of counters.
7. Maps each statement's `loc` position in the source code onto a visual coverage report.

## V8 Bytecode Instrumentation

Bytecode instrumentation works similarly to source code instrumentation, except the counters are inserted into the `native code` binary produced when V8 compiles `javascript`.

![Native V8 coverage panel](./native_coverage.png)

The screenshot above shows coverage inspection when visiting `google.com`. The `google.com` homepage loads `5.3mb` of `css` and `javascript` assets in total, of which `2.5mb` is actually executed.

Notice that bytecode instrumentation has broader reach than source instrumentation: in addition to `javascript`, it can also track `css`.

> You can open the Coverage panel shown above via F12 DevTools -> three-dot menu in the top right -> More tools -> Coverage.

V8 exposes APIs for manually triggering `JavaScript` bytecode coverage collection:

- `Profiler.startPreciseCoverage()` enables coverage collection, with optional call counts (vs. binary coverage) and block-level granularity (vs. function-level granularity).
- `Profiler.stopPreciseCoverage()` disables collection and frees the associated data structures.
- `Profiler.takePreciseCoverage()` returns the collected coverage data as a list of source ranges paired with execution counts.

These steps yield a `json` result. Passing it to `v8-to-istanbul` converts it into the same data format used by `istanbul` source instrumentation, allowing both approaches to share the same UI for displaying reports.


Reference implementation of V8 bytecode instrumentation — excerpted from `@vitest/coverage-v8`:
```
import inspector from 'node:inspector';
import { provider } from 'std-env';

const session = new inspector.Session();
function startCoverage() {
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.startPreciseCoverage", {
    callCount: true,
    detailed: true
  });
}
async function takeCoverage() {
  return new Promise((resolve, reject) => {
    session.post("Profiler.takePreciseCoverage", async (error, coverage) => {
      if (error) {
        return reject(error);
      }
      const result = coverage.result.filter(filterResult);
      resolve({ result });
    });
  });
}
function stopCoverage() {
  session.post("Profiler.stopPreciseCoverage");
  session.post("Profiler.disable");
  session.disconnect();
}
```

## Special Syntax

In real-world applications, many branches are never executed because they only exist as defensive fallbacks. Counting those as uncovered can feel unreasonable.
```
function getGenderChinese(gender){
   if(gender === 'male'){
      return '男'
   }
   if(gender === 'female'){
      return '女'
   }
   // Assuming all data only ever has the two genders above, this return statement will never execute
   // Line coverage will report this statement as uncovered
   return '未知'
}
```

Both `istanbul` and `v8` provide comment directives to exclude specific code from coverage checks:
```
/* istanbul ignore if */
/* v8 ignore next */
/* v8 ignore next 3 */
```
However, these comment directives do not work out of the box in `vitest`. That is because `vitest` uses `esbuild` to transpile `ts` into `js` before instrumenting it, and `esbuild` strips comments during transpilation—causing the `ignore` directives to be lost. Furthermore, `esbuild` does not plan to support them in the future ([issue](https://github.com/evanw/esbuild/issues/516)).

The only workaround is to add the `@preserve` tag—`/* istanbul ignore file -- @preserve */`—so that `esbuild` keeps the comment. The obvious downside is that the comment ends up in the final bundle.

## References

- https://istanbul.js.org/
- https://v8.dev/blog/javascript-code-coverage
- https://chromedevtools.github.io/devtools-protocol/tot/Profiler/#method-startPreciseCoverage
