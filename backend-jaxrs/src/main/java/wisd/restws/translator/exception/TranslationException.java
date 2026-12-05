package wisd.restws.translator.exception;

public class TranslationException extends RuntimeException {

    private final int statusCode;

    public TranslationException(int statusCode, String message) {
        super(message);
        this.statusCode = statusCode;
    }

    public TranslationException(int statusCode, String message, Throwable cause) {
        super(message, cause);
        this.statusCode = statusCode;
    }

    public int getStatusCode() {
        return statusCode;
    }
}