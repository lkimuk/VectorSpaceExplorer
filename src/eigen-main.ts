import "./styles.css";
import "./eigen-styles.css";
import { EigenExplorer } from "./eigen-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new EigenExplorer(root).mount();
