import { EquipmentType } from '../types';

interface Props {
  type: EquipmentType;
  size?: number;
}

function PumpSvg() {
  return (
    <>
      <circle cx="40" cy="44" r="26" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <polygon points="40,22 54,60 26,60" fill="currentColor" fillOpacity="0.35"/>
      <circle cx="40" cy="44" r="4" fill="currentColor" fillOpacity="0.55"/>
      <line x1="40" y1="4" x2="40" y2="18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="66" y1="44" x2="76" y2="44" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </>
  );
}

function BlowerSvg() {
  return (
    <>
      <circle cx="40" cy="40" r="26" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <path d="M40 14 Q52 27 40 40 Q30 27 40 14Z" fill="currentColor" fillOpacity="0.35"/>
      <path d="M66 40 Q53 52 40 40 Q53 28 66 40Z" fill="currentColor" fillOpacity="0.35"/>
      <path d="M40 66 Q28 53 40 40 Q50 53 40 66Z" fill="currentColor" fillOpacity="0.35"/>
      <path d="M14 40 Q27 28 40 40 Q27 52 14 40Z" fill="currentColor" fillOpacity="0.35"/>
      <circle cx="40" cy="40" r="5" fill="currentColor" fillOpacity="0.6"/>
      <line x1="40" y1="4" x2="40" y2="14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="76" y1="40" x2="66" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </>
  );
}

function VfdSvg() {
  return (
    <>
      <rect x="12" y="16" width="56" height="48" rx="4" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <path d="M20 40 Q25 28 30 40 Q35 52 40 40 Q45 28 50 40 Q55 52 60 40"
        stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="40" y1="4" x2="40" y2="16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="40" y1="64" x2="40" y2="76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </>
  );
}

function AeratorSvg() {
  return (
    <>
      <line x1="40" y1="4" x2="40" y2="46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="40" cy="46" r="4" fill="currentColor" fillOpacity="0.55"/>
      <ellipse cx="40" cy="54" rx="28" ry="8" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <line x1="12" y1="54" x2="12" y2="66" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="68" y1="54" x2="68" y2="66" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="26" cy="32" r="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="40" cy="24" r="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="54" cy="32" r="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="33" cy="16" r="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="47" cy="16" r="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </>
  );
}

function MotorizedValveSvg() {
  return (
    <>
      <rect x="28" y="4" width="24" height="16" rx="2" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <line x1="40" y1="20" x2="40" y2="28" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <polygon points="16,40 40,28 64,40 40,52" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <line x1="4" y1="40" x2="16" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="64" y1="40" x2="76" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="40" y1="52" x2="40" y2="60" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 2"/>
    </>
  );
}

function LevelTransmitterSvg() {
  return (
    <>
      <path d="M8 12 L8 72 L64 72 L64 12" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      <rect x="8" y="44" width="56" height="28" fill="currentColor" fillOpacity="0.12"/>
      <line x1="8" y1="44" x2="64" y2="44" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3"/>
      <circle cx="68" cy="18" r="9" stroke="currentColor" strokeWidth="2" fill="none"/>
      <line x1="68" y1="27" x2="68" y2="44" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2"/>
      <line x1="64" y1="15" x2="72" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="68" cy="18" r="2" fill="currentColor" fillOpacity="0.5"/>
    </>
  );
}

function PressureSensorSvg() {
  return (
    <>
      <circle cx="40" cy="40" r="28" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <path d="M16 56 A26 26 0 1 1 64 56" stroke="currentColor" strokeWidth="1" fill="none" strokeDasharray="3 3" opacity="0.5"/>
      <line x1="40" y1="40" x2="22" y2="24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="40" cy="40" r="4" fill="currentColor" fillOpacity="0.55"/>
      <line x1="40" y1="68" x2="40" y2="76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </>
  );
}

function FlowMeterSvg() {
  return (
    <>
      <line x1="4" y1="40" x2="22" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="58" y1="40" x2="76" y2="40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="4" y1="32" x2="4" y2="48" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="76" y1="32" x2="76" y2="48" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <rect x="22" y="24" width="36" height="32" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <line x1="32" y1="40" x2="46" y2="40" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <polyline points="41,33 49,40 41,47" stroke="currentColor" strokeWidth="2" fill="none"
        strokeLinejoin="round" strokeLinecap="round"/>
    </>
  );
}

function ElectricalAnalyzerSvg() {
  return (
    <>
      <rect x="10" y="10" width="60" height="60" rx="4" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <line x1="40" y1="14" x2="40" y2="66" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
      <line x1="14" y1="40" x2="66" y2="40" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
      <text x="27" y="35" fontSize="13" fontWeight="700" fill="currentColor" textAnchor="middle">P</text>
      <text x="53" y="35" fontSize="13" fontWeight="700" fill="currentColor" textAnchor="middle">Q</text>
      <text x="27" y="58" fontSize="10" fontWeight="500" fill="currentColor" textAnchor="middle" opacity="0.6">kW</text>
      <text x="53" y="58" fontSize="10" fontWeight="500" fill="currentColor" textAnchor="middle" opacity="0.6">kVAr</text>
    </>
  );
}

