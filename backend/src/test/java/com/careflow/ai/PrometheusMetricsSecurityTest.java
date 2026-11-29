package com.careflow.ai;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Verifies Actuator endpoint access boundaries:
 * - /actuator/health/liveness is public for container orchestration probes.
 * - /actuator/prometheus rejects unauthenticated and non-admin requests.
 * - /actuator/prometheus permits configured Prometheus Basic Auth credentials.
 */
@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureObservability
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "careflow.metrics.username=test-prom",
        "careflow.metrics.password=test-prom-pass"
})
class PrometheusMetricsSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthIsPublicWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/actuator/health/liveness").contextPath("/api"))
                .andExpect(status().isOk());
    }

    @Test
    void prometheusRejectsUnauthenticatedRequests() throws Exception {
        mockMvc.perform(get("/api/actuator/prometheus").contextPath("/api"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "DOCTOR")
    void prometheusRejectsNonAdminClinician() throws Exception {
        mockMvc.perform(get("/api/actuator/prometheus").contextPath("/api"))
                .andExpect(status().isForbidden());
    }

    @Test
    void prometheusAllowsConfiguredBasicAuthCredentials() throws Exception {
        mockMvc.perform(get("/api/actuator/prometheus")
                        .contextPath("/api")
                        .with(httpBasic("test-prom", "test-prom-pass")))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("jvm_")));
    }
}
