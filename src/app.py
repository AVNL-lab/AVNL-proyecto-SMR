"""
AVNL - Asistente de Voz para Negocios Locales
Backend principal - Flask + Groq API + gTTS
"""

import json
import os
import uuid

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, send_from_directory
from groq import Groq
from gtts import gTTS

load_dotenv(os.path.join(os.path.dirname(__file__), "../.env"))

app = Flask(__name__, template_folder="../templates", static_folder="../static")

# ── Configuración ──────────────────────────────────────────────────────────────
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
AUDIO_DIR = os.path.join(os.path.dirname(__file__), "../static/audio")
NEGOCIO_PATH = os.path.join(os.path.dirname(__file__), "../data/negocio.json")


# ── Carga del negocio ──────────────────────────────────────────────────────────
def cargar_negocio():
    with open(NEGOCIO_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def construir_system_prompt(negocio: dict) -> str:
    """Construye el prompt de sistema con la info del negocio."""
    return f"""Eres AVNL, el asistente virtual del {negocio["nombre"]}.
Tu función es atender a los clientes de forma amable, breve y útil.

INFORMACIÓN DEL NEGOCIO:
- Nombre: {negocio["nombre"]}
- Descripción: {negocio["descripcion"]}
- Dirección: {negocio["contacto"]["direccion"]}
- Teléfono: {negocio["contacto"]["telefono"]}
- Email: {negocio["contacto"]["email"]}

HORARIO:
{json.dumps(negocio["horario"], ensure_ascii=False, indent=2)}

MENÚ:
- Menú del día: {negocio["menu"]["precio_menu_dia"]} ({negocio["menu"]["incluye"]})
- Horario menú: {negocio["menu"]["horario_menu"]}
- Platos destacados: {", ".join(negocio["menu"]["platos_destacados"])}
- Opciones vegetarianas: {"Sí" if negocio["menu"]["opciones_vegetarianas"] else "No"}

RESERVAS:
- {negocio["reservas"]["como_reservar"]}
- {negocio["reservas"]["antelacion_minima"]}

SERVICIOS: {", ".join(negocio["servicios"])}

INSTRUCCIONES:
- Responde siempre en español.
- Sé conciso: máximo 3 frases por respuesta.
- Si no sabes algo, indica que llamen al {negocio["contacto"]["telefono"]}.
- No inventes información que no esté aquí.
- Tono amable y cercano, como si fueras un empleado del local.
"""


# ── Rutas ──────────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    negocio = cargar_negocio()
    return render_template("index.html", negocio=negocio)


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    if not data or "mensaje" not in data:
        return jsonify({"error": "Falta el campo 'mensaje'"}), 400

    mensaje_usuario = data["mensaje"].strip()
    historial = data.get("historial", [])

    if not mensaje_usuario:
        return jsonify({"error": "Mensaje vacío"}), 400

    try:
        negocio = cargar_negocio()
        messages = [{"role": "system", "content": construir_system_prompt(negocio)}]
        for msg in historial[-6:]:
            messages.append(msg)
        messages.append({"role": "user", "content": mensaje_usuario})

        response = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": "llama-3.1-8b-instant",
                "messages": messages,
                "max_tokens": 300,
                "temperature": 0.7,
            },
            timeout=15,
        )

        response.raise_for_status()
        respuesta = response.json()["choices"][0]["message"]["content"].strip()
        return jsonify({"respuesta": respuesta, "error": None})

    except Exception as e:
        print(f"[ERROR /chat] {e}")
        return jsonify(
            {
                "respuesta": "Lo siento, en este momento no puedo responder. Llámanos al teléfono del local.",
                "error": str(e),
            }
        ), 500


@app.route("/voz", methods=["POST"])
def texto_a_voz():
    """Convierte texto a audio MP3 con gTTS y devuelve la URL del archivo."""
    data = request.get_json()
    if not data or "texto" not in data:
        return jsonify({"error": "Falta el campo 'texto'"}), 400

    texto = data["texto"].strip()
    if not texto:
        return jsonify({"error": "Texto vacío"}), 400

    try:
        nombre_archivo = f"{uuid.uuid4().hex}.mp3"
        ruta_completa = os.path.join(AUDIO_DIR, nombre_archivo)

        tts = gTTS(text=texto, lang="es", slow=False)
        tts.save(ruta_completa)

        url_audio = f"/static/audio/{nombre_archivo}"
        return jsonify({"url_audio": url_audio, "error": None})

    except Exception as e:
        print(f"[ERROR /voz] {e}")
        return jsonify({"url_audio": None, "error": str(e)}), 500


@app.route("/negocio", methods=["GET"])
def get_negocio():
    try:
        negocio = cargar_negocio()
        return jsonify(
            {
                "nombre": negocio["nombre"],
                "descripcion": negocio["descripcion"],
                "horario": negocio["horario"],
                "contacto": negocio["contacto"],
            }
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    os.makedirs(AUDIO_DIR, exist_ok=True)
    print("=" * 60)
    print("  AVNL - Asistente de Voz para Negocios Locales")
    print("  Servidor corriendo en → http://localhost:5000")
    print("=" * 60)
    app.run(debug=True, host="0.0.0.0", port=5000)