function ChlorineDosingSvg() {
  return (
    <>
      <rect x="26" y="20" width="28" height="48" rx="14" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <rect x="31" y="12" width="18" height="10" rx="3" stroke="currentColor" strokeWidth="2" fill="none"/>
      <rect x="37" y="6" width="6" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <line x1="54" y1="44" x2="68" y2="44" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <polyline points="64,39 69,44 64,49" stroke="currentColor" strokeWidth="2" fill="none"
        strokeLinejoin="round" strokeLinecap="round"/>
      <text x="40" y="54" fontSize="10" fontWeight="700" fill="currentColor" textAnchor="middle">Cl₂</text>
    </>
  );
}

function ChlorineDetectorSvg() {
  return (
    <>
      <polygon points="40,6 58,36 22,36" stroke="currentColor" strokeWidth="2" fill="none"/>
      <line x1="40" y1="14" x2="40" y2="27" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="40" cy="32" r="2" fill="currentColor"/>
      <circle cx="40" cy="50" r="20" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <text x="40" y="55" fontSize="11" fontWeight="700" fill="currentColor" textAnchor="middle">Cl₂</text>
    </>
  );
}

function PlcSvg() {
  return (
    <>
      <rect x="8" y="10" width="64" height="60" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <rect x="12" y="14" width="22" height="52" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="38" y="14" width="14" height="52" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="56" y="14" width="12" height="52" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      {[0, 1, 2, 3, 4].map(i => (
        <circle key={`a${i}`} cx="45" cy={22 + i * 9} r="2" fill="currentColor" fillOpacity="0.5"/>
      ))}
      {[0, 1, 2, 3, 4].map(i => (
        <circle key={`b${i}`} cx="62" cy={22 + i * 9} r="2" fill="currentColor" fillOpacity="0.5"/>
      ))}
      <circle cx="19" cy="19" r="3" fill="currentColor" fillOpacity="0.7"/>
    </>
  );
}

function HmiSvg() {
  return (
    <>
      <rect x="6" y="8" width="68" height="56" rx="5" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <rect x="12" y="14" width="56" height="38" rx="3" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <rect x="16" y="18" width="48" height="30" rx="2" fill="currentColor" fillOpacity="0.07"/>
      <line x1="18" y1="26" x2="62" y2="26" stroke="currentColor" strokeWidth="1.5" opacity="0.45"/>
      <line x1="18" y1="34" x2="52" y2="34" stroke="currentColor" strokeWidth="1.5" opacity="0.45"/>
      <line x1="18" y1="42" x2="44" y2="42" stroke="currentColor" strokeWidth="1.5" opacity="0.45"/>
      <circle cx="26" cy="58" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="40" cy="58" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <circle cx="54" cy="58" r="4" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </>
  );
}

function UpsSvg() {
  return (
    <>
      <rect x="14" y="18" width="52" height="48" rx="4" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <rect x="28" y="10" width="11" height="10" rx="2" stroke="currentColor" strokeWidth="2" fill="none"/>
      <line x1="31" y1="14" x2="37" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <line x1="34" y1="11" x2="34" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <rect x="41" y="10" width="8" height="10" rx="2" stroke="currentColor" strokeWidth="2" fill="none"/>
      <line x1="44" y1="14" x2="46" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <line x1="32" y1="22" x2="32" y2="62" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
      <line x1="48" y1="22" x2="48" y2="62" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
      <rect x="18" y="50" width="44" height="10" rx="2" fill="currentColor" fillOpacity="0.1"
        stroke="currentColor" strokeWidth="1"/>
      <rect x="18" y="50" width="30" height="10" rx="2" fill="currentColor" fillOpacity="0.3"/>
    </>
  );
}

function SolarPanelSvg() {
  return (
    <>
      <rect x="6" y="14" width="68" height="46" rx="3" stroke="currentColor" strokeWidth="2.5" fill="none"/>
      {[0, 1, 2].map(row =>
        [0, 1, 2, 3].map(col => (
          <rect key={`${row}-${col}`}
            x={10 + col * 16} y={18 + row * 14}
            width="12" height="10" rx="1"
            stroke="currentColor" strokeWidth="1"
            fill="currentColor" fillOpacity="0.12"/>
        ))
      )}
      <line x1="40" y1="60" x2="40" y2="72" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
      <line x1="28" y1="72" x2="52" y2="72" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    </>
  );
}

const SVG_MAP: Partial<Record<EquipmentType, () => JSX.Element>> = {
  'Pump':                          PumpSvg,
  'Blower':                        BlowerSvg,
  'Frequency Converter (VFD)':     VfdSvg,
  'Aerator':                       AeratorSvg,
  'Motorized Valve':               MotorizedValveSvg,
  'Level Transmitter':             LevelTransmitterSvg,
  'Pressure Sensor':               PressureSensorSvg,
  'Flow Meter':                    FlowMeterSvg,
  'Electrical Network Analyzer':   ElectricalAnalyzerSvg,
  'Chlorine Dosing Unit':          ChlorineDosingSvg,
  'Chlorine Gas Detector':         ChlorineDetectorSvg,
  'PLC / RTU':                     PlcSvg,
  'HMI (Operator Panel)':          HmiSvg,
  'UPS / Battery':                 UpsSvg,
  'Solar Panel':                   SolarPanelSvg,
};

export function EquipmentSvg({ type, size = 80 }: Props) {
  const Inner = SVG_MAP[type];
  if (!Inner) return null;
  return (
    <svg
      viewBox="0 0 80 80"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <Inner />
    </svg>
  );
}
