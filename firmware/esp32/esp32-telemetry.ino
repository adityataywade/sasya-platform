#include <Arduino.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <esp_system.h>
#include <string.h>
#include <time.h>

#include "secrets.h"

static const int DHT_PIN = 4;
static const int DHT_TYPE = DHT22;
static const int ULTRASONIC_TRIG_PIN = 23;
static const int ULTRASONIC_ECHO_PIN = 18;
static const int ESTOP_PIN = 27;

static const uint32_t TELEMETRY_INTERVAL_MS = 5000;
static const uint32_t WIFI_RETRY_INTERVAL_MS = 10000;
static const uint32_t HTTP_TIMEOUT_MS = 4000;
static const float OBSTACLE_REPORT_THRESHOLD_CM = 20.0f;
#define ESTOP_INPUT_ENABLED 0

static const char FIREBASE_GTS_ROOT_R1[] PROGMEM = R"PEM(
-----BEGIN CERTIFICATE-----
MIIFVzCCAz+gAwIBAgINAgPlk28xsBNJiGuiFzANBgkqhkiG9w0BAQwFADBHMQsw
CQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEU
MBIGA1UEAxMLR1RTIFJvb3QgUjEwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAw
MDAwWjBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZp
Y2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjEwggIiMA0GCSqGSIb3DQEBAQUA
A4ICDwAwggIKAoICAQC2EQKLHuOhd5s73L+UPreVp0A8of2C+X0yBoJx9vaMf/vo
27xqLpeXo4xL+Sv2sfnOhB2x+cWX3u+58qPpvBKJXqeqUqv4IyfLpLGcY9vXmX7w
Cl7raKb0xlpHDU0QM+NOsROjyBhsS+z8CZDfnWQpJSMHobTSPS5g4M/SCYe7zUjw
TcLCeoiKu7rPWRnWr4+wB7CeMfGCwcDfLqZtbBkOtdh+JhpFAz2weaSUKK0Pfybl
qAj+lug8aJRT7oM6iCsVlgmy4HqMLnXWnOunVmSPlk9orj2XwoSPwLxAwAtcvfaH
szVsrBhQf4TgTM2S0yDpM7xSma8ytSmzJSq0SPly4cpk9+aCEI3oncKKiPo4Zor8
Y/kB+Xj9e1x3+naH+uzfsQ55lVe0vSbv1gHR6xYKu44LtcXFilWr06zqkUspzBmk
MiVOKvFlRNACzqrOSbTqn3yDsEB750Orp2yjj32JgfpMpf/VjsPOS+C12LOORc92
wO1AK/1TD7Cn1TsNsYqiA94xrcx36m97PtbfkSIS5r762DL8EGMUUXLeXdYWk70p
aDPvOmbsB4om3xPXV2V4J95eSRQAogB/mqghtqmxlbCluQ0WEdrHbEg8QOB+DVrN
VjzRlwW5y0vtOUucxD/SVRNuJLDWcfr0wbrM7Rv1/oFB2ACYPTrIrnqYNxgFlQID
AQABo0IwQDAOBgNVHQ8BAf8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAdBgNVHQ4E
FgQU5K8rJnEaK0gnhS9SZizv8IkTcT4wDQYJKoZIhvcNAQEMBQADggIBAJ+qQibb
C5u+/x6Wki4+omVKapi6Ist9wTrYggoGxval3sBOh2Z5ofmmWJyq+bXmYOfg6LEe
QkEzCzc9zolwFcq1JKjPa7XSQCGYzyI0zzvFIoTgxQ6KfF2I5DUkzps+GlQebtuy
h6f88/qBVRRiClmpIgUxPoLW7ttXNLwzldMXG+gnoot7TiYaelpkttGsN/H9oPM4
7HLwEXWdyzRSjeZ2axfG34arJ45JK3VmgRAhpuo+9K4l/3wV3s6MJT/KYnAK9y8J
ZgfIPxz88NtFMN9iiMG1D53Dn0reWVlHxYciNuaCp+0KueIHoI17eko8cdLiA6Ef
MgfdG+RCzgwARWGAtQsgWSl4vflVy2PFPEz0tv/bal8xa5meLMFrUKTX5hgUvYU/
Z6tGn6D/Qqc6f1zLXbBwHSs09dR2CQzreExZBfMzQsNhFRAbd03OIozUhfJFfbdT
6u9AWpQKXCBfTkBdYiJ23//OYb2MI3jSNwLgjt7RETeJ9r/tSQdirpLsQBqvFAnZ
0E6yove+7u7Y/9waLd64NnHi/Hm3lCXRSHNboTXns5lndcEZOitHTtNCjv0xyBZm
2tIMPNuzjsmhDYAPexZ3FL//2wmUspO8IFgV6dtxQ/PeEMMA3KgqlbbC1j+Qa3bb
bP6MvPJwNQzcmRk13NfIRmPVNnGuV/u3gm3c
-----END CERTIFICATE-----
)PEM";

DHT dht(DHT_PIN, DHT_TYPE);
uint32_t lastTelemetryAt = 0;
uint32_t lastWifiRetryAt = 0;
uint64_t packetSequence = 0;
char deviceBootId[17] = {};

