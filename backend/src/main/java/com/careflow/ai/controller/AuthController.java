package com.careflow.ai.controller;

import com.careflow.ai.dto.AuthDto.*;
import com.careflow.ai.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

/**
 * Authentication endpoints handling login, self-registration, token refresh,
 * session lookup, and logout.
 *
 * <p>Refresh tokens are delivered exclusively via {@code HttpOnly} cookies
 * ({@code careflow_refresh_token} scoped to {@code /api/auth}) and are never
 * serialized into JSON response bodies, preventing JavaScript/XSS access.
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    public static final String REFRESH_COOKIE_NAME = "careflow_refresh_token";

    private final AuthService authService;
    private final long refreshExpirationMs;

    public AuthController(
            AuthService authService,
            @Value("${careflow.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.authService = authService;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        AuthResponse auth = authService.login(request);
        attachRefreshCookie(httpRequest, httpResponse, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        AuthResponse auth = authService.register(request);
        attachRefreshCookie(httpRequest, httpResponse, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieRefreshToken,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        if (cookieRefreshToken == null || cookieRefreshToken.isBlank()) {
            throw new IllegalArgumentException("Refresh token cookie is required");
        }
        AuthResponse auth = authService.refresh(new RefreshRequest(cookieRefreshToken));
        attachRefreshCookie(httpRequest, httpResponse, auth.getRefreshToken());
        return ResponseEntity.ok(auth);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieRefreshToken,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        authService.logout(cookieRefreshToken);
        ResponseCookie cleared = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(httpRequest.isSecure())
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(0)
                .build();
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(authService.getCurrentUser(userDetails.getUsername()));
    }

    private void attachRefreshCookie(HttpServletRequest request, HttpServletResponse response, String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(request.isSecure())
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(Duration.ofMillis(refreshExpirationMs))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
