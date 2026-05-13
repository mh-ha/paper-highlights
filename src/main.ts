import { Plugin } from "obsidian";
import { paperHighlightEditorExtension } from "./editor";
import { renderPaperHighlightsInElement } from "./reading";

export default class PaperHighlightsPlugin extends Plugin {
  async onload(): Promise<void> {
    this.registerMarkdownPostProcessor((element) => {
      renderPaperHighlightsInElement(element);
    });

    this.registerEditorExtension(paperHighlightEditorExtension());
  }
}
