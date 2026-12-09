package ro.utcluj.cs.monitoringservice.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import ro.utcluj.cs.monitoringservice.dtos.SyncMessageDTO;
import ro.utcluj.cs.monitoringservice.services.MonitoringService;

@Component
public class SyncConsumer {

    private static final Logger log = LoggerFactory.getLogger(SyncConsumer.class);

    private final MonitoringService monitoringService;
    private final ObjectMapper objectMapper;

    public SyncConsumer(MonitoringService monitoringService, ObjectMapper objectMapper) {
        this.monitoringService = monitoringService;
        this.objectMapper = objectMapper;
    }

    // Each replica has its own sync queue (sync.queue.monitoring-service.{replicaId})
    // bound to the fanout exchange, so ALL replicas receive every sync message.
    @RabbitListener(queues = "#{\"sync.queue.monitoring-service.\" + @replicaId}", containerFactory = "syncListenerContainerFactory")
    public void handleSync(String message) {
        try {
            SyncMessageDTO sync = objectMapper.readValue(message, SyncMessageDTO.class);
            if ("DEVICE".equals(sync.getType())) {
                monitoringService.syncDevice(sync.getId(), sync.getUserId(), sync.getMaxHourlyConsumption());
            }
        } catch (Exception e) {
            log.error("Failed to process sync message: {}", e.getMessage());
        }
    }
}
