// Smart Crop Advisor: soil probe -> ESP32 -> ThingSpeak.
//
// Parts: ESP32 DevKit (WROOM-32), MAX485 RS485 module, 7-in-1 RS485 soil probe.
// Wiring:  MAX485 RO -> G17, DI -> G16, RE + DE -> G4, VCC -> 3V3, GND -> GND
//          Probe brown -> 5V, black -> GND, yellow -> A, blue -> B
//
// Every 10 minutes the ESP32 asks the probe for each value (Modbus RTU, 4800 baud,
// address 1, one register per question) and posts the 7 values + Wi-Fi strength to ThingSpeak.
// If the probe does not answer, the bytes read are 0xFF, so the value becomes 65535 (or 6553.5).
// The web app treats those as "no reading".
//
// Secrets: copy secrets.example.h to secrets.h and fill it in.

#include "WiFi.h"
#include "ThingSpeak.h"
#include "secrets.h"

#define RE_DE 4  // HIGH = talk, LOW = listen
#define RXD2 17  // from MAX485 RO
#define TXD2 16  // to MAX485 DI

const unsigned long SEND_EVERY_MS = 600000;  // 10 min (ThingSpeak free: at most 1 post per 15 s)

// Modbus questions: [address 01] [function 03 = read] [register] [count 1] [CRC]
const byte humi[] = {0x01, 0x03, 0x00, 0x00, 0x00, 0x01, 0x84, 0x0a};  // register 0: moisture
const byte temp[] = {0x01, 0x03, 0x00, 0x01, 0x00, 0x01, 0xd5, 0xca};  // register 1: temperature
const byte cond[] = {0x01, 0x03, 0x00, 0x02, 0x00, 0x01, 0x25, 0xca};  // register 2: conductivity
const byte phph[] = {0x01, 0x03, 0x00, 0x03, 0x00, 0x01, 0x74, 0x0a};  // register 3: pH
const byte nitro[] = {0x01, 0x03, 0x00, 0x04, 0x00, 0x01, 0xc5, 0xcb}; // register 4: nitrogen
const byte phos[] = {0x01, 0x03, 0x00, 0x05, 0x00, 0x01, 0x94, 0x0b};  // register 5: phosphorus
const byte pota[] = {0x01, 0x03, 0x00, 0x06, 0x00, 0x01, 0x64, 0x0b};  // register 6: potassium

WiFiClient client;

// Sends one question and returns the 16-bit number in the answer.
// Answer layout: [01] [03] [02 = byte count] [high byte] [low byte] [CRC] [CRC]
uint16_t askProbe(const byte *question) {
  while (Serial1.available()) Serial1.read();  // clear leftovers
  digitalWrite(RE_DE, HIGH);                    // talk
  delay(10);
  Serial1.write(question, 8);
  Serial1.flush();
  digitalWrite(RE_DE, LOW);                     // listen
  delay(100);
  byte answer[7];
  for (byte i = 0; i < 7; i++) answer[i] = Serial1.read();  // 0xFF if nothing came
  delay(200);
  return (answer[3] << 8) | answer[4];
}

void setup() {
  Serial.begin(4800);
  Serial1.begin(4800, SERIAL_8N1, RXD2, TXD2);
  pinMode(RE_DE, OUTPUT);
  digitalWrite(RE_DE, LOW);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  ThingSpeak.begin(client);
  delay(1000);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.print("Connecting to Wi-Fi");
    while (WiFi.status() != WL_CONNECTED) {
      delay(1000);
      Serial.print(".");
    }
    Serial.println(" connected.");
  }

  float moisture = askProbe(humi) / 10.0;              // %
  float temperature = (int16_t)askProbe(temp) / 10.0;  // deg C (can be negative)
  float ec = askProbe(cond);                           // uS/cm
  float ph = askProbe(phph) / 10.0;
  float n = askProbe(nitro);                           // mg/kg (indicative)
  float p = askProbe(phos);
  float k = askProbe(pota);
  long rssi = WiFi.RSSI();                             // dBm, e.g. -55

  Serial.printf("Moisture %.1f %%  Temp %.1f C  EC %.0f uS/cm  pH %.1f  N %.0f  P %.0f  K %.0f  RSSI %ld\n",
                moisture, temperature, ec, ph, n, p, k, rssi);

  ThingSpeak.setField(1, moisture);
  ThingSpeak.setField(2, temperature);
  ThingSpeak.setField(3, ec);
  ThingSpeak.setField(4, ph);
  ThingSpeak.setField(5, n);
  ThingSpeak.setField(6, p);
  ThingSpeak.setField(7, k);
  ThingSpeak.setField(8, rssi);
  int code = ThingSpeak.writeFields(TS_CHANNEL, TS_WRITE_KEY);
  Serial.println(code == 200 ? "Sent to ThingSpeak." : "ThingSpeak error " + String(code));

  delay(SEND_EVERY_MS);
}
