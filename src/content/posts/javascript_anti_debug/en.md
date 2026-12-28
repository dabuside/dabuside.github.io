---
title: JavaScript Anti-Debugging
published: 2022-03-10
description: ""
image: ""
tags: ["debugger"]
category: "Tech"
draft: false
---

## Contents

## Background

`js` code runs on the client side, and `chrome dev tools` provides comprehensive debugging capabilities.

Suppose you are building an exam system or a learning platform. The client-side code will inevitably contain plenty of internal implementation logic, such as question delivery, answering, submitting answers, and so on. Developers naturally don't want third parties inspecting how it works internally.

Here are a few `js` anti-debugging techniques—such as reporting back to the server when debugging is detected, or clearing the page and halting execution—to raise the bar against reverse engineering.

:::tip
When the cost of cracking exceeds the value of the information itself, computational security is achieved, and fewer attackers will bother.
:::

## Time Diff

```
var startTime = performance.now();
startMaliciousCode();
var stopTime = performance.now();
if ((stopTime - startTime) > 1000) {
    alert("Debugger detected!")
}
```

## Chrome Getter

```
let div = document.createElement('div');
console.log(div);
Object.defineProperty(div, "id", {get: () => { alert("Dev Tools detected!"); }});
```

## Code Integrity

```
function hashCode (s) {
    var hash = 0;
    if (s.length == 0) {
        return hash;
    }
    for (var i = 0; i < s.length; i++) {
        var char = s.charCodeAt(i);
        hash = ((hash<<5)-hash)+char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return hash;
}

function start() {
    alert('steal cookies!');
}

function main() {
    if (hashCode(start.toString()) !== -1968638942) return;
    start();
}

main()
```
