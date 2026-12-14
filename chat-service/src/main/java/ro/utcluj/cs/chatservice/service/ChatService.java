package ro.utcluj.cs.chatservice.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import ro.utcluj.cs.chatservice.dto.ActiveSessionDTO;
import ro.utcluj.cs.chatservice.dto.ChatMessageDTO;
import ro.utcluj.cs.chatservice.dto.SendMessageRequest;
import ro.utcluj.cs.chatservice.entity.ChatMessage;
import ro.utcluj.cs.chatservice.repository.ChatMessageRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ChatMessageRepository repository;
    private final SimpMessagingTemplate messagingTemplate;
    private final ChatbotService chatbotService;

    public ChatService(ChatMessageRepository repository,
                       SimpMessagingTemplate messagingTemplate,
                       ChatbotService chatbotService) {
        this.repository = repository;
        this.messagingTemplate = messagingTemplate;
        this.chatbotService = chatbotService;
    }

    public ChatMessageDTO handleUserMessage(SendMessageRequest request) {
        ChatMessage userMsg = saveMessage(request.getSessionId(), request.getUserId(),
                ChatMessage.SenderType.USER, request.getContent());
        ChatMessageDTO userDto = toDto(userMsg);

        // Push user message to the session topic (so admin sees it)
        messagingTemplate.convertAndSend("/topic/chat/" + request.getSessionId(), userDto);
        // Also notify admin's global feed that a session has a new message
        messagingTemplate.convertAndSend("/topic/admin/sessions", userDto);

        // If user requested a human agent, skip bot entirely
        if (!request.isSkipBot()) {
            String botReply = chatbotService.getResponse(request.getContent());
            ChatMessage botMsg = saveMessage(request.getSessionId(), request.getUserId(),
                    ChatMessage.SenderType.BOT, botReply);
            ChatMessageDTO botDto = toDto(botMsg);
            messagingTemplate.convertAndSend("/topic/chat/" + request.getSessionId(), botDto);
        }

        return userDto;
    }

    public ChatMessageDTO handleAdminReply(SendMessageRequest request) {
        ChatMessage adminMsg = saveMessage(request.getSessionId(), request.getUserId(),
                ChatMessage.SenderType.ADMIN, request.getContent());
        ChatMessageDTO dto = toDto(adminMsg);

        // Push admin message to the session so the user sees it
        messagingTemplate.convertAndSend("/topic/chat/" + request.getSessionId(), dto);

        return dto;
    }

    public List<ChatMessageDTO> getHistory(UUID sessionId) {
        return repository.findBySessionIdOrderByTimestampAsc(sessionId)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    public List<ActiveSessionDTO> getActiveSessions() {
        List<UUID> sessionIds = repository.findAllDistinctSessionIds();
        return sessionIds.stream().map(sessionId -> {
            List<ChatMessage> msgs = repository.findBySessionIdOrderByTimestampAsc(sessionId);
            ChatMessage last = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);
            UUID userId = msgs.isEmpty() ? null : msgs.get(0).getUserId();
            return new ActiveSessionDTO(
                    sessionId, userId,
                    last != null ? last.getTimestamp() : Instant.now(),
                    last != null ? last.getContent() : ""
            );
        }).collect(Collectors.toList());
    }

    public void pushOverconsumptionAlert(Object alert, UUID userId) {
        messagingTemplate.convertAndSend("/topic/notifications/" + userId, alert);
    }

    private ChatMessage saveMessage(UUID sessionId, UUID userId, ChatMessage.SenderType type, String content) {
        ChatMessage msg = new ChatMessage();
        msg.setSessionId(sessionId);
        msg.setUserId(userId);
        msg.setSenderType(type);
        msg.setContent(content);
        return repository.save(msg);
    }

    private ChatMessageDTO toDto(ChatMessage msg) {
        return new ChatMessageDTO(
                msg.getId(), msg.getSessionId(), msg.getUserId(),
                msg.getSenderType().name(), msg.getContent(), msg.getTimestamp()
        );
    }
}