bool readDistanceCm(float& distanceCm) {
  digitalWrite(ULTRASONIC_TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(ULTRASONIC_TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(ULTRASONIC_TRIG_PIN, LOW);

  const unsigned long durationUs = pulseIn(ULTRASONIC_ECHO_PIN, HIGH, 30000UL);
  if (durationUs == 0) return false;

  distanceCm = static_cast<float>(durationUs) * 0.0343f / 2.0f;
  return isfinite(distanceCm) && distanceCm >= 2.0f && distanceCm <= 400.0f;
}

bool clockIsSet() {
  return time(nullptr) >= 1704067200;
}

void startWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.println("Connecting to configured Wi-Fi.");
}

void initializeBootId() {
  const uint32_t high = esp_random();
  const uint32_t low = esp_random();
  snprintf(deviceBootId, sizeof(deviceBootId), "%08lx%08lx",
           static_cast<unsigned long>(high), static_cast<unsigned long>(low));
}

bool sendTelemetry() {
  if (strncmp(INGEST_URL, "https://", 8) != 0) {
    Serial.println("Telemetry not sent: INGEST_URL must use HTTPS.");
    return false;
  }
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Telemetry not sent: Wi-Fi is disconnected.");
    return false;
  }
  if (!clockIsSet()) {
    Serial.println("Telemetry not sent: waiting for network time for TLS.");
    return false;
  }

  const float temperatureC = dht.readTemperature();
  const float humidityPercent = dht.readHumidity();
  float distanceCm = NAN;
  const bool distanceAvailable = readDistanceCm(distanceCm);

  StaticJsonDocument<768> packet;
  packet["timestamp"] = static_cast<uint64_t>(time(nullptr)) * 1000ULL;
  packet["sequence"] = ++packetSequence;
  packet["deviceBootId"] = deviceBootId;
  packet["status"] = "unknown";
  packet["temperatureC"] = nullptr;
  packet["humidityPercent"] = nullptr;
  packet["distanceCm"] = nullptr;
  packet["obstacleDetected"] = nullptr;
  if (isfinite(temperatureC)) packet["temperatureC"] = temperatureC;
  if (isfinite(humidityPercent)) packet["humidityPercent"] = humidityPercent;
  if (distanceAvailable) {
    packet["distanceCm"] = distanceCm;
    packet["obstacleDetected"] = distanceCm < OBSTACLE_REPORT_THRESHOLD_CM;
  }
  packet["batteryPercent"] = nullptr;
  packet["positionMm"] = nullptr;
  packet["travelLengthMm"] = nullptr;
  packet["direction"] = nullptr;
  packet["maintenanceStatus"] = "unknown";

  JsonObject motors = packet.createNestedObject("motors");
  motors["running"] = nullptr;
  motors["state"] = nullptr;
  motors["pwm"] = nullptr;

  JsonObject safety = packet.createNestedObject("safety");
#if ESTOP_INPUT_ENABLED
  pinMode(ESTOP_PIN, INPUT_PULLUP);
  safety["emergencyStopActive"] = digitalRead(ESTOP_PIN) == LOW;
#else
  safety["emergencyStopActive"] = nullptr;
#endif
  safety["obstacleDetected"] = packet["obstacleDetected"];

  JsonObject wifi = packet.createNestedObject("wifi");
  wifi["connected"] = true;
  wifi["rssi"] = WiFi.RSSI();

  WiFiClientSecure tlsClient;
  tlsClient.setCACert(FIREBASE_GTS_ROOT_R1);

  HTTPClient http;
  http.setTimeout(HTTP_TIMEOUT_MS);
  if (!http.begin(tlsClient, INGEST_URL)) {
    Serial.println("Telemetry not sent: could not start HTTPS request.");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("Authorization", String("Bearer ") + DEVICE_INGEST_TOKEN);

  String body;
  serializeJson(packet, body);
  const int responseCode = http.POST(body);
  http.end();

  if (responseCode >= 200 && responseCode < 300) {
    Serial.printf("Telemetry accepted for %s (HTTP %d).\n", DEVICE_ID, responseCode);
    return true;
  }

  Serial.printf("Telemetry rejected or unavailable (HTTP %d).\n", responseCode);
  return false;
}

void setup() {
  Serial.begin(115200);
  pinMode(ULTRASONIC_TRIG_PIN, OUTPUT);
  pinMode(ULTRASONIC_ECHO_PIN, INPUT);
  digitalWrite(ULTRASONIC_TRIG_PIN, LOW);
  dht.begin();
  initializeBootId();
  startWifi();
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");

  if (ESTOP_INPUT_ENABLED) {
    pinMode(ESTOP_PIN, INPUT_PULLUP);
  }

  Serial.println("Sensor-only telemetry sketch started; motors are not controlled.");
}

void loop() {
  const uint32_t now = millis();

  if (WiFi.status() != WL_CONNECTED && now - lastWifiRetryAt >= WIFI_RETRY_INTERVAL_MS) {
    lastWifiRetryAt = now;
    WiFi.reconnect();
  }

  if (now - lastTelemetryAt >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryAt = now;
    sendTelemetry();
  }

  delay(10);
}
