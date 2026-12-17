"use strict";

const typingParams = new URLSearchParams(window.location.search);
const typingSession = typingParams.get("session");
const typingApiUrl = typingParams.get("api");
const typingCompletionKey = "typing-completion";

function typingPageUrl(path) {
    const url = new URL(path, window.location.href);
    if (typingSession && typingApiUrl) {
        url.searchParams.set("session", typingSession);
        url.searchParams.set("api", typingApiUrl);
    }
    return url;
}

async function sendTypingRequest(action, data = {}) {
    const url = `${typingApiUrl.replace(/\/+$/, "")}/api/typing/${action}`;
    let response;
    let result;
    try {
        response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session: typingSession, ...data }),
        });
        result = await response.json();
    } catch {
        throw new Error("Не удалось связаться с ботом. Попробуй ещё раз.");
    }
    if (!response.ok) {
        throw new Error(result.error || "Бот не смог обработать запрос.");
    }
    return result;
}

for (const link of document.querySelectorAll("[data-typing-link]")) {
    link.href = typingPageUrl(link.href);
}
