package wisd.restws.translator.exception;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import wisd.restws.translator.dto.ErrorResponse;

import java.util.logging.Level;
import java.util.logging.Logger;

@Provider
public class GlobalExceptionMapper implements ExceptionMapper<Throwable> {

    private static final Logger LOGGER = Logger.getLogger(GlobalExceptionMapper.class.getName());

    @Override
    public Response toResponse(Throwable ex) {
        // 1. Our custom business/integration errors (400, 502, 503...)
        if (ex instanceof TranslationException te) {
            Response.Status status = Response.Status.fromStatusCode(te.getStatusCode());
            String reason = (status != null) ? status.getReasonPhrase() : "Error";
            return buildJsonResponse(te.getStatusCode(), reason, te.getMessage());
        }

        // 2. Native JAX-RS errors (404 Not Found, 405 Method Not Allowed, 415 Unsupported Media Type...)
        if (ex instanceof WebApplicationException wae) {
            int code = wae.getResponse().getStatus();
            String reason = wae.getResponse().getStatusInfo().getReasonPhrase();
            String message = (wae.getMessage() != null && !wae.getMessage().isBlank())
                    ? wae.getMessage()
                    : reason;
            return buildJsonResponse(code, reason, message);
        }

        // 3. Unexpected server bugs (NullPointerException, etc.): log full details on server, hide internals from client
        LOGGER.log(Level.SEVERE, "Unhandled exception in REST API", ex);
        return buildJsonResponse(
                Response.Status.INTERNAL_SERVER_ERROR.getStatusCode(),
                Response.Status.INTERNAL_SERVER_ERROR.getReasonPhrase(),
                "An unexpected internal error occurred."
        );
    }

    private Response buildJsonResponse(int status, String error, String message) {
        ErrorResponse body = new ErrorResponse(status, error, message);
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(body)
                .build();
    }
}