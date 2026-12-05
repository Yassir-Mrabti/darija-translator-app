import sys
import requests
from requests.auth import HTTPBasicAuth

sys.stdout.reconfigure(encoding="utf-8")

res = requests.post(
    "http://localhost:8080/darija-translator/api/translator/translate",
    json={"text": "How are you?", "sourceLang": "English"},
    auth=HTTPBasicAuth("wisd", "wisd2026"),
)

print("Status:", res.status_code)
print("Body:", repr(res.text))

if res.ok:
    print("Darija:", res.json()["translatedText"])