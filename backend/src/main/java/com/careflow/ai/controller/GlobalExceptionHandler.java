package com.careflow.ai.controller;

import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.OptimisticLockException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Global exception translator returning RFC 7807 {@link ProblemDetail} payloads.
 *
 * <p>Maps domain, validation, authorization, and JPA optimistic-locking errors
 * ({@code 409 Conflict}) to consistent JSON responses enriched with a {@code code},
 * {@code timestamp}, and MDC {@code traceId} correlation identifier while hiding
 * internal stack details on unhandled 500 errors.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDeniedException(
            AccessDeniedException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.FORBIDDEN, "FORBIDDEN",
                "You do not have permission to perform this action.", request);
    }

    @ExceptionHandler(com.careflow.ai.security.PatientAccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handlePatientAccessDeniedException(
            com.careflow.ai.security.PatientAccessDeniedException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.FORBIDDEN, "PATIENT_ACCESS_DENIED", ex.getMessage(), request);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> handleAuthenticationException(
            AuthenticationException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", ex.getMessage(), request);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleEntityNotFoundException(
            EntityNotFoundException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage(), request);
    }

    @ExceptionHandler({OptimisticLockException.class, ObjectOptimisticLockingFailureException.class})
    public ResponseEntity<ProblemDetail> handleOptimisticLockException(
            Exception ex, HttpServletRequest request) {

        log.warn("Optimistic lock conflict: {}", ex.getMessage());
        return buildProblem(HttpStatus.CONFLICT, "CONCURRENT_MODIFICATION_CONFLICT",
                "This record was updated concurrently by another user. Please reload the latest changes.", request);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ProblemDetail> handleIllegalStateException(
            IllegalStateException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.CONFLICT, "INVALID_STATE", ex.getMessage(), request);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> handleIllegalArgumentException(
            IllegalArgumentException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.BAD_REQUEST, "INVALID_ARGUMENT", ex.getMessage(), request);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ProblemDetail> handleMissingParameterException(
            MissingServletRequestParameterException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.BAD_REQUEST, "MISSING_PARAMETER",
                "Required parameter '" + ex.getParameterName() + "' is missing", request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleNotReadableException(
            HttpMessageNotReadableException ex, HttpServletRequest request) {

        return buildProblem(HttpStatus.BAD_REQUEST, "MALFORMED_JSON",
                "Malformed JSON request body.", request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidationException(
            MethodArgumentNotValidException ex, HttpServletRequest request) {

        List<String> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .collect(Collectors.toList());

        ResponseEntity<ProblemDetail> response = buildProblem(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_FAILED",
                "Validation failed for one or more fields",
                request);
        if (response.getBody() != null) {
            response.getBody().setProperty("fieldErrors", fieldErrors);
        }
        return response;
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ProblemDetail> handleRuntimeException(
            RuntimeException ex, HttpServletRequest request) {

        if (ex.getMessage() != null && ex.getMessage().toLowerCase().contains("not found")) {
            return buildProblem(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", ex.getMessage(), request);
        }

        return buildProblem(HttpStatus.BAD_REQUEST, "BAD_REQUEST", ex.getMessage(), request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleException(
            Exception ex, HttpServletRequest request) {

        log.error("Unhandled exception processing request: {}", request != null ? request.getRequestURI() : "unknown", ex);

        return buildProblem(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR",
                "An unexpected server error occurred.", request);
    }

    private ResponseEntity<ProblemDetail> buildProblem(
            HttpStatus status,
            String code,
            String detail,
            HttpServletRequest request) {

        String safeDetail = detail != null ? detail : status.getReasonPhrase();
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, safeDetail);
        problem.setTitle(status.getReasonPhrase());
        problem.setType(URI.create("https://careflow.ai/errors/" + code.toLowerCase()));
        if (request != null && request.getRequestURI() != null) {
            problem.setInstance(URI.create(request.getRequestURI()));
        }
        problem.setProperty("code", code);
        problem.setProperty("message", safeDetail);
        problem.setProperty("timestamp", Instant.now().toString());
        problem.setProperty("traceId", MDC.get("correlationId"));

        return ResponseEntity.status(status).body(problem);
    }
}
