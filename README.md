# Moroccan Darija Translator — LLM-Powered RESTful Web Service

A Jakarta EE (JAX-RS) RESTful web service deployed on WildFly that translates text into **Moroccan Arabic Dialect (Darija)** using an LLM API, secured with Jakarta Basic Authentication and consumed by multi-platform clients.

## Repository Structure

- `backend-jaxrs/` — 3-layer Jakarta EE / JAX-RS Maven backend (WildFly)
- `clients/chrome-extension/` — Manifest V3 Chrome Extension (SidePanel + Right-Click menu)
- `clients/python-client/` — Python HTTP REST client
- `clients/php-client/` — PHP cURL REST client
- `clients/react-native-app/` — React Native mobile client
- `docs/uml/` — Technical architecture & UML diagrams (Class, Deployment, Sequence)
- `postman/` — Postman collection for API testing