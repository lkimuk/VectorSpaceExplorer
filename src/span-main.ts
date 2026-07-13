import "./styles.css";
import "./span-styles.css";
import { SpanExplorer } from "./span-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new SpanExplorer(root).mount();
