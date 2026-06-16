The minimal tiptap source code is borrowed from https://github.com/Aslam97/minimal-tiptap

- remove `@reference "../../../global.css";` from minimal-tiptap/styles/index.css
- remove `import "./styles/index.css"` from minimal-tiptap/minimal-tiptap.tsx
- add the following imports to apps/dash/src/styles.css:

  ```
  @import "@/registry/fsui/fseditor/styles/_variables.scss";
  @import "@/registry/fsui/fseditor/styles/_keyframe-animations.scss";
  @import "@/registry/fsui/fseditor/minimal-tiptap/styles/index.css";
  ```

- export createExtensions from apps/dash/src/registry/fsui/fseditor/minimal-tiptap/hooks/use-minimal-tiptap.ts
