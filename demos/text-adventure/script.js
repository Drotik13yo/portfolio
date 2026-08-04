"use strict";

/* ==================================================
   HTML ELEMENTS
   ================================================== */

const output = document.getElementById("adventureOutput");
const form = document.getElementById("adventureForm");
const input = document.getElementById("adventureInput");
const resetButton = document.getElementById("adventureReset");
const commandList = document.getElementById("adventureCommandList");

if (!output || !form || !input || !resetButton || !commandList) {
    throw new Error(
        "Text Adventure demo elements were not found in the HTML."
    );
}


/* ==================================================
   GAME CONSTANTS
   ================================================== */

const VALID_COMMANDS = [
    "help",
    "go",
    "quit",
    "look",
    "status",
    "items",
    "inventory",
    "take",
    "drop",
    "use"
];

let game;
let pendingCommand = null;


/* ==================================================
   GAME CREATION
   ================================================== */

function createItem(weight, description) {
    return {
        weight,
        description
    };
}

function createRoom(description) {
    return {
        description,
        exits: {},
        chest: {}
    };
}

function addExit(rooms, roomName, direction, destination) {
    rooms[roomName].exits[direction] = destination;
}

function createGame() {
    const rooms = {
        outside: createRoom(
            "outside the main entrance of the university"
        ),

        theatre: createRoom(
            "in a lecture theatre"
        ),

        pub: createRoom(
            "in the campus pub"
        ),

        lab: createRoom(
            "in a computing lab"
        ),

        office: createRoom(
            "in the computing admin office"
        ),

        basement: createRoom(
            "in dark basement"
        ),

        attic: createRoom(
            "in dark attic"
        ),

        vault: createRoom(
            "in a dark vault"
        ),

        portalRoom: createRoom(
            "in a mysterious room with a portal"
        )
    };

    // Outside
    addExit(rooms, "outside", "east", "theatre");
    addExit(rooms, "outside", "south", "lab");
    addExit(rooms, "outside", "west", "pub");

    // Theatre
    addExit(rooms, "theatre", "west", "outside");

    // Pub
    addExit(rooms, "pub", "east", "outside");

    // Lab
    addExit(rooms, "lab", "north", "outside");
    addExit(rooms, "lab", "east", "office");
    addExit(rooms, "lab", "down", "basement");

    // Office
    addExit(rooms, "office", "west", "lab");
    addExit(rooms, "office", "up", "attic");

    // Basement
    addExit(rooms, "basement", "up", "lab");
    addExit(rooms, "basement", "west", "vault");

    // Attic
    addExit(rooms, "attic", "down", "office");

    // Vault
    addExit(rooms, "vault", "east", "basement");
    addExit(rooms, "vault", "north", "portalRoom");

    // Portal room
    addExit(rooms, "portalRoom", "south", "vault");

    // Original items
    rooms.lab.chest.posion = createItem(
        1,
        "amazing posion"
    );

    rooms.basement.chest.key = createItem(
        1,
        "gold key"
    );

    rooms.attic.chest.bag = createItem(
        1,
        "old bag"
    );

    rooms.theatre.chest.jerky = createItem(
        1,
        "jerky"
    );

    return {
        currentRoom: "outside",
        health: 100,
        hungerBlock: 0,
        maxWeight: 2,
        inventory: {},
        rooms,
        finished: false,
        waitingForRiddle: false
    };
}


/* ==================================================
   TERMINAL OUTPUT
   ================================================== */

function printLine(text = "", type = "") {
    const line = document.createElement("div");

    line.className = "adventure-terminal__line";

    if (type) {
        line.classList.add(
            `adventure-terminal__line--${type}`
        );
    }

    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
}

function printMultiline(text, type = "") {
    String(text)
        .split("\n")
        .forEach((line) => {
            printLine(line, type);
        });
}


/* ==================================================
   ROOM HELPERS
   ================================================== */

function getCurrentRoom() {
    return game.rooms[game.currentRoom];
}

function getShortDescription(room = getCurrentRoom()) {
    return room.description;
}

function getExitString(room = getCurrentRoom()) {
    const exits = Object.keys(room.exits).join(", ");

    return `Exits: ${exits}`;
}

function getLongDescription(room = getCurrentRoom()) {
    return (
        `You are ${room.description}.\n` +
        getExitString(room)
    );
}

function getItems(container) {
    return Object.values(container);
}

