package ro.utcluj.cs.chatservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public class SendMessageRequest {

    @NotNull
    private UUID userId;

    @NotNull
    private UUID sessionId;

    @NotBlank
    private String content;

    // true = message from admin side, false = message from user/client
    private boolean fromAdmin = false;

    // true = user requested human agent, bot should not respond
    private boolean skipBot = false;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public boolean isFromAdmin() { return fromAdmin; }
    public void setFromAdmin(boolean fromAdmin) { this.fromAdmin = fromAdmin; }
    public boolean isSkipBot() { return skipBot; }
    public void setSkipBot(boolean skipBot) { this.skipBot = skipBot; }
}
