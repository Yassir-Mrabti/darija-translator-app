package wisd.restws.translator.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import wisd.restws.translator.dto.TranslationRequest;
import wisd.restws.translator.dto.TranslationResponse;
import wisd.restws.translator.service.TranslatorService;

import java.util.Map;

@Path("/translator")
@RequestScoped
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TranslatorResource {

    @Inject
    private TranslatorService translatorService;

    @GET
    @Path("/health")
    public Response health() {
        return Response.ok(Map.of(
                "status", "UP",
                "service", "Darija Translator REST API"
        )).build();
    }

    @POST
    @Path("/translate")
    @RolesAllowed("USER")
    public Response translate(TranslationRequest request) {
        TranslationResponse result = translatorService.translate(request);
        return Response.ok(result).build();
    }
}