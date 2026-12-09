package ro.utcluj.cs.chatservice.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import ro.utcluj.cs.chatservice.dto.OverconsumptionAlertDTO;
import ro.utcluj.cs.chatservice.service.ChatService;

@Component
public class AlertConsumer {

    private static final Logger log = LoggerFactory.getLogger(AlertConsumer.class);

    private final ChatService chatService;
    private final ObjectMapper objectMapper;

    public AlertConsumer(ChatService chatService, ObjectMapper objectMapper) {
        this.chatService = chatService;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = "${rabbitmq.queue.alerts}")
    public void handleAlert(String message) {
        try {
            OverconsumptionAlertDTO alert = objectMapper.readValue(message, OverconsumptionAlertDTO.class);
            log.info("Received overconsumption alert for user={} device={}", alert.getUserId(), alert.getDeviceId());
            chatService.pushOverconsumptionAlert(alert, alert.getUserId());
        } catch (Exception e) {
            log.error("Failed to process overconsumption alert: {}", e.getMessage());
        }
    }
}
