# Security & Privacy Policy

CareFlow AI is engineered following defence-in-depth principles with privacy-scoped access controls and resilient credential management.

---

## 1. Synthetic Data & Demo Environment Notice

> [!IMPORTANT]
> **Synthetic Data Disclaimer**: CareFlow AI is a technical demonstration and clinical intelligence prototype. All patient records, clinician profiles, physiological metrics, and timeline histories are 100% synthetically generated. This system is not a certified healthcare record solution and must not be used to store genuine Protected Health Information (PHI).

---

## 2. Core Security Controls

### 2.1 Privacy-Scoped Access & Multi-Tenancy
- Method-level authorization via `@PreAuthorize` prevents horizontal privilege escalation.
- Patients and caregivers are restricted to assigned clinical workflows (`/my-care`, `/family`).
- Administrative actions (audit logs, hospital onboarding) require `ROLE_ADMIN`.

### 2.2 Token Management & Session Security
- Short-lived JSON Web Tokens (JWT) for stateless request authorization.
- **Refresh Token Storage Tradeoff**: Refresh tokens are currently stored in `localStorage` (`careflow_refresh_token`) alongside a Content Security Policy (CSP) meta tag in `frontend/index.html` to support cross-origin Vercel + reverse-proxy deployments. Because `localStorage` is readable by JavaScript in an XSS scenario, production deployments behind a unified origin should migrate refresh tokens to `HttpOnly; Secure; SameSite=Strict` cookies.
- Server-side rotation and reuse detection on every refresh request (`V8__refresh_token_rotation.sql`).
- `/actuator/health` is the only public Actuator endpoint; `/actuator/prometheus`, `/actuator/metrics`, and other operational endpoints require `ROLE_ADMIN`. `/h2-console/**` is disabled outside the `dev` profile.

### 2.3 AI Safety & Grounding
- Patient identifiers and clinician details are scrubbed prior to dispatching prompts to LLM endpoints.
- AI suggestions feature persistent audit trails in `ai_prompt_history`.
- User interfaces explicitly mark all LLM output with `"AI-generated • Requires clinician review"`.

### 2.4 Rate Limiting & Denial of Service Protection
- Bucket4j token bucket rate limiting on sensitive authentication (`/auth/*`) and AI endpoints.
- Strict Cross-Origin Resource Sharing (CORS) configured from environment variables.
- Standard security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and strict cache control on authenticated resources.

---

## 3. Reporting a Vulnerability

If you discover a potential security vulnerability within this repository, please do not disclose it publicly. Contact the project maintainers directly via repository issue marked `[SECURITY PRIVATE]` or via email.
