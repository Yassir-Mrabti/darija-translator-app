import sys
from getpass import getpass
import requests
from requests.auth import HTTPBasicAuth
import arabic_reshaper
from bidi.algorithm import get_display

sys.stdout.reconfigure(encoding="utf-8")
sys.stdin.reconfigure(encoding="utf-8")

API_BASE = "http://localhost:8080/darija-translator/api/translator"


def fix_arabic(text: str) -> str:
    return get_display(arabic_reshaper.reshape(text))


def login() -> HTTPBasicAuth:
    """Prompt for credentials and verify them against WildFly."""
    while True:
        username = input("Username: ").strip()
        password = getpass("Password: ")

        if not username or not password:
            print("Please enter both username and password.\n")
            continue

        auth = HTTPBasicAuth(username, password)
        try:
            res = requests.get(f"{API_BASE}/health", auth=auth, timeout=10)
        except requests.RequestException:
            print("Error: Could not connect to WildFly server.")
            sys.exit(1)

        if res.status_code == 200:
            print(f"Signed in as '{username}'.\n")
            return auth
        if res.status_code == 401:
            print("Invalid username or password. Try again.\n")
        else:
            print(f"Authentication failed (HTTP {res.status_code}).\n")


def translate(auth: HTTPBasicAuth, text: str) -> None:
    """Send translation request (auto-detect) and print reshaped Darija text."""
    try:
        res = requests.post(
            f"{API_BASE}/translate",
            json={"text": text},
            auth=auth,
            timeout=25,
        )
    except requests.RequestException:
        print("Error: Could not connect to WildFly server.\n")
        return

    if res.status_code == 401:
        print("Error: Unauthorized (check username/password).\n")
    elif res.ok:
        data = res.json()
        print("Darija:", fix_arabic(data.get("translatedText", "")), "\n")
    else:
        try:
            msg = res.json().get("message", res.text)
        except ValueError:
            msg = res.text
        print(f"Error {res.status_code}: {msg}\n")


def main() -> None:
    print("=== Darija Translator (Python CLI) ===\n")
    auth = login()

    print("Type 'exit' to quit.\n")
    while True:
        text = input("Text to translate: ").strip()
        if not text:
            continue
        if text.lower() in {"exit", "quit"}:
            print("Goodbye!")
            break

        translate(auth, text)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nGoodbye!")