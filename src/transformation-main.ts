import "./styles.css";
import "./transformation-styles.css";
import { TransformationExplorer } from "./transformation-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new TransformationExplorer(root).mount();
