package ro.utcluj.cs.monitoringservice.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.InetAddress;

/**
 * Determines this replica's index (1-based) so it knows which ingest queue to consume.
 *
 * Strategy (in order of priority):
 *  1. REPLICA_ID env var — set explicitly (useful for docker-compose local dev)
 *  2. Hostname-based — Docker Swarm sets hostname to "<service>.<taskSlot>.<taskId>"
 *     e.g. "monitoring-service.2.abc123" → slot = 2
 *  3. Fallback to 1
 */
@Configuration
public class ReplicaConfig {

    private static final Logger log = LoggerFactory.getLogger(ReplicaConfig.class);

    @Value("${REPLICA_ID:0}")
    private int explicitReplicaId;

    @Bean
    public int replicaId() {
        if (explicitReplicaId > 0) {
            log.info("Replica ID from env: {}", explicitReplicaId);
            return explicitReplicaId;
        }
        try {
            String hostname = InetAddress.getLocalHost().getHostName();
            // Docker Swarm task hostname format: <service-name>.<slot>.<task-id>
            String[] parts = hostname.split("\\.");
            if (parts.length >= 2) {
                int slot = Integer.parseInt(parts[parts.length - 2]);
                log.info("Replica ID from hostname '{}': {}", hostname, slot);
                return slot;
            }
        } catch (Exception e) {
            log.warn("Could not determine replica ID from hostname: {}", e.getMessage());
        }
        log.info("Replica ID fallback: 1");
        return 1;
    }
}
