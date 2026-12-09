package ro.utcluj.cs.loadbalancer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.UUID;

/**
 * Consistent hashing router: maps a deviceId to a fixed replica index (1..N).
 * The same device always goes to the same replica, which allows per-device
 * state to accumulate correctly without coordination between replicas.
 */
@Component
public class ConsistentHashRouter {

    private final int replicas;

    public ConsistentHashRouter(@Value("${monitoring.replicas}") int replicas) {
        this.replicas = replicas;
    }

    public int getReplicaIndex(UUID deviceId) {
        byte[] hash = md5(deviceId.toString());
        // Take the first 4 bytes as an unsigned int, mod replicas, then shift to 1-based
        long value = ((hash[0] & 0xFFL) << 24)
                   | ((hash[1] & 0xFFL) << 16)
                   | ((hash[2] & 0xFFL) << 8)
                   |  (hash[3] & 0xFFL);
        return (int)(value % replicas) + 1;
    }

    public String getIngestQueue(UUID deviceId) {
        return "ingest.queue." + getReplicaIndex(deviceId);
    }

    private byte[] md5(String input) {
        try {
            return MessageDigest.getInstance("MD5").digest(input.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("MD5 not available", e);
        }
    }
}
