package ro.utcluj.cs.chatservice.dto;

import java.util.UUID;

public class OverconsumptionAlertDTO {
    private UUID userId;
    private UUID deviceId;
    private int hour;
    private double totalKwh;
    private double maxHourlyConsumption;

    public OverconsumptionAlertDTO() {}

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getDeviceId() { return deviceId; }
    public void setDeviceId(UUID deviceId) { this.deviceId = deviceId; }
    public int getHour() { return hour; }
    public void setHour(int hour) { this.hour = hour; }
    public double getTotalKwh() { return totalKwh; }
    public void setTotalKwh(double totalKwh) { this.totalKwh = totalKwh; }
    public double getMaxHourlyConsumption() { return maxHourlyConsumption; }
    public void setMaxHourlyConsumption(double maxHourlyConsumption) { this.maxHourlyConsumption = maxHourlyConsumption; }
}
