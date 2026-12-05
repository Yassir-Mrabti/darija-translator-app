package wisd.restws.translator.config;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.container.PreMatching;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;

import java.io.IOException;

@Provider
@PreMatching
@Priority(Priorities.HEADER_DECORATOR)
public class CorsFilter implements ContainerRequestFilter, ContainerResponseFilter {

    private static final String ALLOWED_METHODS = "GET, POST, PUT, DELETE, OPTIONS";
    private static final String ALLOWED_HEADERS = "Origin, Content-Type, Accept, Authorization";
    private static final String MAX_AGE = "3600";

    @Override
    public void filter(ContainerRequestContext requestContext) throws IOException {
        if (isPreflightRequest(requestContext)) {
            requestContext.abortWith(Response.ok().build());
        }
    }

    @Override
    public void filter(ContainerRequestContext requestContext,
                       ContainerResponseContext responseContext) throws IOException {

        String origin = requestContext.getHeaderString("Origin");
        if (origin == null || origin.isBlank()) {
            return;
        }

        responseContext.getHeaders().putSingle("Access-Control-Allow-Origin", origin);
        responseContext.getHeaders().putSingle("Vary", "Origin");
        responseContext.getHeaders().putSingle("Access-Control-Allow-Credentials", "true");

        if (isPreflightRequest(requestContext)) {
            responseContext.getHeaders().putSingle("Access-Control-Allow-Methods", ALLOWED_METHODS);
            responseContext.getHeaders().putSingle("Access-Control-Allow-Headers", ALLOWED_HEADERS);
            responseContext.getHeaders().putSingle("Access-Control-Max-Age", MAX_AGE);
        }
    }

    private boolean isPreflightRequest(ContainerRequestContext request) {
        return "OPTIONS".equalsIgnoreCase(request.getMethod())
                && request.getHeaderString("Origin") != null;
    }
}