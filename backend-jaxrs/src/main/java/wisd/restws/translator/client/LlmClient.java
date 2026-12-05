package wisd.restws.translator.client;

public interface LlmClient {

    /**
     * Sends a system instruction and user input to an LLM provider
     * and returns the generated text response.
     *
     * @param systemPrompt Rules defining the LLM's role (e.g., Moroccan Darija translator)
     * @param userText     The raw text submitted by the client to translate
     * @return The translated text produced by the LLM
     */
    String generate(String systemPrompt, String userText);
}