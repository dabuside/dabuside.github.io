---
title: Refactoring a Massive Project (Framework)
published: 2022-03-21
description: "Migrating from Ext to Vue"
image: ""
tags: ["Ext", "Vue"]
category: "Tech"
draft: false
---

## Contents

## Overview

The Ext framework used by the project is over 10 years old. Very few frontend developers today have experience with it, and it is difficult to use, leading to an extremely steep learning curve. A newcomer who has never touched Ext needs at least a month just to get familiar with it—and even then can only handle plain form and table pages, while struggling with anything slightly flashier, making productivity very low. Historically, these issues also made training difficult, hiring replacements nearly impossible, left only a handful of internal developers familiar with the framework, and turned off new hires. Even shifting headcount across business teams carried significant risk because of the framework mismatch.

## Action

A refactor had to happen, and there were two possible approaches.

First, here are the core capabilities provided by `Framework`:

- Routing
- Global state / data
- Page navigation shell
- Global alerts
- Multi-tab / multi-page support
- 10 more

### Embedding Vue in Ext

Use Ext as the outer framework and embed Vue inside it.

In simple terms, we only need to modify `LazyPageLoader` so it can create a blank DOM node, mount a `Vue instance` onto it, and force the `VuePage` to `reload` whenever global data changes.
```
<ExtFramework>
  <LazyPageLoader>
    <ExtPage1 />
    <ExtPage2 />
    <ExtPage3 />
    <VuePage1 />
  </LazyPageLoader>
</ExtFramework>;
```

1. Lower upfront risk: no changes needed to the original project framework—just create an Ext container to mount Vue for new modules.
2. You never truly get rid of Ext; you still need to know Ext just to create a page.
3. Many complex business components are unrealistic to rewrite in Vue. Leaving them as-is eventually leads to Vue embedded inside Ext, with Ext embedded back inside Vue.
4. Removing the Ext shell later will carry high risk for the entire project and require extensive testing.

### Embedding Ext in Vue

Use Vue as the outer framework and embed Ext inside it.

This requires refactoring every capability provided by `Framework`, but the migration is much more thorough.

```
<VueFramework>
  <LazyPageLoader>
    <VuePage1 />
    <ExtLoader>
      <ExtPage1 />
    </ExtLoader>
    <ExtLoader>
      <ExtPage2 />
    </ExtLoader>
  </LazyPageLoader>
</VueFramework>;

```

1. Complex Ext business components can be wrapped directly in Vue without needing dedicated maintenance.
2. Risk is front-loaded: as long as upfront technical research and design are thorough, there will be virtually no unpredictable risks later on, and the project can gradually replace everything with the new framework.
3. Every legacy Ext loading flow in the original project must be migrated to Vue.
4. Existing rendering patterns will be significantly affected.

Option 1 is a front-loaded risk approach—do thorough work upfront and you have full flexibility afterward. Option 2 is a back-loaded risk approach—you either stay tied to Ext indefinitely or have to rewrite the original framework logic later anyway.
