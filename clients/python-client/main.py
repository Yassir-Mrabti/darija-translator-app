import sys
import requests
from requests.auth import HTTPBasicAuth
import arabic_reshaper
from bidi.algorithm import get_display

sys.stdout.reconfigure(encoding="utf-8")


def fix_arabic(text: str) -> str:
    return get_display(arabic_reshaper.reshape(text))


res = requests.post(
    "http://localhost:8080/darija-translator/api/translator/translate",
    json={"text": "How are you?", "sourceLang": "English"},
    auth=HTTPBasicAuth("wisd", "wisd2026"),
)

print("Status:", res.status_code)

if res.status_code == 401:
    print("Error: Unauthorized (check username/password)")
elif res.ok:
    data = res.json()
    print("Darija:", fix_arabic(data["translatedText"]))
else:
    print("Body:", repr(res.text))