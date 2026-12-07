# Darija Translator

A multi-client **Moroccan Darija** translation platform built around a **Jakarta EE** RESTful backend deployed on **WildFly** and powered by the **Google Gemini LLM API**.

The project demonstrates **cross-platform data interoperability** and **loosely coupled enterprise architecture (CDI)** by serving four heterogeneous clients — a **Chrome Extension**, a **React Native (Expo) mobile app**, a **PHP web client**, and a **Python CLI** — all authenticated dynamically via **HTTP Basic Authentication** with zero hardcoded credentials.

---

## Tech Stack

| Layer / Component | Technologies |
| :--- | :--- |
| **Backend API** | Java, Jakarta EE (JAX-RS, CDI `@Inject` / `@ApplicationScoped`), `java.net.http.HttpClient`, Maven |
| **Application Server & Security** | WildFly, HTTP Basic Authentication (`web.xml` + `ApplicationRealm`), CORS Filter |
| **AI / LLM Engine** | Google Gemini API |
| **Chrome Extension** | Manifest V3, Side Panel API, Context Menus, Web Speech API (Speech-to-Text & Text-to-Speech), `chrome.storage.session` |
| **Mobile Client** | React Native, Expo, `@expo/vector-icons`, `expo-clipboard` |
| **Web Client** | PHP 8+, cURL, PHP Sessions, HTML5 / CSS3 / JavaScript |
| **CLI Client** | Python 3, `requests`, `getpass`, `arabic-reshaper`, `python-bidi` |
| **Documentation** | UML (Class, Sequence, Deployment Diagrams) |

---

## Architecture Overview

The backend follows a clean **three-layer architecture** wired through **CDI (Contexts and Dependency Injection)**:

* **`resource`** — `TranslatorResource`: Exposes REST endpoints (`GET /health`, `POST /translate`).
* **`service`** — `TranslatorService` & `TranslatorServiceImpl`: Handles input validation, prompt engineering, and business logic.
* **`client`** — `LlmClient` & `GeminiLlmClient`: Communicates with the Gemini REST API via Java's `HttpClient`.
* **`config`** — `JaxRsApplication`, `AppConfig`, `CorsFilter`: Configures `/api` base path, environment variables, and cross-origin headers.
* **`dto`** — `TranslationRequest`, `TranslationResponse`, `ErrorResponse`: JSON data transfer objects.
* **`exception`** — `TranslationException`, `GlobalExceptionMapper`: Centralized exception handling returning structured JSON errors.

### API Endpoints

Base URL: `http://localhost:8080/darija-translator/api/translator`

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Basic Auth | Verifies server availability and validates user credentials during client login. |
| `POST` | `/translate` | Basic Auth | Translates input text into Moroccan Darija (supports explicit `sourceLang` or auto-detection). |

**Sample Request (`POST /translate`):**
```json
{
  "text": "Good morning, how are you?",
  "sourceLang": "English"
}
```
*(Omit `sourceLang` to use automatic language detection.)*

**Sample Response (`200 OK`):**
```json
{
  "translatedText": "صباح الخير، كيف داير؟",
  "sourceLang": "English",
  "targetLang": "Moroccan Darija"
}
```

---

## Getting Started

### 1. Clone the Repository

```bash
git clone [https://github.com/](https://github.com/)<your-username>/darija-translator-rest.git
cd darija-translator-rest
```

### 2. Configure the Gemini LLM Environment

