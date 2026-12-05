package wisd.restws.translator.client;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonObject;
import jakarta.json.JsonReader;
import wisd.restws.translator.config.AppConfig;
import wisd.restws.translator.exception.TranslationException;

import java.io.IOException;
import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@ApplicationScoped
public class GeminiLlmClient implements LlmClient {

    @Inject
    private AppConfig appConfig;

    private HttpClient httpClient;

    @PostConstruct
    public void init() {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(appConfig.getTimeoutSeconds()))
                .build();
    }

    @Override
    public String generate(String systemPrompt, String userText) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(appConfig.getGeminiEndpointUrl()))
                .timeout(Duration.ofSeconds(appConfig.getTimeoutSeconds()))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", appConfig.getGeminiApiKey())
                .POST(HttpRequest.BodyPublishers.ofString(buildRequestBody(systemPrompt, userText)))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new TranslationException(502, "Gemini API returned HTTP " + response.statusCode() + ".");
            }

            return extractText(response.body());
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            throw new TranslationException(502, "Failed to communicate with Gemini API.", e);
        }
    }

    private String buildRequestBody(String systemPrompt, String userText) {
        return Json.createObjectBuilder()
                .add("system_instruction", wrapText(systemPrompt))
                .add("contents", Json.createArrayBuilder().add(wrapText(userText)))
                .build()
                .toString();
    }

    private JsonObject wrapText(String text) {
        return Json.createObjectBuilder()
                .add("parts", Json.createArrayBuilder()
                        .add(Json.createObjectBuilder().add("text", text)))
                .build();
    }

    private String extractText(String json) {
        try (JsonReader reader = Json.createReader(new StringReader(json))) {
            return reader.readObject()
                    .getJsonArray("candidates").getJsonObject(0)
                    .getJsonObject("content")
                    .getJsonArray("parts").getJsonObject(0)
                    .getString("text");
        } catch (Exception e) {
            throw new TranslationException(502, "Failed to parse Gemini API response.", e);
        }
    }
}