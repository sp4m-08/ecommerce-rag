import { PRODUCTS, type Product } from "../data/catalog";

export type CompatSeverity = "error" | "warning" | "info" | "ok";

export interface CompatIssue {
  severity: CompatSeverity;
  rule_id: string;
  message: string;
  affected_items: string[];
  suggested_fix?: string;
}

export interface CompatReport {
  ok: boolean;
  source: "api" | "client";
  issues: CompatIssue[];
}

export function formatInrFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function runClientCompatibilityCheck(items: { product: Product; qty: number }[], explicitBoard?: Product): CompatReport {
  const issues: CompatIssue[] = [];
  const board =
    explicitBoard ??
    items.map((item) => item.product).find((product) => product.category === "Microcontroller Boards");

  if (!board) {
    return {
      ok: true,
      source: "client",
      issues: [
        {
          severity: "info",
          rule_id: "no_board_selected",
          message: "Select or add a microcontroller board (ESP32, Arduino Uno, or Pico) to verify 3.3V/5V logic and bus pins.",
          affected_items: items.map((item) => item.product.name),
        },
      ],
    };
  }

  const modules = items
    .filter((item) => item.product.id !== board.id)
    .map((item) => ({ product: item.product, qty: item.qty }));

  const hasLevelShifter = modules.some((item) => item.product.id === "prod-bss138-shifter");
  const hasBms = modules.some((item) => item.product.is_battery_charger);
  const usedI2c = new Map<string, string>();
  let totalCurrentMa = 0;

  for (const { product, qty } of modules) {
    totalCurrentMa += product.current_max_ma * qty;
    const boardLogic = board.logic_level === "5V" ? 5 : 3.3;
    const boardRail = board.supply_rail_v ?? boardLogic;

    if (product.logic_level === "5V" && boardLogic < 5 && !hasLevelShifter) {
      issues.push({
        severity: "error",
        rule_id: "logic_level_mismatch",
        message: `${product.name} uses 5V logic, but ${board.name} is ${boardLogic}V-only.`,
        affected_items: [board.id, product.id],
        suggested_fix: "Add a 4-Channel BSS138 Logic Level Shifter to your kit.",
      });
    } else if (product.logic_level === "3.3V" && boardLogic > 3.3 && !hasLevelShifter) {
      issues.push({
        severity: "warning",
        rule_id: "logic_level_mismatch",
        message: `${product.name} expects 3.3V logic while ${board.name} drives ${boardLogic}V GPIO.`,
        affected_items: [board.id, product.id],
        suggested_fix: "Add a BSS138 Logic Level Shifter to protect the 3.3V pins.",
      });
    }

    if (
      !product.is_motor_driver &&
      !product.is_battery_charger &&
      (boardRail < product.operating_voltage_min || boardRail > product.operating_voltage_max)
    ) {
      issues.push({
        severity: "error",
        rule_id: "voltage_mismatch",
        message: `${product.name} requires ${product.operating_voltage_min}V-${product.operating_voltage_max}V, outside ${board.name}'s ${boardRail}V rail.`,
        affected_items: [board.id, product.id],
        suggested_fix: "Power this module from a matching 5V USB / external regulated rail and shift logic.",
      });
    }

    const missingInterfaces = product.interfaces.filter((iface) => !board.interfaces.includes(iface));
    if (missingInterfaces.length > 0) {
      issues.push({
        severity: "error",
        rule_id: "interface_unavailable",
        message: `${product.name} requires ${missingInterfaces.join(", ")}, unavailable on ${board.name}.`,
        affected_items: [board.id, product.id],
        suggested_fix: "Pick a controller with matching buses.",
      });
    }

    if (product.i2c_addresses.length > 0) {
      const primaryAddr = product.i2c_addresses[0];
      const existing = usedI2c.get(primaryAddr);
      if (existing) {
        issues.push({
          severity: "warning",
          rule_id: "i2c_address_conflict",
          message: `${existing} and ${product.name} default to I2C address ${primaryAddr}.`,
          affected_items: [existing, product.id],
          suggested_fix:
            product.i2c_addresses.length > 1
              ? `Bridge the address jumper on ${product.name} to ${product.i2c_addresses[1]}.`
              : "Add an I2C multiplexer.",
        });
      }
      usedI2c.set(primaryAddr, product.name);
    }

    if (product.needs_pullups && product.interfaces.includes("I2C")) {
      issues.push({
        severity: "info",
        rule_id: "i2c_pullups",
        message: `${product.name} uses I2C (${product.i2c_addresses.join(" / ")}); confirm pull-up resistors are populated on the breakout.`,
        affected_items: [product.id],
      });
    }

    if (product.needs_verification) {
      issues.push({
        severity: "warning",
        rule_id: "unverified_spec_warning",
        message: `${product.name} has specs flagged needs_verification; check datasheet revision before powering.`,
        affected_items: [product.id],
      });
    }
  }

  if (board.id === "prod-esp32-devkit" && modules.some((item) => item.product.interfaces.includes("ADC"))) {
    issues.push({
      severity: "info",
      rule_id: "esp32_adc2_wifi",
      message: "ESP32 ADC2 pins cannot be used while Wi-Fi is active; wire analog sensors to ADC1 (GPIO32-GPIO39).",
      affected_items: [board.id],
    });
  }

  if (board.current_budget_ma && totalCurrentMa > board.current_budget_ma) {
    issues.push({
      severity: "error",
      rule_id: "current_budget",
      message: `Combined module peak current (~${Math.round(totalCurrentMa)} mA) exceeds ${board.name}'s ${board.current_budget_ma} mA board rail budget.`,
      affected_items: [board.id, ...modules.map((item) => item.product.id)],
      suggested_fix: "Power high-draw actuators or radios from a dedicated external regulator.",
    });
  }

  if (hasBms) {
    issues.push({
      severity: "info",
      rule_id: "liion_protection_present",
      message: "Li-Ion charging module included: wire the cell strictly to B+/B- and power loads from OUT+/OUT-.",
      affected_items: ["prod-tp4056-bms"],
    });
  }

  if (issues.length === 0) {
    issues.push({
      severity: "ok",
      rule_id: "all_checks_passed",
      message: `All ${modules.length + 1} parts pass logic level, supply rail, interface, and I2C address checks.`,
      affected_items: [board.id, ...modules.map((item) => item.product.id)],
    });
  }

  return {
    ok: !issues.some((issue) => issue.severity === "error"),
    source: "client",
    issues,
  };
}