Obtain an API key from [Google AI Studio](https://aistudio.google.com/) and set it as an environment variable before starting WildFly (never commit your API key to version control):

**Windows (PowerShell):**
```powershell
$env:GEMINI_API_KEY="your_gemini_api_key_here"
```

**Linux / macOS:**
```bash
export GEMINI_API_KEY="your_gemini_api_key_here"
```

*(If your `AppConfig` also reads properties from `src/main/resources/application.properties` or `config.properties`, ensure the Gemini endpoint URL and timeout values are configured there while keeping the API key in the environment variable.)*

### 3. Configure WildFly Basic Authentication

All `/api/*` endpoints are protected by WildFly's `ApplicationRealm` (role: `USER`). Create an application user using WildFly's CLI utility:

**Windows:**
```powershell
<WILDFLY_HOME>\bin\add-user.bat
```

**Linux / macOS:**
```bash
<WILDFLY_HOME>/bin/add-user.sh
```

Follow the prompts:
1. Choose **Application User (`b`)**.
2. Enter a **username** and **password**.
3. When asked for groups/roles, enter **`USER`**.

### 4. Build & Deploy the Backend

Start WildFly (`standalone.bat` / `standalone.sh`), then build and deploy the WAR file:

```bash
mvn clean package
```

Copy the generated `target/darija-translator.war` into `<WILDFLY_HOME>/standalone/deployments/` (or deploy via WildFly Maven Plugin / IDE).

---

## Testing the Clients

All four clients authenticate dynamically by sending your WildFly credentials to `GET /api/translator/health` before allowing translations.

### 1. Chrome Extension (Manifest V3)

1. Open Google Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `clients/chrome-extension`.
4. Open the extension **Side Panel** and sign in with your WildFly credentials (session persists in `chrome.storage.session`).
5. **Features to test:**
   * Type text, select a language pill, and click **Translate**.
   * Highlight text on any webpage → **Right-click → Translate to Darija**.
   * Click **🎙️ Speak** for voice-to-voice translation or **🔊 Read Aloud** for Darija TTS.
   * Click **Copy** or **Logout**.

### 2. React Native Mobile Client (Expo)

```bash
cd clients/react-native-client
npm install
npx expo start
```

* Press **`w`** (or run `npx expo start --web`) to test in the browser / VS Code MobileView, or scan the QR code using **Expo Go** on your phone.
* *(Note: When testing on a physical device over Wi-Fi, update the API base URL in `App.js` from `localhost` to your computer's local IP address.)*
* Sign in, pick a source language pill, translate text, and test one-tap clipboard copy.

### 3. PHP Web Client

Make sure PHP and the `curl` extension are enabled, then start the built-in PHP server:

```bash
cd clients/php-client
php -S localhost:8000
```

1. Open `http://localhost:8000/login.php` in your browser.
2. Test invalid credentials first to verify `401 Unauthorized` handling, then sign in with your WildFly user.
3. Translate text with language pills, copy the Darija result, and test **Logout** (destroys the PHP session).

### 4. Python CLI Client

```bash
cd clients/python-client
pip install -r requirements.txt
python main.py
```

1. Enter your WildFly username and password (input is masked via `getpass`).
2. Type any sentence to translate using automatic language detection; Arabic/Darija characters are reshaped cleanly via `arabic-reshaper` and `python-bidi`.
3. Type `exit` (or press `Ctrl+C`) to quit.

---

## Project Structure

```text
darija-translator-rest/
├── src/main/
│   ├── java/.../
│   │   ├── resource/        # TranslatorResource (JAX-RS endpoints)
│   │   ├── service/         # TranslatorService & TranslatorServiceImpl
│   │   ├── client/          # LlmClient & GeminiLlmClient
│   │   ├── config/          # JaxRsApplication, AppConfig, CorsFilter
│   │   ├── dto/             # TranslationRequest, TranslationResponse, ErrorResponse
│   │   └── exception/       # TranslationException, GlobalExceptionMapper
│   ├── resources/           # Application configuration & beans.xml
│   └── webapp/WEB-INF/      # web.xml (HTTP Basic Auth security constraints)
├── clients/
│   ├── chrome-extension/    # Manifest V3 Side Panel + Voice + Context Menu
│   ├── react-native-client/ # Expo mobile app
│   ├── php-client/          # PHP session-based web app
│   └── python-client/       # Interactive Python CLI + requirements.txt
├── docs/                    # UML diagrams
├── pom.xml
└── README.md
```

---

## Author

**Yassir Mrabti**