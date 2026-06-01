/**
 * AVNL — chat.js
 * Compatible con el nuevo HTML minimalista
 */

const historial = [];
let audioActual  = null;
let reconociendo = false;

const chatBox         = document.getElementById("chatBox");
const userInput       = document.getElementById("userInput");
const btnSend         = document.getElementById("btnSend");
const btnMic          = document.getElementById("btnMic");
const btnStopAudio    = document.getElementById("btnStopAudio");
const toggleVoice     = document.getElementById("toggleVoice");
const voiceControls   = document.getElementById("voiceControls");
const typingIndicator = document.getElementById("typingIndicator");

// ── Horario ────────────────────────────────────────────────────────────────────
async function cargarHorario() {
  try {
    const res  = await fetch("/negocio");
    const data = await res.json();
    const lista = document.getElementById("horarioList");
    if (!lista || !data.horario) return;

    const dias = {
      lunes:"Lun", martes:"Mar", miercoles:"Mié",
      jueves:"Jue", viernes:"Vie", sabado:"Sáb", domingo:"Dom"
    };

    Object.entries(data.horario).forEach(([key, val]) => {
      const li = document.createElement("li");
      const cerrado = val.toLowerCase() === "cerrado";
      li.innerHTML = `<strong>${dias[key] || key}</strong>
                      <span class="${cerrado ? 'closed' : ''}">${val}</span>`;
      lista.appendChild(li);
    });
  } catch (e) {
    console.warn("Horario no disponible:", e);
  }
}

// ── Timestamp ─────────────────────────────────────────────────────────────────
function ahora() {
  return new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

// ── Añadir mensaje ─────────────────────────────────────────────────────────────
function añadirMensaje(rol, texto, conBotonVoz = false) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${rol}`;

  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.innerHTML = rol === "bot"
    ? `<i data-lucide="bot"></i>`
    : `<i data-lucide="user"></i>`;

  const content = document.createElement("div");
  content.className = "msg-content";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.innerHTML = texto.replace(/\n/g, "<br>");

  if (conBotonVoz && rol === "bot") {
    const btnVoz = document.createElement("button");
    btnVoz.className = "btn-audio";
    btnVoz.innerHTML = `<i data-lucide="volume-2"></i> Escuchar`;
    btnVoz.addEventListener("click", () => reproducirTexto(texto));
    bubble.appendChild(document.createElement("br"));
    bubble.appendChild(btnVoz);
  }

  const time = document.createElement("span");
  time.className = "msg-time";
  time.textContent = ahora();

  content.appendChild(bubble);
  content.appendChild(time);

  if (rol === "bot") {
    wrapper.appendChild(avatar);
    wrapper.appendChild(content);
  } else {
    wrapper.appendChild(content);
    wrapper.appendChild(avatar);
  }

  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;

  // Re-init lucide para los nuevos iconos
  if (typeof lucide !== "undefined") lucide.createIcons();

  return wrapper;
}

// ── Typing ────────────────────────────────────────────────────────────────────
function mostrarTyping(visible) {
  typingIndicator.style.display = visible ? "flex" : "none";
  if (visible) chatBox.scrollTop = chatBox.scrollHeight;
}

// ── Enviar ────────────────────────────────────────────────────────────────────
async function enviarMensaje() {
  const texto = userInput.value.trim();
  if (!texto) return;

  userInput.value = "";
  btnSend.disabled = true;
  añadirMensaje("user", texto);
  historial.push({ role: "user", content: texto });
  mostrarTyping(true);

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje: texto, historial: historial.slice(-6) })
    });

    const data = await res.json();
    mostrarTyping(false);

    const respuesta = data.respuesta || "Lo siento, no pude procesar tu mensaje.";
    historial.push({ role: "assistant", content: respuesta });
    añadirMensaje("bot", respuesta, true);

    if (toggleVoice.checked) {
      voiceControls.style.display = "flex";
      reproducirTexto(respuesta);
    }

  } catch (err) {
    mostrarTyping(false);
    añadirMensaje("bot", "Error de conexión. Inténtalo de nuevo.");
    console.error(err);
  } finally {
    btnSend.disabled = false;
    userInput.focus();
  }
}

// ── TTS ───────────────────────────────────────────────────────────────────────
async function reproducirTexto(texto) {
  detenerAudio();
  try {
    const res = await fetch("/voz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto })
    });
    const data = await res.json();
    if (data.url_audio) {
      audioActual = new Audio(data.url_audio);
      audioActual.play();
      audioActual.onended = () => { audioActual = null; };
    }
  } catch (err) {
    console.warn("Error TTS:", err);
  }
}

function detenerAudio() {
  if (audioActual) {
    audioActual.pause();
    audioActual.currentTime = 0;
    audioActual = null;
  }
}

// ── STT ───────────────────────────────────────────────────────────────────────
function iniciarReconocimientoVoz() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { alert("Tu navegador no soporta reconocimiento de voz. Usa Chrome o Brave."); return; }

  if (reconociendo) {
    reconociendo = false;
    btnMic.classList.remove("active");
    return;
  }

  const rec = new SR();
  rec.lang = "es-ES";
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onstart  = () => { reconociendo = true;  btnMic.classList.add("active"); };
  rec.onresult = (e) => { userInput.value = e.results[0][0].transcript; enviarMensaje(); };
  rec.onerror  = ()  => { btnMic.classList.remove("active"); reconociendo = false; };
  rec.onend    = ()  => { btnMic.classList.remove("active"); reconociendo = false; };

  rec.start();
}

// ── Placeholder dinámico ──────────────────────────────────────────────────────
const placeholders = [
  "Escribe tu pregunta...",
  "¿Quieres hacer una reserva?",
  "Pregúntame por la carta...",
  "¿A qué hora abrís?",
];
let pIdx = 0;
setInterval(() => {
  if (document.activeElement !== userInput) {
    pIdx = (pIdx + 1) % placeholders.length;
    userInput.placeholder = placeholders[pIdx];
  }
}, 3500);

// ── Events ────────────────────────────────────────────────────────────────────
btnSend.addEventListener("click", enviarMensaje);
btnMic.addEventListener("click", iniciarReconocimientoVoz);
btnStopAudio.addEventListener("click", detenerAudio);
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarMensaje(); }
});

// ── Init ──────────────────────────────────────────────────────────────────────
cargarHorario();
userInput.focus();
