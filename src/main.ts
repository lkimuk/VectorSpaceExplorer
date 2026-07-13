import "./styles.css";
import { VectorSpaceExplorer } from "./app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new VectorSpaceExplorer(root).mount();
