import { useEffect, useState } from "react";
import type { IllustrationKind, ProductImage } from "../data/catalog";

interface PartIllustrationProps {
  kind: IllustrationKind;
  alt: string;
  image?: ProductImage;
  view?: "front" | "pinout" | "footprint";
  className?: string;
}

function PinRow({ x, y, count, dx = 16 }: { x: number; y: number; count: number; dx?: number }) {
  return (
    <g>
      {Array.from({ length: count }).map((_, index) => (
        <circle
          key={index}
          cx={x + index * dx}
          cy={y}
          r={4}
          fill="var(--color-4)"
          stroke="var(--color-2)"
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

export function PartIllustration({
  kind,
  alt,
  image,
  view = "front",
  className = "",
}: PartIllustrationProps) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [image?.localSrc]);

  if (view === "front" && image && !broken) {
    return (
      <img
        src={image.localSrc}
        alt={alt}
        width={image.width}
        height={image.height}
        decoding="async"
        className={`part-photo ${className}`.trim()}
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <svg
      role="img"
      aria-label={alt}
      viewBox="0 0 400 300"
      width={400}
      height={300}
      className={`part-svg ${className}`.trim()}
    >
      <rect x={0} y={0} width={400} height={300} fill="var(--color-7)" />
      <path
        d="M0 60H400M0 120H400M0 180H400M0 240H400M80 0V300M160 0V300M240 0V300M320 0V300"
        stroke="var(--color-2)"
        strokeOpacity={0.07}
        strokeWidth={1}
      />

      {view === "pinout" ? (
        <g>
          <rect x={54} y={38} width={292} height={224} rx={18} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={3} />
          <path d="M84 96h232M84 140h232M84 184h232M84 228h232" stroke="var(--color-7)" strokeWidth={2} strokeDasharray="6 6" />
          <circle cx={92} cy={78} r={8} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={92} cy={122} r={8} fill="var(--color-4)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={92} cy={166} r={8} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={92} cy={210} r={8} fill="var(--color-2)" />
          <text x={116} y={84} fill="var(--color-2)" fontSize={15} fontWeight={700}>VCC / POWER RAIL</text>
          <text x={116} y={128} fill="var(--color-2)" fontSize={15} fontWeight={700}>SDA / DATA LINE</text>
          <text x={116} y={172} fill="var(--color-2)" fontSize={15} fontWeight={700}>SCL / CLOCK OR PWM</text>
          <text x={116} y={216} fill="var(--color-2)" fontSize={15} fontWeight={700}>GND REFERENCE</text>
        </g>
      ) : view === "footprint" ? (
        <g>
          <rect x={85} y={56} width={230} height={188} rx={12} fill="none" stroke="var(--color-3)" strokeWidth={3} strokeDasharray="8 6" />
          <path d="M85 38h230M85 30v16M315 30v16M336 56v188M328 56h16M328 244h16" stroke="var(--color-5)" strokeWidth={2.5} />
          <rect x={115} y={84} width={170} height={132} rx={8} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={3} />
          <circle cx={132} cy={101} r={7} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={268} cy={101} r={7} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={132} cy={199} r={7} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={268} cy={199} r={7} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <text x={200} y={156} textAnchor="middle" fill="var(--color-2)" fontSize={16} fontWeight={700}>MOUNTING &amp; PITCH</text>
        </g>
      ) : (
        <BoardGlyph kind={kind} />
      )}
    </svg>
  );
}

function BoardGlyph({ kind }: { kind: IllustrationKind }) {
  switch (kind) {
    case "esp32":
      return (
        <g>
          <rect x={76} y={56} width={248} height={188} rx={16} fill="var(--color-2)" />
          <rect x={86} y={96} width={96} height={108} rx={6} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2.5} />
          <path d="M58 112h28v76H58z" fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={2.5} />
          <path d="M64 126h14v12H70v16h8v14H64" fill="none" stroke="var(--color-6)" strokeWidth={2.5} />
          <rect x={294} y={120} width={38} height={60} rx={6} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <rect x={204} y={124} width={44} height={44} rx={4} fill="var(--color-5)" stroke="var(--color-6)" strokeWidth={2} />
          <PinRow x={100} y={70} count={13} />
          <PinRow x={100} y={230} count={13} />
        </g>
      );
    case "arduino":
      return (
        <g>
          <path d="M64 56h254l18 24v140l-18 24H64z" fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={44} y={84} width={42} height={46} rx={4} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2.5} />
          <rect x={52} y={178} width={38} height={38} rx={4} fill="var(--color-2)" />
          <rect x={142} y={128} width={116} height={40} rx={4} fill="var(--color-2)" stroke="var(--color-6)" strokeWidth={2} />
          <circle cx={292} cy={82} r={10} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={2.5} />
          <PinRow x={116} y={72} count={10} dx={17} />
          <PinRow x={136} y={224} count={8} dx={18} />
        </g>
      );
    case "pico":
      return (
        <g>
          <rect x={82} y={76} width={236} height={148} rx={12} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={64} y={124} width={32} height={52} rx={5} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2.5} />
          <rect x={172} y={118} width={60} height={60} rx={6} fill="var(--color-2)" stroke="var(--color-4)" strokeWidth={2.5} />
          <rect x={114} y={136} width={24} height={24} rx={4} fill="var(--color-4)" stroke="var(--color-2)" strokeWidth={2} />
          <PinRow x={102} y={90} count={12} dx={17} />
          <PinRow x={102} y={210} count={12} dx={17} />
        </g>
      );
    case "oled":
      return (
        <g>
          <rect x={92} y={44} width={216} height={212} rx={14} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={112} y={84} width={176} height={120} rx={6} fill="var(--color-2)" stroke="var(--color-6)" strokeWidth={2.5} />
          <path d="M132 132h72M132 154h116M132 174h48" stroke="var(--color-4)" strokeWidth={4} strokeLinecap="round" />
          <PinRow x={164} y={62} count={4} dx={24} />
        </g>
      );
    case "soil":
      return (
        <g>
          <path d="M74 114h184l74 36-74 36H74z" fill="var(--color-2)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={68} y={126} width={34} height={48} rx={4} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2.5} />
          <path d="M136 132h132M136 150h152M136 168h132" stroke="var(--color-4)" strokeWidth={4} strokeLinecap="round" />
          <rect x={112} y={136} width={16} height={28} fill="var(--color-5)" />
        </g>
      );
    case "hcsr04":
      return (
        <g>
          <rect x={66} y={74} width={268} height={134} rx={14} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={3} />
          <circle cx={142} cy={141} r={46} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={4} />
          <circle cx={142} cy={141} r={24} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={258} cy={141} r={46} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={4} />
          <circle cx={258} cy={141} r={24} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <PinRow x={164} y={226} count={4} dx={24} />
        </g>
      );
    case "l298n":
      return (
        <g>
          <rect x={92} y={46} width={216} height={208} rx={14} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={156} y={64} width={88} height={74} rx={4} fill="var(--color-2)" />
          <path d="M174 64v74M192 64v74M210 64v74M228 64v74" stroke="var(--color-6)" strokeWidth={2} />
          <rect x={108} y={182} width={54} height={42} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={2.5} />
          <rect x={238} y={182} width={54} height={42} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={2.5} />
          <PinRow x={170} y={222} count={4} dx={20} />
        </g>
      );
    case "lora":
      return (
        <g>
          <rect x={100} y={56} width={200} height={188} rx={12} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={132} y={84} width={136} height={110} rx={6} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <circle cx={200} cy={218} r={12} fill="var(--color-4)" stroke="var(--color-2)" strokeWidth={2.5} />
          <PinRow x={116} y={70} count={8} dx={24} />
        </g>
      );
    case "tp4056":
      return (
        <g>
          <rect x={88} y={86} width={224} height={128} rx={12} fill="var(--color-3)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={68} y={126} width={38} height={48} rx={6} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2.5} />
          <rect x={156} y={122} width={36} height={56} rx={4} fill="var(--color-2)" />
          <rect x={224} y={126} width={36} height={48} rx={4} fill="var(--color-4)" stroke="var(--color-2)" strokeWidth={2} />
          <circle cx={292} cy={112} r={8} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={2} />
          <circle cx={292} cy={188} r={8} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={2} />
        </g>
      );
    case "bss138":
      return (
        <g>
          <rect x={106} y={66} width={188} height={168} rx={14} fill="var(--color-5)" stroke="var(--color-2)" strokeWidth={3} />
          <path d="M132 150h136" stroke="var(--color-2)" strokeWidth={3} strokeDasharray="6 6" />
          <rect x={144} y={118} width={28} height={20} fill="var(--color-2)" />
          <rect x={228} y={118} width={28} height={20} fill="var(--color-2)" />
          <PinRow x={132} y={84} count={6} dx={26} />
          <PinRow x={132} y={216} count={6} dx={26} />
        </g>
      );
    case "breadboard":
      return (
        <g>
          <rect x={62} y={62} width={276} height={176} rx={12} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={3} />
          <path d="M78 90h244" stroke="var(--color-5)" strokeWidth={3} />
          <path d="M78 210h244" stroke="var(--color-3)" strokeWidth={3} />
          <rect x={78} y={144} width={244} height={12} fill="var(--color-7)" />
          <path d="M126 116c24-38 72-38 96 0" fill="none" stroke="var(--color-4)" strokeWidth={5} strokeLinecap="round" />
          <path d="M196 184c30 34 72 34 94-12" fill="none" stroke="var(--color-3)" strokeWidth={5} strokeLinecap="round" />
        </g>
      );
    default:
      // Compact sensor breakout (BME280, SHT31, DHT22, MPU-6050)
      return (
        <g>
          <rect x={112} y={62} width={176} height={176} rx={16} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={3} />
          <rect x={164} y={112} width={72} height={72} rx={8} fill="var(--color-4)" stroke="var(--color-2)" strokeWidth={3} />
          <circle cx={200} cy={148} r={14} fill="var(--color-2)" />
          <circle cx={138} cy={88} r={9} fill="var(--color-7)" stroke="var(--color-2)" strokeWidth={2.5} />
          <PinRow x={152} y={216} count={4} dx={32} />
        </g>
      );
  }
}

export function FeaturedBoardCloseup() {
  return (
    <svg
      role="img"
      aria-label="Close-up technical diagram of the ESP32-WROOM-32 DevKit showing Wi-Fi antenna, 3.3V GPIO header, USB-UART power regulator, and 12-bit ADC pins"
      viewBox="0 0 400 500"
      width={400}
      height={500}
      className="featured-board-svg"
    >
      <rect x={0} y={0} width={400} height={500} fill="var(--color-7)" />
      <path
        d="M0 64H400M0 128H400M0 192H400M0 256H400M0 320H400M0 384H400M0 448H400M64 0V500M128 0V500M192 0V500M256 0V500M320 0V500M384 0V500"
        stroke="var(--color-2)"
        strokeOpacity={0.08}
        strokeWidth={1}
      />
      {/* PCB Carrier */}
      <rect x={86} y={48} width={228} height={404} rx={20} fill="var(--color-2)" />
      {/* RF Shield & PCB Antenna */}
      <rect x={118} y={64} width={164} height={64} rx={8} fill="var(--color-3)" stroke="var(--color-6)" strokeWidth={2.5} />
      <path d="M140 96h24v-16h24v32h24v-32h24v16h24" fill="none" stroke="var(--color-6)" strokeWidth={3} strokeLinecap="round" />
      <rect x={124} y={136} width={152} height={114} rx={8} fill="var(--color-6)" stroke="var(--color-2)" strokeWidth={2} />
      <text x={200} y={198} textAnchor="middle" fill="var(--color-2)" fontSize={18} fontWeight={800}>ESP32-WROOM-32</text>
      {/* Left & Right 3.3V GPIO Pin Headers */}
      {Array.from({ length: 14 }).map((_, index) => (
        <g key={index}>
          <circle cx={102} cy={140 + index * 21} r={5} fill="var(--color-4)" stroke="var(--color-6)" strokeWidth={1.5} />
          <circle cx={298} cy={140 + index * 21} r={5} fill="var(--color-4)" stroke="var(--color-6)" strokeWidth={1.5} />
        </g>
      ))}
      {/* Analog ADC1 & CP2102 / LDO Zone */}
      <rect x={138} y={272} width={54} height={54} rx={6} fill="var(--color-4)" stroke="var(--color-6)" strokeWidth={2} />
      <rect x={218} y={280} width={44} height={40} rx={4} fill="var(--color-5)" stroke="var(--color-6)" strokeWidth={2} />
      {/* Micro-USB / USB-C Port & 5V->3.3V Regulator */}
      <rect x={162} y={404} width={76} height={54} rx={8} fill="var(--color-7)" stroke="var(--color-6)" strokeWidth={2.5} />
      <rect x={144} y={356} width={44} height={32} rx={4} fill="var(--color-6)" />
    </svg>
  );
}
