---
title: Generating Code from Design Files
published: 2024-07-20
description: "design to code"
image: ""
tags: ["Babel", "D2C"]
category: "Tech"
draft: false
---

## Contents

## Introduction

Recently, our team built a tool that generates code from design files. With a single click, it converts designs from the [MasterGo](https://mastergo.com/) platform into usable code. When we talked with MasterGo's developers, they even said our tool worked better than their own D2C feature, haha.

The overall workflow looks like this:

1. The user opens a design file, selects a node, clicks the browser extension, and chooses code generation.
2. The browser extension calls the design platform's API to retrieve the selected node data and sends it to the server.
3. Based on the node data and visual features, the server processes it into an initial element-info tree and returns a URL to the browser extension.
4. The browser extension opens the URL, the user fixes any misidentified node names, hierarchies, or props, and sends the final element-info tree back to the server.
5. The server generates and returns the code snippets from the final element-info tree.
6. The `monaco-editor` component displays the final code, and the `vue-repl` component shows a live preview of the running code.

This article explains how we turn element information into usable frontend code.

## Understanding the Requirements

Our company's business focuses mainly on B2B scenarios, where almost every page requires long-term maintenance. As a result, the generated code needs to closely match the coding style of our projects.

However, for the exact same design file—even a simple modal—the final code differs dramatically depending on the coding style and component library:

![simple modal](simple_modal.en.png)

### Vue Class Component Style

```
<template>
    <sf-form class="modal-form" ref="form" label-width="auto" input-width="auto">
        <sf-form-item tip-text="" :label-text="$i('标签名称')">
            <sf-input
                :input-width="326"
                :placeholder="$i('请输入模板名称')"
                name="value"
                v-model="form.tagName"
                v-model.number="value"
            ></sf-input>
        </sf-form-item>
        <sf-form-item tip-text="" :label-text="$i('自定义名称')">
            <sf-input
                :input-width="326"
                :placeholder="$i('请输入描述（选填）')"
                name="value"
                v-model="form.customName"
                v-model.number="value"
            ></sf-input>
        </sf-form-item>
        <sf-form-item tip-text="" :label-text="$i('启用标签')">
            <div class="ccode_alignItem__center ccode_justify__end form-formItem__toolbar">
                <div class="form-formItem__toolbar--round"></div>
            </div>
        </sf-form-item>
    </sf-form>
</template>
<script lang="ts">
import { Vue, Component, Mixins } from 'vue-property-decorator';
import { $i } from 'mss/i18n';
import FormMixin from 'module/mod-common/form/index';

@Component
export default class MyComponent extends Mixins(FormMixin) {
    value = 1;

    private form = { tagName: '', customName: '' };
}
</script>
```

### `defineComponent` Style

```
<template>
    <div class="pageContainer">
        <IxHeader>
            <IxRow justify="space-between" align="center" :wrap="false" class="header-row">
                <IxCol class="row-col">
                    <span class="row-col">
                        {{ $i('production.module.add_search_condition') }}
                    </span>
                </IxCol>
                <IxCol flex="30px" class="comp-image"></IxCol>
            </IxRow>
        </IxHeader>
        <IxSpace :wrap="false" vertical :size="44" align="center" class="space-content">
            <IxForm :colonless="false" :labelCol="6" class="space-form" :control="formGroup">
                <IxFormItem :label="$i('production.module.label_name')">
                    <IxInput :placeholder="$i('production.module.enter_template_name')" control="tagName"></IxInput>
                </IxFormItem>
                <IxFormItem :label="$i('production.module.custom_name')">
                    <IxInput
                        :placeholder="$i('production.module.enter_description_optional')"
                        control="customName"
                    ></IxInput>
                </IxFormItem>
                <IxFormItem :label="$i('production.module.enable_label')">
                    <div class="ccode_alignItem__center ccode_justify__end form-formItem__toolbar">
                        <div class="form-formItem__toolbar--round"></div>
                    </div>
                </IxFormItem>
            </IxForm>
            <IxSpace :wrap="false" block justify="end" class="space-space">
                <IxButton size="md">
                    {{ $i('global.ok.button') }}
                </IxButton>
                <IxButton size="md">
                    {{ $i('global.cancel.button') }}
                </IxButton>
            </IxSpace>
        </IxSpace>
    </div>
</template>

<script lang="ts">
import { name } from 'appLib/utils/validations/regexpIdux/name';
import { Validators, useFormGroup } from '@idux-vue2/cdk/forms';
import { defineComponent } from '@vue/composition-api';

export interface FormGroupType {
    tagName: string;
    customName: string;
}

export default defineComponent({
    setup(props, ctx) {
        const { maxLength } = Validators;

        const formGroup = useFormGroup<FormGroupType>({
            tagName: ['', [name, maxLength(95)]],
            customName: ['', maxLength(95)],
        });

        return {
            state,
            formGroup,
        };
    },
});
</script>
```

### Vue `<script setup>` Style

```
<template>
    <div>
        <IxHeader>
            <IxRow justify="space-between" align="center" :wrap="false">
                <IxCol>
                    <span> 新增检索条件 </span>
                </IxCol>
                <IxCol flex="30px"></IxCol>
            </IxRow>
        </IxHeader>
        <IxSpace :wrap="false" vertical :size="44" align="center">
            <IxForm :colonless="false" :labelCol="6" :control="formGroup">
                <IxFormItem label="标签名称">
                    <IxInput placeholder="请输入模板名称" control="tagName"></IxInput>
                </IxFormItem>
                <IxFormItem label="自定义名称">
                    <IxInput placeholder="请输入描述（选填）" control="customName"></IxInput>
                </IxFormItem>
                <IxFormItem label="启用标签">
                    <div>
                        <div></div>
                    </div>
                </IxFormItem>
            </IxForm>
            <IxSpace :wrap="false" block justify="end">
                <IxButton size="md"> 确定 </IxButton>
                <IxButton size="md"> 取消 </IxButton>
            </IxSpace>
        </IxSpace>
    </div>
</template>

<script lang="ts" setup>
import { Validators, useFormGroup } from '@idux/cdk/forms';

export interface FormGroup {
    tagName: string;
    customName: string;
}

const formGroup = useFormGroup<FormGroup>({
    tagName: ['', Validators.maxLength(95)],
    customName: ['', Validators.maxLength(95)],
});
</script>
```


### Upstream Input

Take the simplest example, such as this input field:

![schema](schema.en.png)

After scanning, we get a `VNode`-like `schema` as follows:

```
{
    "component": "IxForm",
    "props": {
        "labelCol": 4,
    },
    "children": [
        {
            "component": "IxFormItem",
            "props": {
                "label": {
                    "type": "i18n",
                    "key": "i18n_key.platform_name",
                    "value": "平台名称",
                },
                "colonless": false,
            },
            "children": [
                {
                    "component": "IxInput",
                    "props": {
                        "placeholder": {
                            "type": "i18n",
                            "key": "i18n_key.input_placeholder",
                            "value": "请输入平台名称",
                        },
                    },
                    "slots": {
                        "suffix": [
                            {
                                "component": "IxIcon",
                                "props": {
                                    "name": "info-circle"
                                }
                            },
                        ],
                    },
                }
            ]
        }
    ]
}
```


## Introduction to Babel

Babel is a JavaScript compiler primarily used to transform modern JavaScript code (such as ES6, ES7, etc.) into JavaScript compatible with older browsers and environments. Its workflow consists of the following steps:

1. **Parsing**:
   - **Lexical Analysis**: Converts the input code string into a sequence of tokens, where each token represents a minimal syntactic element such as a keyword, identifier, or operator.
   - **Syntax Analysis**: Converts the token sequence into an Abstract Syntax Tree (AST), a tree structure representing the syntactic structure of the code.

2. **Transformation**:
   - **Traversing and modifying the AST**: Traverses the AST and modifies it as needed. This stage executes various transform plugins, each responsible for a specific transformation—for example, converting arrow functions to regular functions or class syntax to constructor functions.

3. **Generation**:
   - **Code Generation**: Converts the modified AST back into a code string and generates a source map so that the transformed code can be mapped back to the original source during debugging.

### Babel Workflow Diagram

```plaintext
 +--------------+       +--------------+       +--------------+
 |              |       |              |       |              |
 |   Source     |       |   AST        |       |   Transformed|
 |   Code       | ----> |   Generation | ----> |   AST        |
 |              |       |              |       |              |
 +--------------+       +--------------+       +--------------+
                                |
                                |
                                V
                        +--------------+
                        |              |
                        |   Code       |
                        |   Generation |
                        |              |
                        +--------------+
```

## Generating Code with a Babel-Inspired Pipeline

The tool we are building is very similar to `babel`:

- `babel` transforms one language into another target language.
- Design-to-code transforms a design-file language into real application code.
- Both `babel` and design-to-code need to support loading plugins to define transformation pipelines, specifying a compilation `target`, and generating arbitrary target-language code.

Since the upstream input is already an AST, we do not need a parsing stage.

We designed a mechanism where plugins can modify node information inside callback hooks while traversing each node, and append code to designated blocks as strings:

![gencode](gencode.png)

### Node Traversal (AST Transformation)

We traverse every AST node in the `schema`. During traversal, we bind different props and events to each node, and map components to different component names depending on the target component library.

The traversal rules are modeled after [@babel/traverse](https://github.com/babel/babel/tree/main/packages/babel-traverse), and the callback style follows `babel`.

At the same time, nodes can be removed, moved, added, or modified during traversal, and **the traverser guarantees that each node is visited exactly once**.


### Code Generation

#### Vue Template

There is a 1:1 correspondence between `schema` nodes and `html` nodes. With the open-source tool [posthtml](https://github.com/posthtml/posthtml), we only need to handle a light format conversion to serialize the tree directly into an `html` string:

```
<template>
   {{ posthtml(schemaToHtmlTag(schema)) }}
</template>
```

#### Vue Script

For each file, we can define a set of file blocks. For example, for a `defineComponent`-style `vue script`, we define the four blocks shown below. Inside the traversal hooks defined by a plugin, code can be appended to these blocks **as strings**. Alternatively, metadata can be stored in the global `Context`, and once traversal finishes, serialized **as strings** and added to these blocks all at once to complete code generation.

![block](block.png)


#### Other Files

Files such as `ts`, `i18n.yml`, and `css` are handled in the exact same way as `vue script` above.

### Writing a Plugin

```
import { type GenCodePlugin, type VueHelper } from 'gencode-transform';

function formPlugin(): GenCodePlugin {
    return {

        // Convention: each plugin has a unique name
        name: 'gcode-plugin-form',
        resolve(mod, ctx) {

            // This plugin only processes vue modules
            if (mod.ext !== 'vue' || !mod.schema) {
                return;
            }

            // Get the helper for code generation
            const helper = ctx.getHelper<VueHelper>(mod);

            // Traverse the schema
            ctx.traverse(mod.schema, {

                /**
                 * Collect used components, such as IxForm, etc.;
                 * Add them to the helper's importer to generate import statements, e.g.:
                 *
                 * import { IxForm, IxFormItem } from '@idux-vue2';
                 */
                enter(path) {
                    if (/^Ix.+/.test(path.type)) {
                        helper.options.components.add(path.type);
                        helper.importer.add({
                            imported: path.type,
                            from: '@idux-vue2',
                        });
                    }
                },

                /**
                 * Collect i18n info to generate the i18n entries file
                 */
                exit(path) {
                    const props = path.schema.props ?? {};
                    const rawProps = path.raw?.props ?? props;
                    Object.keys(props)?.forEach(propKey => {
                        if (props[propKey]?.type === 'i18n') {
                            ctx.i18n.add(
                                rawProps[propKey].key,
                                rawProps[propKey].value,
                            );
                            path.propsBind(propKey, `$i('${props[propKey].key}')`);
                        }
                    });
                },

                // Specifically visit the IxForm component and set its class name
                IxForm(path) {
                    // path.schema.props.class = 'wrapper';
                    path.propsSet('class', 'wrapper');
                },
            });

            // Generate setup code
            helper.setup = true;

            // Write simple style code
            helper.style.lang = 'css';
            helper.style.code = `
                .wrapper {
                    height: 100%;
                }
            `;
        },
    };
}
```

### Example Output

With the schema and plugin above, we get the following result:

```
[
    {
        "ext": "vue",
        "filename": "index.vue",
        "code": "..."
    },
    {
        "ext": "yaml",
        "filename": "i18n.yaml",
        "code": "..."
    }
]
```

Here is the generated Vue code:

```
<template>
    <IxForm class="wrapper" :labelCol="4">
        <IxFormItem :colonless="false" :label="$i('i18n_key.platform_name')">
            <IxInput :placeholder="$i('i18n_key.input_placeholder')">
                <template #suffix>
                    <IxIcon name="info-circle" />
                </template>
            </IxInput>
        </IxFormItem>
    </IxForm>
</template>

<script lang="ts" setup>
import { IxForm, IxFormItem, IxInput, IxIcon } from '@idux-vue2';
</script>

<style lang="css">
.wrapper {
    height: 100%;
}
</style>
```

And the i18n entries file:

```
"i18n_key.platform_name": "平台名称"
"i18n_key.input_placeholder": "请输入平台名称"
```



## Optimizing Generated Code

When code generated by D2C is copied into a project, it produces `eslint` errors. In real-world scenarios, roughly 250 lines of generated Vue code had 13 `eslint` errors. Business developers reported that fixing the generated code until it had no errors and worked properly didn't offer a noticeable productivity boost compared to copying similar code from an existing module and modifying it. When an internal tool outputs code full of errors, it creates significant friction during adoption—developers start questioning whether the tool is actually useful and become reluctant to use it.

### Analyzing the ESLint Issues

> Unused function parameter declarations

![unused function parameter](unused_function_param.png)

> Unused variables destructured from hooks

![unused hook variable](unused_hook_var.png)

> Unused imports

![unused import](unused_import.png)

Unused declared variables account for roughly 70% of all `eslint` issues.

Why not declare variables strictly on demand inside the plugins? Because that makes conditional variable declaration very complicated—variable declarations have nested dependencies.

For example, to keep plugin authoring simple, whenever we detect a `table` scenario, we automatically inject all business logic related to tables:

```
if (the design contains a table) {
    // append as strings to the script section:
    // inject pagination logic
    // inject re-fetching logic on sort/filter changes
    // inject row selection and delete linkage logic
    ...
}
```

In the case of unused variables destructured from a hook, if the design doesn't involve deletion, then `deleteFn` doesn't need to be generated; upstream, the `selectCol` variable isn't needed either; if no pagination component is used, the `page` variable isn't needed either; and both the `tableHook` declaration and its `import` statement might end up unused.

Handling all of these with fine-grained checks would lead to an overwhelming number of complex `if` statements. It is much better to automate this cleanup with tooling.

### ESLint Autofix

https://eslint.org/docs/latest/rules/no-unused-vars

The official rule reports errors, but it does not provide an autofix, so we need to write a custom fixer rule to automatically remove unused variables.