export async function checkCompatibilityWithApiFallback(
  board: Product,
  modules: Product[]
): Promise<CompatReport> {
  const clientFallback = runClientCompatibilityCheck(
    [board, ...modules].map((product) => ({ product, qty: 1 })),
    board
  );

  if (import.meta.env.VITE_USE_API !== "true") {
    return clientFallback;
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 900);
    const response = await fetch("/api/v1/compatibility/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        board: {
          id: board.id,
          logic_level: board.logic_level === "5V" ? 5 : 3.3,
          supply_voltage: board.supply_rail_v ?? (board.logic_level === "5V" ? 5 : 3.3),
          interfaces: board.interfaces,
          current_budget_ma: board.current_budget_ma ?? 300,
        },
        modules: modules.map((item) => ({
          id: item.id,
          logic_level: item.logic_level,
          voltage_min: item.operating_voltage_min,
          voltage_max: item.operating_voltage_max,
          interfaces: item.interfaces,
          i2c_address: item.i2c_addresses[0] ? Number.parseInt(item.i2c_addresses[0], 16) : null,
          current_max_ma: item.current_max_ma,
          needs_pullups: Boolean(item.needs_pullups),
        })),
      }),
    });
    window.clearTimeout(timer);
    if (!response.ok) return clientFallback;
    const data = (await response.json()) as {
      ok: boolean;
      issues: Array<{
        severity: "error" | "warning" | "info";
        rule_id: string;
        message: string;
        affected_items: string[];
        suggested_fix?: string | null;
      }>;
    };
    const mergedIssues: CompatIssue[] =
      data.issues.length > 0
        ? data.issues.map((issue) => ({
            severity: issue.severity,
            rule_id: issue.rule_id,
            message: issue.message,
            affected_items: issue.affected_items,
            suggested_fix: issue.suggested_fix ?? undefined,
          }))
        : [
            {
              severity: "ok",
              rule_id: "api_compat_ok",
              message: `Verified via Flask compatibility engine: ${board.name} + ${modules.map((m) => m.name).join(", ")} pass all rules.`,
              affected_items: [board.id, ...modules.map((m) => m.id)],
            },
          ];
    return { ok: data.ok, source: "api", issues: mergedIssues };
  } catch {
    return clientFallback;
  }
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((item) => item.id === id);
}
