package wisd.restws.translator.client;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Alternative;

@Alternative
@ApplicationScoped
public class MockLlmClient implements LlmClient {

    @Override
    public String generate(String systemPrompt, String userText) {
        return "[MOCK DARIJA] " + userText;
    }
}