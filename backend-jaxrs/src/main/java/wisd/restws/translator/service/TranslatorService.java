package wisd.restws.translator.service;

import wisd.restws.translator.dto.TranslationRequest;
import wisd.restws.translator.dto.TranslationResponse;

public interface TranslatorService {

    /**
     * Validates the incoming request, builds the Darija translation prompt,
     * invokes the configured LLM client, and returns the structured result.
     *
     * @param request Incoming translation request payload
     * @return Structured translation response
     */
    TranslationResponse translate(TranslationRequest request);
}