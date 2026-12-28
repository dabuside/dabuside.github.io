---
title: Using JSX in Ext
published: 2020-04-30
description: "Using JSX in Ext"
image: ""
tags: ["Ext", "jsx", "Babel"]
category: "Tech"
draft: false
---

## Contents

## Preface

The Ext framework is really unpleasant to use...

Normally you render a form with a huge block of `json`. As a format, `json` is terrible for humans—as soon as there's a bit more content, it makes your eyes spin.

For example, here is the `json` declaration for a simple `radiogroup`. It's already dizzying to read:

```
form.items = [{
  xtype: "RadioGroup",
  itemId: "ext-jsx",
  vmodel: long_varable_name,
  name: _('nice boat'),
  items: [{
    xtype: "Radio",
    checkedValue: "A",
    defaultChecked: true
  }, {
    xtype: "Radio",
    checkedValue: "B"
  }, {
    xtype: "Radio",
    checkedValue: "C"
  }, {
    xtype: "RadioGroup",
    items: [{
      xtype: "Radio",
      checkedValue: "D"
    }, {
      xtype: "Radio",
      checkedValue: "E",
      items: [{
        xtype: "myCustomInnerXtype"
      }]
    }]
  }]
}, new Grid({
  ext_in_jsx: 'awesome'
})];
```

At my previous job I used `react`, and I still think an `html`-like syntax is by far the best way to describe a page.

If we write the same `json` above using `jsx` syntax, it only takes 14 lines—more than half as short!

```
form.items =
<>
  <RadioGroup itemId="ext-jsx" vmodel={long_varable_name} name={_('nice boat')}>
    <Radio checkedValue="A" defaultChecked></Radio>
    <Radio checkedValue="B"></Radio>
    <Radio checkedValue="C"></Radio>
    // i am comment
    <RadioGroup>
      <Radio checkedValue="D"></Radio>
      <Radio checkedValue="E"><myCustomInnerXtype/></Radio>
    </RadioGroup>
  </RadioGroup>
  {new Grid({ext_in_jsx: 'awesome'})}
</>
```

So I wrote a `babel` plugin that compiles `jsx` syntax into the `json` object format used for rendering forms in `Ext`.

## Preview

![preview](preview.en.png)

## Try It Online

[https://dabuside.github.io/jsx_in_ext/](https://dabuside.github.io/jsx_in_ext/)

::github{repo="dabuside/jsx_in_ext"}
