"use strict";

const idForm = document.querySelector("#player-id-form");
const playerId = document.querySelector("#player-id");
const sendResult = document.querySelector("#send-result");
const idFeedback = document.querySelector("#id-feedback");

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

playerId.addEventListener("input", () => {
    playerId.value = playerId.value.replace(/[^0-9]/g, "");
    sendResult.disabled = !playerId.validity.valid;
    showIdFeedback("");
});

idForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (playerId.disabled || !playerId.validity.valid) {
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
        const result = await sendTypingRequest("complete", {
            password: completedPassword,
            player_number: Number(playerId.value),
        });
        showIdFeedback(result.message, "success");
    } catch (error) {
        showIdFeedback(error.message, "error");
        playerId.disabled = false;
        sendResult.disabled = false;
    }
});
