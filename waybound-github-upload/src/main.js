import '../styles/main.css';
import { installTextures } from './art/ui.js';
import { Game } from './game.js';
import { startLoop } from './core/loop.js';
import { Lobby } from './ui/lobby.js';
import { UI } from './ui/hud.js';

installTextures();
const game = new Game(document.querySelector('#world'));
game.attachUI(new UI(game));
game.lobby = new Lobby(game, (hero) => game.start(hero));
game.lobby.show();
startLoop((dt) => game.update(dt), () => game.render());
window.__waybound = game; // debug / smoke-test hook
