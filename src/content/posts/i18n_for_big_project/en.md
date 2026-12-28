---
title: How a Large Project with 10,000+ Strings Handles Internationalization
published: 2024-08-11
description: "i18n for big project"
image: ""
tags: ["i18n"]
category: "Tech"
draft: false
---

## Contents

## Introduction

Internationalization is commonly abbreviated as "i18n" (18 is the number of letters between "i" and "n" in the English word *Internationalization*). It refers to the practice of designing and developing applications so that localization for different countries/regions, languages, and cultures is straightforward.

> Here is how text in the project is translated for `i18n`

1. Wrap all text and punctuation inside the internationalization translation function, e.g. `const enableText = $i('启用')`.
2. Use a `CLI` tool that performs `AST` parsing to extract all message strings wrapped by the translation function—in the example above, the text `启用` is extracted.
3. Hand the extracted strings to translators to produce a `json` lookup table, e.g. `const en_us = {"启用": "enable"}`.
4. At runtime, the translation function converts each piece of text into the corresponding language based on the current locale.

:::important
The internationalization standard used in this article comes from [ICU Message](https://unicode-org.github.io/icu/userguide/format_parse/messages/).

Products such as Chrome, macOS, and iOS all adopt this standard.
:::



## Coupling Between Message Strings and Code

Early on, for coding convenience, we directly used **Chinese keys** as the translation keys. The biggest problem with this approach is that updating copy requires rebuilding the project.

For example, suppose product wants to change the display name of a built-in policy from **内置策略** ("built-in policy") to **默认策略** ("default policy"). That requires editing the source file from:

`const policyName = $i('内置策略')`

to

`const policyName = $i('默认策略')`

and then rebuilding the updated message package before releasing. This tightly couples the translation strings to the code.

To solve this, we adopted the ICU specification and decoupled message strings from code files by switching **keys** from **Chinese text** to **IDs**:

```
const policyName = $i('cloudproduct.moudlesA.pageA.default_policy_name')

Message file
cloudproduct.moudlesA.pageA.default_policy_name = 默认策略
```

However, the drawbacks of this approach are also quite obvious (lower day-to-day engineering efficiency, better collaboration efficiency between engineering and translation, and strong internationalization support):

- When there are many pages, finding where a Chinese string is used in code is tedious—you can only search the message file first and then search the codebase for its ID.
- There is no Chinese text in source files, so sometimes it is hard to tell what a piece of code is displaying just by reading it.
- Developers have to come up with a meaningful, semantic key name for every single message string.


## Singular and Plural

> What is the pluralization problem? Dynamic quantities introduce grammatical singular/plural forms across languages.

English has relatively forgiving grammar, so singular and plural examples are straightforward:

- `你的学生有1支新铅笔。` ==> `Your student has 1 new pencil.`
- `你的学生有2支新铅笔。` ==> `Your student has 2 new pencils.`


Below is a French example (in Indo-European languages such as French, singular and plural nouns interact with grammatical gender, and modifying articles and adjectives must agree with both gender and number):

- `你的学生有1支新铅笔。` ==> `Votre élève a un nouveau crayon.`
- `你的学生有2支新铅笔。` ==> `Votre élève a deux nouveaux crayons.`


Pluralized messages must use an internationally standardized text format. This syntax is [ICU Message](https://unicode-org.github.io/icu/userguide/format_parse/messages/), maintained by the Unicode Consortium. It works across programming languages and follows the multilingual plural rules defined by [CLDR](http://cldr.unicode.org/index).

:::note
According to CLDR plural rules, Chinese does not have singular/plural inflection.
:::

### Single Variable

Message string:

```
select = 'select {count, plural, one {one message} other {# messages}}.',
```

Template:

```html
<p>{{ $i('select', { count: 0 }) }}</p>
<p>{{ $i('select', { count: 1 }) }}</p>
<p>{{ $i('select', { count: 2 }) }}</p>
```

Output:

```html
<p>select 0 messages.</p>
<p>select one message.</p>
<p>select 2 messages.</p>
```

### Multiple Variables

Multiple variables work essentially the same way as a single variable, with no real difference.

Message string:


```
fruit =  
      {name}, you have { numPears, plural, 
        one {one pear} 
        other {# pears}
      }, I have { numApples, plural,
        one {one apple} 
        other {# apples}
      }.
```

Template:

```html
<p>{{ $i('fruit', { name: 'Jack', numPears: 0, numApples: 0 }) }}</p>
<p>{{ $i('fruit', { name: 'Lucy', numPears: 1, numApples: 1 }) }}</p>
<p>{{ $i('fruit', { name: 'David', numPears: 2, numApples: 2 }) }}</p>
```


Output:

```html
<p>Jack, you have 0 pears, I have 0 apples.</p>
<p>Lucy, you have one pear, I have one apple.</p>
<p>David, you have 2 pears, I have 2 apples.</p>
```

## Context

### Multiple Meanings for One Term

:::note
The same Chinese text can require different translations depending on context.
:::

![Action and status labels using the Chinese term for enable](./enable.en.png)

In internationalization, polysemy often creates translation and comprehension challenges. For example, the Chinese word "启用" can translate into English as either "enable" or "enabled", which convey different meanings:

- `enable`: as a verb, representing the action of turning something on—this corresponds to the action button in the operations column of the screenshot.
- `enabled`: as an adjective, representing the state of being turned on—this corresponds to the status column of the screenshot.

Therefore, accurately distinguishing the meaning of "启用" in different contexts and choosing the right translation helps users better understand and use product features.

### Reading Habits

:::note
In English typography, punctuation marks (such as half-width commas and periods) and numbers are followed by a space. In Chinese typography, punctuation marks (such as full-width commas and periods) are generally not followed by a space.
:::

> Safety starts with understanding how developers collect and share your data. Data privacy and security practices may vary based on your use, region, and age. The developer provided this information and may update it over time.

Without spaces after English punctuation, readability drops sharply:

> Safety starts with understanding how developers collect and share your data.Data privacy and security practices may vary based on your use,region,and age.The developer provided this information and may update it over time.

## Escaping

![Google mission statement with differently colored words](google.png)

> Screenshot taken from [google about](https://about.google/)

The sentence above needs to be internationalized, and the tricky part is that several words in the same sentence have different colors. There are a few ways to handle this.

### Concatenating Message Strings

```
<p>
    <span class="part1">{$i('part1')}</span>
    <span class="part2">{$i('part2')}</span>
    <span class="part3">{$i('part3')}</span>
    <span class="part3">{$i('part4')}</span>
    <span class="part3">{$i('part5')}</span>
    <span class="part3">{$i('part6')}</span>
    <span class="part3">{$i('part7')}</span>
    <span class="part3">{$i('part8')}</span>
</p>

// Message file
part1 = Our mission is to
part2 = organise
part3 = the world’s
part4 = information
part5 = and make it
part6 = universally accessible
part7 = and
part8 = useful.
```

This approach has several drawbacks:
1. The fragments are disconnected from one another; each word may translate fine on its own, yet combining them into a sentence often produces grammatical errors.
2. Message maintainability is poor.


### Embedding HTML in Message Strings

```
<p>
    { $i('about.google') }
</p>

// Message file
about.google = <span>Our mission is to</span> <span style="color:red">organise</span> <span>the world’s</span>
```

The drawbacks of this approach are even more glaring:
1. If translators accidentally alter the `html` markup during translation, rendering can easily break.
2. Including HTML in message strings introduces parsing, escaping, and XSS concerns.
3. Message maintainability is poor.

![Improperly escaped characters in the English version of WeCom](wecom.png)

> Improperly handled escape characters in the English version of WeCom

### Translation Interpolation

To address the scenarios above, we built a translation interpolation component:

```
<i18n-intl key="about.google" tag="p">
    <template #part1>
        <span class="part1">$i('part1')</span>
    </template>

    <template #part2>
        <span class="part2">$i('part2')</span>
    </template>

    <template #part3>
        <span class="part3">$i('part3')</span>
    </template>

    <template #part4>
        <span class="part4">$i('part4')</span>
    </template>

    <template #part5>
        <span class="part5">$i('part6')</span>
    </template>

    <template #part8>
        <span class="part8">$i('part8')</span>
    </template>
</i18n-intl>


// Message file
about.google = {part1}{part2}{part3}{part4}{part5}{part6}{part7}{part8}
part1 = Our mission is to
part2 = organise
part3 = the world’s
part4 = information
part5 = and make it
part6 = universally accessible
part7 = and
part8 = useful.
```

> The runtime result matches embedding HTML in message strings.

- The fragments remain connected: individual translations work, full-sentence translations work, and maintainability is high.
- No HTML appears inside message strings, so translators only need to focus on the content instead of presentation details.
