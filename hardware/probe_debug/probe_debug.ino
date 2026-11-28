// Probe debug sketch: tests the ESP32 -> MAX485 -> soil probe chain. No Wi-Fi.
// Same wiring as sketch_sep26a. Open Serial Monitor at 115200 baud, press RST.
//
// Test A: wiring as normal (RE and DE both on GPIO 4).
// Test B: move ONLY the RE wire from GPIO 4 to a GND pin. Then the module hears
//         its own message ("echo"), which proves the ESP32 and MAX485 work.
//         Put RE back on GPIO 4 afterwards.

#define RE_DE 4
#define RXD2 17
#define TXD2 16

const long BAUDS[] = {4800, 9600, 2400, 19200};
const byte ADDRS[] = {0x01, 0xFF};

uint16_t crc16(const byte *b, int n) {
  uint16_t crc = 0xFFFF;
  for (int i = 0; i < n; i++) {
    crc ^= b[i];
    for (int j = 0; j < 8; j++) crc = (crc & 1) ? (crc >> 1) ^ 0xA001 : crc >> 1;
  }
  return crc;
}

void printHex(const byte *b, int n) {
  for (int i = 0; i < n; i++) {
    if (b[i] < 0x10) Serial.print('0');
    Serial.print(b[i], HEX);
    Serial.print(' ');
  }
}

// Sends "read 1 register at 0x0000 (moisture)" and collects whatever comes back.
int ask(byte addr, byte *req, byte *buf, int maxLen) {
  req[0] = addr; req[1] = 0x03; req[2] = 0x00; req[3] = 0x00; req[4] = 0x00; req[5] = 0x01;
  uint16_t c = crc16(req, 6);
  req[6] = c & 0xFF;
  req[7] = c >> 8;
  while (Serial1.available()) Serial1.read();  // throw away old bytes
  digitalWrite(RE_DE, HIGH);
  delay(5);
  Serial1.write(req, 8);
  Serial1.flush();
  digitalWrite(RE_DE, LOW);
  int n = 0;
  unsigned long t = millis();
  while (millis() - t < 800 && n < maxLen) {
    if (Serial1.available()) buf[n++] = Serial1.read();
  }
  return n;
}

void setup() {
  Serial.begin(115200);
  delay(1500);
  pinMode(RE_DE, OUTPUT);
  digitalWrite(RE_DE, LOW);
}

void loop() {
  Serial.println();
  Serial.println("========== PROBE DEBUG ==========");

  // 1. Wire check: with the receiver on, the module drives RO HIGH when idle.
  //    Check both G16 and G17, in case RO and DI are swapped on the board.
  pinMode(16, INPUT_PULLDOWN);
  pinMode(17, INPUT_PULLDOWN);
  delay(20);
  int g16 = digitalRead(16), g17 = digitalRead(17);
  Serial.print("1. Idle level: G16 = ");
  Serial.print(g16 ? "HIGH" : "LOW");
  Serial.print(", G17 = ");
  Serial.println(g17 ? "HIGH" : "LOW");
  if (g17 && !g16) Serial.println("   -> RO is on G17 as expected. OK");
  else if (g16 && !g17) Serial.println("   -> RO seems to be on G16: RO and DI are SWAPPED vs the code");
  else Serial.println("   -> No idle HIGH on either pin: RO or RE not connected, or receiver off");

  bool echo = false, probe = false;
  long probeBaud = 0;
  int probeRx = 0;
  byte probeAddr = 0;
  float moisture = 0;

  Serial.println("2. Asking the probe (normal pins RX=17/TX=16, then swapped RX=16/TX=17):");
  const int RXS[] = {RXD2, TXD2};
  for (int rx : RXS) {
  int tx = (rx == RXD2) ? TXD2 : RXD2;
  for (long baud : BAUDS) {
    Serial1.end();
    Serial1.begin(baud, SERIAL_8N1, rx, tx);
    delay(50);
    for (byte addr : ADDRS) {
      byte req[8], buf[64];
      int n = ask(addr, req, buf, sizeof(buf));
      Serial.print("   RX=G");
      Serial.print(rx);
      Serial.print(" baud ");
      Serial.print(baud);
      Serial.print(", addr ");
      printHex(&addr, 1);
      Serial.print("-> got ");
      Serial.print(n);
      Serial.print(" bytes: ");
      printHex(buf, n);
      Serial.println();

      int start = 0;
      if (n >= 8 && memcmp(buf, req, 8) == 0) {  // our own message came back
        echo = true;
        start = 8;
      }
      // A real answer looks like: [address] 03 02 [hi] [lo] [crc lo] [crc hi]
      for (int i = start; i + 7 <= n; i++) {
        if (buf[i + 1] == 0x03 && buf[i + 2] == 0x02) {
          uint16_t c = crc16(&buf[i], 5);
          if (buf[i + 5] == (c & 0xFF) && buf[i + 6] == (c >> 8)) {
            probe = true;
            probeBaud = baud;
            probeRx = rx;
            probeAddr = buf[i];
            moisture = ((buf[i + 3] << 8) | buf[i + 4]) / 10.0;
          }
        }
      }
      delay(200);
    }
  }
  }

  Serial.println("---------- RESULT ----------");
  if (probe) {
    Serial.print("PROBE ANSWERS with RX=G");
    Serial.print(probeRx);
    Serial.print(", baud ");
    Serial.print(probeBaud);
    Serial.print(", address ");
    Serial.print(probeAddr);
    Serial.print(". Moisture = ");
    Serial.print(moisture, 1);
    Serial.println(" %");
    Serial.println("-> The probe works. Put this RX pin and baud into sketch_sep26a.");
  } else if (echo) {
    // (echo can only appear when RE is tied to GND)
    Serial.println("ECHO SEEN: the ESP32 and the MAX485 module both work.");
    Serial.println("-> The probe does not answer: check its power (brown/black) and A/B wires,");
    Serial.println("   or the probe itself is faulty.");
  } else {
    Serial.println("Nothing came back.");
    Serial.println("-> If RE is on GPIO 4 (normal wiring): do Test B (move RE to GND) to check the module.");
    Serial.println("-> If RE is already on GND and still no echo: the MAX485 module or its");
    Serial.println("   DI/RO/VCC/GND wires are the problem (try another module or 5V on VCC).");
  }
  delay(5000);
}
