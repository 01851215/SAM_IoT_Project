#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <BH1750.h>
#include <DHT.h>
#include <ArduinoJson.h>

const char* ssid        = "YOUR_WIFI_NAME";      // 提交前记得把密码改成占位符
const char* password    = "YOUR_WIFI_PASSWORD";
const char* mqtt_server = "YOUR_PC_IP";          

#define PIN_DHT        4
#define PIN_MIC       34
#define PIN_LED_RED   16
#define PIN_LED_AMBER 17
#define PIN_LED_GREEN  5

DHT dht(PIN_DHT, DHT22);
BH1750 lightMeter;
WiFiClient espClient;
PubSubClient client(espClient);
unsigned long lastMsg = 0;

void setup_wifi() {
  delay(10);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect("SAM_Client_Submission")) {
    } else { delay(5000); }
  }
}

float readNoise() {
  long sum = 0;
  for (int i = 0; i < 100; i++) sum += analogRead(PIN_MIC);
  return map(sum / 100.0, 0, 4095, 30, 90);
}

void setLED(String s) {
  digitalWrite(PIN_LED_GREEN, s == "GREEN");
  digitalWrite(PIN_LED_AMBER, s == "AMBER");
  digitalWrite(PIN_LED_RED, s == "RED");
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED_GREEN, OUTPUT); pinMode(PIN_LED_AMBER, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT); pinMode(PIN_MIC, INPUT);
  dht.begin(); Wire.begin(); lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE);
  setup_wifi(); client.setServer(mqtt_server, 1883);
}

void loop() {
  if (!client.connected()) reconnect();
  client.loop();
  if (millis() - lastMsg > 2000) {
    lastMsg = millis();
    float hum = dht.readHumidity(); float temp = dht.readTemperature();
    float noise = readNoise(); float lux = lightMeter.readLightLevel();
    if (isnan(hum)) return;

    int score = 100;
    if (noise > 55) score -= 30;
    if (temp > 28) score -= 15;
    if (hum < 30) score -= 10;
    if (lux < 100 || lux > 1500) score -= 20;
    if (score < 0) score = 0;

    String status = score < 50 ? "RED" : (score < 80 ? "AMBER" : "GREEN");
    setLED(status);

    StaticJsonDocument<256> doc;
    doc["noise"] = noise; doc["temp"] = temp; doc["humidity"] = hum;
    doc["light"] = lux; doc["score"] = score; doc["status"] = status;
    char buffer[256]; serializeJson(doc, buffer);
    client.publish("sam/sensors/data", buffer);
  }
}