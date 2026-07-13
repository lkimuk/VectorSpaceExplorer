import "./styles.css";
import "./fundamental-spaces-styles.css";
import { FundamentalSpacesExplorer } from "./fundamental-spaces-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new FundamentalSpacesExplorer(root).mount();