function showRoomItems() {
    const roomItems = getItems(getCurrentRoom().chest);

    roomItems.forEach((item) => {
        printLine(`You see: ${item.description}`);
    });
}


/* ==================================================
   INVENTORY HELPERS
   ================================================== */

function totalWeight() {
    return Object.values(game.inventory).reduce(
        (total, item) => total + item.weight,
        0
    );
}

function freeWeight() {
    return game.maxWeight - totalWeight();
}

function putInInventory(itemName, item) {
    if (item.weight > freeWeight()) {
        printLine(
            "Your inventory is full, get a bag or drop the item."
        );

        return false;
    }

    game.inventory[itemName] = item;

    return true;
}


/* ==================================================
   ORIGINAL GAME TEXT
   ================================================== */

function printWelcome() {
    printLine("");
    printLine("Welcome to Zuul!");
    printLine(
        "Zuul is a new, incredibly boring adventure game."
    );
    printLine("Type 'help' if you need help.");
    printLine("");
    printMultiline(getLongDescription());
}

function printHelp() {
    printLine("You are lost. You are alone.");
    printLine("You wander around at the university.");
    printLine("");
    printLine("Your command words are:");
    printLine(VALID_COMMANDS.join(", "));
}

function look() {
    printMultiline(getLongDescription());
    showRoomItems();
}

function showItems() {
    const items = getItems(getCurrentRoom().chest);

    if (items.length === 0) {
        printLine(
            "Unfortunatly, this room is empty"
        );

        return;
    }

    items.forEach((item) => {
        printLine(
            `There is a${item.description} (${item.weight}kg)`
        );
    });
}

function showInventory() {
    const items = getItems(game.inventory);

    if (items.length === 0) {
        printLine("Your inventory is empty.");
        return;
    }

    items.forEach((item) => {
        printLine(
            `  - ${item.description} (${item.weight}kg)`
        );
    });
}


/* ==================================================
   PLAYER HEALTH
   ================================================== */

function damage(amount) {
    if (game.hungerBlock > 0) {
        game.hungerBlock -= 1;

        printLine(
            "Jerky protects you from hunger!"
        );

        return;
    }

    game.health -= amount;
}

function heal(amount) {
    game.health += amount;

    if (game.health > 100) {
        game.health = 100;

        printLine(
            "You are already at full health!"
        );
    }
}

function isAlive() {
    return game.health > 0;
}


/* ==================================================
   TAKE AND DROP
   ================================================== */

function takeFromChest(itemName) {
    const room = getCurrentRoom();
    const item = room.chest[itemName];

    if (!item) {
        printLine(
            `There is no ${itemName} in this room.`
        );

        return false;
    }

    delete room.chest[itemName];

    /*
     * В C# предмет хранится под именем "bag",
     * но проверка выполнена для "old bag".
     * Этот вариант поддерживает обе формы,
     * чтобы функция сумки работала в демо.
     */
    if (
        itemName === "bag" ||
        itemName === "old bag"
    ) {
        game.maxWeight = 12;

        printLine(
            "You found a bag! Now you can carry more items."
        );

        return true;
    }

    const success = putInInventory(itemName, item);

    if (!success) {
        room.chest[itemName] = item;
        return false;
    }

    printLine(`You picked up: ${itemName}`);

    return true;
}

function dropToChest(itemName) {
    const item = game.inventory[itemName];

    if (!item) {
        printLine(
            `There is no ${itemName} in your inventory.`
        );

        return false;
    }

    delete game.inventory[itemName];

    getCurrentRoom().chest[itemName] = item;

    printLine(`You dropped ${itemName}`);

    return true;
}


/* ==================================================
   USE ITEMS
   ================================================== */

function useItem(itemName) {
    const item = game.inventory[itemName];

    if (!item) {
        printLine(
            `You don't have ${itemName} .`
        );

        return false;
    }

    // Original C# removes the item before applying its effect.
    delete game.inventory[itemName];

    if (itemName === "posion") {
        heal(30);

        printLine(
            `You used amazing posion. +50 health! Current health: ${game.health}`
        );

        return false;
    }

    if (itemName === "key") {
        if (
            getShortDescription() ===
            "in a dark vault"
        ) {
            getCurrentRoom().chest.amulet =
                createItem(
                    1,
                    "glowing amulet"
                );

            printLine(
                "You unlocked the chest! A glowing amulet appears."
            );

            return false;
        }

        printLine(
            "There is nothing to unlock here."
        );

        return false;
    }

    if (itemName === "amulet") {
        if (
            getShortDescription() ===
            "in a mysterious room with a portal"
        ) {
            printLine(
                "You activate the amulet at the portal... You win!",
                "success"
            );

            return true;
        }

        printLine(
            "You need to find the portal to use this."
        );

        return false;
    }

    if (itemName === "jerky") {
        game.hungerBlock = 3;

        printLine(
            "You eat the jerky. Hunger blocked for 3 moves!"
        );

        return false;
    }

    printLine(
        `You used the ${itemName}. Nothing happened.`
    );

    return false;
}


