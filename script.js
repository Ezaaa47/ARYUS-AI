
/* =====================================
   ARYUSS AI - JAVASCRIPT ENGINE
===================================== */

const MODEL = "gemini-3.5-flash-lite";

let apiKey = localStorage.getItem("aryuss_api_key") || "";
let currentMode = "chat";
let history = [];

const modes = {
    chat: "Kamu adalah ARYUSS AI, asisten AI pribadi yang ramah, cerdas, profesional dan membantu pengguna.",

    belajar: "Kamu adalah guru profesional. Jelaskan materi secara sederhana, terstruktur, lengkap dan berikan contoh.",

    ringkas: "Kamu adalah asisten yang bertugas meringkas teks menjadi poin-poin penting tanpa menghilangkan inti pembahasan.",

    terjemahan: "Kamu adalah penerjemah profesional. Terjemahkan teks sesuai bahasa yang diminta pengguna.",

    coding: "Kamu adalah programmer profesional. Bantu membuat, memperbaiki, dan menjelaskan kode program dengan contoh."
};

const modal = document.getElementById("apiModal");
const apiInput = document.getElementById("apiKey");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const input = document.getElementById("userInput");
const form = document.getElementById("chatForm");
const sendBtn = document.getElementById("sendBtn");

/* =====================================
   API SETTINGS
===================================== */

function openSettings() {
    modal.classList.add("show");
    apiInput.value = apiKey;
}

function closeSettings() {
    modal.classList.remove("show");
}

function saveApi() {
    const key = apiInput.value.trim();

    if (!key) {
        alert("Masukkan Gemini API Key terlebih dahulu.");
        return;
    }

    apiKey = key;

    localStorage.setItem("aryuss_api_key", key);

    closeSettings();

    alert("API Key berhasil disimpan!");
}

function removeApi() {
    if (!confirm("Yakin ingin menghapus API Key?")) return;

    localStorage.removeItem("aryuss_api_key");

    apiKey = "";
    apiInput.value = "";

    alert("API Key berhasil dihapus dari browser.");
}

function toggleApiVisibility() {
    apiInput.type =
        apiInput.type === "password" ? "text" : "password";
}

/* =====================================
   SIDEBAR MOBILE
===================================== */

function toggleSidebar() {
    document.getElementById("sidebar")
        .classList.toggle("open");
}

/* =====================================
   CHANGE AI MODE
===================================== */

function changeMode(mode, button) {
    currentMode = mode;

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
    });

    button.classList.add("active");

    const titles = {
        chat: "AI Chat",
        belajar: "AI Belajar",
        ringkas: "AI Ringkas",
        terjemahan: "AI Terjemahan",
        coding: "AI Coding"
    };

    document.getElementById("currentTitle").textContent =
        titles[mode];

    newChat();

    document.getElementById("sidebar").classList.remove("open");
}

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        changeMode(button.dataset.mode, button);
    });
});

/* =====================================
   NEW CHAT
===================================== */

function newChat() {
    history = [];
    messages.innerHTML = "";

    welcome.style.display = "block";

    input.value = "";

    document.getElementById("sidebar")
        .classList.remove("open");
}

/* =====================================
   SUGGESTION
===================================== */

function suggest(text) {
    input.value = text;
    form.requestSubmit();
}

/* =====================================
   DISPLAY MESSAGE
===================================== */

function addMessage(role, content) {

    const wrapper = document.createElement("div");
    wrapper.className = "message";

    const avatar = document.createElement("div");
    avatar.className = "avatar";

    const body = document.createElement("div");
    body.className = "message-body";

    const name = document.createElement("div");
    name.className = "message-name";

    const text = document.createElement("div");
    text.className = "message-text";

    if (role === "user") {
        avatar.classList.add("user-avatar");
        avatar.textContent = "U";
        name.textContent = "Kamu";
    } else {
        avatar.textContent = "A";
        name.textContent = "ARYUSS AI";
    }

    text.textContent = content;

    body.appendChild(name);
    body.appendChild(text);

    wrapper.appendChild(avatar);
    wrapper.appendChild(body);

    messages.appendChild(wrapper);

    scrollToBottom();

    return text;
}

function scrollToBottom() {
    const area = document.getElementById("chatArea");
    area.scrollTop = area.scrollHeight;
}

/* =====================================
   CONNECT TO GEMINI
===================================== */

async function askAI(message) {

    const contents = [
        ...history,
        {
            role: "user",
            parts: [{ text: message }]
        }
    ];

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },

            body: JSON.stringify({

                system_instruction: {
                    parts: [
                        { text: modes[currentMode] }
                    ]
                },

                contents: contents,

                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 2048
                }
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error?.message || "Gagal menghubungi Gemini API."
        );
    }

    const answer = data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!answer) {
        throw new Error(
            "Gemini tidak menghasilkan jawaban. Coba pertanyaan lain."
        );
    }

    return answer;
}

/* =====================================
   SEND MESSAGE
===================================== */

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const message = input.value.trim();

    if (!message) return;

    if (!apiKey) {
        openSettings();
        alert("Silakan masukkan Gemini API Key terlebih dahulu.");
        return;
    }

    welcome.style.display = "none";

    addMessage("user", message);

    const previousHistory = [...history];

    input.value = "";

    sendBtn.disabled = true;
    sendBtn.textContent = "...";

    const answerElement = addMessage(
        "assistant",
        "ARYUSS AI sedang berpikir..."
    );

    try {

        const answer = await askAI(message);

        answerElement.textContent = answer;

        history.push(
            {
                role: "user",
                parts: [{ text: message }]
            },
            {
                role: "model",
                parts: [{ text: answer }]
            }
        );

        // Simpan hanya percakapan terbaru
        if (history.length > 20) {
            history = history.slice(-20);
        }

    } catch (error) {

        history = previousHistory;

        answerElement.textContent =
            "⚠ Terjadi kesalahan:\n\n" + error.message;

    } finally {

        sendBtn.disabled = false;
        sendBtn.textContent = "↑";

        input.focus();

        scrollToBottom();
    }
});

/* =====================================
   ENTER TO SEND
===================================== */

input.addEventListener("keydown", event => {

    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
    }

});

/* =====================================
   AUTO RESIZE TEXTAREA
===================================== */

input.addEventListener("input", () => {
    input.style.height = "auto";

    input.style.height =
        Math.min(input.scrollHeight, 150) + "px";
});

/* =====================================
   INITIALIZATION
===================================== */

window.addEventListener("DOMContentLoaded", () => {

    if (!apiKey) {
        console.log("ARYUSS AI: API Key belum dimasukkan.");
    } else {
        console.log("ARYUSS AI: API Key tersedia di browser.");
    }

});
