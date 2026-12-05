package wisd.restws.translator.config;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import wisd.restws.translator.exception.TranslationException;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

@ApplicationScoped
public class AppConfig {

    private static final String CONFIG_FILE = "config.properties";
    private static final String API_KEY_ENV = "GEMINI_API_KEY";

    private final Properties properties = new Properties();

    @PostConstruct
    public void init() {
        try (InputStream is = Thread.currentThread()
                .getContextClassLoader()
                .getResourceAsStream(CONFIG_FILE)) {
            if (is != null) {
                properties.load(is);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load " + CONFIG_FILE, e);
        }
    }

    public String getGeminiApiKey() {
        String key = System.getenv(API_KEY_ENV);
        if (key == null || key.isBlank()) {
            throw new TranslationException(
                    500,
                    "Server misconfiguration: environment variable '" + API_KEY_ENV + "' is not set."
            );
        }
        return key.trim();
    }

    public String getGeminiEndpointUrl() {
        String baseUrl = properties.getProperty(
                "gemini.api.base-url",
                "https://generativelanguage.googleapis.com/v1beta/models"
        );
        String model = properties.getProperty("gemini.model", "gemini-3.5-flash-lite");
        return baseUrl + "/" + model + ":generateContent";
    }

    public int getTimeoutSeconds() {
        String raw = properties.getProperty("gemini.timeout.seconds", "20");
        return Integer.parseInt(raw.trim());
    }
}