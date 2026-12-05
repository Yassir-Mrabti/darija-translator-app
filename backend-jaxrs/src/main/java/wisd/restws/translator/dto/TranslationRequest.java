package wisd.restws.translator.dto;

public class TranslationRequest {
    private String text;
    private String sourceLang;

    public TranslationRequest(){}

    public TranslationRequest(String text, String sourceLang) {
        this.text = text;
        this.sourceLang = sourceLang;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getSourceLang() {
        return sourceLang;
    }

    public void setSourceLang(String sourceLang) {
        this.sourceLang = sourceLang;
    }
}
