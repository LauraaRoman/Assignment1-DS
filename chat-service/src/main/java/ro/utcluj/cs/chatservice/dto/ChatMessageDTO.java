package ro.utcluj.cs.chatservice.dto;

import java.time.Instant;
import java.util.UUID;

public class ChatMessageDTO {
    private UUID id;
    private UUID sessionId;
    private UUID userId;
    private String senderType;
    private String content;
    private Instant timestamp;

    public ChatMessageDTO() {}

    public ChatMessageDTO(UUID id, UUID sessionId, UUID userId, String senderType, String content, Instant timestamp) {
        this.id = id;
        this.sessionId = sessionId;
        this.userId = userId;
        this.senderType = senderType;
        this.content = content;
        this.timestamp = timestamp;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getSenderType() { return senderType; }
    public void setSenderType(String senderType) { this.senderType = senderType; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }
}
