# shader-publish

![One shader, Multiple platforms. Figma, Framer, Rive, Blender and After Effects.](assets/cover.jpg)

**English** | [简体中文](#简体中文)

A standalone [skill](SKILL.md) for Claude Code, Claude.ai and Codex. Convert GLSL, WGSL and Shadertoy shaders into editable Figma, Framer, Rive, Blender and After Effects assets.

## Quick Start

**Explore before installing.** Browse [Ink Wash](examples/ink-wash/README.md) to see how [one GLSL shader](examples/ink-wash/ink.glsl) maps to five editable assets.

### 1. Install the skill

Run this in the project where you want to use the skill.

```sh
npx skills add zhiyuang/shader-publish --skill shader-publish
```

Or paste this into your coding agent.

```text
Install shader-publish in this project by running `npx skills add zhiyuang/shader-publish --skill shader-publish`.
```

<details>
<summary>Choose a specific agent, install globally, or use a local checkout</summary>

Choose one command. Add `-g` to make the skill available across projects.

```sh
# Claude Code
npx skills add zhiyuang/shader-publish --skill shader-publish -a claude-code

# Codex
npx skills add zhiyuang/shader-publish --skill shader-publish -a codex
```

For a local checkout, run this from a separate project. Replace the path with the location of your clone.

```sh
npx skills add /path/to/shader-publish --skill shader-publish
```

For development, link the checkout so edits take effect without reinstalling. Run the relevant pair from the repository root on macOS or Linux.

```sh
# Claude Code
mkdir -p "$HOME/.claude/skills"
ln -s "$PWD" "$HOME/.claude/skills/shader-publish"

# Codex
mkdir -p "$HOME/.agents/skills"
ln -s "$PWD" "$HOME/.agents/skills/shader-publish"
```

See the [Skills CLI](https://github.com/vercel-labs/skills), [Claude Code](https://code.claude.com/docs/en/skills) and [Codex](https://developers.openai.com/codex/skills/) documentation.

</details>

<details>
<summary>Install on Claude.ai</summary>

Run `python3 tools/package.py` from this checkout. Upload `out/shader-publish.zip` under **Customize → Skills** and enable it. See [Claude’s custom skill guide](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills).

</details>

### 2. Try Ink Wash

Paste this prompt into your agent. The example ships with the skill.

> Use shader-publish to turn the bundled Ink Wash GLSL shader into an animated Figma fill and a Framer component. Expose ink density and speed. Save the files to out/my-wash and compare them with the original.

You can also invoke the skill directly with `/shader-publish` in Claude Code or `$shader-publish` in Codex.

## What runs where

[Ink Wash](examples/ink-wash/README.md) covers all five hosts. The agent handles translation, binding choices and host-specific authoring. Two dependency-free Node 18+ scripts package compatible shader bodies. See [input contracts](references/hosts.md). Native rendering and project export require access to the corresponding host. In a hosted chat, expect downloadable source files when those tools are unavailable.

## Rebuild the reference

Run from this directory with fresh output paths. Figma uses a hand-ported WGSL input. The Rive and After Effects source projects are directly usable under examples/ink-wash.

```sh
src=examples/ink-wash
dest=out/rebuild
node scripts/framer.mjs "$src/ink.glsl" "$dest/framer/InkWash.tsx" "Ink density" 0.35 1.6 1
node scripts/figma.mjs "$src/figma/ink.wgsl" "$src/figma/sliders.json" "$dest/figma/main.ts"
blender -b --factory-startup --python-exit-code 1 --python "$src/blender/build.py" -- "$dest/blender/InkWash.blend"
(cd "$src/rive" && rive . --verify)
```

## Browser regression check

Install the optional test dependencies with `npm install --no-save --package-lock=false react react-dom esbuild playwright-core`. Point CHROMIUM at a Chromium executable with WebGPU and SwiftShader support and run `node tests/render.cjs`. The test mounts the reference TSX in React, invokes the fill lifecycle against WebGPU, and compiles the Rive pipeline. It compares each browser output against WebGL at two sizes, two times and a reduced density. The adapters substitute for Framer and Figma APIs. Native editor previews remain separate checks.

---

## 简体中文

[English](#shader-publish)

这是一个适用于 Claude Code、Claude.ai 和 Codex 的独立 [技能](SKILL.zh-CN.md)。它可以将 GLSL、WGSL 和 Shadertoy 着色器转换为可在 Figma、Framer、Rive、Blender 和 After Effects 中编辑的素材。

## 快速开始

**安装前先看示例。** 打开[烟江孤舟（Ink Wash）](examples/ink-wash/README.md)，看看[同一段 GLSL 代码](examples/ink-wash/ink.glsl)如何生成五种可编辑的素材。

### 1. 安装技能

在需要使用该技能的项目目录中运行以下命令。

```sh
npx skills add zhiyuang/shader-publish --skill shader-publish
```

也可以把这句话发给你的编程助手。

```text
请运行 `npx skills add zhiyuang/shader-publish --skill shader-publish`，在当前项目中安装 shader-publish。
```

<details>
<summary>指定编程助手、全局安装或从本地仓库安装</summary>

根据你使用的工具选择一条命令。加上 `-g` 即可在所有项目中使用。

```sh
# Claude Code
npx skills add zhiyuang/shader-publish --skill shader-publish -a claude-code

# Codex
npx skills add zhiyuang/shader-publish --skill shader-publish -a codex
```

如果已经将仓库克隆到本地，请在另一个项目中运行以下命令，并将示例路径替换为本地仓库的实际路径。

```sh
npx skills add /path/to/shader-publish --skill shader-publish
```

开发时，可以通过符号链接直接使用本地仓库，这样修改后无需重新安装。在 macOS 或 Linux 上，进入仓库根目录，运行对应工具下的两条命令。

```sh
# Claude Code
mkdir -p "$HOME/.claude/skills"
ln -s "$PWD" "$HOME/.claude/skills/shader-publish"

# Codex
mkdir -p "$HOME/.agents/skills"
ln -s "$PWD" "$HOME/.agents/skills/shader-publish"
```

更多信息请参阅 [Skills CLI](https://github.com/vercel-labs/skills)、[Claude Code](https://code.claude.com/docs/en/skills) 和 [Codex](https://developers.openai.com/codex/skills/) 的文档。

</details>

<details>
<summary>在 Claude.ai 中安装</summary>

在仓库根目录运行 `python3 tools/package.py`。打开 Claude.ai 的 **Customize → Skills**，上传 `out/shader-publish.zip` 并启用技能。详见 [Claude 自定义技能指南](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills)。

</details>

### 2. 试试烟江孤舟

技能已包含示例文件。把下面的提示词发给编程助手即可。

> 请用 shader-publish 将自带的 Ink Wash GLSL 着色器转换为 Figma 动态填充和 Framer 组件。让用户可以调节墨色浓度和动画速度。将文件保存到 out/my-wash，并对比转换前后的画面。

也可以在 Claude Code 中输入 `/shader-publish`，或在 Codex 中输入 `$shader-publish` 直接调用技能。

## 运行环境与功能

[烟江孤舟](examples/ink-wash/README.md)展示了五个平台的实现。编程助手负责移植着色器代码、选择资源绑定方式，并编写适配各平台的代码。两个打包脚本使用 Node.js 18 或更高版本，无需安装其他依赖。着色器代码须符合[输入规范](references/hosts.md)。

要进行原生渲染或导出工程文件，需要能运行相应的软件。如果在线对话环境没有这些工具，助手会提供可下载的源文件。

## 重新生成示例

在仓库根目录运行以下命令，确保输出文件尚不存在。Figma 版本使用手动移植的 WGSL 代码。Rive 和 After Effects 的源文件可直接从 `examples/ink-wash` 目录使用。

```sh
src=examples/ink-wash
dest=out/rebuild
node scripts/framer.mjs "$src/ink.glsl" "$dest/framer/InkWash.tsx" "Ink density" 0.35 1.6 1
node scripts/figma.mjs "$src/figma/ink.wgsl" "$src/figma/sliders.json" "$dest/figma/main.ts"
blender -b --factory-startup --python-exit-code 1 --python "$src/blender/build.py" -- "$dest/blender/InkWash.blend"
(cd "$src/rive" && rive . --verify)
```

## 浏览器回归测试

运行 `npm install --no-save --package-lock=false react react-dom esbuild playwright-core` 安装可选测试依赖。将环境变量 `CHROMIUM` 设为支持 WebGPU 和 SwiftShader 的 Chromium 可执行文件路径，然后运行 `node tests/render.cjs`。

测试会在 React 中加载示例 TSX 组件，通过 WebGPU 运行填充着色器的初始化和渲染函数，并编译 Rive 渲染管线。测试将浏览器输出与 WebGL 原图对比，覆盖两种画幅、两个时间点和降低墨色浓度后的效果。测试通过适配器模拟 Framer 和 Figma 的 API，仍需在各自的编辑器中单独预览。
