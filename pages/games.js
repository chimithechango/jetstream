// jetstream://games
"use strict";

const J = parent.Jetstream;
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

document.documentElement.style.setProperty("--accent", J.settings.accent);

// Games that come with Jetstream, in play/chimi/ (they open straight from this site), and
// chimi's other games on GitHub Pages.
const OWN = new URL("../play/chimi/", location.href).href;
const CHIMI = "https://chimithechango.github.io/";
const IA = "https://archive.org/embed/"; // the Internet Archive's in-browser player for one item

// Each was checked to load through the proxy. Made and hosted by their own developers.
const GAMES = [
	// My games
	{ name: "GodForge", url: CHIMI + "GodForge/", cat: "mine", noPic: true, emoji: "🌍", c: ["#2f9e44", "#14161c"], desc: "A pixel-art god simulator: shape a world and watch kingdoms rise from the Stone Age to Mars." },
	{ name: "Wasteland RPG", url: CHIMI + "Wasteland-RPG/", cat: "mine", img: CHIMI + "Wasteland-RPG/caps_icon.png", emoji: "☢️", c: ["#65a30d", "#1a2e05"], desc: "A post-apocalyptic RPG in a retro terminal: 100+ locations, V.A.T.S. combat, companions and your own C.A.M.P." },
	{ name: "chimiNES", url: CHIMI + "chimiNES/", cat: "mine", img: CHIMI + "chimiNES/cartridge.png", emoji: "👾", c: ["#38bdf8", "#1e1b4b"], desc: "A NES emulator with a console-style home screen, CRT effects, save states and 28 themes. Load your own ROMs." },
	{ name: "Neon Arcade", url: OWN + "neon-arcade.html", cat: "mine", noPic: true, emoji: "🎰", c: ["#a855f7", "#1e1b4b"], desc: "Blackjack, roulette and slots with pretend money." },
	{ name: "Business Clicker", url: OWN + "business-clicker.html", cat: "mine", noPic: true, emoji: "💼", c: ["#22c55e", "#052e16"], desc: "Click to earn, buy lemonade stands and factories, and grow your business empire." },
	{ name: "Stock Market Simulator", url: OWN + "stock-market-simulator.html", cat: "mine", noPic: true, emoji: "📈", c: ["#10b981", "#0f172a"], desc: "Buy low, sell high as prices move." },
	{ name: "Scam Clicker", url: OWN + "scam-clicker.html", cat: "mine", noPic: true, emoji: "🕵️", c: ["#f43f5e", "#3f0d1a"], desc: "A silly clicker about running scams. Don't try this at home." },
	{ name: "Element Simulation", url: OWN + "element-simulation.html", cat: "mine", noPic: true, emoji: "🧪", c: ["#f59e0b", "#7c2d12"], desc: "A falling-sand toy: pour sand, water, fire and more and watch them react." },
	// Classics: shareware releases and official demos that their publishers let anyone share, played in
	// the Internet Archive's DOS emulator, and official free versions of arcade and desk classics.
	{ name: "Tetris", url: "https://tetris.com/play-tetris", cat: "classics", host: "The Tetris Company", emoji: "🧱", c: ["#22d3ee", "#7c3aed"], desc: "The official free Tetris." },
	{ name: "Pac-Man", url: "https://www.google.com/logos/2010/pacman10-i.html", cat: "classics", noPic: true, host: "Google & Bandai Namco", emoji: "🟡", c: ["#facc15", "#1e3a8a"], desc: "Google's playable Pac-Man doodle, made with Namco." },
	{ name: "Snake", url: "https://www.google.com/fbx?fbx=snake_arcade", cat: "classics", noPic: true, host: "Google", emoji: "🐍", c: ["#4ade80", "#15803d"], desc: "Google's Snake: eat the apples, don't bite your tail." },
	{ name: "Minesweeper", url: "https://www.google.com/fbx?fbx=minesweeper", cat: "classics", noPic: true, host: "Google", emoji: "💣", c: ["#94a3b8", "#334155"], desc: "Google's Minesweeper: clear the field without a bang." },
	{ name: "Solitaire", url: "https://www.google.com/logos/fnbx/solitaire/standalone.html", cat: "classics", noPic: true, host: "Google", emoji: "🃏", c: ["#4ade80", "#14532d"], desc: "Google's Klondike solitaire." },
	{ name: "DOOM", url: IA + "doom1-sw1", img: "https://archive.org/services/img/doom1-sw1", cat: "classics", host: "id Software, 1993", emoji: "👹", c: ["#b91c1c","#1c0a0a"], desc: "Knee-deep in the Dead: the whole first episode of the shareware release." },
	{ name: "Wolfenstein 3D", url: IA + "wolf3dsw", img: "https://archive.org/services/img/wolf3dsw", cat: "classics", host: "id Software, 1992", emoji: "🏰", c: ["#64748b","#0f172a"], desc: "Escape Castle Wolfenstein in the first episode, the shareware release." },
	{ name: "Duke Nukem 3D", url: IA + "3dduke13SW", img: "https://archive.org/services/img/3dduke13SW", cat: "classics", host: "3D Realms, 1996", emoji: "💥", c: ["#f59e0b","#450a0a"], desc: "L.A. Meltdown, the shareware episode." },
	{ name: "Heretic", url: IA + "heretic-dos", img: "https://archive.org/services/img/heretic-dos", cat: "classics", host: "Raven Software, 1994", emoji: "🧙", c: ["#16a34a","#14081f"], desc: "Dark fantasy shooting: the shareware episode." },
	{ name: "Galactix", url: IA + "galac13", img: "https://archive.org/services/img/galac13", cat: "classics", host: "Cygnus Software, 1992", emoji: "👾", c: ["#22d3ee","#0c0a2e"], desc: "Space-invaders-style shooting: the alien fleet is coming and you're Earth's last ship. Shareware." },
	{ name: "Commander Keen", url: IA + "commander_keen_volume_one_131", img: "https://archive.org/services/img/commander_keen_volume_one_131", cat: "classics", host: "id Software, 1990", emoji: "🚀", c: ["#22c55e","#1e3a8a"], desc: "Marooned on Mars, the free first episode." },
	{ name: "Duke Nukem II", url: IA + "msdos_DUKE2_shareware", img: "https://archive.org/services/img/msdos_DUKE2_shareware", cat: "classics", host: "Apogee, 1993", emoji: "🔫", c: ["#ef4444","#1e1b4b"], desc: "Side-scrolling action: the shareware episode." },
	{ name: "Jill of the Jungle", url: IA + "jill1-sw", img: "https://archive.org/services/img/jill1-sw", cat: "classics", host: "Epic MegaGames, 1992", emoji: "🌴", c: ["#84cc16","#14532d"], desc: "The free first episode of the jungle platformer." },
	{ name: "Jazz Jackrabbit: Holiday Hare", url: IA + "msdos_jjxmas95_shareware", img: "https://archive.org/services/img/msdos_jjxmas95_shareware", cat: "classics", host: "Epic MegaGames, 1995", emoji: "🐰", c: ["#22d3ee","#7c2d12"], desc: "The free holiday edition of the speedy platformer." },
	{ name: "Prince of Persia", url: IA + "PrinceOfPersia_479", img: "https://archive.org/services/img/PrinceOfPersia_479", cat: "classics", host: "Broderbund, 1990", emoji: "🗡️", c: ["#eab308","#3b0764"], desc: "The official demo: leaps, traps and sword fights." },
	{ name: "Lemmings", url: IA + "Lemmings_1020", img: "https://archive.org/services/img/Lemmings_1020", cat: "classics", host: "Psygnosis, 1991", emoji: "🐹", c: ["#60a5fa","#14532d"], desc: "The official demo: save the lemmings from themselves." },
	{ name: "Scorched Earth", url: IA + "msdos_SCORCH15_shareware", img: "https://archive.org/services/img/msdos_SCORCH15_shareware", cat: "classics", host: "Wendell Hicken, 1991", emoji: "🎯", c: ["#f97316","#172554"], desc: "\"The mother of all games\": artillery duels with silly weapons." },
	{ name: "One Must Fall 2097", url: IA + "omf20_zip", img: "https://archive.org/services/img/omf20_zip", cat: "classics", host: "Diversions Entertainment, 1994", emoji: "🤖", c: ["#a855f7","#0f172a"], desc: "Giant robot fighting, the shareware release." },
	// Games their makers later gave away in full (freeware), and more shareware episodes.
	{ name: "Tyrian 2000", url: IA + "msdos_Tyrian_2000_1999", img: "https://archive.org/services/img/msdos_Tyrian_2000_1999", cat: "classics", host: "Eclipse Software, 1999 · freeware", emoji: "🛸", c: ["#38bdf8","#1e1b4b"], desc: "The whole vertical space shooter, given away free by its makers. Press 1 to start." },
	{ name: "SkyRoads", url: IA + "SkyRoads", img: "https://archive.org/services/img/SkyRoads", cat: "classics", host: "BlueMoon, 1993 · freeware", emoji: "🛣️", c: ["#e879f9","#1e3a8a"], desc: "Steer a hovercraft along roads in space: jump the gaps, mind the fuel. Free from its makers." },
	{ name: "Liero", url: IA + "msdos_Liero_1999", img: "https://archive.org/services/img/msdos_Liero_1999", cat: "classics", host: "Joosa Riekkinen, 1998 · freeware", emoji: "🪱", c: ["#84cc16","#3f1d0b"], desc: "Two worms, one cave, lots of weapons: real-time worm duels for two on one keyboard." },
	{ name: "Jetpack", url: IA + "msdos_JETPAK14_shareware", img: "https://archive.org/services/img/msdos_JETPAK14_shareware", cat: "classics", host: "Adept Software, 1993", emoji: "🎒", c: ["#f97316","#1c1917"], desc: "Fly through 100 levels grabbing gems before your fuel runs out." },
	{ name: "Raptor: Call of the Shadows", url: IA + "Raptor-sw1", img: "https://archive.org/services/img/Raptor-sw1", cat: "classics", host: "Cygnus Studios, 1994", emoji: "✈️", c: ["#60a5fa","#172554"], desc: "Vertical-scrolling jet shooter: the shareware episode." },
	{ name: "Rise of the Triad", url: IA + "msdos_Rise_of_the_Triad_-_The_Hunt_Begins_Deluxe_Edition_1995", img: "https://archive.org/services/img/msdos_Rise_of_the_Triad_-_The_Hunt_Begins_Deluxe_Edition_1995", cat: "classics", host: "Apogee, 1994", emoji: "🔥", c: ["#dc2626","#1c1917"], desc: "The Hunt Begins: fast first-person action, the shareware episode." },
	{ name: "Blake Stone", url: IA + "Bs-aog-sw1", img: "https://archive.org/services/img/Bs-aog-sw1", cat: "classics", host: "JAM Productions, 1993", emoji: "🕵️", c: ["#22d3ee","#0f172a"], desc: "Aliens of Gold: a secret agent against a mad scientist's mutants. Shareware episode." },
	{ name: "Death Rally", url: IA + "DRALLYSW", img: "https://archive.org/services/img/DRALLYSW", cat: "classics", host: "Remedy, 1996", emoji: "🏁", c: ["#facc15","#450a0a"], desc: "Top-down car combat racing: win, upgrade, repeat. Shareware." },
	{ name: "Epic Pinball", url: IA + "Epic-pinball-sw1", img: "https://archive.org/services/img/Epic-pinball-sw1", cat: "classics", host: "Epic MegaGames, 1993", emoji: "🪩", c: ["#a855f7","#0c0a2e"], desc: "Arcade pinball with a scrolling table: the free Android table." },
	{ name: "Zone 66", url: IA + "zone66-sw", img: "https://archive.org/services/img/zone66-sw", cat: "classics", host: "Renaissance, 1993", emoji: "🛩️", c: ["#94a3b8","#1e293b"], desc: "Top-down jet fighter missions over enemy bases. Shareware." },
	{ name: "Cosmo's Cosmic Adventure", url: IA + "cosmo1-sw", img: "https://archive.org/services/img/cosmo1-sw", cat: "classics", host: "Apogee, 1992", emoji: "👽", c: ["#4ade80","#1e1b4b"], desc: "A little green alien hunts for his parents on a strange planet. The free first episode." },
	{ name: "Bio Menace", url: IA + "biomenace1-sw", img: "https://archive.org/services/img/biomenace1-sw", cat: "classics", host: "Apogee, 1993", emoji: "🧬", c: ["#65a30d","#1a2e05"], desc: "Snake Logan against a city of mutants: run-and-gun platforming. Shareware episode." },
	{ name: "Crystal Caves", url: IA + "Crystal-cave-sw1", img: "https://archive.org/services/img/Crystal-cave-sw1", cat: "classics", host: "Apogee, 1991", emoji: "💎", c: ["#c084fc","#2e1065"], desc: "Collect every crystal in the mines of a distant planet. Shareware episode." },
	{ name: "Monster Bash", url: IA + "monster-bash1-sw", img: "https://archive.org/services/img/monster-bash1-sw", cat: "classics", host: "Apogee, 1993", emoji: "🧛", c: ["#f97316","#1c0a00"], desc: "Rescue your dog from Count Chuck's monsters, armed with a slingshot. Shareware episode." },
	{ name: "Xargon", url: IA + "xargon1-sw", img: "https://archive.org/services/img/xargon1-sw", cat: "classics", host: "Epic MegaGames, 1994", emoji: "🗿", c: ["#f472b6","#1e1b4b"], desc: "Beyond Reality: platform adventure on a strange island. The free first volume." },
	{ name: "Halloween Harry", url: IA + "Halloween-harry-sw1", img: "https://archive.org/services/img/Halloween-harry-sw1", cat: "classics", host: "Interactive Binary Illusions, 1993", emoji: "🎃", c: ["#fb923c","#14532d"], desc: "Jetpack and flamethrower against zombies: the shareware episode." },
	// Free NES games made by fans (homebrew), in the Internet Archive's NES emulator.
	{ name: "Alter Ego", url: IA + "pouet_71667", img: "https://archive.org/services/img/pouet_71667", cat: "classics", host: "NES homebrew · Shiru, 2011", emoji: "🪞", c: ["#60a5fa","#1e1b4b"], desc: "A free NES puzzle platformer: swap places with your mirror twin. Won the DiHALT game contest." },
	{ name: "Lawn Mower", url: IA + "lawn_mower_nes_game_by_shiru", img: "https://archive.org/services/img/lawn_mower_nes_game_by_shiru", cat: "classics", host: "NES homebrew · Shiru, 2011", emoji: "🌱", c: ["#4ade80","#14532d"], desc: "A free NES arcade game: mow every lawn before the fuel runs out." },
	{ name: "Another NES Snake", url: IA + "snake_nes", img: "https://archive.org/services/img/snake_nes", cat: "classics", host: "NES homebrew · HotCoffee, 2021", emoji: "🐍", c: ["#a3e635","#1a2e05"], desc: "Snake, made for a real NES." },
	// Action & arcade
	{ name: "Subway Surfers", url: "https://poki.com/en/g/subway-surfers", cat: "action", emoji: "🏄", c: ["#ff9a3c", "#e2463f"], desc: "Dodge trains and grab coins in the endless runner." },
	{ name: "Temple Run 2", url: "https://poki.com/en/g/temple-run-2", cat: "action", emoji: "🏃", c: ["#e0a43a", "#7a4a1d"], desc: "Run, jump and slide away from the temple guardian." },
	{ name: "Stickman Hook", url: "https://poki.com/en/g/stickman-hook", cat: "action", emoji: "🪝", c: ["#8b5cf6", "#3b82f6"], desc: "Swing from hook to hook to reach the finish." },
	{ name: "Chrome Dino", url: "https://chromedino.com/", cat: "action", emoji: "🦖", c: ["#9ca3af", "#4b5563"], desc: "The no-internet dinosaur. Jump the cacti." },
	{ name: "Cookie Clicker", url: "https://orteil.dashnet.org/cookieclicker/", cat: "action", emoji: "🍪", c: ["#d6a05a", "#7c4a1e"], desc: "Bake cookies. Then bake a lot more cookies." },
	// Racing & sports
	{ name: "Retro Bowl", url: "https://poki.com/en/g/retro-bowl", cat: "sports", emoji: "🏈", c: ["#22c55e", "#15803d"], desc: "Run your own American football team." },
	{ name: "Basketball Stars", url: "https://poki.com/en/g/basketball-stars", cat: "sports", emoji: "🏀", c: ["#fb923c", "#c2410c"], desc: "One-on-one basketball against a friend or the computer." },
	{ name: "Moto X3M", url: "https://poki.com/en/g/moto-x3m", cat: "sports", emoji: "🏍️", c: ["#f43f5e", "#9f1239"], desc: "Stunt bike races over loops and traps." },
	{ name: "Drive Mad", url: "https://poki.com/en/g/drive-mad", cat: "sports", emoji: "🚙", c: ["#38bdf8", "#1d4ed8"], desc: "Get your truck to the finish without flipping." },
	{ name: "Slow Roads", url: "https://slowroads.io/", cat: "sports", emoji: "🛣️", c: ["#fda4af", "#7c3aed"], desc: "A relaxing endless drive through scenery." },
	{ name: "Smash Karts", url: "https://smashkarts.io/", cat: "multiplayer", emoji: "🏎️", c: ["#facc15", "#ea580c"], desc: "Kart battles with rockets and mines, online." },
	// Multiplayer .io
	{ name: "Slither.io", url: "https://slither.io/", cat: "multiplayer", emoji: "🐍", c: ["#4ade80", "#0f766e"], desc: "Grow the longest snake in the arena." },
	{ name: "Diep.io", url: "https://diep.io/", cat: "multiplayer", emoji: "🔺", c: ["#60a5fa", "#4338ca"], desc: "Upgrade your tank and take over the map." },
	{ name: "Paper.io 2", url: "https://paper-io.com/", cat: "multiplayer", emoji: "🟥", c: ["#f87171", "#b91c1c"], desc: "Claim territory without getting cut off." },
	{ name: "Bloxd.io", url: "https://bloxd.io/", cat: "multiplayer", emoji: "⛏️", c: ["#84cc16", "#3f6212"], desc: "Block-building, parkour and minigames online." },
	{ name: "Shell Shockers", url: "https://shellshock.io/", cat: "multiplayer", emoji: "🥚", c: ["#fde68a", "#d97706"], desc: "First-person egg battles." },
	{ name: "Venge.io", url: "https://venge.io/", cat: "multiplayer", emoji: "🎯", c: ["#a78bfa", "#6d28d9"], desc: "Fast online arena matches." },
	{ name: "Zombs Royale", url: "https://zombsroyale.io/", cat: "multiplayer", emoji: "🪂", c: ["#2dd4bf", "#0e7490"], desc: "100-player 2D battle royale." },
	{ name: "Bonk.io", url: "https://bonk.io/", cat: "multiplayer", emoji: "⚽", c: ["#f472b6", "#be185d"], desc: "Physics balls knocking each other off the map." },
	{ name: "Narrow.One", url: "https://narrow.one/", cat: "multiplayer", emoji: "🏹", c: ["#a3e635", "#4d7c0f"], desc: "Capture-the-flag with bows and arrows." },
	{ name: "Territorial.io", url: "https://territorial.io/", cat: "multiplayer", emoji: "🗺️", c: ["#86efac", "#166534"], desc: "Expand your territory and conquer the map." },
	{ name: "Skribbl.io", url: "https://skribbl.io/", cat: "multiplayer", emoji: "🎨", c: ["#f9a8d4", "#7c3aed"], desc: "Draw and guess with other players." },
	// Puzzle & brain
	{ name: "2048", url: "https://play2048.co/", cat: "puzzle", emoji: "🔢", c: ["#fcd34d", "#d97706"], desc: "Slide and merge tiles to reach 2048. The original, by its creator." },
	{ name: "TETR.IO", url: "https://tetr.io/", cat: "puzzle", emoji: "🟪", c: ["#c084fc", "#581c87"], desc: "Competitive online stacking." },
	{ name: "Minesweeper Online", url: "https://minesweeper.online/", cat: "puzzle", emoji: "💣", c: ["#94a3b8", "#334155"], desc: "Classic Minesweeper with rankings." },
	{ name: "Lichess", url: "https://lichess.org/", cat: "puzzle", emoji: "♟️", c: ["#e5e7eb", "#6b7280"], desc: "Free chess against people or the computer." },
	{ name: "Chess vs Computer", url: "https://www.chess.com/play/computer", cat: "puzzle", emoji: "🤖", c: ["#86efac", "#3f6212"], desc: "Chess.com's bots, from beginner to master." },
	{ name: "Solitaire", url: "https://www.solitaired.com/", cat: "puzzle", emoji: "🃏", c: ["#4ade80", "#14532d"], desc: "Klondike solitaire and many other card games." },
	{ name: "Universal Paperclips", url: "https://www.decisionproblem.com/paperclips/index2.html", cat: "puzzle", emoji: "📎", c: ["#e5e7eb", "#475569"], desc: "Make paperclips. Then make all the paperclips." },
	{ name: "Little Alchemy 2", url: "https://littlealchemy2.com/", cat: "puzzle", emoji: "⚗️", c: ["#93c5fd", "#1e3a8a"], desc: "Combine elements to discover new ones." },
	// Just for fun
	{ name: "Quick, Draw!", url: "https://quickdraw.withgoogle.com/", cat: "fun", emoji: "✏️", c: ["#fde047", "#ca8a04"], desc: "Doodle, and see if Google's AI can guess what it is." },
	{ name: "Sandspiel", url: "https://sandspiel.club/", cat: "fun", emoji: "⏳", c: ["#fcd9a8", "#b45309"], desc: "A falling-sand toy: water, fire, plants and more." },
	{ name: "Neal.fun", url: "https://neal.fun/", cat: "fun", emoji: "🎡", c: ["#93c5fd", "#7c3aed"], desc: "Dozens of clever little games and toys." },
	// Game sites
	{ name: "Poki", url: "https://poki.com/", cat: "sites", emoji: "🎮", c: ["#3b82f6", "#1e3a8a"], desc: "Hundreds more free games." },
	{ name: "CrazyGames", url: "https://www.crazygames.com/", cat: "sites", emoji: "🕹️", c: ["#a855f7", "#4c1d95"], desc: "Thousands of browser games." },
];

