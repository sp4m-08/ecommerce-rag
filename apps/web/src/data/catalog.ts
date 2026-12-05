import generatedImages from "./productImages.generated.json";

export type LogicLevel = "3.3V" | "5V" | "both";
export type ProductCategory =
  | "Microcontroller Boards"
  | "Sensors"
  | "Displays"
  | "Communication"
  | "Motor Drivers"
  | "Power & Charging"
  | "Level Shifters & Prototyping";

export type InterfaceKind = "I2C" | "SPI" | "UART" | "ADC" | "GPIO" | "PWM" | "1-Wire";

export type IllustrationKind =
  | "esp32"
  | "arduino"
  | "pico"
  | "bme280"
  | "sht31"
  | "soil"
  | "dht22"
  | "hcsr04"
  | "mpu6050"
  | "oled"
  | "lora"
  | "l298n"
  | "tp4056"
  | "bss138"
  | "breadboard";

export interface SpecSource {
  label: string;
  url: string;
  retrieved_at: string;
  fields_taken: string[];
}

export interface ProductImage {
  localSrc: string;
  width: number;
  height: number;
  sourceUrl: string;
  author: string;
  license: string;
  licenseUrl?: string;
  attributionText: string;
  fileTitle: string;
  bytes?: number;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  mpn: string;
  name: string;
  brand: string;
  category: ProductCategory;
  seller_id: string;
  seller_name: string;
  price_inr_paise: number;
  gst_percent: number;
  hsn_code: string;
  stock: number;
  is_demo: boolean;
  needs_verification: boolean;
  operating_voltage_min: number;
  operating_voltage_max: number;
  supply_rail_v?: number;
  logic_level: LogicLevel;
  current_typical_ma: number;
  current_max_ma: number;
  current_budget_ma?: number;
  interfaces: InterfaceKind[];
  i2c_addresses: string[];
  pin_count: number;
  adc_resolution_bits?: number;
  compatible_boards: string[];
  requires_level_shifter_hint: boolean;
  needs_pullups?: boolean;
  is_motor_driver?: boolean;
  is_battery_charger?: boolean;
  libraries: string[];
  datasheet_url: string;
  dimensions_mm: string;
  weight_g: number;
  summary: string;
  tags: string[];
  illustration: IllustrationKind;
  image?: ProductImage;
  image_alt: string;
  image_provenance: string;
  restock_label: string;
  restock_date: string;
  spec_sources: SpecSource[];
  specs: Record<string, string>;
}

export interface DemoSeller {
  id: string;
  name: string;
  city: string;
  commission_percent: number;
  is_first_party: boolean;
  is_demo: true;
}

export interface KitTemplate {
  id: string;
  title: string;
  project_summary: string;
  board_id: string;
  budget_inr_paise: number;
  safety_note?: string;
  items: { product_id: string; qty: number; reason: string; optional?: boolean }[];
}

export const DEMO_SELLERS: DemoSeller[] = [
  {
    id: "seller-first-party",
    name: "Solderly Hub (Demo First-Party)",
    city: "Bengaluru",
    commission_percent: 0,
    is_first_party: true,
    is_demo: true,
  },
  {
    id: "seller-kaveri",
    name: "Kaveri Components (Demo Seller)",
    city: "Chennai",
    commission_percent: 8,
    is_first_party: false,
    is_demo: true,
  },
  {
    id: "seller-deccan",
    name: "Deccan Robotics Supply (Demo Seller)",
    city: "Pune",
    commission_percent: 10,
    is_first_party: false,
    is_demo: true,
  },
];

export const FREE_SHIPPING_THRESHOLD_PAISE = 149900;
export const STANDARD_SHIPPING_PAISE = 7900;

export const DEMO_CONTACT = {
  is_demo: true,
  address: "123 Demo Street, Indiranagar, Bengaluru 560000",
  hours: "Monday to Saturday, 10:00 to 18:30 IST",
  email: "hello@example.com",
  phone: "+91 00000 00000",
  kits_email: "kits@example.com",
};