/* ==================================================
   VAULT RIDDLE
   ================================================== */

function enterVaultRiddle() {
    printLine("A voice whispers...");
    printLine(
        "I have no legs but I walk. No mouth but I speak. No wings but I fly. What am I?"
    );

    game.waitingForRiddle = true;
    pendingCommand = null;

    input.placeholder = "Type your answer...";

    renderCommandButtons();
}

function processRiddleAnswer(answer) {
    game.waitingForRiddle = false;
    input.placeholder = "Type a command...";

    if (answer.toLowerCase() === "time") {
        printLine(
            "Correct... Time is a traveler. Cherish it, for not much remains..."
        );
    } else {
        printLine(
            "Wrong! The vault punishes the unworthy! -80 health!"
        );

        damage(80);
    }

    if (!isAlive()) {
        printLine("You are dead!", "danger");
        finishGame();
        return;
    }

    renderCommandButtons();
}


/* ==================================================
   MOVEMENT
   ================================================== */

function goRoom(direction) {
    const currentRoom = getCurrentRoom();
    const nextRoomName = currentRoom.exits[direction];

    if (!nextRoomName) {
        printLine(
            `There is no door to ${direction}!`
        );

        return false;
    }

    game.currentRoom = nextRoomName;

    printMultiline(getLongDescription());
    showRoomItems();

    const isProtected = game.hungerBlock > 0;

    damage(10);

    if (!isProtected) {
        printLine(
            "You are hungry!!! -10 health!!!"
        );
    }

    if (
        getShortDescription() ===
        "in a dark vault"
    ) {
        enterVaultRiddle();
    }

    if (!isAlive()) {
        printLine("You are dead!", "danger");

        return true;
    }

    return false;
}


/* ==================================================
   COMMAND PARSER
   ================================================== */

function parseCommand(rawInput) {
    const words = rawInput.split(" ");

    const firstWord =
        words.length > 0 ? words[0] : null;

    const secondWord =
        words.length > 1 ? words[1] : null;

    const thirdWord =
        words.length > 2 ? words[2] : null;

    if (!VALID_COMMANDS.includes(firstWord)) {
        return {
            commandWord: null,
            secondWord: null,
            thirdWord: null
        };
    }

    return {
        commandWord: firstWord,
        secondWord,
        thirdWord
    };
}


/* ==================================================
   COMMAND PROCESSING
   ================================================== */

function processCommand(rawInput) {
    if (game.finished) {
        return;
    }

    const value = rawInput.toLowerCase().trim();

    if (!value) {
        return;
    }

    printLine(`> ${value}`, "command");

    if (game.waitingForRiddle) {
        processRiddleAnswer(value);
        return;
    }

    const command = parseCommand(value);

    if (!command.commandWord) {
        printLine(
            "I don't know what you mean..."
        );

        renderCommandButtons();
        return;
    }

    let wantToQuit = false;

    switch (command.commandWord) {
        case "help":
            printHelp();
            break;

        case "go":
            if (!command.secondWord) {
                printLine("Go where?");
            } else {
                wantToQuit = goRoom(
                    command.secondWord
                );
            }
            break;

        case "quit":
            wantToQuit = true;
            break;

        case "look":
            look();
            break;

        case "status":
            printLine(String(game.health));
            break;

        case "items":
            showItems();
            break;

        case "inventory":
            showInventory();
            break;

        case "take":
            if (!command.secondWord) {
                printLine("Take what?");
            } else {
                takeFromChest(
                    command.secondWord
                );
            }
            break;

        case "drop":
            if (!command.secondWord) {
                printLine("Drop what?");
            } else {
                dropToChest(
                    command.secondWord
                );
            }
            break;

        case "use":
            if (!command.secondWord) {
                printLine("Use what?");
            } else {
                wantToQuit = useItem(
                    command.secondWord
                );
            }
            break;

        default:
            printLine(
                "I don't know what you mean..."
            );
    }

    if (wantToQuit) {
        finishGame();
        return;
    }

    renderCommandButtons();
}