for (const g of GAMES) if (g.cat === "mine") g.host = "Made by chimi";

const svg = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const CATS = [
	["all", "All games", svg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />')],
	["favorites", "Favorites", svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />')],
	["recent", "Recently played", svg('<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />')],
	["classics", "Classics", svg('<rect x="4" y="3" width="16" height="18" rx="2" /><rect x="7" y="6" width="10" height="7" rx="1" /><path d="M8 17h2M9 16v2M15 16.5h.01M17 17.5h.01" />')],
	["mine", "My games", svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="none" opacity=".25" /><path d="M7 21v-2a5 5 0 0 1 10 0v2M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />')],
	["action", "Action", svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z" />')],
	["sports", "Racing & sports", svg('<circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" />')],
	["multiplayer", "Multiplayer", svg('<circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" />')],
	["puzzle", "Puzzle", svg('<path d="M10 3h4v3a2 2 0 1 0 4 0V3h3v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3v-7h3a2 2 0 1 0 0-4H3V3z" />')],
	["fun", "Just for fun", svg('<circle cx="12" cy="12" r="9" /><path d="M8 14a4.5 4.5 0 0 0 8 0" /><path d="M9 9.5h.01M15 9.5h.01" />')],
	["sites", "Game sites", svg('<circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />')],
];

// ---------- GameDistribution ----------
// GameDistribution publishes its catalogue for other sites to embed: each game has its own page at
// html5.gamedistribution.com/<id>/ holding just that game, so that is all a tab loads. The catalogue
// feed has no search and lists the newest games first; it is read live, 60 games at a time.
const GD_FEED = "https://catalog.api.gamedistribution.com/api/v2.0/rss/All/";
const GD_PAGE = 60;
const GD_CATS = [
	["all", "New games"], ["Casual", "Casual"], ["Puzzle", "Puzzle"], ["Agility", "Agility"], ["Adventure", "Adventure"],
	["Racing & Driving", "Racing & driving"], ["Shooter", "Shooter"], ["Battle", "Battle"], ["Sports", "Sports"],
	["Football", "Football"], ["Strategy", "Strategy"], ["Simulation", "Simulation"], ["Cards", "Cards"],
	["Match-3", "Match-3"], ["Merge", "Merge"], ["Cooking", "Cooking"], [".IO", ".io"],
];
// GameDistribution genres left out everywhere (lists, "New games" and search).
const GD_HIDDEN = new Set(["Dress-up", "Care", "Art", "Educational"]);
// Many such games are filed under another genre (Casual, say), so titles and tags count too.
const GD_HIDDEN_WORDS = /\b(dress[\s-]?ups?|makeovers?|make[\s-]?ups?|fashion|skin[\s-]?care|nail (?:art|salon)|hair (?:salon|style)|beauty|princess salon|baby (?:care|sitter)|babysitter|pet (?:care|salon)|caring|daycare|doctor|dentist|colou?ring|drawing|paint(?:ing)? book|educational|learning|learn to|kids? (?:math|learning)|math(?:s)? (?:quiz|game)|spelling)\b/i;
const gdHidden = (cats, text = "") => cats.some((c) => GD_HIDDEN.has(c)) || GD_HIDDEN_WORDS.test(text);
const GD_ICON = svg('<rect x="3" y="6" width="18" height="12" rx="4" /><path d="M8 10v4M6 12h4" /><circle cx="15.5" cy="11" r=".6" /><circle cx="17.5" cy="13" r=".6" />');
const GD_KNOWN_KEY = "jetstream:games:gd"; // GameDistribution games you favourited or played: url -> card
const gdLists = new Map(); // category -> { games, page, done, loading, error }
let gdKnown = (() => {
	try {
		return JSON.parse(localStorage.getItem(GD_KNOWN_KEY)) || {};
	} catch {
		return {};
	}
})();

function gdGame(item) {
	if (!item || typeof item.Url !== "string" || !/^https:\/\/html5\.gamedistribution\.com\//.test(item.Url)) return null;
	if (gdHidden(Array.isArray(item.Category) ? item.Category : [], `${item.Title || ""} ${Array.isArray(item.Tag) ? item.Tag.join(" ") : ""}`)) return null;
	const assets = Array.isArray(item.Asset) ? item.Asset : [];
	const desc = String(item.Description || "").replace(/\s+/g, " ").trim();
	return {
		name: String(item.Title || "Game"),
		url: item.Url,
		desc: desc.length > 120 ? desc.slice(0, 117).replace(/\s+\S*$/, "") + "…" : desc,
		img: assets.find((a) => a.includes("512x384")) || assets[0] || "",
		cat: "gd",
		gdCats: Array.isArray(item.Category) ? item.Category : [],
		host: "GameDistribution",
		emoji: "🎮",
		c: ["#6d28d9", "#1e1b4b"],
	};
}

async function readFeed(url) {
	// Straight from GameDistribution (it allows this); through the proxy if a network blocks it.
	try {
		const r = await fetch(url);
		if (r.ok) return await r.json();
	} catch {}
	const r = await fetch(await J.proxied(url));
	if (!r.ok) throw new Error("feed " + r.status);
	return r.json();
}

async function loadGd(category) {
	let l = gdLists.get(category);
	if (!l) gdLists.set(category, (l = { games: [], page: 0, done: false, loading: null, error: false }));
	if (l.done) return l;
	if (l.loading) return l.loading;
	l.error = false;
	l.loading = (async () => {
		const q = new URLSearchParams({ format: "json", collection: "all", amount: GD_PAGE, page: l.page + 1 });
		if (category !== "all") q.set("categories", category);
		try {
			const items = await readFeed(`${GD_FEED}?${q}`);
			const have = new Set(l.games.map((g) => g.url));
			for (const g of (Array.isArray(items) ? items : []).map(gdGame)) if (g && !have.has(g.url)) l.games.push(g);
			l.page++;
			if (!Array.isArray(items) || items.length < GD_PAGE) l.done = true;
		} catch {
			l.error = true;
		}
		l.loading = null;
		return l;
	})();
	return l.loading;
}

// ---------- Searching all of GameDistribution ----------
// gd-index.json (made by update-gd-index.mjs) lists every game in the catalogue: id, title,
// categories and tags. It's loaded the first time you search. Games published since it was made
// are read from the newest pages of the feed until they reach a game the index already has.
const GD_IMG = "https://img.gamedistribution.com/";
let gdIndex = null; // Promise<{ entries, made }> while loading
let gdReady = null; // { entries, made } once loaded
let gdFailed = false;
const gdExtra = new Map(); // url -> game, for search results (so favourites and recents know them)
const SEARCH_PAGE = 60;
let searchShown = SEARCH_PAGE;
let searchFor = "";

function indexGame(e, cats) {
	const [id, name, catNos, tags, pic] = e;
	const names = catNos.map((n) => cats[n]).filter(Boolean);
	const tagText = tags ? tags.split(" ").slice(0, 4).join(", ") : "";
	return {
		name,
		url: `https://html5.gamedistribution.com/${id}/`,
		desc: names.join(" · ") + (tagText ? (names.length ? " — " : "") + tagText : ""),
		img: GD_IMG + (pic === 1 ? `${id}-512x384.jpeg` : typeof pic === "string" ? pic : `${id}-512x384.jpg`),
		cat: "gd",
		gdCats: names,
		host: "GameDistribution",
		emoji: "🎮",
		c: ["#6d28d9", "#1e1b4b"],
		hay: `${name.toLowerCase()} ${tags} ${names.join(" ").toLowerCase()}`,
	};
}

function loadIndex() {
	gdIndex ||= (async () => {
		const r = await fetch("./gd-index.json");
		if (!r.ok) throw new Error("index " + r.status);
		const data = await r.json();
		const entries = data.games.map((e) => indexGame(e, data.cats)).filter((g) => !gdHidden(g.gdCats, g.hay));
		// Newer games than the index: up to 5 pages of the newest, stopping at one it already has.
		const known = new Set(entries.map((g) => g.url));
		const fresh = [];
		for (let page = 1; page <= 5; page++) {
			let items;
			try {
				items = await readFeed(`${GD_FEED}?${new URLSearchParams({ format: "json", collection: "all", amount: 100, page })}`);
			} catch {
				break;
			}
			const games = (Array.isArray(items) ? items : []).map(gdGame).filter(Boolean);
			const stop = games.findIndex((g) => known.has(g.url));
			for (const g of stop < 0 ? games : games.slice(0, stop)) {
				g.hay = `${g.name.toLowerCase()} ${g.gdCats.join(" ").toLowerCase()}`;
				fresh.push(g);
			}
			if (stop >= 0 || games.length < 100) break;
		}
		return { entries: [...fresh, ...entries], made: data.made };
	})();
	gdIndex.catch(() => (gdIndex = null)); // let a later search try again
	return gdIndex;
}

// Best matches first: the title itself, titles starting with it, titles with every word, then
// tags and categories. Ties keep the catalogue's order (newest first).
function searchGd(entries, q, category) {
	const words = q.split(/\s+/).filter(Boolean);
	const out = [];
	for (let i = 0; i < entries.length; i++) {
		const g = entries[i];
		if (category && category !== "all" && !g.gdCats.includes(category)) continue;
		if (!words.every((w) => g.hay.includes(w))) continue;
		const t = g.name.toLowerCase();
		let score = 1;
		if (t === q) score = 6;
		else if (t.startsWith(q)) score = 5;
		else if (words.every((w) => t.startsWith(w) || t.includes(" " + w))) score = 4;
		else if (t.includes(q)) score = 3;
		else if (words.every((w) => t.includes(w))) score = 2;
		out.push({ g, score, i });
	}
	out.sort((a, b) => b.score - a.score || a.i - b.i);
	return out.map((x) => x.g);
}

// The GameDistribution part of a search: loading, results with "Show more", or what went wrong.
function gdSearchHtml(q, category) {
	if (!gdReady) {
		if (!gdIndex && !gdFailed) {
			loadIndex().then(
				(v) => {
					gdReady = v;
					if ($("q").value.trim()) render();
				},
				() => {
					gdFailed = true;
					if ($("q").value.trim()) render();
				},
			);
		}
		if (gdFailed) return `<div class="empty">The GameDistribution search couldn't be loaded. <button class="link" data-gd-search-retry>Try again</button></div>`;
		return `<div class="empty">Searching all of GameDistribution…</div>`;
	}
	const results = searchGd(gdReady.entries, q, category);
	for (const g of results.slice(0, searchShown)) gdExtra.set(g.url, g);
	const where = category && category !== "all" ? ` in ${gdLabel(category)}` : "";
	if (!results.length) return `<div class="empty">No GameDistribution games${where} match “${escapeHtml(q)}”.</div>`;
	let html = `<h2 class="group">On GameDistribution${where} · ${results.length.toLocaleString()} found</h2>`;
	html += `<div class="grid">${results.slice(0, searchShown).map(card).join("")}</div>`;
	if (results.length > searchShown) html += `<div class="more"><button data-search-more>Show more</button></div>`;
	return html;
}

// Every game this page can show: the list above, GameDistribution games loaded so far, and
// those you favourited or played before.
function allGames() {
	const seen = new Set(GAMES.map((g) => g.url));
	const out = GAMES.slice();
	const add = (g) => {
		if (g && !seen.has(g.url)) {
			seen.add(g.url);
			out.push(g);
		}
	};
	for (const l of gdLists.values()) l.games.forEach(add);
	gdExtra.forEach(add);
	for (const [url, g] of Object.entries(gdKnown)) add({ ...g, url, cat: "gd", host: "GameDistribution", emoji: "🎮", c: ["#6d28d9", "#1e1b4b"] });
	return out;
}
const gameByUrl = (url) => allGames().find((g) => g.url === url);
function rememberGd(url) {
	const g = gameByUrl(url);
	if (!g || g.cat !== "gd") return;
	gdKnown[url] = { name: g.name, desc: g.desc, img: g.img };
	const keep = new Set([...favorites, ...recent]);
	for (const u of Object.keys(gdKnown)) if (!keep.has(u)) delete gdKnown[u];
	localStorage.setItem(GD_KNOWN_KEY, JSON.stringify(gdKnown));
}

const FAV_KEY = "jetstream:games:favorites";
const RECENT_KEY = "jetstream:games:recent";
const load = (k) => {
	try {
		return JSON.parse(localStorage.getItem(k)) || [];
	} catch {
		return [];
	}
};
let favorites = new Set(load(FAV_KEY));
let recent = load(RECENT_KEY);
let cat = "all";

function inCat(g, id) {
	if (id === "all") return true;
	if (id === "favorites") return favorites.has(g.url);
	if (id === "recent") return recent.includes(g.url);
	return g.cat === id;
}

const PLAY_ICON = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" /></svg>';

// Colours for each category's badge and genre tile.
const CAT_COLORS = { classics: "#facc15", mine: "#38bdf8", action: "#f43f5e", sports: "#22c55e", multiplayer: "#a855f7", puzzle: "#f59e0b", fun: "#ec4899", sites: "#64748b", gd: "#8b5cf6" };
const catLabel = (g) => (g.cat === "gd" ? g.gdCats?.[0] || "GameDistribution" : CATS.find(([id]) => id === g.cat)?.[1] || "");

function card(g) {
	const fav = favorites.has(g.url);
	const label = catLabel(g);
	return `<div class="game${g.cat === "classics" ? " retro" : ""}" role="link" tabindex="0" data-url="${escapeHtml(g.url)}"${g.img ? ` data-img="${escapeHtml(g.img)}"` : ""}${g.noPic ? " data-nopic" : ""} style="--cat:${CAT_COLORS[g.cat] || "var(--accent)"}">
		<div class="art" style="--c1:${g.c[0]};--c2:${g.c[1]}"><span class="emoji">${g.emoji}</span><img alt="" />${label ? `<span class="badge">${escapeHtml(label)}</span>` : ""}<span class="play" aria-hidden="true">${PLAY_ICON}Play</span></div>
		<div class="info">
			<div class="name">${escapeHtml(g.name)}</div>
			<div class="desc">${escapeHtml(g.desc)}</div>
			<div class="tag"><span>${escapeHtml(g.host || new URL(g.url).hostname.replace(/^www\./, ""))}</span></div>
		</div>
		<button class="fav${fav ? " on" : ""}" title="${fav ? "Remove from favorites" : "Add to favorites"}" aria-label="Favorite">${fav ? "★" : "☆"}</button>
	</div>`;
}

function renderNav() {
	const games = allGames();
	$("cats").innerHTML =
		CATS.map(([id, label, icon]) => {
			const n = id === "recent" ? recent.filter((u) => games.some((g) => g.url === u)).length : (id === "all" ? GAMES : games).filter((g) => inCat(g, id)).length;
			return `<a data-cat="${id}" class="${id === cat ? "active" : ""}">${icon}${label}<span class="count">${n}</span></a>`;
		}).join("") +
		`<div class="sep"></div><div class="group-title">GameDistribution</div>` +
		GD_CATS.map(([id, label]) => `<a data-cat="gd:${escapeHtml(id)}" class="${cat === "gd:" + id ? "active" : ""}">${GD_ICON}${escapeHtml(label)}</a>`).join("");
}

const gdLabel = (id) => GD_CATS.find(([k]) => k === id)?.[1] || id;

// One GameDistribution category: its games so far, then "Show more" (or what went wrong).
function renderGd(category, q) {
	const l = gdLists.get(category);
	const match = (g) => !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
	if (!l || (!l.games.length && l.loading)) {
		loadGd(category).then(() => cat === "gd:" + category && render());
		return `<div class="empty">Loading games from GameDistribution…</div>`;
	}
	if (!l.games.length && l.error) return `<div class="empty">GameDistribution's game list couldn't be loaded. <button class="link" data-gd-retry>Try again</button></div>`;
	const list = l.games.filter(match);
	let html = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty">${q ? "None of the games loaded so far match. Load more to search further." : "No games here yet."}</div>`;
	if (l.error) html += `<div class="more"><button data-gd-more>Couldn't load more. Try again</button></div>`;
	else if (!l.done) html += `<div class="more"><button data-gd-more ${l.loading ? "disabled" : ""}>${l.loading ? "Loading…" : "Show more"}</button></div>`;
	return html;
}

function render() {
	renderNav();
	const q = $("q").value.trim().toLowerCase();
	const match = (g) => !q || g.name.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q);
	const gdCat = cat.startsWith("gd:") ? cat.slice(3) : null;
	$("heading").textContent = gdCat ? `GameDistribution · ${gdLabel(gdCat)}` : q ? "Search results" : CATS.find(([id]) => id === cat)[1];
	$("q").placeholder = gdCat ? `Search ${gdLabel(gdCat) === "New games" ? "all GameDistribution games" : gdLabel(gdCat) + " games"}` : "Search all games";
	let html = "";
	if (q !== searchFor) {
		searchFor = q;
		searchShown = SEARCH_PAGE;
	}
	if (gdCat) {
		html = q ? gdSearchHtml(q, gdCat) : renderGd(gdCat, "");
	} else if (q) {
		// Search: Jetstream's own list first, then all of GameDistribution.
		const own = GAMES.filter(match);
		if (own.length) html += `<h2 class="group">In [jetstream]'s list</h2><div class="grid">${own.map(card).join("")}</div>`;
		html += gdSearchHtml(q, null);
	} else if (cat === "all") {
		html += heroHtml();
		// Games played last, newest first.
		const played = recent.map((u) => gameByUrl(u)).filter(Boolean);
		if (played.length) html += shelf("Continue playing", played, "recent", "wide");
		html += genresHtml();
		for (const [id, label] of CATS.slice(3)) html += shelf(label, GAMES.filter((g) => g.cat === id), id, id === "classics" ? "retro" : "");
		// The newest GameDistribution games, with a link to the full list.
		const l = gdLists.get("all");
		if (!l) loadGd("all").then(() => cat === "all" && !$("q").value.trim() && render());
		else if (l.games.length) html += shelf("New on GameDistribution", l.games.slice(0, 16), "gd:all");
	} else {
		const pool = cat === "favorites" || cat === "recent" ? allGames() : GAMES;
		let list = pool.filter((g) => inCat(g, cat));
		if (cat === "recent") list = recent.map((u) => gameByUrl(u)).filter(Boolean);
		const empty = { favorites: "No favorites yet. Hover a game and click the star.", recent: "Games you play show up here." };
		html = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="empty">${empty[cat] || "No games here."}</div>`;
		if (cat === "classics") html = `<section class="retro-zone">${RETRO_BANNER}${html}<p class="retro-note">${RETRO_NOTE}</p></section>`;
	}
	// Category badges only where games from several categories are mixed.
	$("list").classList.toggle("list-plain", !q && !["favorites", "recent"].includes(cat) && !gdCat);
	$("list").innerHTML = html;
	loadHero();
	loadPictures();
}

// ---------- "All games": game of the day and shelves ----------

// The spotlight: five games a day, the same all day, from [jetstream]'s own list. The first is
// the game of the day; the others take turns every few seconds (or when you pick one below).
function spotlight() {
	const pool = GAMES.filter((g) => g.cat !== "sites" && !g.noPic);
	const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
	const n = Math.min(5, pool.length);
	return Array.from({ length: n }, (_, i) => pool[(day * 3 + i * 7) % pool.length]).filter((g, i, a) => a.indexOf(g) === i);
}
let spot = 0;
function heroHtml() {
	const list = spotlight();
	if (spot >= list.length) spot = 0;
	const slide = (g, i) => {
		const fav = favorites.has(g.url);
		return `<article class="slide${i === spot ? " on" : ""}" data-url="${escapeHtml(g.url)}"${g.img ? ` data-img="${escapeHtml(g.img)}"` : ""} style="--c1:${g.c[0]};--c2:${g.c[1]}" aria-hidden="${i !== spot}">
			<img class="hero-art" alt="" />
			<span class="hero-emoji" aria-hidden="true">${g.emoji}</span>
			<div class="hero-body">
				<small>${i === 0 ? "★ game of the day" : "spotlight"} · ${escapeHtml(catLabel(g))}</small>
				<h2>${escapeHtml(g.name)}</h2>
				<p>${escapeHtml(g.desc)}</p>
				<div class="hero-actions">
					<button class="primary" data-play="${escapeHtml(g.url)}">${PLAY_ICON}Play now</button>
					<button data-random><span class="dice">🎲</span> Random game</button>
					<button class="hero-fav${fav ? " on" : ""}" data-fav="${escapeHtml(g.url)}" aria-label="${fav ? "Remove from favorites" : "Add to favorites"}" title="${fav ? "Remove from favorites" : "Add to favorites"}">${fav ? "★" : "☆"}</button>
				</div>
			</div>
		</article>`;
	};
	const thumb = (g, i) =>
		`<button class="thumb${i === spot ? " on" : ""}" data-spot="${i}" data-url="${escapeHtml(g.url)}"${g.img ? ` data-img="${escapeHtml(g.img)}"` : ""} style="--c1:${g.c[0]};--c2:${g.c[1]}" aria-label="Show ${escapeHtml(g.name)}">
			<span class="t-art"><span>${g.emoji}</span><img alt="" /></span>
			<span class="t-name">${escapeHtml(g.name)}</span>
			<span class="t-bar"><i></i></span>
		</button>`;
	return `<section class="hero">
		<div class="slides">${list.map(slide).join("")}</div>
		<div class="thumbs">${list.map(thumb).join("")}</div>
	</section>`;
}
function showSpot(i) {
	const hero = document.querySelector(".hero");
	if (!hero) return;
	const slides = hero.querySelectorAll(".slide");
	spot = (i + slides.length) % slides.length;
	slides.forEach((s, k) => {
		s.classList.toggle("on", k === spot);
		s.setAttribute("aria-hidden", k !== spot);
	});
	hero.querySelectorAll(".thumb").forEach((t, k) => t.classList.toggle("on", k === spot));
}

// Browse by genre: one big tile per category.
function genresHtml() {
	const tiles = CATS.slice(3).map(([id, label, icon]) => {
		const n = GAMES.filter((g) => g.cat === id).length;
		if (!n) return "";
		const pics = GAMES.filter((g) => g.cat === id).slice(0, 3).map((g) => `<span>${g.emoji}</span>`).join("");
		return `<button class="genre" data-cat-go="${id}" style="--cat:${CAT_COLORS[id] || "var(--accent)"}">
			<span class="g-icon">${icon}</span><span class="g-label">${escapeHtml(label)}</span><span class="g-n">${n} games</span><span class="g-pics" aria-hidden="true">${pics}</span>
		</button>`;
	});
	return `<section class="genres"><header><h2>Browse by genre</h2></header><div class="genre-grid">${tiles.join("")}
		<button class="genre gd" data-cat-go="gd:all" style="--cat:${CAT_COLORS.gd}"><span class="g-icon">${GD_ICON}</span><span class="g-label">GameDistribution</span><span class="g-n">thousands more</span><span class="g-pics" aria-hidden="true"><span>🎮</span><span>🕹️</span><span>👾</span></span></button>
	</div></section>`;
}

// The Classics look: an arcade marquee over a scanlined screen.
const RETRO_BANNER = `<div class="retro-banner" aria-hidden="true"><span class="coin">INSERT COIN</span><b>CLASSICS</b><span class="hi">HI-SCORE 999990</span></div>`;
const RETRO_NOTE = "The DOS games are shareware episodes, official demos and games their makers later gave away in full (freeware), which anyone may share, running in the Internet Archive's emulator: click the picture to switch it on. The NES games are free homebrew made by fans. Nintendo's own games (Super Mario and the rest) and Space Invaders aren't free to share; play cartridges you own in chimiNES or on the Emulators page.";

// A row of games that scrolls sideways, with "See all" for the whole category.
function shelf(label, list, catId, style = "") {
	if (!list.length) return "";
	return `<section class="shelf${style ? " " + style : ""}">
		<header>
			<h2>${escapeHtml(label)} <span class="n">${list.length}</span></h2>
			<div class="shelf-tools">
				<button class="link see-all" data-cat-go="${escapeHtml(catId)}">See all</button>
				<button class="arrow" data-scroll="-1" aria-label="Scroll ${escapeHtml(label)} left">‹</button>
				<button class="arrow" data-scroll="1" aria-label="Scroll ${escapeHtml(label)} right">›</button>
			</div>
		</header>
		<div class="row">${list.map(card).join("")}</div>
	</section>`;
}
function loadHero() {
	for (const el of document.querySelectorAll(".hero .slide, .hero .thumb")) {
		const img = el.querySelector("img");
		img.onload = () => el.classList.add("has-art");
		if (el.dataset.img) {
			img.src = el.dataset.img;
			continue;
		}
		pictureFor(el.dataset.url).then((pic) => pic && img.isConnected && (img.src = pic.src));
	}
}

// ---------- Pictures ----------
// Each game's own picture (the one the site shows when it's shared), read through the proxy and
// remembered; if a site has none, its icon. Until it arrives the card shows its emoji.
const pictureSrc = new Map(); // game url -> Promise<{ src, icon } | null>

function pictureFor(url) {
	if (!pictureSrc.has(url)) {
		pictureSrc.set(url, (async () => {
			const img = await J.pageImage(url);
			return img ? { src: await J.proxied(img) } : null;
		})().catch(() => null));
	}
	return pictureSrc.get(url);
}

function showIcon(img, url) {
	img.classList.add("icon");
	J.loadIcon(img, url, () => img.classList.add("shown"));
}

function loadPictures() {
	for (const el of document.querySelectorAll(".game")) {
		const img = el.querySelector(".art img");
		const url = el.dataset.url;
		if (el.hasAttribute("data-nopic")) continue; // its emoji is its picture
		if (el.dataset.img) {
			// GameDistribution gives each game's picture: load it straight from its image server, or
			// through the proxy if a network blocks that.
			img.loading = "lazy";
			img.onload = () => {
				const w = img.naturalWidth, h = img.naturalHeight;
				if (w <= 300 && Math.abs(w - h) < w * 0.15) img.classList.add("icon");
				img.classList.add("shown");
			};
			img.onerror = () => {
				img.onerror = null;
				J.proxied(el.dataset.img).then((src) => img.isConnected && (img.src = src), () => {});
			};
			img.src = el.dataset.img;
			continue;
		}
		pictureFor(url).then((pic) => {
			if (!img.isConnected) return;
			if (!pic) return showIcon(img, url);
			img.onload = () => {
				// Small square pictures are app icons: show them in the middle, not stretched.
				const w = img.naturalWidth, h = img.naturalHeight;
				if (w <= 300 && Math.abs(w - h) < w * 0.15) img.classList.add("icon");
				img.classList.add("shown");
			};
			img.onerror = () => showIcon(img, url);
			img.src = pic.src;
		});
	}
}

function play(url, inNewTab) {
	recent = [url, ...recent.filter((u) => u !== url)].slice(0, 12);
	localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
	rememberGd(url);
	J.open(url, { newTab: inNewTab });
}

function toggleFav(url) {
	if (favorites.has(url)) favorites.delete(url);
	else favorites.add(url);
	localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
	rememberGd(url);
	render();
}

$("cats").addEventListener("click", (e) => {
	const b = e.target.closest("a[data-cat]");
	if (!b) return;
	cat = b.dataset.cat;
	$("q").value = "";
	render();
	scrollTo(0, 0);
});
let searchTimer;
$("q").addEventListener("input", () => {
	clearTimeout(searchTimer);
	searchTimer = setTimeout(render, 120);
});
$("list").addEventListener("click", (e) => {
	const go = e.target.closest("[data-cat-go]");
	if (go) {
		cat = go.dataset.catGo;
		$("q").value = "";
		render();
		return scrollTo(0, 0);
	}
	const th = e.target.closest("[data-spot]");
	if (th) return showSpot(+th.dataset.spot);
	const arrow = e.target.closest("[data-scroll]");
	if (arrow) {
		const row = arrow.closest(".shelf").querySelector(".row");
		return row.scrollBy({ left: Math.sign(+arrow.dataset.scroll) * row.clientWidth * 0.85, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
	}
	const playBtn = e.target.closest("[data-play]");
	if (playBtn) return play(playBtn.dataset.play, e.ctrlKey || e.metaKey || e.shiftKey);
	if (e.target.closest("[data-random]")) return playRandom();
	const favBtn = e.target.closest("[data-fav]");
	if (favBtn) return toggleFav(favBtn.dataset.fav);
	if (e.target.closest("[data-search-more]")) {
		searchShown += SEARCH_PAGE;
		return render();
	}
	if (e.target.closest("[data-gd-search-retry]")) {
		gdFailed = false;
		gdIndex = null;
		return render();
	}
	if (e.target.closest("[data-gd-more], [data-gd-retry]")) {
		const c = cat.slice(3);
		loadGd(c).then(() => cat === "gd:" + c && render());
		return render();
	}
	const g = e.target.closest(".game");
	if (!g) return;
	if (e.target.closest(".fav")) return toggleFav(g.dataset.url);
	play(g.dataset.url, e.ctrlKey || e.metaKey || e.shiftKey);
});
$("list").addEventListener("auxclick", (e) => {
	const g = e.target.closest(".game");
	if (e.button === 1 && g && !e.target.closest(".fav")) {
		e.preventDefault();
		play(g.dataset.url, true);
	}
});
$("list").addEventListener("keydown", (e) => {
	const g = e.target.closest(".game");
	if (g && e.target === g && (e.key === "Enter" || e.key === " ")) {
		e.preventDefault();
		play(g.dataset.url, e.ctrlKey || e.metaKey);
	}
});
$("emulators").addEventListener("click", () => J.open("jetstream://emulators"));
// Random game: the dice roll for a moment first.
function playRandom() {
	const pool = GAMES.filter((g) => g.cat !== "sites");
	const g = pool[Math.floor(Math.random() * pool.length)];
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	document.querySelectorAll(".dice").forEach((d) => d.classList.add("roll"));
	setTimeout(() => {
		document.querySelectorAll(".dice").forEach((d) => d.classList.remove("roll"));
		play(g.url, false);
	}, reduce ? 0 : 520);
}

// The spotlight moves on when its progress bar fills (paused while the pointer is over it).
$("list").addEventListener("animationend", (e) => {
	if (e.target.matches(".thumb.on .t-bar i")) showSpot(spot + 1);
});
// Cards light up where the pointer is.
$("list").addEventListener("pointermove", (e) => {
	const g = e.target.closest(".game, .genre");
	if (!g) return;
	const r = g.getBoundingClientRect();
	g.style.setProperty("--mx", e.clientX - r.left + "px");
	g.style.setProperty("--my", e.clientY - r.top + "px");
});
$("random").addEventListener("click", playRandom);

render();
$("q").focus();
