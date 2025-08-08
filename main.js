// interection code
function sendArrowKey(key) {
    const keyMap = {
        up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38, which: 38 },
        down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, which: 40 },
        left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37, which: 37 },
        right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, which: 39 },
    };

    const props = keyMap[key.toLowerCase()];
    if (!props) {
        console.error('Invalid key. Use "up", "down", "left", or "right".');
        return;
    }

    const keydownEvent = new KeyboardEvent('keydown', {
        key: props.key,
        code: props.code,
        keyCode: props.keyCode,
        which: props.which,
        bubbles: true,
        cancelable: true
    });
    document.dispatchEvent(keydownEvent);

    const keyupEvent = new KeyboardEvent('keyup', {
        key: props.key,
        code: props.code,
        keyCode: props.keyCode,
        which: props.which,
        bubbles: true,
        cancelable: true
    });
    document.dispatchEvent(keyupEvent);
}

//main code

// replace with your real key
// you can request one at -> https://console.groq.com/docs/overview
const GROQ_API_KEY = "gsk_key"; 

const systemPrompt = `You are an AI agent that plays the game 2048. The game grid is a 4x4 board, represented as a nested array of cells. Each cell is either null (empty) or an object with a position (with x and y coordinates) and a value (which is a number, always a power of 2). Here is the game state structure you will receive: { "grid": { "size": 4, "cells": [ [cell00, cell01, cell02, cell03], [cell10, cell11, cell12, cell13], [cell20, cell21, cell22, cell23], [cell30, cell31, cell32, cell33] ] }, "score": number, "over": boolean, "won": boolean, "keepPlaying": boolean } Each cellXY is either null or an object with "position": {"x": X, "y": Y} and "value": N. x corresponds to the row index, and y corresponds to the column index. Your task is to analyze the grid and decide the best move to make next. You must only respond with one of these four exact strings (no quotes, no extra text, no explanation): UP DOWN LEFT RIGHT. Respond with only either of these 4 words and not with other descriptive texts. If you respond with anything else, it will be considered invalid. Use your logic to choose the move that best advances the game by combining tiles or creating space.`;

const MOVE_INTERVAL = 1000;

// Send current game state (JSON string) to AI and get suggestion
async function sendState() {
    const gameStateStr = localStorage.getItem('gameState');

    if (!gameStateStr) {
        console.warn("No gameState found in localStorage");
        return null;
    }

    const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: gameStateStr }
    ];

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                messages,
                temperature: 0.3
            })
        });

        const data = await response.json();

        if (data?.choices?.[0]?.message?.content) {
            return data.choices[0].message.content.trim();
        } else {
            console.error("No response content from AI:", data);
            return null;
        }
    } catch (err) {
        console.error("Error calling AI:", err);
        return null;
    }
}

function receiveState(aiSuggestion) {
    if (!aiSuggestion) {
        console.warn("No AI suggestion to process");
        return;
    }

    // Assuming AI replies with simple direction word, e.g. "left", "up"
    const validMoves = ["up", "down", "left", "right"];
    const move = aiSuggestion.toLowerCase();

    if (validMoves.includes(move)) {
        console.log(move);
        // trigger move:
        sendArrowKey(move);
        // -> sendArrowKey('down');
    } else {
        console.warn("AI suggestion not a valid move:", aiSuggestion);
    }
}

async function main() {
    const suggestion = await sendState();
    receiveState(suggestion);
}

main();

setInterval(() => {
    main();
}, MOVE_INTERVAL);
