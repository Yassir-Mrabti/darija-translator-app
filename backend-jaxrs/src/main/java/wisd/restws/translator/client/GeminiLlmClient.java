package wisd.restws.translator.client;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonArray;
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
import java.nio.charset.StandardCharsets;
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
        String apiKey = appConfig.getGeminiApiKey();
        String endpoint = appConfig.getGeminiEndpointUrl();
        String payload = buildRequestBody(systemPrompt, userText);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(appConfig.getTimeoutSeconds()))
                .header("Content-Type", "application/json; charset=UTF-8")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
            );

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new TranslationException(
                        502,
                        "Gemini API returned HTTP " + response.statusCode() + "."
                );
            }

            return extractTranslatedText(response.body());

        } catch (TranslationException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new TranslationException(502, "Request to Gemini API was interrupted.", e);
        } catch (IOException e) {
            throw new TranslationException(502, "Failed to communicate with Gemini API.", e);
        }
    }

    private String buildRequestBody(String systemPrompt, String userText) {
        JsonObject body = Json.createObjectBuilder()
                .add("system_instruction", Json.createObjectBuilder()
                        .add("parts", Json.createArrayBuilder()
                                .add(Json.createObjectBuilder().add("text", systemPrompt))))
                .add("contents", Json.createArrayBuilder()
                        .add(Json.createObjectBuilder()
                                .add("parts", Json.createArrayBuilder()
                                        .add(Json.createObjectBuilder().add("text", userText)))))
                .build();
        return body.toString();
    }

    private String extractTranslatedText(String responseBody) {
        try (JsonReader reader = Json.createReader(new StringReader(responseBody))) {
            JsonObject root = reader.readObject();
            JsonArray candidates = root.getJsonArray("candidates");

            if (candidates == null || candidates.isEmpty()) {
                throw new TranslationException(502, "Gemini API returned no candidates.");
            }

            JsonObject content = candidates.getJsonObject(0).getJsonObject("content");
            JsonArray parts = content.getJsonArray("parts");

            if (parts == null || parts.isEmpty()) {
                throw new TranslationException(502, "Gemini API returned empty content parts.");
            }

            return parts.getJsonObject(0).getString("text");
        } catch (TranslationException e) {
            throw e;
        } catch (Exception e) {
            throw new TranslationException(502, "Failed to parse Gemini API response.", e);
        }
    }
}