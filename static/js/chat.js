/**
 * AVNL — Frontend JS
 * Gestiona: chat texto, síntesis de voz (gTTS via backend), reconocimiento de voz (Web Speech API)
 */

// ── Estado ─────────────────────────────────────────────────────────────────────
const historial = [];       // [{role, content}, ...]
let audioActual = null;     // Audio reproduciéndose
let reconociendo = false;   // Micrófono activo

// ── Referencias DOM ────────────────────────────────────────────────────────────
const chatBox        = document.getElementById("chatBox");
const userInput      = document.getElementById("userInput");
const btnSend        = document.getElementById("btnSend");
const btnMic         = document.getElementById("btnMic");
const btnStopAudio   = document.getElementById("btnStopAudio");
const toggleVoice    = document.getElementById("toggleVoice");
const voiceControls  = document.getElementById("voiceControls");
const typingIndicator = document.getElementById("typingIndicator");

// ── Cargar horario en panel lateral ───────────────────────────────────────────
async function cargarHorario() {
  try {
    const res  = await fetch("/negocio");
    const data = await res.json();
    const lista = document.getElementById("horarioList");
    if (!lista || !data.horario) return;

    const dias = { lunes:"Lunes", martes:"Martes", miercoles:"Miércoles",
                   jueves:"Jueves", viernes:"Viernes", sabado:"Sábado", domingo:"Domingo" };

    Object.entries(data.horario).forEach(([key, val]) => {
      const li = document.createElement("li");
      const cerrado = val.toLowerCase() === "cerrado";
      li.innerHTML = `<strong>${dias[key]}</strong> <span class="${cerrado ? 'closed' : ''}">${val}</span>`;
      lista.appendChild(li);
    });
  } catch (e) {
    console.warn("No se pudo cargar el horario:", e);
  }
}

// ── Añadir mensaje al chat ─────────────────────────────────────────────────────
function añadirMensaje(rol, texto, conBotonVoz = false) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${rol}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = rol === "bot" ? "🤖" : "👤";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.innerHTML = texto.replace(/\n/g, "<br>");

  if (conBotonVoz && rol === "bot") {
    const btnVoz = document.createElement("button");
    btnVoz.className = "btn-audio";
    btnVoz.innerHTML = "🔊 Escuchar";
    btnVoz.addEventListener("click", () => reproducirTexto(texto));
    bubble.appendChild(document.createElement("br"));
    bubble.appendChild(btnVoz);
  }

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;
  return wrapper;
}

// ── Mostrar/ocultar indicador de escritura ─────────────────────────────────────
function mostrarTyping(visible) {
  typingIndicator.style.display = visible ? "flex" : "none";
  if (visible) chatBox.scrollTop = chatBox.scrollHeight;
}

// ── Enviar mensaje ─────────────────────────────────────────────────────────────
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

    // Reproducir automáticamente si está activado
    if (toggleVoice.checked) {
      voiceControls.style.display = "flex";
      reproducirTexto(respuesta);
    }

  } catch (err) {
    mostrarTyping(false);
    añadirMensaje("bot", "⚠️ Error de conexión. Inténtalo de nuevo.");
    console.error("Error al enviar mensaje:", err);
  } finally {
    btnSend.disabled = false;
    userInput.focus();
  }
}

// ── Reproducir texto (gTTS via backend) ───────────────────────────────────────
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
    console.warn("Error al generar audio:", err);
  }
}

// ── Detener audio ──────────────────────────────────────────────────────────────
function detenerAudio() {
  if (audioActual) {
    audioActual.pause();
    audioActual.currentTime = 0;
    audioActual = null;
  }
}

// ── Reconocimiento de voz (Web Speech API) ─────────────────────────────────────
function iniciarReconocimientoVoz() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Tu navegador no soporta reconocimiento de voz. Prueba con Chrome.");
    return;
  }

  if (reconociendo) {
    reconociendo = false;
    btnMic.classList.remove("active");
    btnMic.title = "Hablar";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "es-ES";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    reconociendo = true;
    btnMic.classList.add("active");
    btnMic.title = "Escuchando... (clic para cancelar)";
  };

  recognition.onresult = (event) => {
    const transcripcion = event.results[0][0].transcript;
    userInput.value = transcripcion;
    enviarMensaje();
  };

  recognition.onerror = (event) => {
    console.error("Error de reconocimiento:", event.error);
    btnMic.classList.remove("active");
    reconociendo = false;
  };

  recognition.onend = () => {
    btnMic.classList.remove("active");
    reconociendo = false;
    btnMic.title = "Hablar";
  };

  recognition.start();
}

// ── Event listeners ───────────────────────────────────────────────────────────
btnSend.addEventListener("click", enviarMensaje);
btnMic.addEventListener("click", iniciarReconocimientoVoz);
btnStopAudio.addEventListener("click", detenerAudio);

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enviarMensaje();
  }
});

// ── Init ──────────────────────────────────────────────────────────────────────
cargarHorario();
userInput.focus();
