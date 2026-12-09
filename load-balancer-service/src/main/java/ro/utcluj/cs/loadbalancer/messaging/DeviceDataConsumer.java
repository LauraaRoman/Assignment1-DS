package ro.utcluj.cs.loadbalancer.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import ro.utcluj.cs.loadbalancer.dto.DeviceMeasurementDTO;
import ro.utcluj.cs.loadbalancer.service.ConsistentHashRouter;

@Component
public class DeviceDataConsumer {

    private static final Logger log = LoggerFactory.getLogger(DeviceDataConsumer.class);

    private final RabbitTemplate rabbitTemplate;
    private final ConsistentHashRouter router;
    private final ObjectMapper objectMapper;
    private final String ingestExchange;

    public DeviceDataConsumer(RabbitTemplate rabbitTemplate,
                              ConsistentHashRouter router,
                              ObjectMapper objectMapper,
                              @Value("${rabbitmq.exchange.ingest}") String ingestExchange) {
        this.rabbitTemplate = rabbitTemplate;
        this.router = router;
        this.objectMapper = objectMapper;
        this.ingestExchange = ingestExchange;
    }

    @RabbitListener(queues = "${rabbitmq.queue.device-data}")
    public void consume(String message) {
        try {
            DeviceMeasurementDTO measurement = objectMapper.readValue(message, DeviceMeasurementDTO.class);
            String targetQueue = router.getIngestQueue(measurement.getDeviceId());
            rabbitTemplate.convertAndSend(ingestExchange, targetQueue, message);
            log.debug("Routed device={} → {}", measurement.getDeviceId(), targetQueue);
        } catch (Exception e) {
            log.error("Failed to route measurement: {}", e.getMessage());
        }
    }
}