const RAW_PRODUCTS: Product[] = [
  {
    id: "prod-esp32-devkit",
    slug: "esp32-wroom-32-devkit",
    sku: "PP-MCU-ESP32",
    mpn: "ESP32-WROOM-32",
    name: "ESP32-WROOM-32 DevKit Board",
    brand: "Espressif Systems",
    category: "Microcontroller Boards",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 44900,
    gst_percent: 18,
    hsn_code: "85423100 (needs_verification)",
    stock: 28,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 3.0,
    operating_voltage_max: 3.6,
    supply_rail_v: 3.3,
    logic_level: "3.3V",
    current_typical_ma: 80,
    current_max_ma: 350,
    current_budget_ma: 500,
    interfaces: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
    i2c_addresses: [],
    pin_count: 34,
    adc_resolution_bits: 12,
    compatible_boards: [],
    requires_level_shifter_hint: false,
    libraries: ["esp-idf", "arduino-esp32", "MicroPython"],
    datasheet_url: "https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf",
    dimensions_mm: "54.4 x 27.9 x 12.0",
    weight_g: 10,
    summary:
      "Dual-core Wi-Fi and Bluetooth MCU module on a 3.3V breadboard-friendly carrier with two 12-bit SAR ADCs, two I2C buses, and three UARTs.",
    tags: ["wifi", "bluetooth", "esp32", "3.3v", "iot"],
    illustration: "esp32",
    image_alt: "Scrawl technical illustration of an ESP32-WROOM-32 development board with PCB antenna and dual pin headers",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "Espressif ESP32-WROOM-32 Datasheet",
        url: "https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "current_typical_ma", "current_max_ma", "pin_count", "interfaces", "adc_resolution_bits"],
      },
    ],
    specs: {
      "Module / SoC": "ESP32-WROOM-32 (Xtensa LX6 dual-core)",
      "Supply Voltage (VDD)": "3.0V to 3.6V (3.3V regulated rail)",
      "GPIO Logic Level": "3.3V only (not 5V tolerant)",
      "Average / Peak Current": "80 mA typ / 350 mA peak RF TX",
      "Recommended Supply": "500 mA minimum USB / external 5V",
      "Programmable GPIOs": "34 pins (GPIO 34-39 input-only; 6-11 flash)",
      "ADC Channels": "Up to 18 channels, two 12-bit SAR ADCs",
      "Buses": "2x I2C, 3x SPI, 3x UART, 16x LED PWM",
    },
  },
  {
    id: "prod-arduino-uno-r3",
    slug: "arduino-uno-rev3",
    sku: "PP-MCU-UNO",
    mpn: "A000066",
    name: "Arduino Uno Rev3 (ATmega328P)",
    brand: "Arduino",
    category: "Microcontroller Boards",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 189900,
    gst_percent: 18,
    hsn_code: "84733099 (needs_verification)",
    stock: 14,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 5.0,
    operating_voltage_max: 5.0,
    supply_rail_v: 5.0,
    logic_level: "5V",
    current_typical_ma: 45,
    current_max_ma: 200,
    current_budget_ma: 450,
    interfaces: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
    i2c_addresses: [],
    pin_count: 20,
    adc_resolution_bits: 10,
    compatible_boards: [],
    requires_level_shifter_hint: false,
    libraries: ["Arduino Core AVR", "Wire", "SPI"],
    datasheet_url: "https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf",
    dimensions_mm: "68.6 x 53.4 x 13.0",
    weight_g: 25,
    summary:
      "Classic 5V 16 MHz ATmega328P bench board with 14 digital I/O pins, 6 PWM channels, and 6 10-bit analog inputs.",
    tags: ["arduino", "5v", "atmega328p", "starter"],
    illustration: "arduino",
    image_alt: "Scrawl technical illustration of an Arduino Uno Rev3 board with USB-B connector and female pin headers",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Restocked",
    restock_date: "08 Dec",
    spec_sources: [
      {
        label: "Arduino Uno Rev3 Official Docs",
        url: "https://docs.arduino.cc/hardware/uno-rev3/",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "pin_count", "adc_resolution_bits"],
      },
    ],
    specs: {
      "Microcontroller": "ATmega328P at 16 MHz",
      "Operating Voltage": "5V (Vin recommended 7-12V, limit 6-20V)",
      "Logic Level": "5V TTL",
      "DC Current per I/O Pin": "20 mA recommended (40 mA abs max)",
      "3.3V Pin Max Current": "50 mA",
      "Memory": "32 KB Flash, 2 KB SRAM, 1 KB EEPROM",
      "Digital / Analog Pins": "14 Digital (6 PWM), 6 Analog (10-bit)",
    },
  },
  {
    id: "prod-rpi-pico",
    slug: "raspberry-pi-pico-rp2040",
    sku: "PP-MCU-PICO",
    mpn: "SC0915",
    name: "Raspberry Pi Pico (RP2040)",
    brand: "Raspberry Pi",
    category: "Microcontroller Boards",
    seller_id: "seller-kaveri",
    seller_name: "Kaveri Components (Demo Seller)",
    price_inr_paise: 39900,
    gst_percent: 18,
    hsn_code: "85423100 (needs_verification)",
    stock: 36,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 1.8,
    operating_voltage_max: 5.5,
    supply_rail_v: 3.3,
    logic_level: "3.3V",
    current_typical_ma: 25,
    current_max_ma: 100,
    current_budget_ma: 300,
    interfaces: ["I2C", "SPI", "UART", "ADC", "GPIO", "PWM"],
    i2c_addresses: [],
    pin_count: 26,
    adc_resolution_bits: 12,
    compatible_boards: [],
    requires_level_shifter_hint: false,
    libraries: ["pico-sdk", "MicroPython", "arduino-pico"],
    datasheet_url: "https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf",
    dimensions_mm: "51.0 x 21.0 x 3.9",
    weight_g: 3,
    summary:
      "Dual-core Arm Cortex-M0+ RP2040 board with 8 PIO state machines, 16 PWM channels, and a strict 3.3V GPIO bank.",
    tags: ["rp2040", "pico", "3.3v", "pio", "micropython"],
    illustration: "pico",
    image_alt: "Scrawl technical illustration of a Raspberry Pi Pico board with Micro-USB port and 40 castellated pins",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Next drop",
    restock_date: "11 Dec",
    spec_sources: [
      {
        label: "Raspberry Pi Pico & RP2040 Datasheet",
        url: "https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "current_budget_ma", "pin_count", "interfaces"],
      },
    ],
    specs: {
      "Microcontroller": "RP2040 Dual Arm Cortex-M0+",
      "VSYS Input Range": "1.8V to 5.5V (onboard SMPS)",
      "GPIO Logic Level": "3.3V only (not 5V tolerant)",
      "Combined GPIO Limit": "50 mA total across all GPIOs",
      "3V3 Output Max Load": "< 300 mA external load",
      "Peripherals": "2x I2C, 2x SPI, 2x UART, 16x PWM, 8x PIO",
      "ADC": "3 external 12-bit channels (0-3.3V)",
    },
  },
  {
    id: "prod-bme280",
    slug: "bosch-bme280-env-breakout",
    sku: "PP-SEN-BME280",
    mpn: "BME280-BREAKOUT",
    name: "Bosch BME280 Pressure, Humidity & Temp Module",
    brand: "Bosch Sensortec",
    category: "Sensors",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 32900,
    gst_percent: 18,
    hsn_code: "90258090 (needs_verification)",
    stock: 19,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 1.71,
    operating_voltage_max: 3.6,
    logic_level: "3.3V",
    current_typical_ma: 0.0036,
    current_max_ma: 1.0,
    interfaces: ["I2C", "SPI"],
    i2c_addresses: ["0x76", "0x77"],
    pin_count: 6,
    compatible_boards: ["prod-esp32-devkit", "prod-rpi-pico"],
    requires_level_shifter_hint: true,
    needs_pullups: true,
    libraries: ["Adafruit_BME280", "bme280-rs", "micropython-bme280"],
    datasheet_url: "https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf",
    dimensions_mm: "15.2 x 11.5 x 2.5",
    weight_g: 2,
    summary:
      "3-in-1 environmental sensor over I2C (0x76/0x77) or SPI. Bare sensor silicon runs on 1.71V-3.6V; 5V boards require a level shifter.",
    tags: ["weather", "pressure", "humidity", "i2c", "bme280"],
    illustration: "bme280",
    image_alt: "Scrawl technical illustration of a compact BME280 sensor breakout board with metal sensor can and 4 header pins",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Low: 4 left soon",
    restock_date: "14 Dec",
    spec_sources: [
      {
        label: "Bosch Sensortec BME280 Datasheet",
        url: "https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "i2c_addresses", "current_typical_ma", "current_max_ma"],
      },
    ],
    specs: {
      "Supply Voltage (VDD)": "1.71V to 3.6V",
      "Digital Logic (VDDIO)": "1.2V to 3.6V (<= VDD)",
      "I2C Addresses": "0x76 (SDO->GND) or 0x77 (SDO->VDDIO)",
      "Sleep / Measurement Current": "0.1 uA sleep / ~1 mA peak conversion",
      "1 Hz H+P+T Avg Current": "3.6 uA",
      "5V Board Note": "Use BSS138 level shifter when wiring to Arduino Uno 5V",
    },
  },
  {
    id: "prod-sht31",
    slug: "sensirion-sht31-temp-humidity",
    sku: "PP-SEN-SHT31",
    mpn: "SHT31-DIS-B",
    name: "Sensirion SHT31-D Temperature & Humidity Breakout",
    brand: "Sensirion",
    category: "Sensors",
    seller_id: "seller-kaveri",
    seller_name: "Kaveri Components (Demo Seller)",
    price_inr_paise: 48900,
    gst_percent: 18,
    hsn_code: "90258090 (needs_verification)",
    stock: 11,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 2.15,
    operating_voltage_max: 5.5,
    logic_level: "both",
    current_typical_ma: 0.8,
    current_max_ma: 2.1,
    interfaces: ["I2C"],
    i2c_addresses: ["0x44", "0x45"],
    pin_count: 6,
    compatible_boards: ["prod-esp32-devkit", "prod-arduino-uno-r3", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    needs_pullups: true,
    libraries: ["Adafruit_SHT31", "ClosedCube_SHT31D"],
    datasheet_url: "https://sensirion.com/media/documents/213E6A3B/63A5A569/Datasheet_SHT3x_DIS.pdf",
    dimensions_mm: "17.8 x 15.2 x 3.0",
    weight_g: 2,
    summary:
      "Wide-voltage 2.15V-5.5V I2C humidity and temperature sensor with selectable 0x44 / 0x45 addresses for 3.3V and 5V MCUs.",
    tags: ["humidity", "temperature", "i2c", "sht31", "weather"],
    illustration: "sht31",
    image_alt: "Scrawl technical illustration of an SHT31-D breakout PCB with PTFE sensor window and ADDR jumper",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "New batch",
    restock_date: "18 Dec",
    spec_sources: [
      {
        label: "Sensirion SHT3x-DIS Datasheet",
        url: "https://sensirion.com/media/documents/213E6A3B/63A5A569/Datasheet_SHT3x_DIS.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "i2c_addresses", "current_typical_ma", "current_max_ma"],
      },
    ],
    specs: {
      "Supply Voltage (VDD)": "2.15V to 5.5V (abs max 6.0V)",
      "Logic Compatibility": "3.3V and 5V MCUs",
      "I2C Addresses": "0x44 (ADDR->GND) or 0x45 (ADDR->VDD)",
      "Idle / Measurement Current": "0.2 uA idle / 0.8-1.5 mA typ (2.1 mA peak)",
    },
  },
  {
    id: "prod-soil-capacitive",
    slug: "capacitive-soil-moisture-v1-2",
    sku: "PP-SEN-SOIL",
    mpn: "SEN0193-COMPAT",
    name: "Capacitive Soil Moisture Sensor v1.2",
    brand: "Generic Open Hardware",
    category: "Sensors",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 14900,
    gst_percent: 18,
    hsn_code: "90258090 (needs_verification)",
    stock: 42,
    is_demo: true,
    needs_verification: true,
    operating_voltage_min: 3.3,
    operating_voltage_max: 5.5,
    logic_level: "3.3V",
    current_typical_ma: 5,
    current_max_ma: 8,
    interfaces: ["ADC"],
    i2c_addresses: [],
    pin_count: 3,
    compatible_boards: ["prod-esp32-devkit", "prod-arduino-uno-r3", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    libraries: ["analogRead"],
    datasheet_url: "https://wiki.dfrobot.com/Capacitive_Soil_Moisture_Sensor_SKU_SEN0193",
    dimensions_mm: "98.0 x 23.0 x 5.0",
    weight_g: 15,
    summary:
      "Corrosion-resistant capacitive soil probe with onboard 3.3V regulator and 1.2V-3.0V analog output. ESP32 users should wire AOUT to ADC1.",
    tags: ["soil", "moisture", "plant", "adc", "irrigation"],
    illustration: "soil",
    image_alt: "Scrawl technical illustration of a capacitive soil moisture probe with 3-pin JST header and sensing blade",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "Capacitive Soil Moisture v1.2 Reference Notes",
        url: "https://wiki.dfrobot.com/Capacitive_Soil_Moisture_Sensor_SKU_SEN0193",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "current_typical_ma", "interfaces"],
      },
    ],
    specs: {
      "Operating Voltage": "3.3V to 5.5V DC (onboard LDO)",
      "Analog Output Range": "~1.2V (wet) to ~3.0V (dry air)",
      "Typical Current": "~5 mA (verify exact LDO variant on batch)",
      "Connector": "3-pin PH2.54 (VCC, GND, AOUT)",
      "Verification Note": "needs_verification: peak current & LDO dropout vary by PCB clone",
    },
  },
  {
    id: "prod-dht22",
    slug: "dht22-am2302-sensor",
    sku: "PP-SEN-DHT22",
    mpn: "AM2302",
    name: "DHT22 (AM2302) Digital Temp & Humidity Sensor",
    brand: "Aosong",
    category: "Sensors",
    seller_id: "seller-kaveri",
    seller_name: "Kaveri Components (Demo Seller)",
    price_inr_paise: 24900,
    gst_percent: 18,
    hsn_code: "90258090 (needs_verification)",
    stock: 23,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 3.3,
    operating_voltage_max: 5.5,
    logic_level: "both",
    current_typical_ma: 0.3,
    current_max_ma: 2.5,
    interfaces: ["1-Wire", "GPIO"],
    i2c_addresses: [],
    pin_count: 4,
    compatible_boards: ["prod-esp32-devkit", "prod-arduino-uno-r3", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    libraries: ["DHT-sensor-library", "micropython-dht"],
    datasheet_url: "https://cdn-shop.adafruit.com/datasheets/Digital+humidity+and+temperature+sensor+AM2302.pdf",
    dimensions_mm: "25.1 x 15.1 x 7.7",
    weight_g: 4,
    summary:
      "Single-bus digital temperature and humidity sensor operating across 3.3V-5.5V. Requires a 4.7k-10k pull-up resistor if not module-mounted.",
    tags: ["dht22", "temperature", "humidity", "1-wire"],
    illustration: "dht22",
    image_alt: "Scrawl technical illustration of a white slotted DHT22 AM2302 sensor housing with 4 pins",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "Aosong AM2302 / DHT22 Datasheet",
        url: "https://cdn-shop.adafruit.com/datasheets/Digital+humidity+and+temperature+sensor+AM2302.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "current_typical_ma", "current_max_ma", "interfaces"],
      },
    ],
    specs: {
      "Operating Voltage": "3.3V to 5.5V DC",
      "Standby / Active Current": "10-60 uA standby / 0.5-2.5 mA measuring",
      "Signal Bus": "Single-bus proprietary 1-Wire timing",
      "Pull-Up Requirement": "4.7k to 10k ohm on DATA line",
    },
  },
  {
    id: "prod-hcsr04",
    slug: "hc-sr04-ultrasonic-sensor",
    sku: "PP-SEN-HCSR04",
    mpn: "HC-SR04",
    name: "HC-SR04 Ultrasonic Distance Sensor",
    brand: "Standard Module",
    category: "Sensors",
    seller_id: "seller-deccan",
    seller_name: "Deccan Robotics Supply (Demo Seller)",
    price_inr_paise: 11900,
    gst_percent: 18,
    hsn_code: "90318000 (needs_verification)",
    stock: 31,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 4.5,
    operating_voltage_max: 5.5,
    logic_level: "5V",
    current_typical_ma: 15,
    current_max_ma: 20,
    interfaces: ["GPIO"],
    i2c_addresses: [],
    pin_count: 4,
    compatible_boards: ["prod-arduino-uno-r3"],
    requires_level_shifter_hint: true,
    libraries: ["NewPing", "HCSR04"],
    datasheet_url: "https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf",
    dimensions_mm: "45.0 x 20.0 x 15.0",
    weight_g: 9,
    summary:
      "Classic 5V ultrasonic distance sensor (Trigger/Echo). Outputs a 5V pulse on Echo, so 3.3V boards like ESP32 or Pico need a level shifter or resistor divider.",
    tags: ["ultrasonic", "distance", "robot", "5v"],
    illustration: "hcsr04",
    image_alt: "Scrawl technical illustration of an HC-SR04 ultrasonic sensor with twin cylindrical transducers",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Restocked",
    restock_date: "09 Dec",
    spec_sources: [
      {
        label: "HC-SR04 Ultrasonic Datasheet",
        url: "https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "current_typical_ma"],
      },
    ],
    specs: {
      "Operating Voltage": "5V DC (4.5V to 5.5V)",
      "Logic Level": "5V TTL (Echo outputs 5V pulse)",
      "Quiescent / Active Current": "< 2 mA quiescent / 15 mA working",
      "3.3V Board Warning": "Use a BSS138 level shifter or 1k/2k divider on Echo",
    },
  },
  {
    id: "prod-mpu6050",
    slug: "mpu-6050-6axis-imu",
    sku: "PP-SEN-MPU6050",
    mpn: "MPU-6050",
    name: "TDK InvenSense MPU-6050 6-Axis IMU Breakout",
    brand: "TDK InvenSense",
    category: "Sensors",
    seller_id: "seller-deccan",
    seller_name: "Deccan Robotics Supply (Demo Seller)",
    price_inr_paise: 21900,
    gst_percent: 18,
    hsn_code: "90318000 (needs_verification)",
    stock: 4,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 2.375,
    operating_voltage_max: 3.46,
    logic_level: "3.3V",
    current_typical_ma: 3.8,
    current_max_ma: 4.5,
    interfaces: ["I2C"],
    i2c_addresses: ["0x68", "0x69"],
    pin_count: 8,
    compatible_boards: ["prod-esp32-devkit", "prod-rpi-pico"],
    requires_level_shifter_hint: true,
    needs_pullups: true,
    libraries: ["Adafruit_MPU6050", "I2Cdevlib"],
    datasheet_url: "https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf",
    dimensions_mm: "21.0 x 16.0 x 3.0",
    weight_g: 2,
    summary:
      "3-axis accelerometer + 3-axis gyroscope over Fast-mode I2C (up to 400 kHz). Silicon VDD is 2.375V-3.46V with selectable 0x68 / 0x69 address.",
    tags: ["imu", "gyroscope", "accelerometer", "i2c", "robot"],
    illustration: "mpu6050",
    image_alt: "Scrawl technical illustration of an MPU-6050 6-axis IMU module with 8-pin header and axis arrows",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Low: 4 left",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "TDK InvenSense MPU-6050 Datasheet",
        url: "https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "i2c_addresses"],
      },
    ],
    specs: {
      "Main Supply (VDD)": "2.375V to 3.46V (3.3V typical)",
      "Logic Reference (VLOGIC)": "1.71V to VDD",
      "I2C Addresses": "0x68 (AD0->GND) or 0x69 (AD0->VCC)",
      "Bus Speed": "Fast-mode I2C up to 400 kHz",
    },
  },
  {
    id: "prod-oled-ssd1306",
    slug: "ssd1306-096-oled-i2c",
    sku: "PP-DSP-SSD1306",
    mpn: "SSD1306-096-I2C",
    name: "0.96-inch 128x64 OLED Display (SSD1306 I2C)",
    brand: "Solomon Systech IC",
    category: "Displays",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 29900,
    gst_percent: 18,
    hsn_code: "85249100 (needs_verification)",
    stock: 25,
    is_demo: true,
    needs_verification: true,
    operating_voltage_min: 3.3,
    operating_voltage_max: 5.0,
    logic_level: "3.3V",
    current_typical_ma: 15,
    current_max_ma: 25,
    interfaces: ["I2C"],
    i2c_addresses: ["0x3C", "0x3D"],
    pin_count: 4,
    compatible_boards: ["prod-esp32-devkit", "prod-rpi-pico", "prod-arduino-uno-r3"],
    requires_level_shifter_hint: true,
    needs_pullups: true,
    libraries: ["Adafruit_SSD1306", "U8g2", "ssd1306.py"],
    datasheet_url: "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf",
    dimensions_mm: "27.0 x 27.0 x 4.1",
    weight_g: 5,
    summary:
      "Crisp 128x64 monochrome I2C OLED module (0x3C default) with onboard 3.3V regulator. Internal SSD1306 logic is 3.3V.",
    tags: ["oled", "display", "ssd1306", "i2c", "weather"],
    illustration: "oled",
    image_alt: "Scrawl technical illustration of a 0.96-inch 128x64 I2C OLED display module with 4-pin header",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "Solomon Systech SSD1306 Datasheet",
        url: "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["i2c_addresses", "logic_level", "current_typical_ma", "current_max_ma"],
      },
    ],
    specs: {
      "Module VCC": "3.3V to 5.0V (onboard LDO on breakout)",
      "SSD1306 IC Logic": "1.65V to 3.3V (needs_verification on 5V I2C lines)",
      "I2C Addresses": "0x3C default (0x3D via jumper)",
      "Current Draw": "~10-20 mA typical, ~25 mA all pixels lit",
    },
  },
  {
    id: "prod-lora-ra02",
    slug: "sx1278-lora-ra02-433mhz",
    sku: "PP-COM-RA02",
    mpn: "SX1278-RA-02",
    name: "Ai-Thinker Ra-02 LoRa 433 MHz Module (SX1278)",
    brand: "Semtech / Ai-Thinker",
    category: "Communication",
    seller_id: "seller-kaveri",
    seller_name: "Kaveri Components (Demo Seller)",
    price_inr_paise: 54900,
    gst_percent: 18,
    hsn_code: "85176290 (needs_verification)",
    stock: 9,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 1.8,
    operating_voltage_max: 3.7,
    logic_level: "3.3V",
    current_typical_ma: 12,
    current_max_ma: 105,
    interfaces: ["SPI", "GPIO"],
    i2c_addresses: [],
    pin_count: 16,
    compatible_boards: ["prod-esp32-devkit", "prod-rpi-pico"],
    requires_level_shifter_hint: true,
    libraries: ["arduino-LoRa", "RadioLib"],
    datasheet_url: "https://www.semtech.com/products/wireless-rf/lora-connect/sx1278",
    dimensions_mm: "17.0 x 16.0 x 3.2",
    weight_g: 3,
    summary:
      "Long-range 433 MHz SPI LoRa transceiver built on Semtech SX1278. Strictly 1.8V-3.7V power and 3.3V SPI logic.",
    tags: ["lora", "sx1278", "433mhz", "spi", "telemetry"],
    illustration: "lora",
    image_alt: "Scrawl technical illustration of an Ra-02 SX1278 LoRa shielded RF module with IPEX antenna pad",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "Next drop",
    restock_date: "15 Dec",
    spec_sources: [
      {
        label: "Semtech SX1278 & Ra-02 Datasheet",
        url: "https://www.semtech.com/products/wireless-rf/lora-connect/sx1278",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "current_typical_ma", "current_max_ma", "interfaces"],
      },
    ],
    specs: {
      "Supply Voltage": "1.8V to 3.7V DC (3.3V nominal; never 5V)",
      "Interface": "Half-duplex SPI + DIO0-DIO5",
      "RX / TX Current": "10.3-12.15 mA RX / ~105 mA TX at +20 dBm",
      "Sleep Current": "~200 nA (register retention)",
    },
  },
  {
    id: "prod-l298n-driver",
    slug: "l298n-dual-hbridge-driver",
    sku: "PP-MOT-L298N",
    mpn: "L298N-MOD",
    name: "L298N Dual H-Bridge DC / Stepper Driver Module",
    brand: "STMicroelectronics IC",
    category: "Motor Drivers",
    seller_id: "seller-deccan",
    seller_name: "Deccan Robotics Supply (Demo Seller)",
    price_inr_paise: 19900,
    gst_percent: 18,
    hsn_code: "85423900 (needs_verification)",
    stock: 18,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 5.0,
    operating_voltage_max: 35.0,
    logic_level: "5V",
    current_typical_ma: 36,
    current_max_ma: 2000,
    interfaces: ["GPIO", "PWM"],
    i2c_addresses: [],
    pin_count: 10,
    compatible_boards: ["prod-arduino-uno-r3", "prod-esp32-devkit"],
    requires_level_shifter_hint: false,
    is_motor_driver: true,
    libraries: ["analogWrite", "Stepper"],
    datasheet_url: "https://www.st.com/resource/en/datasheet/l298.pdf",
    dimensions_mm: "43.0 x 43.0 x 27.0",
    weight_g: 26,
    summary:
      "Dual H-bridge motor driver rated up to 2A continuous per channel (3A peak). Logic supply VSS is 4.5V-7V; account for 1.5V-2.5V Darlington drop.",
    tags: ["motor", "driver", "robot", "pwm", "h-bridge"],
    illustration: "l298n",
    image_alt: "Scrawl technical illustration of an L298N motor driver board with finned heatsink and screw terminals",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "STMicroelectronics L298 Datasheet",
        url: "https://www.st.com/resource/en/datasheet/l298.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "logic_level", "current_max_ma"],
      },
    ],
    specs: {
      "Motor Supply (VS)": "5V to 35V practical module limit (IC max 46V)",
      "Logic Supply (VSS)": "4.5V to 7.0V (5V nominal)",
      "Continuous Current": "Up to 2A per channel (3A peak 100 ms)",
      "Saturation Drop": "~1.5V to 2.5V across Darlington stage",
    },
  },
  {
    id: "prod-tp4056-bms",
    slug: "tp4056-1a-liion-charger-bms",
    sku: "PP-PWR-TP4056",
    mpn: "TP4056-DW01A",
    name: "TP4056 1A Li-Ion Charger + DW01A Protection Module",
    brand: "TopPower IC",
    category: "Power & Charging",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 7900,
    gst_percent: 18,
    hsn_code: "85044090 (needs_verification)",
    stock: 54,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 4.5,
    operating_voltage_max: 5.5,
    supply_rail_v: 4.2,
    logic_level: "both",
    current_typical_ma: 1000,
    current_max_ma: 1000,
    interfaces: ["GPIO"],
    i2c_addresses: [],
    pin_count: 6,
    compatible_boards: ["prod-esp32-devkit", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    is_battery_charger: true,
    libraries: [],
    datasheet_url: "https://dlnmh9ip6v2uc.cloudfront.net/datasheets/Prototyping/TP4056.pdf",
    dimensions_mm: "26.0 x 17.0 x 4.0",
    weight_g: 3,
    summary:
      "Single-cell 4.2V CC/CV Li-Ion / 18650 charger (1A default via 1.2k RPROG) paired with DW01A over-discharge and short-circuit protection.",
    tags: ["18650", "li-ion", "battery", "charger", "bms", "power"],
    illustration: "tp4056",
    image_alt: "Scrawl technical illustration of a TP4056 USB-C Li-Ion charger module with B+/B- and OUT+/OUT- pads",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "TP4056 Datasheet",
        url: "https://dlnmh9ip6v2uc.cloudfront.net/datasheets/Prototyping/TP4056.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["operating_voltage_min", "operating_voltage_max", "current_max_ma"],
      },
    ],
    specs: {
      "USB Input (VCC)": "4.5V to 5.5V (abs max 8V)",
      "Charge Cutoff Voltage": "4.2V +/- 1% CC/CV",
      "Max Charge Current": "1000 mA (programmable via RPROG)",
      "Safety Note": "Always wire 18650 cells through protected B+/B- and OUT+/OUT- terminals",
    },
  },
  {
    id: "prod-bss138-shifter",
    slug: "bss138-4ch-logic-level-shifter",
    sku: "PP-PRT-BSS138",
    mpn: "BSS138-4CH",
    name: "4-Channel Bidirectional Logic Level Shifter (BSS138)",
    brand: "onsemi MOSFET",
    category: "Level Shifters & Prototyping",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 6900,
    gst_percent: 18,
    hsn_code: "85423900 (needs_verification)",
    stock: 46,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 1.8,
    operating_voltage_max: 5.5,
    logic_level: "both",
    current_typical_ma: 1,
    current_max_ma: 220,
    interfaces: ["I2C", "SPI", "UART", "GPIO"],
    i2c_addresses: [],
    pin_count: 12,
    compatible_boards: ["prod-esp32-devkit", "prod-arduino-uno-r3", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    libraries: [],
    datasheet_url: "https://www.onsemi.com/pdf/datasheet/bss138-d.pdf",
    dimensions_mm: "15.2 x 12.7 x 2.5",
    weight_g: 2,
    summary:
      "4-channel bidirectional MOSFET translator with 10k pull-ups on LV and HV rails, bridging 3.3V sensors safely to 5V microcontrollers.",
    tags: ["level-shifter", "3.3v", "5v", "i2c", "bss138"],
    illustration: "bss138",
    image_alt: "Scrawl technical illustration of a 4-channel BSS138 logic level converter with LV and HV pin rows",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "onsemi BSS138 Datasheet",
        url: "https://www.onsemi.com/pdf/datasheet/bss138-d.pdf",
        retrieved_at: "2026-12-04",
        fields_taken: ["current_max_ma", "operating_voltage_min", "operating_voltage_max"],
      },
    ],
    specs: {
      "MOSFET VDS Max": "50V (BSS138 N-Channel)",
      "Continuous Drain Current": "220 mA per channel",
      "Onboard Pull-Ups": "10k ohm on LV and HV sides",
      "Supported Buses": "I2C, UART, low-speed SPI (up to ~2 MHz)",
    },
  },
  {
    id: "prod-breadboard-kit",
    slug: "breadboard-400pt-jumper-bundle",
    sku: "PP-PRT-BB400",
    mpn: "BB-400-JMP",
    name: "400-Point Breadboard + 65 Jumper Wire Bundle",
    brand: "Demo Bench Supplies",
    category: "Level Shifters & Prototyping",
    seller_id: "seller-first-party",
    seller_name: "Solderly Hub (Demo First-Party)",
    price_inr_paise: 15900,
    gst_percent: 18,
    hsn_code: "85369090 (needs_verification)",
    stock: 60,
    is_demo: true,
    needs_verification: false,
    operating_voltage_min: 1.0,
    operating_voltage_max: 24.0,
    logic_level: "both",
    current_typical_ma: 0,
    current_max_ma: 500,
    interfaces: ["GPIO"],
    i2c_addresses: [],
    pin_count: 400,
    compatible_boards: ["prod-esp32-devkit", "prod-arduino-uno-r3", "prod-rpi-pico"],
    requires_level_shifter_hint: false,
    libraries: [],
    datasheet_url: "https://example.com/datasheets/breadboard-400pt-placeholder",
    dimensions_mm: "82.0 x 55.0 x 8.5",
    weight_g: 42,
    summary:
      "Solderless 400-tie-point ABS prototyping board with dual power rails and 65 male-to-male/male-to-female Dupont jumper wires.",
    tags: ["breadboard", "jumper", "wires", "prototyping", "starter"],
    illustration: "breadboard",
    image_alt: "Scrawl technical illustration of a 400-point solderless breadboard with jumper leads",
    image_provenance: "Agent-generated Scrawl SVG illustration (CC0 / Project Asset)",
    restock_label: "In stock",
    restock_date: "04 Dec",
    spec_sources: [
      {
        label: "Demo Prototyping Accessory Spec",
        url: "https://example.com/datasheets/breadboard-400pt-placeholder",
        retrieved_at: "2026-12-04",
        fields_taken: ["dimensions_mm", "pin_count"],
      },
    ],
    specs: {
      "Tie Points": "400 (300 terminal + 100 power bus)",
      "Wire Gauge Support": "20-29 AWG solid-core / Dupont headers",
      "Included Extras": "65 assorted jumper leads (M-M / M-F)",
    },
  },
];

