package ro.utcluj.cs.monitoringservice.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import ro.utcluj.cs.monitoringservice.dtos.DeviceMeasurementDTO;
import ro.utcluj.cs.monitoringservice.services.MonitoringService;

@Component
public class DeviceDataConsumer {

    private static final Logger log = LoggerFactory.getLogger(DeviceDataConsumer.class);

    private final MonitoringService monitoringService;
    private final ObjectMapper objectMapper;

    public DeviceDataConsumer(MonitoringService monitoringService, ObjectMapper objectMapper) {
        this.monitoringService = monitoringService;
        this.objectMapper = objectMapper;
    }

    // Queue name is resolved at runtime from the replicaId bean via SpEL
    @RabbitListener(queues = "#{\"ingest.queue.\" + @replicaId}", containerFactory = "dataListenerContainerFactory")
    public void handleMeasurement(String message) {
        try {
            DeviceMeasurementDTO measurement = objectMapper.readValue(message, DeviceMeasurementDTO.class);
            monitoringService.processMeasurement(measurement);
        } catch (Exception e) {
            log.error("Failed to process measurement: {}", e.getMessage());
        }
    }
}
