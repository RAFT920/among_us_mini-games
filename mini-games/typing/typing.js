"use strict";

const passwordLength = 20;
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const unbiasedLimit = 256 - (256 % alphabet.length);

const form = document.querySelector("#typing-form");
const display = document.querySelector("#password-display");
const target = document.querySelector("#target-password");
const input = document.querySelector("#password-input");
const characterCount = document.querySelector("#char-count");
const resetButton = document.querySelector("#reset-password");
const submitButton = document.querySelector("#check-password");
const feedback = document.querySelector("#feedback");

let password;

function generatePassword() {
    const randomBytes = new Uint8Array(32);
    let result = "";

    while (result.length < passwordLength) {
        crypto.getRandomValues(randomBytes);
        for (const byte of randomBytes) {
            if (byte < unbiasedLimit) {
                result += alphabet[byte % alphabet.length];
                if (result.length === passwordLength) {
                    return result;
                }
            }
        }
    }
}

function showFeedback(text, state = "") {
    feedback.textContent = text;
    feedback.dataset.state = state;
}

function updateCount() {
    const typedLength = input.value.length;
    characterCount.textContent = `${typedLength} / ${passwordLength}`;
    submitButton.disabled = input.disabled || input.readOnly || typedLength !== passwordLength;
}

async function startGame() {
    password = null;
    target.textContent = "—";
    input.value = "";
    input.disabled = true;
    input.readOnly = false;
    input.removeAttribute("aria-invalid");
    resetButton.disabled = true;
    showFeedback("");
    updateCount();

    try {
        if (typingSession && typingApiUrl) {
            const challenge = await sendTypingRequest("challenge");
            password = challenge.password;
        } else {
            password = generatePassword();
        }
        target.textContent = password;
        input.disabled = false;
    } catch (error) {
        showFeedback(error.message, "error");
    } finally {
        resetButton.disabled = false;
        updateCount();
    }
}

function preventCopyFromDisplay(event) {
    const selection = window.getSelection();
    for (let index = 0; selection && index < selection.rangeCount; index++) {
        if (selection.getRangeAt(index).intersectsNode(display)) {
            event.preventDefault();
            return;
        }
    }
}

function requireManualInput(event) {
    event.preventDefault();
    if (!input.readOnly) {
        showFeedback("Введи пароль вручную.");
    }
}

for (const eventName of ["copy", "cut", "contextmenu", "dragstart"]) {
    display.addEventListener(eventName, (event) => event.preventDefault());
}

document.addEventListener("copy", preventCopyFromDisplay);
document.addEventListener("cut", preventCopyFromDisplay);

input.addEventListener("paste", requireManualInput);
input.addEventListener("drop", requireManualInput);
input.addEventListener("beforeinput", (event) => {
    if (event.inputType === "insertFromPaste" || event.inputType === "insertFromDrop") {
        requireManualInput(event);
    }
});

input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    showFeedback("");
    updateCount();
});

resetButton.addEventListener("click", async () => {
    await startGame();
    input.focus();
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (input.disabled || input.readOnly || input.value.length !== passwordLength) {
        return;
    }

    if (input.value === password) {
        if (typingSession && typingApiUrl) {
            try {
                sessionStorage.setItem(typingCompletionKey, JSON.stringify({
                    session: typingSession,
                    password: input.value,
                }));
            } catch {
                showFeedback("Не удалось сохранить результат. Открой игру снова из бота.", "error");
                return;
            }
        }
        input.readOnly = true;
        updateCount();
        window.location.assign(typingPageUrl("./player-id.html"));
    } else {
        input.setAttribute("aria-invalid", "true");
        showFeedback("Пароль не совпадает. Проверь символы и регистр.", "error");
        input.focus();
    }
});

startGame();
