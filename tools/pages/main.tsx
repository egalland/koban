import { createRoot } from "react-dom/client";
import "../../app/globals.css";
import "../../app/play.css";
import "../../app/mobile.css";
import "../../app/stage.css";
import "../../app/palmares.css";
import "../../app/twilight.css";
import "../../app/victory.css";
import Game from "../../app/page";

createRoot(document.getElementById("game")!).render(<Game />);
