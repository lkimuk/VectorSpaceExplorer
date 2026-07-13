import "./styles.css";
import "./svd-styles.css";
import { SvdExplorer } from "./svd-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new SvdExplorer(root).mount();
