package ro.utcluj.cs.chatservice.dto;

import java.time.Instant;
import java.util.UUID;

public class ActiveSessionDTO {
    private UUID sessionId;
    private UUID userId;
    private Instant lastMessageAt;
    private String lastMessage;

    public ActiveSessionDTO(UUID sessionId, UUID userId, Instant lastMessageAt, String lastMessage) {
        this.sessionId = sessionId;
        this.userId = userId;
        this.lastMessageAt = lastMessageAt;
        this.lastMessage = lastMessage;
    }

    public UUID getSessionId() { return sessionId; }
    public UUID getUserId() { return userId; }
    public Instant getLastMessageAt() { return lastMessageAt; }
    public String getLastMessage() { return lastMessage; }
}
