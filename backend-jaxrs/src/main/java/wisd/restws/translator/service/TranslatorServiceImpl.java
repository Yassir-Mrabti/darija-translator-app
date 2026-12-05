package wisd.restws.translator.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import wisd.restws.translator.client.LlmClient;
import wisd.restws.translator.dto.TranslationRequest;
import wisd.restws.translator.dto.TranslationResponse;
import wisd.restws.translator.exception.TranslationException;

@ApplicationScoped
public class TranslatorServiceImpl implements TranslatorService {

    private static final int MAX_TEXT_LENGTH = 2000;
    private static final String TARGET_LANGUAGE = "Moroccan Darija";
    private static final String DEFAULT_SOURCE_LANGUAGE = "Auto-detected";

    @Inject
    private LlmClient llmClient;

    @Override
    public TranslationResponse translate(TranslationRequest request) {
        // 1. Validate request & text
        if (request == null || request.getText() == null || request.getText().isBlank()) {
            throw new TranslationException(400, "The 'text' field is required and cannot be blank.");
        }

        String cleanText = request.getText().trim();
        if (cleanText.length() > MAX_TEXT_LENGTH) {
            throw new TranslationException(
                    400,
                    "Text exceeds maximum allowed length of " + MAX_TEXT_LENGTH + " characters."
            );
        }

        // 2. Normalize optional source language
        String sourceLang = (request.getSourceLang() == null || request.getSourceLang().isBlank())
                ? DEFAULT_SOURCE_LANGUAGE
                : request.getSourceLang().trim();

        // 3. Build centralized Darija system prompt
        String systemPrompt = buildDarijaSystemPrompt(sourceLang);

        // 4. Delegate AI generation to Layer 3 (LlmClient)
        String translatedText = llmClient.generate(systemPrompt, cleanText);

        // 5. Defensive check on LLM output
        if (translatedText == null || translatedText.isBlank()) {
            throw new TranslationException(502, "The LLM provider returned an empty translation.");
        }

        // 6. Build and return structured DTO
        return new TranslationResponse(
                cleanText,
                translatedText.trim(),
                sourceLang,
                TARGET_LANGUAGE
        );
    }

    private String buildDarijaSystemPrompt(String sourceLang) {
        return "You are an expert Moroccan Darija translator. "
                + "Translate the user's text from " + sourceLang
                + " into natural, everyday Moroccan Arabic dialect (Darija). "
                + "STRICT RULES: "
                + "1. Write ONLY in Arabic script (الحروف العربية). NEVER use Latin letters, French alphabet, or Arabizi (for example, write \"كيف داير؟\" instead of \"Kif rak?\"). "
                + "2. Return ONLY the translated text with no explanations, no transliteration, no quotes, and no introductory phrases.";
    }
}