const GENERATED_IMAGES = generatedImages as Record<string, ProductImage>;

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((product) => {
  const photo = GENERATED_IMAGES[product.id];
  if (!photo) return product;
  return {
    ...product,
    image: photo,
    image_provenance: photo.attributionText,
  };
});

export const KIT_TEMPLATES: KitTemplate[] = [
  {
    id: "kit-weather-18650",
    title: "18650 Weather Station with OLED",
    project_summary: "Portable ESP32 weather monitor reading temp, humidity, and pressure onto a 0.96-inch OLED, charged safely via TP4056.",
    board_id: "prod-esp32-devkit",
    budget_inr_paise: 150000,
    safety_note: "Li-Ion safety: connect your 18650 cell only to B+/B- on the TP4056+DW01A protection board and take system power from OUT+/OUT-.",
    items: [
      { product_id: "prod-esp32-devkit", qty: 1, reason: "Main 3.3V Wi-Fi MCU with two I2C controllers." },
      { product_id: "prod-bme280", qty: 1, reason: "3.3V I2C pressure, humidity, and temperature sensor at 0x76." },
      { product_id: "prod-oled-ssd1306", qty: 1, reason: "128x64 I2C OLED display at 0x3C (no address conflict with BME280)." },
      { product_id: "prod-tp4056-bms", qty: 1, reason: "Protected 1A Li-Ion charger & DW01A cell cutoff for safe 18650 power." },
      { product_id: "prod-breadboard-kit", qty: 1, reason: "Optional solderless breadboard and jumpers for bench testing.", optional: true },
    ],
  },
  {
    id: "kit-soil-esp32",
    title: "ESP32 Soil Moisture Plant Monitor",
    project_summary: "Wireless plant moisture monitor using a corrosion-resistant capacitive probe under ₹800.",
    board_id: "prod-esp32-devkit",
    budget_inr_paise: 80000,
    items: [
      { product_id: "prod-esp32-devkit", qty: 1, reason: "3.3V Wi-Fi MCU; read soil sensor on ADC1 pins (GPIO32-39) while Wi-Fi is active." },
      { product_id: "prod-soil-capacitive", qty: 1, reason: "Analog capacitive moisture probe outputting 1.2V-3.0V directly within ESP32 ADC range." },
      { product_id: "prod-breadboard-kit", qty: 1, reason: "Optional jumpers and 400-point breadboard for wiring.", optional: true },
    ],
  },
  {
    id: "kit-robot-uno",
    title: "2WD Obstacle-Avoiding Robot Kit",
    project_summary: "5V Arduino Uno controller paired with an L298N H-bridge motor driver and HC-SR04 ultrasonic ranger.",
    board_id: "prod-arduino-uno-r3",
    budget_inr_paise: 260000,
    items: [
      { product_id: "prod-arduino-uno-r3", qty: 1, reason: "5V controller matching the 5V ultrasonic sensor and L298N logic rail directly." },
      { product_id: "prod-l298n-driver", qty: 1, reason: "Required dual H-bridge driver so DC motors never draw current from Uno GPIO pins." },
      { product_id: "prod-hcsr04", qty: 1, reason: "5V ultrasonic distance sensor for front obstacle sensing." },
      { product_id: "prod-breadboard-kit", qty: 1, reason: "Optional jumper bundle for sensor and PWM wiring.", optional: true },
    ],
  },
  {
    id: "kit-lora-pico",
    title: "RP2040 LoRa Remote Telemetry Node",
    project_summary: "Low-power 3.3V Pico + SX1278 433 MHz LoRa transmitter with SHT31 environmental sensing.",
    board_id: "prod-rpi-pico",
    budget_inr_paise: 180000,
    items: [
      { product_id: "prod-rpi-pico", qty: 1, reason: "Low-idle 3.3V RP2040 MCU with hardware SPI and I2C." },
      { product_id: "prod-lora-ra02", qty: 1, reason: "3.3V SPI 433 MHz LoRa radio matching Pico GPIO voltage directly." },
      { product_id: "prod-sht31", qty: 1, reason: "Accurate I2C temperature & humidity sensor (0x44)." },
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: "How does the 3.3V / 5V compatibility check work?",
    a: "Every pairing runs through deterministic rules checking logic voltage (e.g. 5V sensors on a 3.3V ESP32/Pico), supply voltage rails, I2C address collisions (like two sensors at 0x76), missing motor drivers or BMS boards, and unverified fields.",
  },
  {
    q: "Are the technical specs and prices final?",
    a: "Electrical specs in this catalog come from cited manufacturer datasheets (Espressif, Bosch Sensortec, Sensirion, Arduino, Raspberry Pi, TDK, ST, Semtech, onsemi) with source URLs listed on each product page. Prices, stock counts, seller names, and HSN codes are clearly labeled DEMO data.",
  },
  {
    q: "Do you issue GST invoices for college labs and startups?",
    a: "DRAFT policy: Every item displays 18% GST breakdown in the cart and checkout summary. Final GSTIN billing and HSN verification are pending owner launch sign-off.",
  },
  {
    q: "What happens if the AI assistant is offline or in Guided Mode?",
    a: "Guided Mode takes over cleanly without calling an LLM: pick a project type, preferred board, and INR budget, and the storefront assembles a compatibility-checked BOM from verified kits and catalog rules.",
  },
  {
    q: "Shipping & returns (DEMO / DRAFT)?",
    a: "DRAFT wording: Demo shipping threshold is ₹1,499 for free delivery (₹79 flat below). Returns & ESD handling rules will be finalized by the store owner before launch.",
  },
];

export const DRAFT_LEGAL_BLOCKS = [
  {
    title: "Shipping Policy (DRAFT)",
    body: "Orders ship from demo fulfillment hubs in Bengaluru, Chennai, and Pune. Free shipping applies above ₹1,499; ₹79 flat shipping applies below. Delivery windows and courier SLAs are draft placeholders pending owner confirmation.",
  },
  {
    title: "Returns & ESD Handling (DRAFT)",
    body: "Unopened anti-static bags may be returned within 14 days of delivery. Microcontrollers and bare MOSFETs damaged by reverse polarity or 5V over-voltage on 3.3V pins are excluded once finalized by the store owner.",
  },
  {
    title: "Privacy & Terms Notice (DRAFT)",
    body: "This storefront runs in non-production demo mode. Cart, demo orders, and session preferences stay in your browser unless connected to the Flask + Neon backend. Do not submit real payment card numbers or sensitive personal data.",
  },
];
