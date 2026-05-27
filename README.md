# AVNL — Asistente de Voz para Negocios Locales

Chatbot de texto y voz para atención al cliente en negocios locales.  
Desarrollado como Proyecto Intermodular — 2º SMR · CPIFp Los Enlaces

---

## Stack tecnológico

| Componente | Tecnología | Coste |
|---|---|---|
| Backend | Python + Flask | Gratis |
| LLM (IA) | Groq API (Llama 3) | Gratis |
| Texto a voz | gTTS (Google TTS) | Gratis |
| Voz a texto | Web Speech API (navegador) | Gratis |
| Frontend | HTML + CSS + JS vanilla | Gratis |

---

## Requisitos previos

- Python 3.10 o superior
- Cuenta gratuita en [console.groq.com](https://console.groq.com) para obtener la API key

---

## Instalación paso a paso

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/AVNL-proyecto-SMR.git
cd AVNL-proyecto-SMR
```

### 2. Crear entorno virtual

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Mac / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Instalar dependencias

```bash
pip install -r requirements.txt
```

### 4. Configurar la API key

```bash
# Copiar el archivo de ejemplo
cp .env.example .env

# Editar .env y pegar tu clave de Groq
# GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxx
```

### 5. Personalizar el negocio

Edita el archivo `data/negocio.json` con los datos reales del negocio:
- Nombre, dirección, teléfono
- Horarios por día
- Carta / menú
- Información sobre reservas

### 6. Arrancar el servidor

```bash
cd src
python app.py
```

Abre el navegador en: **http://localhost:5000**

---

## Estructura del proyecto

```
AVNL/
├── src/
│   └── app.py              # Backend Flask
├── templates/
│   └── index.html          # Interfaz web
├── static/
│   ├── css/style.css       # Estilos
│   ├── js/chat.js          # Lógica frontend
│   └── audio/              # Audios generados (temporal)
├── data/
│   └── negocio.json        # Base de conocimiento del negocio
├── docs/                   # Documentación del proyecto
├── sprints/                # Bitácora de sprints
├── .env.example            # Plantilla de variables de entorno
├── .gitignore
└── requirements.txt
```

---

## Funcionalidades

- 💬 Chat de texto en tiempo real
- 🔊 Respuestas en voz (gTTS)
- 🎤 Entrada por voz (Web Speech API, Chrome)
- 📋 Panel lateral con horario del negocio
- 🧠 IA contextual con historial de conversación
- 📱 Diseño responsive (móvil y escritorio)

---

## Autores

Proyecto Intermodular 2º SMR — CPIFp Los Enlaces
