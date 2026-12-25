import { createRoot } from "react-dom/client";
import "katex/dist/katex.min.css";
import "./uslub.css";
import { Ilova } from "./ui/Ilova";
import { ombor } from "./lib/ombor";

void ombor.yukla();
createRoot(document.getElementById("root")!).render(<Ilova />);