/* ==================================================
   DYNAMIC COMMAND BUTTONS
   ================================================== */

function createCommandButton(
    label,
    command,
    className = ""
) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.dataset.command = command;

    if (className) {
        button.classList.add(className);
    }

    button.addEventListener("click", () => {
        handleCommandButton(command);
    });

    return button;
}

function getAvailableCommands() {
    if (
        game.finished ||
        game.waitingForRiddle
    ) {
        return [];
    }

    const commands = [
        "help",
        "look",
        "status",
        "items",
        "inventory",
        "go",
        "quit"
    ];

    const roomItemNames =
        Object.keys(getCurrentRoom().chest);

    const inventoryItemNames =
        Object.keys(game.inventory);

    if (roomItemNames.length > 0) {
        commands.push("take");
    }

    if (inventoryItemNames.length > 0) {
        commands.push("drop");
        commands.push("use");
    }

    return commands;
}

function renderCommandButtons() {
    commandList.innerHTML = "";

    if (game.finished) {
        const message = document.createElement("span");

        message.className =
            "adventure-demo__command-message";

        message.textContent = "Game finished";

        commandList.appendChild(message);
        return;
    }

    if (game.waitingForRiddle) {
        const message = document.createElement("span");

        message.className =
            "adventure-demo__command-message";

        message.textContent =
            "Type your answer in the terminal";

        commandList.appendChild(message);
        return;
    }

    if (pendingCommand === "go") {
        renderDirectionButtons();
        return;
    }

    if (pendingCommand === "take") {
        renderItemButtons(
            "take",
            Object.keys(getCurrentRoom().chest)
        );

        return;
    }

    if (
        pendingCommand === "drop" ||
        pendingCommand === "use"
    ) {
        renderItemButtons(
            pendingCommand,
            Object.keys(game.inventory)
        );

        return;
    }

    const availableCommands =
        getAvailableCommands();

    availableCommands.forEach((command) => {
        commandList.appendChild(
            createCommandButton(
                command,
                command
            )
        );
    });
}

function renderBackButton() {
    commandList.appendChild(
        createCommandButton(
            "← back",
            "back",
            "adventure-demo__command-back"
        )
    );
}

function renderDirectionButtons() {
    renderBackButton();

    const directions =
        Object.keys(getCurrentRoom().exits);

    directions.forEach((direction) => {
        commandList.appendChild(
            createCommandButton(
                direction,
                `go ${direction}`
            )
        );
    });
}

function renderItemButtons(action, itemNames) {
    renderBackButton();

    itemNames.forEach((itemName) => {
        commandList.appendChild(
            createCommandButton(
                itemName,
                `${action} ${itemName}`
            )
        );
    });
}

function handleCommandButton(command) {
    if (game.finished) {
        return;
    }

    if (command === "back") {
        pendingCommand = null;
        renderCommandButtons();
        input.focus();

        return;
    }

    const expandableCommands = [
        "go",
        "take",
        "drop",
        "use"
    ];

    if (expandableCommands.includes(command)) {
        pendingCommand = command;

        /*
         * Показываем оригинальный вопрос:
         * Go where?
         * Take what?
         * Drop what?
         * Use what?
         */
        processCommand(command);

        pendingCommand = command;
        renderCommandButtons();
        input.focus();

        return;
    }

    pendingCommand = null;

    processCommand(command);

    input.focus();
}


/* ==================================================
   GAME END AND RESTART
   ================================================== */

function finishGame() {
    game.finished = true;
    pendingCommand = null;

    input.disabled = true;

    printLine("Thank you for playing.");
    printLine("Press [Enter] to continue.");

    renderCommandButtons();
}

function restartGame() {
    game = createGame();
    pendingCommand = null;

    output.innerHTML = "";

    input.disabled = false;
    input.value = "";
    input.placeholder = "Type a command...";

    printWelcome();
    renderCommandButtons();

    input.focus({ preventScroll: true });
}


/* ==================================================
   EVENT LISTENERS
   ================================================== */

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const value = input.value;

    input.value = "";
    pendingCommand = null;

    processCommand(value);

    input.focus();
});

resetButton.addEventListener(
    "click",
    restartGame
);


/* ==================================================
   START GAME
   ================================================== */

restartGame();