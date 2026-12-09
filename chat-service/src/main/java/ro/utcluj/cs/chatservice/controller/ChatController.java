package ro.utcluj.cs.chatservice.controller;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.web.bind.annotation.*;
import ro.utcluj.cs.chatservice.dto.ActiveSessionDTO;
import ro.utcluj.cs.chatservice.dto.ChatMessageDTO;
import ro.utcluj.cs.chatservice.dto.SendMessageRequest;
import ro.utcluj.cs.chatservice.service.ChatService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    // REST endpoint: user sends a message
    @PostMapping("/send")
    public ResponseEntity<ChatMessageDTO> sendMessage(@Valid @RequestBody SendMessageRequest request) {
        return ResponseEntity.ok(chatService.handleUserMessage(request));
    }

    // REST endpoint: admin replies to a session
    @PostMapping("/admin/reply")
    public ResponseEntity<ChatMessageDTO> adminReply(@Valid @RequestBody SendMessageRequest request) {
        return ResponseEntity.ok(chatService.handleAdminReply(request));
    }

    // REST endpoint: get chat history for a session
    @GetMapping("/history/{sessionId}")
    public ResponseEntity<List<ChatMessageDTO>> getHistory(@PathVariable UUID sessionId) {
        return ResponseEntity.ok(chatService.getHistory(sessionId));
    }

    // REST endpoint: admin gets all active chat sessions
    @GetMapping("/admin/sessions")
    public ResponseEntity<List<ActiveSessionDTO>> getActiveSessions() {
        return ResponseEntity.ok(chatService.getActiveSessions());
    }

    // WebSocket endpoint: user sends message via STOMP
    @MessageMapping("/chat.send")
    public void handleWebSocketMessage(@Payload SendMessageRequest request) {
        chatService.handleUserMessage(request);
    }

    // WebSocket endpoint: admin replies via STOMP
    @MessageMapping("/chat.admin.reply")
    public void handleAdminWebSocketReply(@Payload SendMessageRequest request) {
        chatService.handleAdminReply(request);
    }
}
