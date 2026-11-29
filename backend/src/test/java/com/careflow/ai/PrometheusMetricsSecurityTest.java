package com.careflow.ai;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureObservability
@ActiveProfiles("dev")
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
                        .with(httpBasic("prometheus", "careflow-metrics-secret")))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("jvm_")));
    }
}
