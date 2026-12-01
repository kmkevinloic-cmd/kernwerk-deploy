import { clsx } from 'clsx';

const HW_CONFIG: Record<string, { label: string; className: string }> = {
  JETSON_ORIN_NX: { label: 'Jetson Orin NX', className: 'bg-green-950 text-green-300' },
  JETSON_NANO:    { label: 'Jetson Nano',     className: 'bg-green-950 text-green-400' },
  STM32:          { label: 'STM32',           className: 'bg-blue-950 text-blue-300' },
  FPGA_XILINX:    { label: 'FPGA (Xilinx)',  className: 'bg-violet-950 text-violet-300' },
  FPGA_INTEL:     { label: 'FPGA (Intel)',   className: 'bg-violet-950 text-violet-400' },
  RASPBERRY_PI:   { label: 'Raspberry Pi',   className: 'bg-red-950 text-red-300' },
  CUSTOM_MCU:     { label: 'Custom MCU',     className: 'bg-amber-950 text-amber-300' },
  GENERIC_LINUX:  { label: 'Linux',          className: 'bg-stone-800 text-stone-300' },
};

export function HardwareTypeBadge({ type }: { type: string }) {
  const cfg = HW_CONFIG[type] ?? { label: type, className: 'bg-stone-800 text-stone-300' };
  return (
    <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium font-mono', cfg.className)}>
      {cfg.label}
    </span>
  );
}
