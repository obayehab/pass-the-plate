// The wavy edge between two coloured sections. `color` = the colour of the section BELOW the wave.
export default function Wave({ color }) {
  return (
    <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" style={{ fill: color }}>
      <path d="M0 60V30Q60 0 120 30T240 30T360 30T480 30T600 30T720 30T840 30T960 30T1080 30T1200 30T1320 30T1440 30V60Z" />
    </svg>
  );
}
