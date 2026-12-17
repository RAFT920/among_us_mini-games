"use strict";

const idForm = document.querySelector("#player-id-form");
const playerId = document.querySelector("#player-id");
const sendResult = document.querySelector("#send-result");
const idFeedback = document.querySelector("#id-feedback");
const completionAlert = document.querySelector("#completion-alert");

const idStartLimitMs = 30_000;
const completionAlertMs = 5_000;

function showIdFeedback(text, state = "") {
    idFeedback.textContent = text;
    idFeedback.dataset.state = state;
}

function getTypingCompletion() {
    try {
        const completion = JSON.parse(sessionStorage.getItem(typingCompletionKey));
        if (completion?.session === typingSession) {
            return completion.password;
        }
    } catch {
        return null;
    }
    return null;
}

const completedPassword = getTypingCompletion();
playerId.disabled = false;

const idStartDeadline = performance.now() + idStartLimitMs;
let idStartTimer = window.setTimeout(restartTyping, idStartLimitMs);

function restartTyping() {
    window.clearTimeout(idStartTimer);
    playerId.disabled = true;
    sendResult.disabled = true;
    try {
        if (completedPassword) {
            sessionStorage.removeItem(typingCompletionKey);
        }
    } finally {
        window.location.replace(typingPageUrl("./index.html"));
    }
}

function beginIdEntry() {
    if (idStartTimer === null) {
        return true;
    }
    if (performance.now() >= idStartDeadline) {
        restartTyping();
        return false;
    }
    window.clearTimeout(idStartTimer);
    idStartTimer = null;
    return true;
}

playerId.addEventListener("input", () => {
    playerId.value = playerId.value.replace(/[^0-9]/g, "");
    if (playerId.value && !beginIdEntry()) {
        return;
    }
    sendResult.disabled = !playerId.validity.valid;
    showIdFeedback("");
});

completionAlert.addEventListener("cancel", (event) => event.preventDefault());

idForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (playerId.disabled || !playerId.validity.valid || !beginIdEntry()) {
        return;
    }
    if (!typingSession || !typingApiUrl) {
        showIdFeedback("В этой сессии отправка результата недоступна.", "error");
        return;
    }
    if (!completedPassword) {
        showIdFeedback("Вернись в Typing и введи пароль.", "error");
        return;
    }

    playerId.disabled = true;
    sendResult.disabled = true;
    showIdFeedback("Отправляем результат…");
    try {
        await sendTypingRequest("complete", {
            password: completedPassword,
            player_number: Number(playerId.value),
        });
    } catch (error) {
        showIdFeedback(error.message, "error");
        playerId.disabled = false;
        sendResult.disabled = false;
        return;
    }

    showIdFeedback("");
    completionAlert.showModal();
    window.setTimeout(restartTyping, completionAlertMs);
});
